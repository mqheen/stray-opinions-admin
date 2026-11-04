import { getSessionProfile } from '@/app/lib/auth';
import { fetchAll } from '@/app/lib/fetch-all';
import type { GenerationExample } from '@/app/lib/types';
import { ExamplesManager } from './ExamplesManager';

export default async function ExamplesPage() {
    const { supabase } = await getSessionProfile();
    const examples = await fetchAll<GenerationExample>((from, to) =>
        supabase.from('generation_examples').select('*').order('created_at', { ascending: false }).order('id').range(from, to));

    return (
        <>
            <div className="page-head">
                <h1>Examples</h1>
                <span className="muted">{examples.length} total</span>
            </div>
            <p className="lede muted">Few-shot examples fed to the chains, by output kind and optionally by neighborhood.</p>
            <ExamplesManager examples={examples} />
        </>
    );
}
