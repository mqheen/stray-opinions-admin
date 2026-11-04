import Link from 'next/link';
import { getSessionProfile } from '@/app/lib/auth';
import { fetchAll } from '@/app/lib/fetch-all';
import { fullName } from '@/app/lib/format';
import type { GenerationRequest } from '@/app/lib/types';
import { RequestsTable, type RequestRow } from './RequestsTable';

type Row = Pick<GenerationRequest, 'id' | 'user_id' | 'kind' | 'status' | 'generation_id' | 'started_at' | 'duration_ms'> & {
    profiles: { first_name: string | null; last_name: string | null; avatar_url: string | null } | null;
    prompt_chain_mixes: { name: string } | null;
    generations: { cat_name: string | null } | null;
};

export default async function RequestsPage({ searchParams }: PageProps<'/requests'>) {
    const raw = (await searchParams).generation_id;
    const generationId = typeof raw === 'string' && /^\d+$/.test(raw) ? Number(raw) : null;

    const { supabase } = await getSessionProfile();
    const requests = await fetchAll<Row>((from, to) => {
        let q = supabase.from('generation_requests')
            .select('id, user_id, kind, status, generation_id, started_at, duration_ms, profiles(first_name, last_name, avatar_url), prompt_chain_mixes(name), generations(cat_name)');
        if (generationId !== null) q = q.eq('generation_id', generationId);
        return q.order('started_at', { ascending: false }).order('id', { ascending: false }).range(from, to)
            .overrideTypes<Row[], { merge: false }>();
    });

    const rows: RequestRow[] = requests.map((r) => ({
        id: r.id,
        kind: r.kind,
        status: r.status,
        generation_id: r.generation_id,
        started_at: r.started_at,
        duration_ms: r.duration_ms,
        user: r.user_id ? fullName(r.profiles, 'Unknown user') : '—',
        avatar_url: r.profiles?.avatar_url ?? null,
        mix: r.prompt_chain_mixes?.name ?? null,
        cat: r.generations ? r.generations.cat_name ?? 'Unnamed' : null,
    }));

    return (
        <>
            <div className="page-head">
                <h1>Requests</h1>
                <span className="muted">{rows.length.toLocaleString('en-US')} total</span>
            </div>
            {generationId !== null && (
                <div className="filters">
                    <span className="tag tag-butter">Cat #{generationId}</span>
                    <Link className="small" href={`/cats/${generationId}`}>View cat</Link>
                    <Link className="btn btn-sm" href="/requests">Clear</Link>
                </div>
            )}
            <RequestsTable requests={rows} />
        </>
    );
}
