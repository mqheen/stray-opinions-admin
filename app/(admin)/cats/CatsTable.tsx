'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { fmtDate } from '@/app/lib/format';
import type { Generation } from '@/app/lib/types';
import { Thumb } from '@/app/components/Thumb';
import { KindTag } from '@/app/components/KindTag';
import { Tag } from '@/app/components/StatusTag';
import { SegToggle, FilterBar, matchesQuery, useSearchQuery } from '@/app/components/filters';
import { ConfirmDelete } from '@/app/components/ConfirmDelete';
import { PublishButton } from './PublishButton';
import { deleteCatFromList } from './actions';

export type CatRow = Pick<Generation, 'id' | 'image_url' | 'kind' | 'neighborhood' | 'cat_name' | 'is_published' | 'created_at'> & {
    poster: string;
    score: number;
};

type StatusFilter = 'all' | 'live' | 'drafts';

export function CatsTable({ cats }: { cats: CatRow[] }) {
    const router = useRouter();
    const [query, setQuery] = useSearchQuery();
    const [kind, setKind] = useState('');
    const [hood, setHood] = useState('');
    const [status, setStatus] = useState<StatusFilter>('all');
    const [sort, setSort] = useState<'newest' | 'score'>('newest');

    const neighborhoods = useMemo(
        () => [...new Set(cats.map((c) => c.neighborhood).filter((n): n is string => !!n))].sort(),
        [cats]
    );

    const rows = useMemo(() => {
        return cats
            .filter((c) => (status === 'all' || (status === 'live') === c.is_published)
                && (!kind || c.kind === kind)
                && (!hood || c.neighborhood === hood)
                && matchesQuery(query, c.cat_name))
            .sort(sort === 'score'
                ? (a, b) => b.score - a.score || b.created_at.localeCompare(a.created_at)
                : (a, b) => b.created_at.localeCompare(a.created_at));
    }, [cats, query, status, kind, hood, sort]);

    const isFiltered = !!(query || status !== 'all' || kind || hood);

    return (
        <>
            <FilterBar
                query={query} onQuery={setQuery} placeholder="Search by name"
                shown={rows.length} total={cats.length}
                onClear={isFiltered ? () => { setQuery(''); setStatus('all'); setKind(''); setHood(''); } : undefined}
            >
                <SegToggle
                    label="Status" value={status} onChange={setStatus}
                    options={[{ value: 'all', label: 'All' }, { value: 'live', label: 'Live' }, { value: 'drafts', label: 'Drafts' }]}
                />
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
            </FilterBar>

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
                                <td>
                                    <div className="row-actions">
                                        <PublishButton id={c.id} isPublished={c.is_published} />
                                        <Link className="btn btn-sm" href={`/cats/${c.id}`} onClick={(e) => e.stopPropagation()}>Edit</Link>
                                        <ConfirmDelete title={`Delete “${c.cat_name ?? 'this cat'}”?`} action={deleteCatFromList.bind(null, c.id)}>
                                            <p>This permanently removes the cat and all of its votes. It can&apos;t be undone.</p>
                                        </ConfirmDelete>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {rows.length === 0 && <tr><td colSpan={9} className="muted">No cats match.</td></tr>}
                    </tbody>
                </table>
            </div>
        </>
    );
}
