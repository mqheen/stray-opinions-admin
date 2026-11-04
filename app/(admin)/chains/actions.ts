'use server';

import { revalidatePath } from 'next/cache';
import { setActive } from '@/app/lib/crud';
import { requireAdmin } from '@/app/lib/auth';
import { NOT_ADMIN, formBool, formText } from '@/app/lib/form-data';
import type { FormState } from '@/app/lib/types';

export async function setChainActive(id: number, isActive: boolean) {
    return setActive('prompt_chains', id, isActive, ['/chains', `/chains/${id}`, '/mixes']);
}

function revalidateChain(id: number) {
    revalidatePath('/chains');
    revalidatePath(`/chains/${id}`);
    revalidatePath('/mixes');
}

export async function updateChain(id: number, formData: FormData): Promise<FormState> {
    const admin = await requireAdmin();
    if (!admin) return NOT_ADMIN;

    const name = formText(formData, 'name');
    if (!name) return { error: 'Name is required.' };

    const { data, error } = await admin.supabase
        .from('prompt_chains')
        .update({ name, description: formText(formData, 'description'), is_active: formBool(formData, 'is_active') })
        .eq('id', id)
        .select('id');
    if (error) return { error: error.message };
    if (!data?.length) return { error: 'Nothing was updated (missing chain or no permission).' };

    revalidateChain(id);
    return { error: null, saved: true };
}

// Prompt text is kept exactly as typed (only a blank value becomes null): leading and
// trailing whitespace can matter inside a prompt.
function promptText(formData: FormData, key: string) {
    const v = String(formData.get(key) ?? '');
    return v.trim() === '' ? null : v.replace(/\r\n/g, '\n');
}

export async function updateStep(chainId: number, stepId: number, formData: FormData): Promise<FormState> {
    const admin = await requireAdmin();
    if (!admin) return NOT_ADMIN;
    const { supabase } = admin;

    const name = formText(formData, 'name');
    const promptTemplate = promptText(formData, 'prompt_template');
    const outputKey = formText(formData, 'output_key');
    if (!name) return { error: 'Name is required.' };
    if (!promptTemplate) return { error: 'Prompt template is required.' };
    if (!outputKey) return { error: 'Output key is required.' };
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(outputKey)) {
        return { error: 'Output key may only contain letters, digits and underscores, and can’t start with a digit.' };
    }

    // Model: blank = none. Must exist; temperature is dropped when the model doesn't support it.
    const modelRaw = formText(formData, 'model_id');
    let modelId: number | null = null;
    let supportsTemperature = true;
    if (modelRaw !== null) {
        modelId = Number(modelRaw);
        if (!Number.isSafeInteger(modelId)) return { error: 'Choose a valid model.' };
        const { data: model, error } = await supabase.from('llm_models').select('supports_temperature').eq('id', modelId).maybeSingle();
        if (error) return { error: error.message };
        if (!model) return { error: 'That model no longer exists.' };
        supportsTemperature = model.supports_temperature;
    }

    let temperature: number | null = null;
    const tempRaw = formText(formData, 'temperature');
    if (supportsTemperature && tempRaw !== null) {
        temperature = Number(tempRaw);
        if (!Number.isFinite(temperature) || temperature < 0 || temperature > 2) return { error: 'Temperature must be between 0 and 2.' };
    }

    let maxTokens: number | null = null;
    const tokensRaw = formText(formData, 'max_tokens');
    if (tokensRaw !== null) {
        maxTokens = Number(tokensRaw);
        if (!Number.isInteger(maxTokens) || maxTokens < 1) return { error: 'Max tokens must be a whole number of at least 1.' };
    }

    const termCategory = formText(formData, 'term_category');

    // .eq('chain_id') so a step id can only be edited through its own chain's page.
    const { data, error } = await supabase
        .from('prompt_chain_steps')
        .update({
            name,
            model_id: modelId,
            system_prompt: promptText(formData, 'system_prompt'),
            prompt_template: promptTemplate,
            temperature,
            max_tokens: maxTokens,
            output_key: outputKey,
            term_category: termCategory,
            is_active: formBool(formData, 'is_active'),
        })
        .eq('id', stepId)
        .eq('chain_id', chainId)
        .select('id');
    if (error) return { error: error.message };
    if (!data?.length) return { error: 'Nothing was updated (missing step or no permission).' };

    revalidateChain(chainId);
    return { error: null, saved: true };
}
