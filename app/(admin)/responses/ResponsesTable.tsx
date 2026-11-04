'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { fmtDateTime, fmtTokens, localDay } from '@/app/lib/format';
import { DateRange, FilterBar, matchesQuery, useSearchQuery } from '@/app/components/filters';

export type ResponseRow = {
    id: number;
    request_id: number;
    model_id: number | null;
    model: string | null;
    step: string | null;
    /** First 2,000 characters of the response; the table shows a shorter preview of it. */
    response_text: string | null;
    prompt_tokens: number | null;
    completion_tokens: number | null;
    latency_ms: number | null;
    error: string | null;
    created_at: string;
};

const RENDER_LIMIT = 500;
const PREVIEW_CHARS = 200;

export function ResponsesTable({ responses }: { responses: ResponseRow[] }) {
    const [query, setQuery] = useSearchQuery();
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');
    const [model, setModel] = useState('');
    const [errorsOnly, setErrorsOnly] = useState(false);

    const models = useMemo(() => {
        const byId = new Map<number, string>();
        for (const r of responses) if (r.model_id !== null) byId.set(r.model_id, r.model ?? `Model #${r.model_id}`);
        return [...byId].sort(([, a], [, b]) => a.localeCompare(b));
    }, [responses]);

    const filtered = useMemo(() => responses.filter((r) => {
        if (model && String(r.model_id) !== model) return false;
        if (errorsOnly && !r.error) return false;
        if (!matchesQuery(query, r.response_text)) return false;
        if (from || to) {
            const day = localDay(r.created_at);
            if (from && day < from) return false;
            if (to && day > to) return false;
        }
        return true;
    }), [responses, model, errorsOnly, query, from, to]);
    const isFiltered = !!(query || model || errorsOnly || from || to);
    const errorCount = useMemo(() => responses.filter((r) => r.error).length, [responses]);

    return (
        <>
            <FilterBar
                query={query} onQuery={setQuery} placeholder="Search response text"
                shown={filtered.length} total={responses.length}
                onClear={isFiltered ? () => { setQuery(''); setModel(''); setErrorsOnly(false); setFrom(''); setTo(''); } : undefined}
            >
                <select className="select" value={model} onChange={(e) => setModel(e.target.value)} aria-label="Model">
                    <option value="">All models</option>
                    {models.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                </select>
                <label className="check">
                    <input type="checkbox" checked={errorsOnly} onChange={(e) => setErrorsOnly(e.target.checked)} />
                    Errors only <span className="muted">({errorCount})</span>
                </label>
                <DateRange from={from} to={to} onFrom={setFrom} onTo={setTo} />
            </FilterBar>

            <div className="table-wrap">
                <table className="data">
                    <thead>
                        <tr>
                            <th>Created</th>
                            <th>Request</th>
                            <th>Step</th>
                            <th>Model</th>
                            <th className="num">Latency</th>
                            <th>Tokens</th>
                            <th>Response</th>
                            <th>Error</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.slice(0, RENDER_LIMIT).map((r) => (
                            <tr key={r.id}>
                                <td className="nowrap">{fmtDateTime(r.created_at)}</td>
                                <td><Link href={`/requests/${r.request_id}`}>#{r.request_id}</Link></td>
                                <td>{r.step ?? <span className="muted">—</span>}</td>
                                <td className="nowrap">{r.model ?? <span className="muted">—</span>}</td>
                                <td className="num nowrap">{r.latency_ms === null ? '—' : `${r.latency_ms.toLocaleString('en-US')} ms`}</td>
                                <td className="nowrap small">{fmtTokens(r)}</td>
                                <td><div className="truncate mono" title={r.response_text?.slice(0, PREVIEW_CHARS) ?? ''}>{r.response_text ? r.response_text.slice(0, PREVIEW_CHARS) : '—'}</div></td>
                                <td>{r.error ? <span className="tag tag-red" title={r.error}>error</span> : null}</td>
                            </tr>
                        ))}
                        {filtered.length === 0 && <tr><td colSpan={8} className="muted">No responses match.</td></tr>}
                        {filtered.length > RENDER_LIMIT && (
                            <tr><td colSpan={8} className="muted small">Showing the newest {RENDER_LIMIT} of {filtered.length}. Narrow the filters to see more.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </>
    );
}
