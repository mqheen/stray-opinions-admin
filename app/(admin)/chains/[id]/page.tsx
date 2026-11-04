import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSessionProfile } from '@/app/lib/auth';
import { fmtDateTime } from '@/app/lib/format';
import type { LlmModel, PromptChain, PromptChainStep } from '@/app/lib/types';
import { ActiveToggle } from '@/app/components/ActiveToggle';
import { Tag } from '@/app/components/StatusTag';
import { setChainActive } from '../actions';

type StepModel = Pick<LlmModel, 'model_id' | 'display_name' | 'supports_temperature'> & { llm_providers: { name: string } | null };
type StepRow = PromptChainStep & { llm_models: StepModel | null };

export default async function ChainPage({ params }: PageProps<'/chains/[id]'>) {
    const id = Number((await params).id);
    if (!Number.isSafeInteger(id)) notFound();

    const { supabase } = await getSessionProfile();
    const [{ data: chain }, { data: steps, error }] = await Promise.all([
        supabase.from('prompt_chains').select('*').eq('id', id).maybeSingle<PromptChain>(),
        supabase.from('prompt_chain_steps')
            .select('*, llm_models(model_id, display_name, supports_temperature, llm_providers(name))')
            .eq('chain_id', id).order('step_order').overrideTypes<StepRow[], { merge: false }>(),
    ]);
    if (!chain) notFound();

    return (
        <>
            <div className="page-head">
                <div>
                    <div className="small"><Link href="/chains">← Chains</Link></div>
                    <h1>{chain.name}</h1>
                </div>
                <label className="check">Active <ActiveToggle checked={chain.is_active} action={setChainActive.bind(null, chain.id)} /></label>
            </div>

            <div className="card" style={{ marginBottom: 14 }}>
                <dl className="kv">
                    <dt>Slug</dt><dd className="mono">{chain.slug}</dd>
                    <dt>Description</dt><dd>{chain.description ?? '—'}</dd>
                    <dt>Steps</dt><dd>{steps?.length ?? 0}</dd>
                    <dt>Created</dt><dd>{fmtDateTime(chain.created_at)}</dd>
                </dl>
            </div>

            {error && <p className="error">Couldn&apos;t load steps: {error.message}</p>}
            {steps?.length === 0 && <p className="muted">This chain has no steps.</p>}

            <div className="steps">
                {(steps ?? []).map((s) => {
                    const model = s.llm_models;
                    return (
                        <section key={s.id} className="card">
                            <div className="step-head">
                                <span className="step-num">{s.step_order}</span>
                                <h2>{s.name}</h2>
                                {!s.is_active && <Tag tone="grey">inactive</Tag>}
                            </div>
                            <div className="step-meta">
                                <span>
                                    <b>Model</b>
                                    {model
                                        ? <>{model.display_name ?? model.model_id} <span className="muted">· {model.llm_providers?.name ?? 'unknown provider'}</span></>
                                        : <span className="muted">none</span>}
                                </span>
                                <span>
                                    <b>Temperature</b>
                                    {model && !model.supports_temperature
                                        ? <span className="muted">n/a, reasoning model</span>
                                        : s.temperature ?? '—'}
                                </span>
                                <span><b>Max tokens</b>{s.max_tokens ?? '—'}</span>
                                <span><b>Output key</b><span className="mono">{s.output_key}</span></span>
                                <span><b>Term category</b>{s.term_category ?? '—'}</span>
                            </div>
                            <h3>System prompt</h3>
                            <pre className="prompt-box">{s.system_prompt || '—'}</pre>
                            <h3>Prompt template</h3>
                            <pre className="prompt-box">{s.prompt_template}</pre>
                        </section>
                    );
                })}
            </div>
        </>
    );
}
