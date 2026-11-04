import { getSessionProfile } from '@/app/lib/auth';
import { fetchAll } from '@/app/lib/fetch-all';
import type { PromptChain } from '@/app/lib/types';
import { ChainsTable } from './ChainsTable';

export default async function ChainsPage() {
    const { supabase } = await getSessionProfile();

    const [chains, steps] = await Promise.all([
        fetchAll<PromptChain>((from, to) => supabase.from('prompt_chains').select('*').order('name').order('id').range(from, to)),
        fetchAll<{ chain_id: number }>((from, to) => supabase.from('prompt_chain_steps').select('chain_id').order('id').range(from, to)),
    ]);

    const stepCounts = new Map<number, number>();
    for (const s of steps) stepCounts.set(s.chain_id, (stepCounts.get(s.chain_id) ?? 0) + 1);

    return (
        <>
            <div className="page-head">
                <h1>Chains</h1>
                <span className="muted">{chains.length} total</span>
            </div>
            <p className="lede muted">
                Each chain is an ordered list of LLM steps; a step&apos;s output is available to later steps by its output key.
                Open a chain to edit its name and each step&apos;s prompts.
            </p>

            <ChainsTable chains={chains.map((c) => ({ ...c, steps: stepCounts.get(c.id) ?? 0 }))} />
        </>
    );
}
