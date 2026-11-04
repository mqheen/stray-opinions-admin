'use client';

import { useMemo, useState } from 'react';
import { NEIGHBORHOODS } from '@/app/lib/nyc';
import { EXAMPLE_KINDS, type ExampleKind, type GenerationExample } from '@/app/lib/types';
import { ActiveToggle } from '@/app/components/ActiveToggle';
import { ConfirmDelete } from '@/app/components/ConfirmDelete';
import { Tag } from '@/app/components/StatusTag';
import { useSubmit } from '@/app/components/useSubmit';
import { FilterBar, matchesQuery, useSearchQuery } from '@/app/components/filters';
import { createExample, deleteExample, setExampleActive, updateExample } from './actions';

// The stored kind value stays 'tip'; only the label says roast.
const kindLabel = (k: ExampleKind) => (k === 'tip' ? 'roast' : k);

const KIND_TONE: Record<ExampleKind, 'sky' | 'butter' | 'mint' | 'red'> = {
    bio: 'sky', tip: 'butter', image_prompt: 'mint', caption: 'red',
};

type Editing = GenerationExample | 'new' | null;

export function ExamplesManager({ examples }: { examples: GenerationExample[] }) {
    const [kind, setKind] = useState('');
    const [hood, setHood] = useState('');
    const [query, setQuery] = useSearchQuery();
    const [editing, setEditing] = useState<Editing>(null);

    const neighborhoods = useMemo(
        () => [...new Set(examples.map((e) => e.neighborhood).filter((n): n is string => !!n))].sort(),
        [examples]
    );
    const rows = useMemo(() => examples.filter((e) =>
        (!kind || e.kind === kind)
        && (!hood || (hood === '__any' ? !e.neighborhood : e.neighborhood === hood))
        && matchesQuery(query, e.output)), [examples, kind, hood, query]);

    return (
        <>
            <FilterBar
                query={query} onQuery={setQuery} placeholder="Search output text"
                shown={rows.length} total={examples.length}
                onClear={kind || hood ? () => { setQuery(''); setKind(''); setHood(''); } : undefined}
                actions={editing === null && <button className="btn btn-primary btn-sm" onClick={() => setEditing('new')}>New example</button>}
            >
                <select className="select" value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Kind">
                    <option value="">All kinds</option>
                    {EXAMPLE_KINDS.map((k) => <option key={k} value={k}>{kindLabel(k)}</option>)}
                </select>
                <select className="select" value={hood} onChange={(e) => setHood(e.target.value)} aria-label="Neighborhood">
                    <option value="">All neighborhoods</option>
                    <option value="__any">Any (no neighborhood)</option>
                    {neighborhoods.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
            </FilterBar>

            {editing !== null && (
                <ExampleForm
                    key={editing === 'new' ? 'new' : editing.id}
                    example={editing === 'new' ? null : editing}
                    defaultKind={(kind || 'bio') as ExampleKind}
                    onDone={() => setEditing(null)}
                />
            )}

            <div className="table-wrap">
                <table className="data">
                    <thead>
                        <tr>
                            <th>Kind</th>
                            <th>Neighborhood</th>
                            <th>Input</th>
                            <th>Output</th>
                            <th>Active</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((e) => (
                            <tr key={e.id} className={editing !== 'new' && editing?.id === e.id ? 'editing' : e.is_active ? undefined : 'inactive'}>
                                <td><Tag tone={KIND_TONE[e.kind]}>{kindLabel(e.kind)}</Tag></td>
                                <td className="nowrap">{e.neighborhood ?? <span className="muted">any</span>}</td>
                                <td><div className="truncate" style={{ maxWidth: 240 }} title={e.input ?? ''}>{e.input ?? '—'}</div></td>
                                <td><div className="truncate" title={e.output}>{e.output}</div></td>
                                <td><ActiveToggle checked={e.is_active} action={setExampleActive.bind(null, e.id)} /></td>
                                <td>
                                    <div className="row-actions">
                                        <button className="btn btn-sm" onClick={() => setEditing(e)}>Edit</button>
                                        <ConfirmDelete title={`Delete this ${kindLabel(e.kind)} example?`} action={deleteExample.bind(null, e.id)} />
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {rows.length === 0 && <tr><td colSpan={6} className="muted">No examples match.</td></tr>}
                    </tbody>
                </table>
            </div>
        </>
    );
}

function ExampleForm({ example, defaultKind, onDone }: { example: GenerationExample | null; defaultKind: ExampleKind; onDone: () => void }) {
    const { state, pending, onSubmit } = useSubmit(example ? updateExample.bind(null, example.id) : createExample, onDone);

    return (
        <form className="card form inline-form" onSubmit={onSubmit}>
            <h3>{example ? 'Edit example' : 'New example'}</h3>
            <div className="form-row" style={{ gridTemplateColumns: '1fr 1fr 2fr' }}>
                <label className="field">
                    <span>Kind *</span>
                    <select className="select" name="kind" required defaultValue={example?.kind ?? defaultKind}>
                        {EXAMPLE_KINDS.map((k) => <option key={k} value={k}>{kindLabel(k)}</option>)}
                    </select>
                </label>
                <label className="field">
                    <span>Neighborhood</span>
                    <input className="input" name="neighborhood" list="example-hoods" placeholder="Any" defaultValue={example?.neighborhood ?? ''} />
                    <datalist id="example-hoods">
                        {NEIGHBORHOODS.map((n) => <option key={n} value={n} />)}
                    </datalist>
                </label>
                <label className="field">
                    <span>Notes</span>
                    <input className="input" name="notes" defaultValue={example?.notes ?? ''} />
                </label>
            </div>
            <label className="field">
                <span>Input</span>
                <textarea className="textarea" name="input" rows={3} defaultValue={example?.input ?? ''} />
            </label>
            <label className="field">
                <span>Output *</span>
                <textarea className="textarea" name="output" rows={4} required defaultValue={example?.output ?? ''} />
            </label>
            <div className="form-actions">
                <label className="check"><input type="checkbox" name="is_active" defaultChecked={example?.is_active ?? true} /> Active</label>
                <button className="btn btn-primary" type="submit" disabled={pending}>
                    {pending ? 'Saving…' : example ? 'Save changes' : 'Create example'}
                </button>
                <button className="btn" type="button" onClick={onDone}>Cancel</button>
                {state.error && <span className="error">{state.error}</span>}
            </div>
        </form>
    );
}
