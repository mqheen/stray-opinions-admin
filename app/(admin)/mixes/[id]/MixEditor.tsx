'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import type { FormState, PromptChain, PromptChainMix, PromptChainMixItem } from '@/app/lib/types';
import { ConfirmDelete } from '@/app/components/ConfirmDelete';
import { Tag } from '@/app/components/StatusTag';
import { addChainToMix, removeMixItem, saveMix } from '../actions';

type ChainOption = Pick<PromptChain, 'id' | 'name' | 'is_active'>;
type Draft = { id: number; chain_id: number; run_order: string; weight: string; is_enabled: boolean };

export function MixEditor({ mix, items, chains }: { mix: PromptChainMix; items: PromptChainMixItem[]; chains: ChainOption[] }) {
    const [name, setName] = useState(mix.name);
    const [description, setDescription] = useState(mix.description ?? '');
    const [drafts, setDrafts] = useState<Draft[]>(() => items.map((i) => ({
        id: i.id, chain_id: i.chain_id, run_order: String(i.run_order), weight: String(i.weight), is_enabled: i.is_enabled,
    })));
    const [state, setState] = useState<FormState>({ error: null });
    const [pending, startTransition] = useTransition();
    const [addId, setAddId] = useState('');

    const chainById = new Map(chains.map((c) => [c.id, c]));
    const savedById = new Map(items.map((i) => [i.id, i]));
    const available = chains.filter((c) => !items.some((i) => i.chain_id === c.id));
    const dirty = name !== mix.name || description !== (mix.description ?? '') || drafts.some((d) => {
        const i = savedById.get(d.id);
        return !i || d.run_order !== String(i.run_order) || d.weight !== String(i.weight) || d.is_enabled !== i.is_enabled;
    });

    const update = (id: number, patch: Partial<Draft>) =>
        setDrafts((ds) => ds.map((d) => (d.id === id ? { ...d, ...patch } : d)));

    const run = (fn: () => Promise<FormState>) => startTransition(async () => setState(await fn()));

    const save = () => run(() => saveMix(mix.id, {
        name,
        description,
        items: drafts.map((d) => ({ id: d.id, run_order: Number(d.run_order), weight: Number(d.weight), is_enabled: d.is_enabled })),
    }));

    return (
        <div className="stack">
            <div className="card form">
                <div className="form-row" style={{ gridTemplateColumns: '1fr 2fr' }}>
                    <label className="field">
                        <span>Name *</span>
                        <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
                    </label>
                    <label className="field">
                        <span>Description</span>
                        <input className="input" value={description} onChange={(e) => setDescription(e.target.value)} />
                    </label>
                </div>
            </div>

            <div>
                <div className="section-head">
                    <h2>Chains in this mix</h2>
                    <div className="add-row" style={{ margin: 0 }}>
                        <select className="select" value={addId} onChange={(e) => setAddId(e.target.value)} aria-label="Chain to add" disabled={!available.length}>
                            <option value="">{available.length ? 'Add chain to mix…' : 'Every chain is in this mix'}</option>
                            {available.map((c) => <option key={c.id} value={c.id}>{c.name}{c.is_active ? '' : ' (inactive)'}</option>)}
                        </select>
                        <button
                            className="btn" type="button" disabled={!addId || pending}
                            onClick={() => run(() => addChainToMix(mix.id, Number(addId)))}
                        >
                            Add
                        </button>
                    </div>
                </div>

                <div className="table-wrap">
                    <table className="data">
                        <thead>
                            <tr>
                                <th>Chain</th>
                                <th>Run order</th>
                                <th>Weight</th>
                                <th>Enabled</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {drafts.map((d) => {
                                const chain = chainById.get(d.chain_id);
                                return (
                                    <tr key={d.id} className={d.is_enabled ? undefined : 'inactive'}>
                                        <td>
                                            <Link href={`/chains/${d.chain_id}`}><b>{chain?.name ?? `Chain #${d.chain_id}`}</b></Link>
                                            {chain && !chain.is_active && <> <Tag tone="grey">chain inactive</Tag></>}
                                        </td>
                                        <td>
                                            <input className="input" type="number" min={1} step={1} aria-label="Run order"
                                                value={d.run_order} onChange={(e) => update(d.id, { run_order: e.target.value })} />
                                        </td>
                                        <td>
                                            <input className="input" type="number" min={0} step={1} aria-label="Weight"
                                                value={d.weight} onChange={(e) => update(d.id, { weight: e.target.value })} />
                                        </td>
                                        <td>
                                            <input type="checkbox" aria-label="Enabled" checked={d.is_enabled}
                                                onChange={(e) => update(d.id, { is_enabled: e.target.checked })} />
                                        </td>
                                        <td className="row-actions">
                                            <ConfirmDelete
                                                title={`Remove “${chain?.name ?? 'chain'}” from this mix?`}
                                                confirmLabel="Remove"
                                                action={() => removeMixItem(mix.id, d.id)}
                                            >
                                                <p>The chain itself is kept; it just stops running in this mix. Unsaved edits on this page are discarded.</p>
                                            </ConfirmDelete>
                                        </td>
                                    </tr>
                                );
                            })}
                            {drafts.length === 0 && <tr><td colSpan={5} className="muted">No chains in this mix yet.</td></tr>}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="form-actions">
                <button className="btn btn-primary" type="button" onClick={save} disabled={pending || !dirty}>
                    {pending ? 'Saving…' : 'Save'}
                </button>
                {state.error && <span className="error">{state.error}</span>}
                {state.saved && !pending && !dirty && <span className="ok">Saved.</span>}
                {dirty && !pending && <span className="muted small">Unsaved changes</span>}
            </div>
        </div>
    );
}
