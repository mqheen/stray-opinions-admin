'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { fmtDateTime, localDay } from '@/app/lib/format';
import type { Kind, RequestStatus } from '@/app/lib/types';
import { Avatar } from '@/app/components/Avatar';
import { KindTag } from '@/app/components/KindTag';
import { StatusTag } from '@/app/components/StatusTag';
import { DateRange, FilterBar, matchesQuery, useSearchQuery } from '@/app/components/filters';

export type RequestRow = {
    id: number;
    kind: Kind;
    status: RequestStatus;
    generation_id: number | null;
    started_at: string;
    duration_ms: number | null;
    user: string;
    avatar_url: string | null;
    mix: string | null;
    cat: string | null;
};

const RENDER_LIMIT = 500;
const STATUSES: RequestStatus[] = ['pending', 'running', 'succeeded', 'failed'];

export function RequestsTable({ requests }: { requests: RequestRow[] }) {
    const router = useRouter();
    const [query, setQuery] = useSearchQuery();
    const [status, setStatus] = useState('');
    const [kind, setKind] = useState('');
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');

    const filtered = useMemo(() => requests.filter((r) => {
        if (!matchesQuery(query, r.user, r.cat)) return false;
        if (status && r.status !== status) return false;
        if (kind && r.kind !== kind) return false;
        if (from || to) {
            const day = localDay(r.started_at);
            if (from && day < from) return false;
            if (to && day > to) return false;
        }
        return true;
    }), [requests, query, status, kind, from, to]);

    const isFiltered = !!(query || status || kind || from || to);

    return (
        <>
            <FilterBar
                query={query} onQuery={setQuery} placeholder="Search user or cat name"
                shown={filtered.length} total={requests.length}
                onClear={isFiltered ? () => { setQuery(''); setStatus(''); setKind(''); setFrom(''); setTo(''); } : undefined}
            >
                <select className="select" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
                    <option value="">All statuses</option>
                    {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <select className="select" value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Kind">
                    <option value="">All kinds</option>
                    <option value="generated">AI-made</option>
                    <option value="spotted">Spotted</option>
                </select>
                <DateRange from={from} to={to} onFrom={setFrom} onTo={setTo} />
            </FilterBar>

            <div className="table-wrap">
                <table className="data">
                    <thead>
                        <tr>
                            <th>Started</th>
                            <th>User</th>
                            <th>Kind</th>
                            <th>Mix</th>
                            <th>Status</th>
                            <th className="num">Duration</th>
                            <th>Cat</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.slice(0, RENDER_LIMIT).map((r) => (
                            <tr key={r.id} className="clickable" onClick={() => router.push(`/requests/${r.id}`)}>
                                <td className="nowrap">
                                    <Link href={`/requests/${r.id}`} onClick={(e) => e.stopPropagation()}>{fmtDateTime(r.started_at)}</Link>
                                </td>
                                <td>
                                    <div className="cell-user">
                                        <Avatar url={r.avatar_url} name={r.user} />
                                        <span>{r.user}</span>
                                    </div>
                                </td>
                                <td><KindTag kind={r.kind} /></td>
                                <td>{r.mix ?? <span className="muted">—</span>}</td>
                                <td><StatusTag status={r.status} /></td>
                                <td className="num nowrap">{r.duration_ms === null ? '—' : `${r.duration_ms.toLocaleString('en-US')} ms`}</td>
                                <td>
                                    {r.generation_id
                                        ? <Link href={`/cats/${r.generation_id}`} onClick={(e) => e.stopPropagation()}>{r.cat ?? `Cat #${r.generation_id}`}</Link>
                                        : <span className="muted">—</span>}
                                </td>
                            </tr>
                        ))}
                        {filtered.length === 0 && <tr><td colSpan={7} className="muted">No requests match.</td></tr>}
                        {filtered.length > RENDER_LIMIT && (
                            <tr><td colSpan={7} className="muted small">Showing the newest {RENDER_LIMIT} of {filtered.length}. Narrow the filters to see more.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </>
    );
}
