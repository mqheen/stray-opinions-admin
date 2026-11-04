import Link from 'next/link';
import { getSessionProfile } from '@/app/lib/auth';
import { fetchAll } from '@/app/lib/fetch-all';
import { fmtDateTime } from '@/app/lib/format';
import type { PromptChainMix } from '@/app/lib/types';
import { ActiveToggle } from '@/app/components/ActiveToggle';
import { setMixActive } from './actions';

export default async function MixesPage() {
    const { supabase } = await getSessionProfile();

    const [mixes, items] = await Promise.all([
        fetchAll<PromptChainMix>((from, to) => supabase.from('prompt_chain_mixes').select('*').order('name').order('id').range(from, to)),
        fetchAll<{ mix_id: number; is_enabled: boolean }>((from, to) =>
            supabase.from('prompt_chain_mix_items').select('mix_id, is_enabled').order('id').range(from, to)),
    ]);

    const counts = new Map<number, { total: number; enabled: number }>();
    for (const i of items) {
        const c = counts.get(i.mix_id) ?? { total: 0, enabled: 0 };
        c.total += 1;
        if (i.is_enabled) c.enabled += 1;
        counts.set(i.mix_id, c);
    }

    return (
        <>
            <div className="page-head">
                <h1>Mixes</h1>
                <span className="muted">{mixes.length} total</span>
            </div>
            <p className="lede muted">A mix picks which chains run for a generation request, in what order and with what weight.</p>

            <div className="table-wrap">
                <table className="data">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Slug</th>
                            <th>Description</th>
                            <th className="num">Chains</th>
                            <th>Updated</th>
                            <th>Active</th>
                        </tr>
                    </thead>
                    <tbody>
                        {mixes.map((m) => {
                            const c = counts.get(m.id);
                            return (
                                <tr key={m.id} className={m.is_active ? undefined : 'inactive'}>
                                    <td><Link href={`/mixes/${m.id}`}><b>{m.name}</b></Link></td>
                                    <td className="mono">{m.slug}</td>
                                    <td><div className="truncate" title={m.description ?? ''}>{m.description ?? '—'}</div></td>
                                    <td className="num">{c ? `${c.enabled} / ${c.total}` : 0}</td>
                                    <td className="nowrap">{fmtDateTime(m.updated_at)}</td>
                                    <td><ActiveToggle checked={m.is_active} action={setMixActive.bind(null, m.id)} /></td>
                                </tr>
                            );
                        })}
                        {mixes.length === 0 && <tr><td colSpan={6} className="muted">No mixes yet.</td></tr>}
                    </tbody>
                </table>
            </div>
        </>
    );
}
