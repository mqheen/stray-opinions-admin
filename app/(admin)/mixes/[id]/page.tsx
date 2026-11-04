import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSessionProfile } from '@/app/lib/auth';
import { fetchAll } from '@/app/lib/fetch-all';
import { fmtDateTime } from '@/app/lib/format';
import type { PromptChain, PromptChainMix, PromptChainMixItem } from '@/app/lib/types';
import { ActiveToggle } from '@/app/components/ActiveToggle';
import { setMixActive } from '../actions';
import { MixEditor } from './MixEditor';

export default async function MixPage({ params }: PageProps<'/mixes/[id]'>) {
    const id = Number((await params).id);
    if (!Number.isSafeInteger(id)) notFound();

    const { supabase } = await getSessionProfile();
    const [{ data: mix }, items, chains] = await Promise.all([
        supabase.from('prompt_chain_mixes').select('*').eq('id', id).maybeSingle<PromptChainMix>(),
        fetchAll<PromptChainMixItem>((from, to) => supabase.from('prompt_chain_mix_items').select('*')
            .eq('mix_id', id).order('run_order').order('id').range(from, to)),
        fetchAll<Pick<PromptChain, 'id' | 'name' | 'is_active'>>((from, to) =>
            supabase.from('prompt_chains').select('id, name, is_active').order('name').order('id').range(from, to)),
    ]);
    if (!mix) notFound();

    return (
        <>
            <div className="page-head">
                <div>
                    <div className="small"><Link href="/mixes">← Mixes</Link></div>
                    <h1>{mix.name}</h1>
                </div>
                <label className="check">Active <ActiveToggle checked={mix.is_active} action={setMixActive.bind(null, mix.id)} /></label>
            </div>
            <p className="lede muted">
                <span className="mono">{mix.slug}</span> · last updated {fmtDateTime(mix.updated_at)}
            </p>

            {/* Remount when chains are added or removed so the editor's rows match the database. */}
            <MixEditor key={items.map((i) => i.id).join(',')} mix={mix} items={items} chains={chains} />
        </>
    );
}
