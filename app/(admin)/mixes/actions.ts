'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/app/lib/auth';
import { setActive } from '@/app/lib/crud';
import { NOT_ADMIN } from '@/app/lib/form-data';
import type { FormState } from '@/app/lib/types';

export type MixItemInput = { id: number; run_order: number; weight: number; is_enabled: boolean };
export type MixInput = { name: string; description: string; items: MixItemInput[] };

function revalidateMix(id: number) {
    revalidatePath('/mixes');
    revalidatePath(`/mixes/${id}`);
}

export async function setMixActive(id: number, isActive: boolean) {
    return setActive('prompt_chain_mixes', id, isActive, ['/mixes', `/mixes/${id}`]);
}

export async function saveMix(id: number, input: MixInput): Promise<FormState> {
    const admin = await requireAdmin();
    if (!admin) return NOT_ADMIN;

    const name = input.name.trim();
    if (!name) return { error: 'Name is required.' };
    for (const item of input.items) {
        if (!Number.isInteger(item.run_order) || item.run_order < 1) return { error: 'Run order must be a whole number ≥ 1.' };
        if (!Number.isInteger(item.weight) || item.weight < 0) return { error: 'Weight must be a whole number ≥ 0.' };
    }

    // Items are scoped by mix_id too, so a tampered item id can't touch another mix.
    const results = await Promise.all(input.items.map((item) => admin.supabase
        .from('prompt_chain_mix_items')
        .update({ run_order: item.run_order, weight: item.weight, is_enabled: item.is_enabled })
        .eq('id', item.id).eq('mix_id', id).select('id')));
    const failed = results.find((r) => r.error || !r.data?.length);
    if (failed) return { error: failed.error?.message ?? 'An item was not updated (missing row or no permission).' };

    const { data, error } = await admin.supabase
        .from('prompt_chain_mixes')
        .update({ name, description: input.description.trim() || null, updated_at: new Date().toISOString() })
        .eq('id', id).select('id');
    if (error) return { error: error.message };
    if (!data?.length) return { error: 'Nothing was updated (missing mix or no permission).' };

    revalidateMix(id);
    return { error: null, saved: true };
}

async function touchMix(supabase: NonNullable<Awaited<ReturnType<typeof requireAdmin>>>['supabase'], id: number) {
    await supabase.from('prompt_chain_mixes').update({ updated_at: new Date().toISOString() }).eq('id', id);
}

export async function addChainToMix(mixId: number, chainId: number): Promise<FormState> {
    const admin = await requireAdmin();
    if (!admin) return NOT_ADMIN;

    const { data: last } = await admin.supabase.from('prompt_chain_mix_items')
        .select('run_order').eq('mix_id', mixId).order('run_order', { ascending: false }).limit(1).maybeSingle();
    const { error } = await admin.supabase.from('prompt_chain_mix_items')
        .insert({ mix_id: mixId, chain_id: chainId, run_order: (last?.run_order ?? 0) + 1, weight: 1, is_enabled: true });
    if (error) return { error: error.code === '23505' ? 'That chain is already in this mix.' : error.message };

    await touchMix(admin.supabase, mixId);
    revalidateMix(mixId);
    return { error: null };
}

export async function removeMixItem(mixId: number, itemId: number): Promise<FormState> {
    const admin = await requireAdmin();
    if (!admin) return NOT_ADMIN;

    const { data, error } = await admin.supabase.from('prompt_chain_mix_items')
        .delete().eq('id', itemId).eq('mix_id', mixId).select('id');
    if (error) return { error: error.message };
    if (!data?.length) return { error: 'Nothing was removed (missing item or no permission).' };

    await touchMix(admin.supabase, mixId);
    revalidateMix(mixId);
    return { error: null };
}
