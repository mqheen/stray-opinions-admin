'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { fmtDateTime, localDay } from '@/app/lib/format';
import { VoteMark } from '@/app/components/KindTag';
import { DateRange, FilterBar, matchesQuery, useSearchQuery } from '@/app/components/filters';

export type VoteRow = { id: number; value: number; created_at: string; generation_id: number; voter: string; cat: string };

const RENDER_LIMIT = 500;

export function VotesTable({ votes }: { votes: VoteRow[] }) {
    const [query, setQuery] = useSearchQuery();
    const [value, setValue] = useState<'' | 'up' | 'down'>('');
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');

    const filtered = useMemo(() => votes.filter((v) => {
        if (!matchesQuery(query, v.cat, v.voter)) return false;
        if (value === 'up' && v.value <= 0) return false;
        if (value === 'down' && v.value > 0) return false;
        if (from || to) {
            const day = localDay(v.created_at);
            if (from && day < from) return false;
            if (to && day > to) return false;
        }
        return true;
    }), [votes, query, value, from, to]);

    const up = filtered.filter((v) => v.value > 0).length;
    const down = filtered.length - up;
    const net = up - down;
    const isFiltered = !!(query || value || from || to);

    return (
        <>
            <div className="summary">
                <span>Total<b>{filtered.length.toLocaleString('en-US')}</b></span>
                <span>▲ Up<b>{up.toLocaleString('en-US')}</b></span>
                <span>▼ Down<b>{down.toLocaleString('en-US')}</b></span>
                <span>Net<b>{net > 0 ? '+' : ''}{net.toLocaleString('en-US')}</b></span>
            </div>

            <FilterBar
                query={query} onQuery={setQuery} placeholder="Search cat or voter"
                shown={filtered.length} total={votes.length}
                onClear={isFiltered ? () => { setQuery(''); setValue(''); setFrom(''); setTo(''); } : undefined}
            >
                <select className="select" value={value} onChange={(e) => setValue(e.target.value as '' | 'up' | 'down')} aria-label="Value">
                    <option value="">All votes</option>
                    <option value="up">▲ Upvotes</option>
                    <option value="down">▼ Downvotes</option>
                </select>
                <DateRange from={from} to={to} onFrom={setFrom} onTo={setTo} />
            </FilterBar>

            <div className="table-wrap">
                <table className="data">
                    <thead>
                        <tr>
                            <th>When</th>
                            <th>Voter</th>
                            <th>Cat</th>
                            <th>Vote</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.slice(0, RENDER_LIMIT).map((v) => (
                            <tr key={v.id}>
                                <td className="nowrap">{fmtDateTime(v.created_at)}</td>
                                <td>{v.voter}</td>
                                <td><Link href={`/cats/${v.generation_id}`}>{v.cat}</Link></td>
                                <td><VoteMark value={v.value} /></td>
                            </tr>
                        ))}
                        {filtered.length === 0 && <tr><td colSpan={4} className="muted">No votes match.</td></tr>}
                    </tbody>
                </table>
            </div>
            {filtered.length > RENDER_LIMIT && (
                <p className="small muted">Showing the latest {RENDER_LIMIT} of {filtered.length.toLocaleString('en-US')}. Narrow the date range to see older votes.</p>
            )}
        </>
    );
}
