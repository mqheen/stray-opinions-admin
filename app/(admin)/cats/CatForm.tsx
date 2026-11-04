'use client';

import { createContext, startTransition, useActionState, useContext, type ReactNode } from 'react';
import type { FormState, Generation } from '@/app/lib/types';

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;
type CatValues = Partial<Pick<Generation,
    'image_url' | 'cat_name' | 'kind' | 'neighborhood' | 'bio' | 'tip' | 'prompt' | 'image_prompt' | 'model' | 'is_published'>>;

const FORM_ID = 'cat-form';

type Ctx = { state: FormState; pending: boolean; submit: (formData: FormData) => void };
const CatEditorContext = createContext<Ctx | null>(null);

function useCatEditor() {
    const ctx = useContext(CatEditorContext);
    if (!ctx) throw new Error('CatForm and SaveButton must be rendered inside <CatEditor>.');
    return ctx;
}

// Holds the save state so the Save button (in the page header) and the form fields
// (in the page body) can sit in different places while sharing one submission.
export function CatEditor({ action, children }: { action: Action; children: ReactNode }) {
    const [state, formAction, pending] = useActionState(action, { error: null });
    const submit = (formData: FormData) => startTransition(() => formAction(formData));
    return <CatEditorContext.Provider value={{ state, pending, submit }}>{children}</CatEditorContext.Provider>;
}

export function SaveButton({ label }: { label: string }) {
    const { state, pending } = useCatEditor();
    return (
        <>
            {state.error && <span className="error small">{state.error}</span>}
            {state.saved && !pending && <span className="ok small">Saved.</span>}
            <button className="btn btn-primary" type="submit" form={FORM_ID} disabled={pending}>
                {pending ? 'Saving…' : label}
            </button>
        </>
    );
}

export function CatForm({ initial = {} }: { initial?: CatValues }) {
    const { submit } = useCatEditor();

    return (
        // Submit via onSubmit rather than action={...}: React resets uncontrolled fields
        // after a form action, which would wipe the admin's input on a validation error.
        <form
            id={FORM_ID}
            className="form"
            onSubmit={(e) => {
                e.preventDefault();
                submit(new FormData(e.currentTarget));
            }}
        >
            <div className="form-row">
                <label className="field">
                    <span>Name *</span>
                    <input className="input" name="cat_name" required defaultValue={initial.cat_name ?? ''} />
                </label>
                <label className="field">
                    <span>Kind *</span>
                    <select className="select" name="kind" required defaultValue={initial.kind ?? 'spotted'}>
                        <option value="spotted">Spotted</option>
                        <option value="generated">AI-made (generated)</option>
                    </select>
                </label>
                <label className="field">
                    <span>Neighborhood</span>
                    <input className="input" name="neighborhood" defaultValue={initial.neighborhood ?? ''} />
                </label>
            </div>
            <div className="form-row" style={{ gridTemplateColumns: '2fr 1fr' }}>
                <label className="field">
                    <span>Image URL *</span>
                    <input className="input" name="image_url" type="url" required defaultValue={initial.image_url ?? ''} />
                </label>
                <label className="field">
                    <span>Model</span>
                    <input className="input" name="model" defaultValue={initial.model ?? ''} />
                </label>
            </div>
            <label className="field">
                <span>Bio</span>
                <textarea className="textarea" name="bio" defaultValue={initial.bio ?? ''} />
            </label>
            <label className="field">
                <span>The roast</span>
                <textarea className="textarea" name="tip" defaultValue={initial.tip ?? ''} />
            </label>
            <label className="field">
                <span>Prompt</span>
                <textarea className="textarea" name="prompt" rows={4} defaultValue={initial.prompt ?? ''} />
            </label>
            <label className="field">
                <span>Image prompt</span>
                <textarea className="textarea" name="image_prompt" rows={4} defaultValue={initial.image_prompt ?? ''} />
            </label>
            <label className="check">
                <input type="checkbox" name="is_published" defaultChecked={initial.is_published ?? true} />
                Published (visible in feed)
            </label>
        </form>
    );
}
