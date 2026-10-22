import { getSessionProfile } from '@/app/lib/auth';
import { fetchAll } from '@/app/lib/fetch-all';
import { fullName } from '@/app/lib/format';
import { VotesTable, type VoteRow } from './VotesTable';

export default async function VotesPage() {
    const { supabase } = await getSessionProfile();

    const [votes, profiles, gens] = await Promise.all([
        fetchAll<{ id: number; user_id: string | null; generation_id: number; value: number; created_at: string }>((from, to) =>
            supabase.from('votes').select('id, user_id, generation_id, value, created_at').order('id').range(from, to)),
        fetchAll<{ id: string; first_name: string | null; last_name: string | null }>((from, to) =>
            supabase.from('profiles').select('id, first_name, last_name').order('id').range(from, to)),
        fetchAll<{ id: number; cat_name: string | null }>((from, to) =>
            supabase.from('generations').select('id, cat_name').order('id').range(from, to)),
    ]);

    const voters = new Map(profiles.map((p) => [p.id, fullName(p)]));
    const cats = new Map(gens.map((g) => [g.id, g.cat_name ?? 'Unnamed']));

    const rows: VoteRow[] = votes
        .map((v) => ({
            id: v.id,
            value: v.value,
            created_at: v.created_at,
            generation_id: v.generation_id,
            voter: v.user_id ? voters.get(v.user_id) ?? '—' : '—',
            cat: cats.get(v.generation_id) ?? `Cat #${v.generation_id}`,
        }))
        .sort((a, b) => b.created_at.localeCompare(a.created_at));

    return (
        <>
            <div className="page-head"><h1>Votes</h1></div>
            <VotesTable votes={rows} />
        </>
    );
}
