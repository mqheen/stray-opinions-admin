'use client';

import { useMemo, useState } from 'react';
import type { LlmModel, LlmProvider, ModelKind } from '@/app/lib/types';
import { API_KEY_ENVS, isAllowedApiKeyEnv } from '@/app/lib/api-keys';
import { ActiveToggle } from '@/app/components/ActiveToggle';
import { ConfirmDelete } from '@/app/components/ConfirmDelete';
import { Tag } from '@/app/components/StatusTag';
import { useSubmit } from '@/app/components/useSubmit';
import { FilterBar, matchesQuery, useSearchQuery } from '@/app/components/filters';
import {
    createModel, createProvider, deleteModel, deleteProvider,
    setModelActive, setProviderActive, updateModel, updateProvider,
} from './actions';

const KIND_TONE: Record<ModelKind, 'sky' | 'butter' | 'mint'> = { text: 'sky', vision: 'butter', image: 'mint' };

type Editing<T> = T | 'new' | null;
const isEditing = <T extends { id: number }>(editing: Editing<T>, row: T) => editing !== 'new' && editing?.id === row.id;

// ---------- providers ----------

export function ProvidersManager({ providers, models }: { providers: LlmProvider[]; models: LlmModel[] }) {
    const [editing, setEditing] = useState<Editing<LlmProvider>>(null);

    return (
        <section>
            <div className="section-head">
                <h2>Providers</h2>
                {editing === null && <button className="btn btn-primary btn-sm" onClick={() => setEditing('new')}>New provider</button>}
            </div>

            {editing !== null && (
                <ProviderForm key={editing === 'new' ? 'new' : editing.id} provider={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />
            )}

            <div className="table-wrap">
                <table className="data">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Base URL</th>
                            <th>API key env var</th>
                            <th className="num">Models</th>
                            <th>Active</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {providers.map((p) => {
                            const owned = models.filter((m) => m.provider_id === p.id);
                            return (
                                <tr key={p.id} className={isEditing(editing, p) ? 'editing' : p.is_active ? undefined : 'inactive'}>
                                    <td><b>{p.name}</b></td>
                                    <td className="mono">{p.base_url ?? '—'}</td>
                                    <td className="mono">{p.api_key_env ?? '—'}</td>
                                    <td className="num">{owned.length}</td>
                                    <td><ActiveToggle checked={p.is_active} action={setProviderActive.bind(null, p.id)} /></td>
                                    <td>
                                        <div className="row-actions">
                                            <button className="btn btn-sm" onClick={() => setEditing(p)}>Edit</button>
                                            <ConfirmDelete title={`Delete provider “${p.name}”?`} action={deleteProvider.bind(null, p.id)}>
                                                <p>
                                                    <b>This also deletes its {owned.length} model{owned.length === 1 ? '' : 's'}</b>
                                                    {owned.length > 0 && <> ({owned.map((m) => m.display_name ?? m.model_id).join(', ')})</>}.
                                                    Chain steps using them will be left with no model, and past responses lose their model link.
                                                    This can&apos;t be undone.
                                                </p>
                                            </ConfirmDelete>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                        {providers.length === 0 && <tr><td colSpan={6} className="muted">No providers yet.</td></tr>}
                    </tbody>
                </table>
            </div>
        </section>
    );
}

function ProviderForm({ provider, onDone }: { provider: LlmProvider | null; onDone: () => void }) {
    const { state, pending, onSubmit } = useSubmit(provider ? updateProvider.bind(null, provider.id) : createProvider, onDone);

    return (
        <form className="card form inline-form" onSubmit={onSubmit}>
            <h3>{provider ? `Edit “${provider.name}”` : 'New provider'}</h3>
            <div className="form-row">
                <label className="field">
                    <span>Name *</span>
                    <input className="input" name="name" required defaultValue={provider?.name ?? ''} />
                </label>
                <label className="field">
                    <span>Base URL</span>
                    <input className="input" name="base_url" type="url" placeholder="https://…" defaultValue={provider?.base_url ?? ''} />
                </label>
                <label className="field">
                    <span>API key env var (name only)</span>
                    <select className="select mono" name="api_key_env" defaultValue={provider?.api_key_env ?? ''}>
                        <option value="">None</option>
                        {API_KEY_ENVS.map((name) => <option key={name} value={name}>{name}</option>)}
                        {provider?.api_key_env && !isAllowedApiKeyEnv(provider.api_key_env) && (
                            <option value={provider.api_key_env}>{provider.api_key_env} (not allowed)</option>
                        )}
                    </select>
                </label>
            </div>
            <div className="form-actions">
                <label className="check"><input type="checkbox" name="is_active" defaultChecked={provider?.is_active ?? true} /> Active</label>
                <button className="btn btn-primary" type="submit" disabled={pending}>
                    {pending ? 'Saving…' : provider ? 'Save changes' : 'Create provider'}
                </button>
                <button className="btn" type="button" onClick={onDone}>Cancel</button>
                {state.error && <span className="error">{state.error}</span>}
            </div>
        </form>
    );
}

// ---------- models ----------

export function ModelsManager({ providers, models, stepCounts }: {
    providers: LlmProvider[];
    models: LlmModel[];
    stepCounts: Record<number, number>;
}) {
    const [editing, setEditing] = useState<Editing<LlmModel>>(null);
    const providerName = new Map(providers.map((p) => [p.id, p.name]));
    const [query, setQuery] = useSearchQuery();
    const [providerId, setProviderId] = useState('');
    const [kind, setKind] = useState('');
    const [active, setActive] = useState<'' | 'active' | 'inactive'>('');
    const rows = useMemo(() => models.filter((m) =>
        (!providerId || String(m.provider_id) === providerId)
        && (!kind || m.kind === kind)
        && (!active || m.is_active === (active === 'active'))
        && matchesQuery(query, m.model_id)), [models, providerId, kind, active, query]);

    return (
        <section>
            <div className="section-head">
                <h2>Models</h2>
                {editing === null && (
                    <button className="btn btn-primary btn-sm" disabled={!providers.length} onClick={() => setEditing('new')}>New model</button>
                )}
            </div>

            <FilterBar
                query={query} onQuery={setQuery} placeholder="Search model ID"
                shown={rows.length} total={models.length}
                onClear={providerId || kind || active ? () => { setQuery(''); setProviderId(''); setKind(''); setActive(''); } : undefined}
            >
                <select className="select" value={providerId} onChange={(e) => setProviderId(e.target.value)} aria-label="Provider">
                    <option value="">All providers</option>
                    {providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <select className="select" value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Kind">
                    <option value="">All kinds</option>
                    <option value="text">text</option>
                    <option value="vision">vision</option>
                    <option value="image">image</option>
                </select>
                <select className="select" value={active} onChange={(e) => setActive(e.target.value as '' | 'active' | 'inactive')} aria-label="Active">
                    <option value="">Active + inactive</option>
                    <option value="active">Active only</option>
                    <option value="inactive">Inactive only</option>
                </select>
            </FilterBar>

            {editing !== null && (
                <ModelForm key={editing === 'new' ? 'new' : editing.id} model={editing === 'new' ? null : editing} providers={providers} onDone={() => setEditing(null)} />
            )}

            <div className="table-wrap">
                <table className="data">
                    <thead>
                        <tr>
                            <th>Display name</th>
                            <th>Model ID</th>
                            <th>Provider</th>
                            <th>Kind</th>
                            <th>Temperature</th>
                            <th className="num">Steps</th>
                            <th>Active</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((m) => {
                            const used = stepCounts[m.id] ?? 0;
                            return (
                                <tr key={m.id} className={isEditing(editing, m) ? 'editing' : m.is_active ? undefined : 'inactive'}>
                                    <td><b>{m.display_name ?? '—'}</b></td>
                                    <td className="mono">{m.model_id}</td>
                                    <td>{providerName.get(m.provider_id) ?? '—'}</td>
                                    <td><Tag tone={KIND_TONE[m.kind]}>{m.kind}</Tag></td>
                                    <td>{m.supports_temperature ? 'Yes' : <span className="muted">No (reasoning)</span>}</td>
                                    <td className="num">{used}</td>
                                    <td><ActiveToggle checked={m.is_active} action={setModelActive.bind(null, m.id)} /></td>
                                    <td>
                                        <div className="row-actions">
                                            <button className="btn btn-sm" onClick={() => setEditing(m)}>Edit</button>
                                            <ConfirmDelete title={`Delete model “${m.display_name ?? m.model_id}”?`} action={deleteModel.bind(null, m.id)}>
                                                <p>
                                                    {used > 0 && <><b>{used} chain step{used === 1 ? '' : 's'} use this model</b> and will be left with no model. </>}
                                                    Past responses keep their text but lose the model link. This can&apos;t be undone.
                                                </p>
                                            </ConfirmDelete>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                        {rows.length === 0 && <tr><td colSpan={8} className="muted">{models.length === 0 ? 'No models yet.' : 'No models match.'}</td></tr>}
                    </tbody>
                </table>
            </div>
        </section>
    );
}

function ModelForm({ model, providers, onDone }: { model: LlmModel | null; providers: LlmProvider[]; onDone: () => void }) {
    const { state, pending, onSubmit } = useSubmit(model ? updateModel.bind(null, model.id) : createModel, onDone);

    return (
        <form className="card form inline-form" onSubmit={onSubmit}>
            <h3>{model ? `Edit “${model.display_name ?? model.model_id}”` : 'New model'}</h3>
            <div className="form-row" style={{ gridTemplateColumns: '1fr 2fr 1.5fr 1fr' }}>
                <label className="field">
                    <span>Provider *</span>
                    <select className="select" name="provider_id" required defaultValue={model?.provider_id ?? providers[0]?.id}>
                        {providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                </label>
                <label className="field">
                    <span>Model ID *</span>
                    <input className="input mono" name="model_id" required placeholder="vendor/model-name" defaultValue={model?.model_id ?? ''} />
                </label>
                <label className="field">
                    <span>Display name</span>
                    <input className="input" name="display_name" defaultValue={model?.display_name ?? ''} />
                </label>
                <label className="field">
                    <span>Kind *</span>
                    <select className="select" name="kind" required defaultValue={model?.kind ?? 'text'}>
                        <option value="text">text</option>
                        <option value="vision">vision</option>
                        <option value="image">image</option>
                    </select>
                </label>
            </div>
            <div className="form-actions">
                <label className="check">
                    <input type="checkbox" name="supports_temperature" defaultChecked={model?.supports_temperature ?? true} /> Supports temperature
                </label>
                <label className="check"><input type="checkbox" name="is_active" defaultChecked={model?.is_active ?? true} /> Active</label>
                <button className="btn btn-primary" type="submit" disabled={pending}>
                    {pending ? 'Saving…' : model ? 'Save changes' : 'Create model'}
                </button>
                <button className="btn" type="button" onClick={onDone}>Cancel</button>
                {state.error && <span className="error">{state.error}</span>}
            </div>
        </form>
    );
}
