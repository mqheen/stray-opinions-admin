'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/app/lib/supabase/client';
import { fmtDate, fmtDateTime, fullName, streakTitle } from '@/app/lib/format';
import type { AdminUser, Kind } from '@/app/lib/types';
import { Avatar } from '@/app/components/Avatar';
import { Thumb } from '@/app/components/Thumb';
import { FilterBar, matchesQuery, useSearchQuery } from '@/app/components/filters';
import { KindTag, VoteMark } from '@/app/components/KindTag';

export type UserRow = AdminUser & { cats: number; votes: number };

export function UsersTable({ users }: { users: UserRow[] }) {
    const [query, setQuery] = useSearchQuery();
    const [adminsOnly, setAdminsOnly] = useState(false);
    const [selectedId, setSelectedId] = useState<string | null>(null);

    const filtered = useMemo(() => {
        return users.filter((u) => (!adminsOnly || u.is_superadmin) && matchesQuery(query, fullName(u, ''), u.email));
    }, [users, query, adminsOnly]);

    const selected = users.find((u) => u.id === selectedId) ?? null;

    return (
        <>
            <FilterBar
                query={query} onQuery={setQuery} placeholder="Search name or email"
                shown={filtered.length} total={users.length}
                onClear={() => { setQuery(''); setAdminsOnly(false); }}
            >
                <label className="check">
                    <input type="checkbox" checked={adminsOnly} onChange={(e) => setAdminsOnly(e.target.checked)} /> Admins only
                </label>
            </FilterBar>

            <div className="table-wrap">
                <table className="data">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Joined</th>
                            <th>Last sign-in</th>
                            <th>Streak</th>
                            <th className="num">Cats</th>
                            <th className="num">Votes</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.map((u) => (
                            <tr
                                key={u.id}
                                className={`clickable${u.id === selectedId ? ' selected' : ''}`}
                                onClick={() => setSelectedId(u.id)}
                            >
                                <td>
                                    <div className="cell-user">
                                        <Avatar url={u.avatar_url} name={fullName(u, u.email ?? '?')} />
                                        <span>{fullName(u)}</span>
                                        {u.is_superadmin && <span className="tag tag-admin">Admin</span>}
                                    </div>
                                </td>
                                <td>{u.email ?? '—'}</td>
                                <td className="nowrap">{fmtDate(u.created_at)}</td>
                                <td className="nowrap">{fmtDateTime(u.last_sign_in_at)}</td>
                                <td className="nowrap">
                                    <b>{u.streak ?? 0}</b> <span className="muted">{streakTitle(u.streak)}</span>
                                </td>
                                <td className="num">{u.cats}</td>
                                <td className="num">{u.votes}</td>
                            </tr>
                        ))}
                        {filtered.length === 0 && (
                            <tr><td colSpan={7} className="muted">No users match.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            {selected && <UserPanel key={selected.id} user={selected} onClose={() => setSelectedId(null)} />}
        </>
    );
}

const LIMIT = 200;

type UserCat = { id: number; cat_name: string | null; kind: Kind; neighborhood: string | null; image_url: string | null; created_at: string };
type UserVote = { id: number; value: number; created_at: string; generation_id: number; generations: { cat_name: string | null } | null };

function UserPanel({ user, onClose }: { user: UserRow; onClose: () => void }) {
    const [cats, setCats] = useState<UserCat[] | null>(null);
    const [votes, setVotes] = useState<UserVote[] | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const supabase = createClient();
        let cancelled = false;
        Promise.all([
            supabase.from('generations')
                .select('id, cat_name, kind, neighborhood, image_url, created_at')
                .eq('user_id', user.id).order('created_at', { ascending: false }).limit(LIMIT),
            supabase.from('votes')
                .select('id, value, created_at, generation_id, generations(cat_name)')
                .eq('user_id', user.id).order('created_at', { ascending: false }).limit(LIMIT),
        ]).then(([c, v]) => {
            if (cancelled) return;
            if (c.error || v.error) setError((c.error ?? v.error)!.message);
            setCats((c.data ?? []) as UserCat[]);
            setVotes((v.data ?? []) as unknown as UserVote[]);
        });
        return () => { cancelled = true; };
    }, [user.id]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    return (
        <aside className="panel" aria-label="User details">
            <div className="panel-head">
                <div className="cell-user">
                    <Avatar url={user.avatar_url} name={fullName(user, user.email ?? '?')} />
                    <div>
                        <div><b>{fullName(user)}</b> {user.is_superadmin && <span className="tag tag-admin">Admin</span>}</div>
                        <div className="small muted">{user.email}</div>
                    </div>
                </div>
                <button className="btn btn-sm" onClick={onClose}>Close</button>
            </div>

            <dl className="kv" style={{ marginBottom: 14 }}>
                <dt>Joined</dt><dd>{fmtDate(user.created_at)}</dd>
                <dt>Last sign-in</dt><dd>{fmtDateTime(user.last_sign_in_at)}</dd>
                <dt>Last active</dt><dd>{fmtDate(user.last_active)}</dd>
                <dt>Streak</dt><dd>{user.streak ?? 0} · {streakTitle(user.streak)}</dd>
                <dt>Best streak</dt><dd>{user.best_streak ?? 0}</dd>
            </dl>

            {error && <p className="error">{error}</p>}

            <h3>Cats posted ({user.cats})</h3>
            {cats === null ? <p className="muted">Loading…</p> : cats.length === 0 ? <p className="muted">None.</p> : (
                <ul className="list" style={{ marginBottom: 14 }}>
                    {cats.map((c) => (
                        <li key={c.id}>
                            <Thumb url={c.image_url} />
                            <div style={{ minWidth: 0, flex: 1 }}>
                                <Link href={`/cats/${c.id}`}><b>{c.cat_name ?? 'Unnamed'}</b></Link>
                                <div className="small muted">{c.neighborhood ?? '—'} · {fmtDate(c.created_at)}</div>
                            </div>
                            <KindTag kind={c.kind} />
                        </li>
                    ))}
                    {user.cats > LIMIT && <li className="small muted">Showing latest {LIMIT}.</li>}
                </ul>
            )}

            <h3>Votes cast ({user.votes})</h3>
            {votes === null ? <p className="muted">Loading…</p> : votes.length === 0 ? <p className="muted">None.</p> : (
                <ul className="list">
                    {votes.map((v) => (
                        <li key={v.id}>
                            <VoteMark value={v.value} />
                            <Link href={`/cats/${v.generation_id}`} style={{ flex: 1 }}>
                                {v.generations?.cat_name ?? `Cat #${v.generation_id}`}
                            </Link>
                            <span className="small muted nowrap">{fmtDate(v.created_at)}</span>
                        </li>
                    ))}
                    {user.votes > LIMIT && <li className="small muted">Showing latest {LIMIT}.</li>}
                </ul>
            )}
        </aside>
    );
}
