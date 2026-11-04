'use client';

import { useOptimistic, useState, useTransition } from 'react';
import type { FormState } from '@/app/lib/types';

// A switch bound to one row's boolean column; flips instantly and rolls back if the action fails.
export function ActiveToggle({ checked, action, label = 'Active' }: {
    checked: boolean;
    action: (next: boolean) => Promise<FormState>;
    label?: string;
}) {
    const [optimistic, setOptimistic] = useOptimistic(checked);
    const [pending, startTransition] = useTransition();
    const [error, setError] = useState<string | null>(null);

    return (
        <span className="toggle">
            <input
                className="switch" type="checkbox" aria-label={label}
                checked={optimistic} disabled={pending}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => {
                    const next = e.target.checked;
                    startTransition(async () => {
                        setOptimistic(next);
                        const res = await action(next);
                        setError(res.error);
                    });
                }}
            />
            {error && <span className="error small" title={error}>Failed</span>}
        </span>
    );
}
