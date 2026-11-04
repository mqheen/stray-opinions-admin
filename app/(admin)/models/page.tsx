import { getSessionProfile } from '@/app/lib/auth';
import { fetchAll } from '@/app/lib/fetch-all';
import type { LlmModel, LlmProvider } from '@/app/lib/types';
import { ModelsManager, ProvidersManager } from './ModelsManager';

export default async function ModelsPage() {
    const { supabase } = await getSessionProfile();

    const [providers, models, steps] = await Promise.all([
        fetchAll<LlmProvider>((from, to) => supabase.from('llm_providers').select('*').order('name').order('id').range(from, to)),
        fetchAll<LlmModel>((from, to) => supabase.from('llm_models').select('*').order('provider_id').order('model_id').order('id').range(from, to)),
        fetchAll<{ model_id: number | null }>((from, to) => supabase.from('prompt_chain_steps').select('model_id').order('id').range(from, to)),
    ]);

    const stepCounts: Record<number, number> = {};
    for (const s of steps) if (s.model_id !== null) stepCounts[s.model_id] = (stepCounts[s.model_id] ?? 0) + 1;

    return (
        <>
            <div className="page-head"><h1>Models</h1></div>
            <p className="lede muted">
                Providers store the <i>name</i> of the environment variable that holds their API key; the key itself lives only in
                the generation server&apos;s environment and is never shown here.
            </p>
            <ProvidersManager providers={providers} models={models} />
            <ModelsManager providers={providers} models={models} stepCounts={stepCounts} />
        </>
    );
}
