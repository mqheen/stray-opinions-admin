import { getSessionProfile } from '@/app/lib/auth';
import { fetchAll } from '@/app/lib/fetch-all';
import type { AdminUser } from '@/app/lib/types';
import { UsersTable, type UserRow } from './UsersTable';

function countBy(rows: { user_id: string | null }[]) {
    const counts = new Map<string, number>();
    for (const r of rows) if (r.user_id) counts.set(r.user_id, (counts.get(r.user_id) ?? 0) + 1);
    return counts;
}

export default async function UsersPage() {
    const { supabase } = await getSessionProfile();

    const [{ data, error }, gens, votes] = await Promise.all([
        supabase.rpc('admin_users'),
        fetchAll<{ user_id: string | null }>((from, to) =>
            supabase.from('generations').select('user_id').order('id').range(from, to)),
        fetchAll<{ user_id: string | null }>((from, to) =>
            supabase.from('votes').select('user_id').order('id').range(from, to)),
    ]);

    if (error) {
        return (
            <>
                <div className="page-head"><h1>Users</h1></div>
                <p className="error">Couldn&apos;t load users: {error.message}</p>
            </>
        );
    }

    const catCounts = countBy(gens);
    const voteCounts = countBy(votes);
    const users: UserRow[] = ((data ?? []) as AdminUser[])
        .map((u) => ({ ...u, cats: catCounts.get(u.id) ?? 0, votes: voteCounts.get(u.id) ?? 0 }))
        .sort((a, b) => b.created_at.localeCompare(a.created_at));

    return (
        <>
            <div className="page-head">
                <h1>Users</h1>
                <span className="muted">{users.length.toLocaleString('en-US')} total</span>
            </div>
            <UsersTable users={users} />
        </>
    );
}
