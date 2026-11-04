import Link from 'next/link';
import { getSessionProfile } from '@/app/lib/auth';
import { fetchAll } from '@/app/lib/fetch-all';
import { fmtDate } from '@/app/lib/format';
import type { PromptChain } from '@/app/lib/types';
import { ActiveToggle } from '@/app/components/ActiveToggle';
import { setChainActive } from './actions';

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
                Steps are read-only here.
            </p>

            <div className="table-wrap">
                <table className="data">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Slug</th>
                            <th>Description</th>
                            <th className="num">Steps</th>
                            <th>Created</th>
                            <th>Active</th>
                        </tr>
                    </thead>
                    <tbody>
                        {chains.map((c) => (
                            <tr key={c.id} className={c.is_active ? undefined : 'inactive'}>
                                <td><Link href={`/chains/${c.id}`}><b>{c.name}</b></Link></td>
                                <td className="mono">{c.slug}</td>
                                <td><div className="truncate" title={c.description ?? ''}>{c.description ?? '—'}</div></td>
                                <td className="num">{stepCounts.get(c.id) ?? 0}</td>
                                <td className="nowrap">{fmtDate(c.created_at)}</td>
                                <td><ActiveToggle checked={c.is_active} action={setChainActive.bind(null, c.id)} /></td>
                            </tr>
                        ))}
                        {chains.length === 0 && <tr><td colSpan={6} className="muted">No chains yet.</td></tr>}
                    </tbody>
                </table>
            </div>
        </>
    );
}
