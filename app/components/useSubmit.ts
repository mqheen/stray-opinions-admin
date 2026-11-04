'use client';

import { useState, useTransition, type FormEvent } from 'react';
import type { FormState } from '@/app/lib/types';

/*
 * Submit a form to a Server Action from onSubmit rather than action={...}: React
 * resets uncontrolled fields after a form action, which would wipe the admin's
 * input on a validation error. onSaved runs only when the action succeeds.
 */
export function useSubmit(action: (formData: FormData) => Promise<FormState>, onSaved?: () => void) {
    const [state, setState] = useState<FormState>({ error: null });
    const [pending, startTransition] = useTransition();

    const onSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(async () => {
            const res = await action(formData);
            setState(res);
            if (!res.error) onSaved?.();
        });
    };

    return { state, pending, onSubmit };
}
