'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { fmtDate } from '@/app/lib/format';
import type { Generation } from '@/app/lib/types';
import { Thumb } from '@/app/components/Thumb';
import { KindTag } from '@/app/components/KindTag';
import { Tag } from '@/app/components/StatusTag';
import { PublishButton } from './PublishButton';

export type CatRow = Pick<Generation, 'id' | 'image_url' | 'kind' | 'neighborhood' | 'cat_name' | 'is_published' | 'created_at'> & {
    poster: string;
    score: number;
};

type StatusFilter = 'all' | 'live' | 'drafts';

export function CatsTable({ cats }: { cats: CatRow[] }) {
    const router = useRouter();
    const [query, setQuery] = useState('');
    const [kind, setKind] = useState('');
    const [hood, setHood] = useState('');
    const [status, setStatus] = useState<StatusFilter>('all');
    const [sort, setSort] = useState<'newest' | 'score'>('newest');

    const neighborhoods = useMemo(
        () => [...new Set(cats.map((c) => c.neighborhood).filter((n): n is string => !!n))].sort(),
        [cats]
    );

    const rows = useMemo(() => {
        const q = query.trim().toLowerCase();
        return cats
            .filter((c) => (status === 'all' || (status === 'live') === c.is_published)
                && (!kind || c.kind === kind)
                && (!hood || c.neighborhood === hood)
                && (!q || (c.cat_name ?? '').toLowerCase().includes(q)))
            .sort(sort === 'score'
                ? (a, b) => b.score - a.score || b.created_at.localeCompare(a.created_at)
                : (a, b) => b.created_at.localeCompare(a.created_at));
    }, [cats, query, status, kind, hood, sort]);

    const liveCount = cats.filter((c) => c.is_published).length;
    const statusChips: { key: StatusFilter; label: string; count: number }[] = [
        { key: 'all', label: 'All', count: cats.length },
        { key: 'live', label: 'Live', count: liveCount },
        { key: 'drafts', label: 'Drafts', count: cats.length - liveCount },
    ];

    return (
        <>
            <div className="chips" role="group" aria-label="Status">
                {statusChips.map((c) => (
                    <button
                        key={c.key} type="button"
                        className={`chip${status === c.key ? ' active' : ''}`}
                        aria-pressed={status === c.key}
                        onClick={() => setStatus(c.key)}
                    >
                        {c.label}<span className="muted">{c.count}</span>
                    </button>
                ))}
            </div>
            <div className="filters">
                <input className="input search" type="search" placeholder="Search by name" value={query} onChange={(e) => setQuery(e.target.value)} />
                <select className="select" value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Kind">
                    <option value="">All kinds</option>
                    <option value="generated">AI-made</option>
                    <option value="spotted">Spotted</option>
                </select>
                <select className="select" value={hood} onChange={(e) => setHood(e.target.value)} aria-label="Neighborhood">
                    <option value="">All neighborhoods</option>
                    {neighborhoods.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
                <select className="select" value={sort} onChange={(e) => setSort(e.target.value as 'newest' | 'score')} aria-label="Sort">
                    <option value="newest">Newest first</option>
                    <option value="score">Highest score</option>
                </select>
                <span className="muted small">{rows.length} of {cats.length}</span>
            </div>

            <div className="table-wrap">
                <table className="data">
                    <thead>
                        <tr>
                            <th style={{ width: 52 }}></th>
                            <th>Name</th>
                            <th>Status</th>
                            <th>Kind</th>
                            <th>Neighborhood</th>
                            <th>Posted by</th>
                            <th className="num">Score</th>
                            <th>Created</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((c) => (
                            <tr key={c.id} className="clickable" onClick={() => router.push(`/cats/${c.id}`)}>
                                <td><Thumb url={c.image_url} /></td>
                                <td><Link href={`/cats/${c.id}`} onClick={(e) => e.stopPropagation()}><b>{c.cat_name ?? 'Unnamed'}</b></Link></td>
                                <td>{c.is_published ? <Tag tone="mint">Live</Tag> : <Tag tone="butter">Draft</Tag>}</td>
                                <td><KindTag kind={c.kind} /></td>
                                <td>{c.neighborhood ?? '—'}</td>
                                <td>{c.poster}</td>
                                <td className="num"><b>{c.score > 0 ? '+' : ''}{c.score}</b></td>
                                <td className="nowrap">{fmtDate(c.created_at)}</td>
                                <td className="nowrap"><PublishButton id={c.id} isPublished={c.is_published} /></td>
                            </tr>
                        ))}
                        {rows.length === 0 && <tr><td colSpan={9} className="muted">No cats match.</td></tr>}
                    </tbody>
                </table>
            </div>
        </>
    );
}
