'use client';

import { useState, useTransition } from 'react';
import { setCatPublished } from './actions';

// Row quick-action: flips is_published via a Server Action (which revalidates the affected pages).
export function PublishButton({ id, isPublished }: { id: number; isPublished: boolean }) {
    const [pending, startTransition] = useTransition();
    const [error, setError] = useState<string | null>(null);

    return (
        <>
            <button
                className="btn btn-sm"
                disabled={pending}
                onClick={(e) => {
                    e.stopPropagation();
                    startTransition(async () => {
                        const res = await setCatPublished(id, !isPublished);
                        setError(res.error);
                    });
                }}
            >
                {pending ? '…' : isPublished ? 'Unpublish' : 'Publish'}
            </button>
            {error && <span className="error small" title={error}> Failed</span>}
        </>
    );
}
