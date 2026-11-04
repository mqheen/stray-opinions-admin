'use client';

import { Fragment, useMemo, useState } from 'react';
import type { Term } from '@/app/lib/types';
import { ActiveToggle } from '@/app/components/ActiveToggle';
import { ConfirmDelete } from '@/app/components/ConfirmDelete';
import { useSubmit } from '@/app/components/useSubmit';
import { FilterBar, matchesQuery, useSearchQuery } from '@/app/components/filters';
import { createTerm, deleteTerm, setTermActive, updateTerm } from './actions';

type Editing = Term | 'new' | null;

export function TermsManager({ terms }: { terms: Term[] }) {
    const [category, setCategory] = useState('');
    const [query, setQuery] = useSearchQuery();
    const [active, setActive] = useState<'' | 'active' | 'inactive'>('');
    const [editing, setEditing] = useState<Editing>(null);

    const categories = useMemo(() => {
        const counts = new Map<string, number>();
        for (const t of terms) counts.set(t.category, (counts.get(t.category) ?? 0) + 1);
        return [...counts].sort(([a], [b]) => a.localeCompare(b));
    }, [terms]);

    const groups = useMemo(() => {
        const byCat = new Map<string, Term[]>();
        for (const t of terms) {
            if (category && t.category !== category) continue;
            if (active && t.is_active !== (active === 'active')) continue;
            if (!matchesQuery(query, t.term, t.description)) continue;
            byCat.set(t.category, [...(byCat.get(t.category) ?? []), t]);
        }
        return [...byCat].sort(([a], [b]) => a.localeCompare(b));
    }, [terms, category, active, query]);
    const shown = groups.reduce((n, [, rows]) => n + rows.length, 0);

    return (
        <>
            <div className="chips">
                <button className={`chip${category === '' ? ' active' : ''}`} onClick={() => setCategory('')}>
                    All<span className="muted">{terms.length}</span>
                </button>
                {categories.map(([c, n]) => (
                    <button key={c} className={`chip${category === c ? ' active' : ''}`} onClick={() => setCategory(c)}>
                        {c}<span className="muted">{n}</span>
                    </button>
                ))}
            </div>

            <FilterBar
                query={query} onQuery={setQuery} placeholder="Search term or description"
                shown={shown} total={terms.length}
                onClear={category || active ? () => { setQuery(''); setCategory(''); setActive(''); } : undefined}
                actions={editing === null && <button className="btn btn-primary btn-sm" onClick={() => setEditing('new')}>New term</button>}
            >
                <select className="select" value={active} onChange={(e) => setActive(e.target.value as '' | 'active' | 'inactive')} aria-label="Active">
                    <option value="">Active + inactive</option>
                    <option value="active">Active only</option>
                    <option value="inactive">Inactive only</option>
                </select>
            </FilterBar>

            {editing !== null && (
                <TermForm
                    key={editing === 'new' ? 'new' : editing.id}
                    term={editing === 'new' ? null : editing}
                    defaultCategory={category}
                    categories={categories.map(([c]) => c)}
                    onDone={() => setEditing(null)}
                />
            )}

            <div className="table-wrap">
                <table className="data">
                    <thead>
                        <tr>
                            <th>Term</th>
                            <th>Description</th>
                            <th className="num">Weight</th>
                            <th>Active</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {groups.map(([cat, rows]) => (
                            <Fragment key={cat}>
                                <tr className="group-row"><td colSpan={5}>{cat} <span className="muted">· {rows.length}</span></td></tr>
                                {rows.map((t) => (
                                    <tr key={t.id} className={editing !== 'new' && editing?.id === t.id ? 'editing' : t.is_active ? undefined : 'inactive'}>
                                        <td><b>{t.term}</b></td>
                                        <td><div className="truncate" title={t.description ?? ''}>{t.description ?? '—'}</div></td>
                                        <td className="num">{t.weight}</td>
                                        <td><ActiveToggle checked={t.is_active} action={setTermActive.bind(null, t.id)} /></td>
                                        <td>
                                            <div className="row-actions">
                                                <button className="btn btn-sm" onClick={() => setEditing(t)}>Edit</button>
                                                <ConfirmDelete title={`Delete “${t.term}”?`} action={deleteTerm.bind(null, t.id)}>
                                                    <p>Removes it from the <b>{t.category}</b> list. This can&apos;t be undone.</p>
                                                </ConfirmDelete>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </Fragment>
                        ))}
                        {groups.length === 0 && <tr><td colSpan={5} className="muted">{terms.length === 0 ? 'No terms yet.' : 'No terms match.'}</td></tr>}
                    </tbody>
                </table>
            </div>
        </>
    );
}

function TermForm({ term, defaultCategory, categories, onDone }: {
    term: Term | null;
    defaultCategory: string;
    categories: string[];
    onDone: () => void;
}) {
    const { state, pending, onSubmit } = useSubmit(term ? updateTerm.bind(null, term.id) : createTerm, onDone);

    return (
        <form className="card form inline-form" onSubmit={onSubmit}>
            <h3>{term ? `Edit “${term.term}”` : 'New term'}</h3>
            <div className="form-row" style={{ gridTemplateColumns: '1fr 1fr 2fr 90px' }}>
                <label className="field">
                    <span>Category *</span>
                    <input className="input" name="category" list="term-categories" required autoFocus={!term}
                        defaultValue={term?.category ?? defaultCategory} />
                    <datalist id="term-categories">
                        {categories.map((c) => <option key={c} value={c} />)}
                    </datalist>
                </label>
                <label className="field">
                    <span>Term *</span>
                    <input className="input" name="term" required defaultValue={term?.term ?? ''} />
                </label>
                <label className="field">
                    <span>Description</span>
                    <input className="input" name="description" defaultValue={term?.description ?? ''} />
                </label>
                <label className="field">
                    <span>Weight</span>
                    <input className="input" name="weight" type="number" min={0} step={1} defaultValue={term?.weight ?? 1} />
                </label>
            </div>
            <div className="form-actions">
                <label className="check"><input type="checkbox" name="is_active" defaultChecked={term?.is_active ?? true} /> Active</label>
                <button className="btn btn-primary" type="submit" disabled={pending}>
                    {pending ? 'Saving…' : term ? 'Save changes' : 'Create term'}
                </button>
                <button className="btn" type="button" onClick={onDone}>Cancel</button>
                {state.error && <span className="error">{state.error}</span>}
            </div>
        </form>
    );
}
