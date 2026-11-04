import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSessionProfile } from '@/app/lib/auth';
import { fetchAll } from '@/app/lib/fetch-all';
import type { LlmModel, PromptChain, PromptChainStep } from '@/app/lib/types';
import { ActiveToggle } from '@/app/components/ActiveToggle';
import { setChainActive } from '../actions';
import { ChainDetails, StepCard, type StepModelInfo } from '../ChainEditors';

type StepModel = Pick<LlmModel, 'model_id' | 'display_name' | 'supports_temperature'> & { llm_providers: { name: string } | null };
type StepRow = PromptChainStep & { llm_models: StepModel | null };

export default async function ChainPage({ params }: PageProps<'/chains/[id]'>) {
    const id = Number((await params).id);
    if (!Number.isSafeInteger(id)) notFound();

    const { supabase } = await getSessionProfile();
    const [{ data: chain }, { data: steps, error }, models, terms] = await Promise.all([
        supabase.from('prompt_chains').select('*').eq('id', id).maybeSingle<PromptChain>(),
        supabase.from('prompt_chain_steps')
            .select('*, llm_models(model_id, display_name, supports_temperature, llm_providers(name))')
            .eq('chain_id', id).order('step_order').overrideTypes<StepRow[], { merge: false }>(),
        fetchAll<LlmModel & { llm_providers: { name: string } | null }>((from, to) =>
            supabase.from('llm_models').select('*, llm_providers(name)').eq('is_active', true)
                .order('provider_id').order('model_id').order('id').range(from, to)
                .overrideTypes<(LlmModel & { llm_providers: { name: string } | null })[], { merge: false }>()),
        fetchAll<{ category: string }>((from, to) => supabase.from('terms').select('category').order('id').range(from, to)),
    ]);
    if (!chain) notFound();

    const activeModels: StepModelInfo[] = models.map((m) => ({
        id: m.id,
        label: m.display_name ?? m.model_id,
        provider: m.llm_providers?.name ?? null,
        supportsTemperature: m.supports_temperature,
        isActive: m.is_active,
    }));
    const categories = [...new Set(terms.map((t) => t.category))].sort();

    return (
        <>
            <div className="page-head">
                <div>
                    <div className="small"><Link href="/chains">← Chains</Link></div>
                    <h1>{chain.name}</h1>
                </div>
                <label className="check">Active <ActiveToggle checked={chain.is_active} action={setChainActive.bind(null, chain.id)} /></label>
            </div>

            <ChainDetails chain={chain} stepCount={steps?.length ?? 0} />

            {error && <p className="error">Couldn&apos;t load steps: {error.message}</p>}
            {steps?.length === 0 && <p className="muted">This chain has no steps.</p>}

            <div className="steps">
                {(steps ?? []).map((s) => {
                    const { llm_models: m, ...step } = s;
                    const current: StepModelInfo | null = m && s.model_id !== null
                        ? {
                            id: s.model_id,
                            label: m.display_name ?? m.model_id,
                            provider: m.llm_providers?.name ?? null,
                            supportsTemperature: m.supports_temperature,
                            isActive: activeModels.some((a) => a.id === s.model_id),
                        }
                        : null;
                    return <StepCard key={s.id} step={step} currentModel={current} models={activeModels} categories={categories} />;
                })}
            </div>
        </>
    );
}
