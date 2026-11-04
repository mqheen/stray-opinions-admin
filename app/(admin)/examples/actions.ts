'use server';

import { deleteRow, insertRow, setActive, updateRow } from '@/app/lib/crud';
import { formBool, formText } from '@/app/lib/form-data';
import { EXAMPLE_KINDS, type FormState } from '@/app/lib/types';

const PATHS = ['/examples'];

function parseExample(formData: FormData) {
    const fields = {
        kind: formText(formData, 'kind'),
        neighborhood: formText(formData, 'neighborhood'),
        input: formText(formData, 'input'),
        output: formText(formData, 'output'),
        notes: formText(formData, 'notes'),
        is_active: formBool(formData, 'is_active'),
    };
    if (!(EXAMPLE_KINDS as readonly (string | null)[]).includes(fields.kind)) {
        return { error: `Kind must be one of: ${EXAMPLE_KINDS.join(', ')}.` };
    }
    if (!fields.output) return { error: 'Output is required.' };
    return { fields };
}

export async function createExample(formData: FormData): Promise<FormState> {
    const parsed = parseExample(formData);
    if (!parsed.fields) return { error: parsed.error };
    return insertRow('generation_examples', parsed.fields, PATHS);
}

export async function updateExample(id: number, formData: FormData): Promise<FormState> {
    const parsed = parseExample(formData);
    if (!parsed.fields) return { error: parsed.error };
    return updateRow('generation_examples', id, parsed.fields, PATHS);
}

export async function deleteExample(id: number) {
    return deleteRow('generation_examples', id, PATHS);
}

export async function setExampleActive(id: number, isActive: boolean) {
    return setActive('generation_examples', id, isActive, PATHS);
}
