'use client';

import { useActionState, useRef } from 'react';
import { deleteCat } from './actions';

export function DeleteCatButton({ id, name }: { id: number; name: string }) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const [state, formAction, pending] = useActionState(deleteCat.bind(null, id), { error: null });

    return (
        <>
            <button className="btn btn-danger" type="button" onClick={() => dialogRef.current?.showModal()}>
                Delete
            </button>
            <dialog ref={dialogRef}>
                <h2>Delete “{name}”?</h2>
                <p>This permanently removes the cat and all of its votes. It can&apos;t be undone.</p>
                {state.error && <p className="error">{state.error}</p>}
                <form action={formAction} className="form-actions">
                    <button className="btn btn-danger" type="submit" disabled={pending}>
                        {pending ? 'Deleting…' : 'Delete cat'}
                    </button>
                    <button className="btn" type="button" onClick={() => dialogRef.current?.close()}>Cancel</button>
                </form>
            </dialog>
        </>
    );
}
