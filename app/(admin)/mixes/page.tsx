import { getSessionProfile } from '@/app/lib/auth';
import { fetchAll } from '@/app/lib/fetch-all';
import type { PromptChainMix } from '@/app/lib/types';
import { MixesTable } from './MixesTable';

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

            <MixesTable mixes={mixes.map((m) => ({ ...m, enabled: counts.get(m.id)?.enabled ?? 0, total: counts.get(m.id)?.total ?? 0 }))} />
        </>
    );
}
