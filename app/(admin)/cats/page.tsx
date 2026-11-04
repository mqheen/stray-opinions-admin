import Link from 'next/link';
import { getSessionProfile } from '@/app/lib/auth';
import { fetchAll } from '@/app/lib/fetch-all';
import { fullName } from '@/app/lib/format';
import type { Generation } from '@/app/lib/types';
import { CatsTable, type CatRow } from './CatsTable';

type GenRow = Pick<Generation, 'id' | 'user_id' | 'image_url' | 'kind' | 'neighborhood' | 'cat_name' | 'is_published' | 'created_at'>;

export default async function CatsPage() {
    const { supabase } = await getSessionProfile();

    const [gens, votes, profiles] = await Promise.all([
        fetchAll<GenRow>((from, to) => supabase.from('generations')
            .select('id, user_id, image_url, kind, neighborhood, cat_name, is_published, created_at').order('id').range(from, to)),
        fetchAll<{ generation_id: number; value: number }>((from, to) => supabase.from('votes')
            .select('generation_id, value').order('id').range(from, to)),
        fetchAll<{ id: string; first_name: string | null; last_name: string | null }>((from, to) => supabase.from('profiles')
            .select('id, first_name, last_name').order('id').range(from, to)),
    ]);

    const scores = new Map<number, number>();
    for (const v of votes) scores.set(v.generation_id, (scores.get(v.generation_id) ?? 0) + v.value);
    const names = new Map(profiles.map((p) => [p.id, fullName(p)]));

    const cats: CatRow[] = gens.map((g) => ({
        ...g,
        poster: g.user_id ? names.get(g.user_id) ?? '—' : '—',
        score: scores.get(g.id) ?? 0,
    }));

    return (
        <>
            <div className="page-head">
                <h1>Cats</h1>
                <Link className="btn btn-primary" href="/cats/new">New cat</Link>
            </div>
            <CatsTable cats={cats} />
        </>
    );
}
