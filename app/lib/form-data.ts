import type { FormState } from '@/app/lib/types';

export const NOT_ADMIN: FormState = { error: 'Not authorized.' };

// Trimmed text, with blanks stored as null.
export function formText(formData: FormData, key: string) {
    const v = String(formData.get(key) ?? '').trim();
    return v === '' ? null : v;
}

// Integer field: null when blank, NaN when not a whole number (callers reject NaN).
export function formInt(formData: FormData, key: string) {
    const v = formText(formData, key);
    if (v === null) return null;
    const n = Number(v);
    return Number.isInteger(n) ? n : NaN;
}

// Checkboxes are only present in FormData when checked.
export function formBool(formData: FormData, key: string) {
    return formData.get(key) !== null;
}
