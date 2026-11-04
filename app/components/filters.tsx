'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';

/*
 * Shared controls for the list pages: one search box (kept in the URL as ?q= so it
 * survives a refresh), optional filters, a date range and an "x of y" count.
 * Filtering itself is client-side on the rows the page already loaded.
 */

// Search text mirrored into ?q=. Uses history.replaceState (which Next syncs with
// useSearchParams) so typing never triggers a server round-trip.
export function useSearchQuery(key = 'q'): [string, (next: string) => void] {
    const initial = useSearchParams().get(key) ?? '';
    const [value, setValue] = useState(initial);

    const set = useCallback((next: string) => {
        setValue(next);
        const params = new URLSearchParams(window.location.search);
        if (next) params.set(key, next);
        else params.delete(key);
        const qs = params.toString();
        window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);
    }, [key]);

    return [value, set];
}

// Case-insensitive "does the query appear in any of these fields". An empty query matches everything.
export function matchesQuery(query: string, ...fields: (string | number | null | undefined)[]) {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return fields.some((f) => f != null && String(f).toLowerCase().includes(q));
}

export function FilterBar({ query, onQuery, placeholder, shown, total, onClear, children, actions }: {
    query: string;
    onQuery: (next: string) => void;
    placeholder: string;
    shown: number;
    total: number;
    /** When given, a Clear button appears whenever anything is filtered. */
    onClear?: () => void;
    children?: ReactNode;
    /** Right-aligned extras (e.g. a "New …" button). */
    actions?: ReactNode;
}) {
    const filtered = shown !== total;
    return (
        <div className="filters">
            <input
                className="input search" type="search" placeholder={placeholder} aria-label={placeholder}
                value={query} onChange={(e) => onQuery(e.target.value)}
            />
            {children}
            {onClear && (filtered || query) && <button className="btn btn-sm" type="button" onClick={onClear}>Clear</button>}
            <span className="muted small">{shown.toLocaleString('en-US')} of {total.toLocaleString('en-US')}</span>
            {actions && <span className="filters-end">{actions}</span>}
        </div>
    );
}

export function DateRange({ from, to, onFrom, onTo }: {
    from: string; to: string; onFrom: (v: string) => void; onTo: (v: string) => void;
}) {
    return (
        <>
            <label className="small">From <input className="input" type="date" value={from} max={to || undefined} onChange={(e) => onFrom(e.target.value)} /></label>
            <label className="small">To <input className="input" type="date" value={to} min={from || undefined} onChange={(e) => onTo(e.target.value)} /></label>
        </>
    );
}

export function SegToggle<T extends string>({ value, options, onChange, label }: {
    value: T;
    options: { value: T; label: string }[];
    onChange: (next: T) => void;
    label: string;
}) {
    return (
        <div className="seg" role="group" aria-label={label}>
            {options.map((o) => (
                <button
                    key={o.value} type="button" className={value === o.value ? 'on' : undefined}
                    aria-pressed={value === o.value} onClick={() => onChange(o.value)}
                >
                    {o.label}
                </button>
            ))}
        </div>
    );
}
