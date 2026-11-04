'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { fmtDateTime } from '@/app/lib/format';
import type { PromptChainMix } from '@/app/lib/types';
import { ActiveToggle } from '@/app/components/ActiveToggle';
import { FilterBar, matchesQuery, useSearchQuery } from '@/app/components/filters';
import { setMixActive } from './actions';

export type MixRow = PromptChainMix & { enabled: number; total: number };

export function MixesTable({ mixes }: { mixes: MixRow[] }) {
    const [query, setQuery] = useSearchQuery();
    const [active, setActive] = useState<'' | 'active' | 'inactive'>('');
    const rows = useMemo(
        () => mixes.filter((m) => (!active || m.is_active === (active === 'active')) && matchesQuery(query, m.name)),
        [mixes, query, active]
    );

    return (
        <>
            <FilterBar
                query={query} onQuery={setQuery} placeholder="Search mix name"
                shown={rows.length} total={mixes.length}
                onClear={active ? () => { setQuery(''); setActive(''); } : undefined}
            >
                <select className="select" value={active} onChange={(e) => setActive(e.target.value as '' | 'active' | 'inactive')} aria-label="Active">
                    <option value="">Active + inactive</option>
                    <option value="active">Active only</option>
                    <option value="inactive">Inactive only</option>
                </select>
            </FilterBar>
            <div className="table-wrap">
                <table className="data">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Slug</th>
                            <th>Description</th>
                            <th className="num">Chains</th>
                            <th>Updated</th>
                            <th>Active</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((m) => (
                            <tr key={m.id} className={m.is_active ? undefined : 'inactive'}>
                                <td><Link href={`/mixes/${m.id}`}><b>{m.name}</b></Link></td>
                                <td className="mono">{m.slug}</td>
                                <td><div className="truncate" title={m.description ?? ''}>{m.description ?? '—'}</div></td>
                                <td className="num">{m.total ? `${m.enabled} / ${m.total}` : 0}</td>
                                <td className="nowrap">{fmtDateTime(m.updated_at)}</td>
                                <td><ActiveToggle checked={m.is_active} action={setMixActive.bind(null, m.id)} /></td>
                            </tr>
                        ))}
                        {rows.length === 0 && <tr><td colSpan={6} className="muted">{mixes.length === 0 ? 'No mixes yet.' : 'No mixes match.'}</td></tr>}
                    </tbody>
                </table>
            </div>
        </>
    );
}
