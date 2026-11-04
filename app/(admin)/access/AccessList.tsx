'use client';

import { useMemo, useRef } from 'react';
import { fmtDate } from '@/app/lib/format';
import type { AccessEntry, FormState } from '@/app/lib/types';
import { ActiveToggle } from '@/app/components/ActiveToggle';
import { ConfirmDelete } from '@/app/components/ConfirmDelete';
import { useSubmit } from '@/app/components/useSubmit';
import { FilterBar, matchesQuery, useSearchQuery } from '@/app/components/filters';

type ListConfig = {
    title: string;
    placeholder: string;
    inputType: 'text' | 'email';
    entries: AccessEntry[];
    addAction: (formData: FormData) => Promise<FormState>;
    deleteAction: (id: number) => Promise<FormState>;
    activeAction: (id: number, isActive: boolean) => Promise<FormState>;
};

// One search box over both lists (domains and emails).
export function AccessManager({ lists }: { lists: ListConfig[] }) {
    const [query, setQuery] = useSearchQuery();
    const filtered = useMemo(
        () => lists.map((l) => l.entries.filter((e) => matchesQuery(query, e.value, e.note))),
        [lists, query]
    );
    const shown = filtered.reduce((n, f) => n + f.length, 0);
    const total = lists.reduce((n, l) => n + l.entries.length, 0);

    return (
        <>
            <FilterBar query={query} onQuery={setQuery} placeholder="Search email or domain" shown={shown} total={total} />
            {lists.map((l, i) => (
                <AccessList key={l.title} {...l} entries={filtered[i]} filtering={!!query.trim()} />
            ))}
        </>
    );
}

function AccessList({ title, placeholder, inputType, entries, filtering, addAction, deleteAction, activeAction }: ListConfig & { filtering: boolean }) {
    const formRef = useRef<HTMLFormElement>(null);
    const { state, pending, onSubmit } = useSubmit(addAction, () => formRef.current?.reset());

    return (
        <section style={{ marginBottom: 22 }}>
            <div className="section-head"><h2>{title}</h2></div>

            <form ref={formRef} className="add-row" onSubmit={onSubmit}>
                <input className="input" name="value" type={inputType} required placeholder={placeholder} aria-label={title} />
                <input className="input" name="note" placeholder="Note (optional)" aria-label="Note" />
                <button className="btn btn-primary" type="submit" disabled={pending}>{pending ? 'Adding…' : 'Add'}</button>
                {state.error && <span className="error">{state.error}</span>}
            </form>

            <div className="table-wrap">
                <table className="data">
                    <thead>
                        <tr>
                            <th>{inputType === 'email' ? 'Email' : 'Domain'}</th>
                            <th>Note</th>
                            <th>Added</th>
                            <th>Active</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {entries.map((e) => (
                            <tr key={e.id} className={e.is_active ? undefined : 'inactive'}>
                                <td className="mono"><b>{e.value}</b></td>
                                <td>{e.note ?? <span className="muted">—</span>}</td>
                                <td className="nowrap">{fmtDate(e.created_at)}</td>
                                <td><ActiveToggle checked={e.is_active} action={activeAction.bind(null, e.id)} /></td>
                                <td>
                                    <div className="row-actions">
                                        <ConfirmDelete title={`Remove ${e.value}?`} confirmLabel="Remove" action={deleteAction.bind(null, e.id)}>
                                            <p>New signups will no longer be allowed through this entry. Existing users are not affected.</p>
                                        </ConfirmDelete>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {entries.length === 0 && <tr><td colSpan={5} className="muted">{filtering ? 'No matches.' : 'None yet.'}</td></tr>}
                    </tbody>
                </table>
            </div>
        </section>
    );
}
