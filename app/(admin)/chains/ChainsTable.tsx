'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { fmtDate } from '@/app/lib/format';
import type { PromptChain } from '@/app/lib/types';
import { ActiveToggle } from '@/app/components/ActiveToggle';
import { FilterBar, matchesQuery, useSearchQuery } from '@/app/components/filters';
import { setChainActive } from './actions';

export type ChainRow = PromptChain & { steps: number };

export function ChainsTable({ chains }: { chains: ChainRow[] }) {
    const [query, setQuery] = useSearchQuery();
    const rows = useMemo(() => chains.filter((c) => matchesQuery(query, c.name)), [chains, query]);

    return (
        <>
            <FilterBar query={query} onQuery={setQuery} placeholder="Search chain name" shown={rows.length} total={chains.length} />
            <div className="table-wrap">
                <table className="data">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Slug</th>
                            <th>Description</th>
                            <th className="num">Steps</th>
                            <th>Created</th>
                            <th>Active</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((c) => (
                            <tr key={c.id} className={c.is_active ? undefined : 'inactive'}>
                                <td><Link href={`/chains/${c.id}`}><b>{c.name}</b></Link></td>
                                <td className="mono">{c.slug}</td>
                                <td><div className="truncate" title={c.description ?? ''}>{c.description ?? '—'}</div></td>
                                <td className="num">{c.steps}</td>
                                <td className="nowrap">{fmtDate(c.created_at)}</td>
                                <td><ActiveToggle checked={c.is_active} action={setChainActive.bind(null, c.id)} /></td>
                            </tr>
                        ))}
                        {rows.length === 0 && <tr><td colSpan={6} className="muted">{chains.length === 0 ? 'No chains yet.' : 'No chains match.'}</td></tr>}
                    </tbody>
                </table>
            </div>
        </>
    );
}
