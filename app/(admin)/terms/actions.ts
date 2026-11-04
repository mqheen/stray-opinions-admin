'use server';

import { deleteRow, insertRow, setActive, updateRow } from '@/app/lib/crud';
import { formBool, formInt, formText } from '@/app/lib/form-data';
import type { FormState } from '@/app/lib/types';

const PATHS = ['/terms'];

function parseTerm(formData: FormData) {
    const fields = {
        category: formText(formData, 'category')?.toLowerCase() ?? null,
        term: formText(formData, 'term'),
        description: formText(formData, 'description'),
        weight: formInt(formData, 'weight') ?? 1,
        is_active: formBool(formData, 'is_active'),
    };
    if (!fields.category) return { error: 'Category is required.' };
    if (!fields.term) return { error: 'Term is required.' };
    if (Number.isNaN(fields.weight) || fields.weight < 0) return { error: 'Weight must be a whole number ≥ 0.' };
    return { fields };
}

export async function createTerm(formData: FormData): Promise<FormState> {
    const parsed = parseTerm(formData);
    if (!parsed.fields) return { error: parsed.error };
    return insertRow('terms', parsed.fields, PATHS);
}

export async function updateTerm(id: number, formData: FormData): Promise<FormState> {
    const parsed = parseTerm(formData);
    if (!parsed.fields) return { error: parsed.error };
    return updateRow('terms', id, parsed.fields, PATHS);
}

export async function deleteTerm(id: number) {
    return deleteRow('terms', id, PATHS);
}

export async function setTermActive(id: number, isActive: boolean) {
    return setActive('terms', id, isActive, PATHS);
}
