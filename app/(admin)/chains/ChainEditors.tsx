'use client';

import { useState } from 'react';
import { fmtDateTime } from '@/app/lib/format';
import type { PromptChain, PromptChainStep } from '@/app/lib/types';
import { Tag } from '@/app/components/StatusTag';
import { useSubmit } from '@/app/components/useSubmit';
import { updateChain, updateStep } from './actions';

// ---------- chain details ----------

export function ChainDetails({ chain, stepCount }: { chain: PromptChain; stepCount: number }) {
    const [editing, setEditing] = useState(false);

    if (editing) return <ChainForm chain={chain} onDone={() => setEditing(false)} />;

    return (
        <div className="card" style={{ marginBottom: 14 }}>
            <div className="card-head">
                <h2>Chain</h2>
                <button className="btn btn-sm" onClick={() => setEditing(true)}>Edit</button>
            </div>
            <dl className="kv">
                <dt>Name</dt><dd>{chain.name}</dd>
                <dt>Slug</dt><dd className="mono">{chain.slug}</dd>
                <dt>Description</dt><dd>{chain.description ?? '—'}</dd>
                <dt>Active</dt><dd>{chain.is_active ? 'Yes' : 'No'}</dd>
                <dt>Steps</dt><dd>{stepCount}</dd>
                <dt>Created</dt><dd>{fmtDateTime(chain.created_at)}</dd>
            </dl>
        </div>
    );
}

function ChainForm({ chain, onDone }: { chain: PromptChain; onDone: () => void }) {
    const { state, pending, onSubmit } = useSubmit(updateChain.bind(null, chain.id), onDone);

    return (
        <form className="card form" style={{ marginBottom: 14 }} onSubmit={onSubmit}>
            <h2>Edit chain</h2>
            <label className="field">
                <span>Name *</span>
                <input className="input" name="name" required defaultValue={chain.name} />
            </label>
            <label className="field">
                <span>Description</span>
                <textarea className="textarea" name="description" rows={2} defaultValue={chain.description ?? ''} />
            </label>
            <p className="small muted" style={{ margin: 0 }}>Slug <span className="mono">{chain.slug}</span> can&apos;t be changed here.</p>
            <div className="form-actions">
                <label className="check"><input type="checkbox" name="is_active" defaultChecked={chain.is_active} /> Active</label>
                <button className="btn btn-primary" type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save changes'}</button>
                <button className="btn" type="button" onClick={onDone}>Cancel</button>
                {state.error && <span className="error">{state.error}</span>}
            </div>
        </form>
    );
}

// ---------- steps ----------

export type StepModelInfo = { id: number; label: string; provider: string | null; supportsTemperature: boolean; isActive: boolean };

export function StepCard({ step, currentModel, models, categories }: {
    step: PromptChainStep;
    /** The model the step uses now (may be inactive); null when the step has none. */
    currentModel: StepModelInfo | null;
    /** Active models to choose from. */
    models: StepModelInfo[];
    /** Distinct term categories. */
    categories: string[];
}) {
    const [editing, setEditing] = useState(false);

    if (editing) {
        return (
            <section className="card">
                <StepForm step={step} currentModel={currentModel} models={models} categories={categories} onDone={() => setEditing(false)} />
            </section>
        );
    }

    return (
        <section className="card">
            <div className="step-head">
                <span className="step-num">{step.step_order}</span>
                <h2>{step.name}</h2>
                {!step.is_active && <Tag tone="grey">inactive</Tag>}
                <button className="btn btn-sm" style={{ marginLeft: 'auto' }} onClick={() => setEditing(true)}>Edit</button>
            </div>
            <div className="step-meta">
                <span>
                    <b>Model</b>
                    {currentModel
                        ? <>{currentModel.label} <span className="muted">· {currentModel.provider ?? 'unknown provider'}</span></>
                        : <span className="muted">none</span>}
                </span>
                <span>
                    <b>Temperature</b>
                    {currentModel && !currentModel.supportsTemperature
                        ? <span className="muted">n/a, reasoning model</span>
                        : step.temperature ?? '—'}
                </span>
                <span><b>Max tokens</b>{step.max_tokens ?? '—'}</span>
                <span><b>Output key</b><span className="mono">{step.output_key}</span></span>
                <span><b>Term category</b>{step.term_category ?? '—'}</span>
            </div>
            <h3>System prompt</h3>
            <pre className="prompt-box">{step.system_prompt || '—'}</pre>
            <h3>Prompt template</h3>
            <pre className="prompt-box">{step.prompt_template}</pre>
        </section>
    );
}

function StepForm({ step, currentModel, models, categories, onDone }: {
    step: PromptChainStep;
    currentModel: StepModelInfo | null;
    models: StepModelInfo[];
    categories: string[];
    onDone: () => void;
}) {
    const { state, pending, onSubmit } = useSubmit(updateStep.bind(null, step.chain_id, step.id), onDone);
    const [modelId, setModelId] = useState(step.model_id === null ? '' : String(step.model_id));

    // Active models, plus the step's current model even if it has since been deactivated.
    const options = currentModel && !models.some((m) => m.id === currentModel.id) ? [currentModel, ...models] : models;
    const selected = options.find((m) => String(m.id) === modelId) ?? null;
    const noTemperature = selected !== null && !selected.supportsTemperature;
    // Keep a category the step already uses even if no term has it any more.
    const cats = step.term_category && !categories.includes(step.term_category) ? [step.term_category, ...categories] : categories;

    return (
        <form className="form" onSubmit={onSubmit}>
            <div className="step-head">
                <span className="step-num">{step.step_order}</span>
                <h2>Edit step</h2>
            </div>

            <div className="form-row" style={{ gridTemplateColumns: '2fr 2fr 1fr' }}>
                <label className="field">
                    <span>Name *</span>
                    <input className="input" name="name" required defaultValue={step.name} />
                </label>
                <label className="field">
                    <span>Model</span>
                    <select className="select" name="model_id" value={modelId} onChange={(e) => setModelId(e.target.value)}>
                        <option value="">None</option>
                        {options.map((m) => (
                            <option key={m.id} value={m.id}>
                                {m.label}{m.provider ? ` · ${m.provider}` : ''}{m.isActive ? '' : ' (inactive)'}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="field">
                    <span>Max tokens</span>
                    <input className="input" name="max_tokens" type="number" min={1} step={1} defaultValue={step.max_tokens ?? ''} />
                </label>
            </div>

            <div className="form-row" style={{ gridTemplateColumns: '1fr 2fr 2fr' }}>
                <label className="field">
                    <span>Temperature</span>
                    <input
                        className="input" name="temperature" type="number" min={0} max={2} step={0.05}
                        disabled={noTemperature} defaultValue={noTemperature ? '' : step.temperature ?? ''}
                        placeholder={noTemperature ? 'n/a' : '0–2'}
                    />
                    {noTemperature && <small className="muted">This model doesn&apos;t support temperature, so none is sent.</small>}
                </label>
                <label className="field">
                    <span>Output key *</span>
                    <input className="input mono" name="output_key" required pattern="[A-Za-z_][A-Za-z0-9_]*" defaultValue={step.output_key} spellCheck={false} />
                    <small className="muted">
                        Later steps read it as <span className="mono">{'{{prev.<key>}}'}</span>. Renaming it can break those steps and the
                        mapping into the cat&apos;s <span className="mono">bio</span> / <span className="mono">tip</span> / <span className="mono">image_url</span>.
                    </small>
                </label>
                <label className="field">
                    <span>Term category</span>
                    <select className="select" name="term_category" defaultValue={step.term_category ?? ''}>
                        <option value="">None</option>
                        {cats.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                </label>
            </div>

            <label className="field">
                <span>System prompt</span>
                <textarea className="textarea mono-area" name="system_prompt" rows={5} defaultValue={step.system_prompt ?? ''} />
            </label>
            <label className="field">
                <span>Prompt template *</span>
                <textarea className="textarea mono-area" name="prompt_template" rows={10} required defaultValue={step.prompt_template} />
            </label>

            <div className="form-actions">
                <label className="check"><input type="checkbox" name="is_active" defaultChecked={step.is_active} /> Active</label>
                <button className="btn btn-primary" type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save step'}</button>
                <button className="btn" type="button" onClick={onDone}>Cancel</button>
                {state.error && <span className="error">{state.error}</span>}
            </div>
        </form>
    );
}
