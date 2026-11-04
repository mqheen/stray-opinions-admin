'use client';

import { useRef, useState, useTransition } from 'react';
import type { FormState } from '@/app/lib/types';

export function ConfirmDelete({ title, children, action, confirmLabel = 'Delete', small = true }: {
    title: string;
    children?: React.ReactNode;
    action: () => Promise<FormState>;
    confirmLabel?: string;
    small?: boolean;
}) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const [pending, startTransition] = useTransition();
    const [error, setError] = useState<string | null>(null);

    return (
        <>
            <button
                className={`btn btn-danger${small ? ' btn-sm' : ''}`} type="button"
                onClick={(e) => { e.stopPropagation(); setError(null); dialogRef.current?.showModal(); }}
            >
                Delete
            </button>
            <dialog ref={dialogRef} onClick={(e) => e.stopPropagation()}>
                <h2>{title}</h2>
                {children ?? <p>This can&apos;t be undone.</p>}
                {error && <p className="error">{error}</p>}
                <div className="form-actions">
                    <button
                        className="btn btn-danger" type="button" disabled={pending}
                        onClick={() => startTransition(async () => {
                            const res = await action();
                            if (res.error) setError(res.error);
                            else dialogRef.current?.close();
                        })}
                    >
                        {pending ? 'Deleting…' : confirmLabel}
                    </button>
                    <button className="btn" type="button" onClick={() => dialogRef.current?.close()}>Cancel</button>
                </div>
            </dialog>
        </>
    );
}
