'use server';

import { deleteRow, insertRow, setActive, updateRow } from '@/app/lib/crud';
import { formBool, formInt, formText } from '@/app/lib/form-data';
import type { FormState } from '@/app/lib/types';

const PATHS = ['/models'];
const MODEL_KINDS = ['text', 'vision', 'image'];
// An env var NAME like GROQ_API_KEY. Rejecting anything else also stops a pasted secret from being stored.
const ENV_NAME = /^[A-Z][A-Z0-9_]*$/;

function parseProvider(formData: FormData) {
    const fields = {
        name: formText(formData, 'name'),
        base_url: formText(formData, 'base_url'),
        api_key_env: formText(formData, 'api_key_env'),
        is_active: formBool(formData, 'is_active'),
    };
    if (!fields.name) return { error: 'Name is required.' };
    if (fields.base_url && !/^https?:\/\//.test(fields.base_url)) return { error: 'Base URL must start with http:// or https://.' };
    if (fields.api_key_env && !ENV_NAME.test(fields.api_key_env)) {
        return { error: 'API key env must be an environment variable name like GROQ_API_KEY, not a key.' };
    }
    return { fields };
}

function parseModel(formData: FormData) {
    const fields = {
        provider_id: formInt(formData, 'provider_id'),
        model_id: formText(formData, 'model_id'),
        display_name: formText(formData, 'display_name'),
        kind: formText(formData, 'kind'),
        supports_temperature: formBool(formData, 'supports_temperature'),
        is_active: formBool(formData, 'is_active'),
    };
    if (!fields.provider_id) return { error: 'Provider is required.' };
    if (!fields.model_id) return { error: 'Model ID is required.' };
    if (!fields.kind || !MODEL_KINDS.includes(fields.kind)) return { error: 'Kind must be text, vision or image.' };
    return { fields };
}

export async function createProvider(formData: FormData): Promise<FormState> {
    const parsed = parseProvider(formData);
    if (!parsed.fields) return { error: parsed.error };
    return insertRow('llm_providers', parsed.fields, PATHS);
}

export async function updateProvider(id: number, formData: FormData): Promise<FormState> {
    const parsed = parseProvider(formData);
    if (!parsed.fields) return { error: parsed.error };
    return updateRow('llm_providers', id, parsed.fields, PATHS);
}

export async function deleteProvider(id: number) {
    return deleteRow('llm_providers', id, PATHS);
}

export async function setProviderActive(id: number, isActive: boolean) {
    return setActive('llm_providers', id, isActive, PATHS);
}

export async function createModel(formData: FormData): Promise<FormState> {
    const parsed = parseModel(formData);
    if (!parsed.fields) return { error: parsed.error };
    return insertRow('llm_models', parsed.fields, PATHS);
}

export async function updateModel(id: number, formData: FormData): Promise<FormState> {
    const parsed = parseModel(formData);
    if (!parsed.fields) return { error: parsed.error };
    return updateRow('llm_models', id, parsed.fields, PATHS);
}

export async function deleteModel(id: number) {
    return deleteRow('llm_models', id, PATHS);
}

export async function setModelActive(id: number, isActive: boolean) {
    return setActive('llm_models', id, isActive, PATHS);
}
