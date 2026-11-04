import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/app/lib/auth';
import { NOT_ADMIN } from '@/app/lib/form-data';
import type { FormState } from '@/app/lib/types';

/*
 * Shared plumbing for the simple admin tables. Only call these from Server
 * Actions that hard-code the table name; never pass a table name from the client.
 * Each one re-checks the admin flag, and .select() makes an RLS-filtered no-op
 * show up as zero rows instead of silent success.
 */

type Fields = Record<string, unknown>;

function friendly(error: { code?: string; message: string }): FormState {
    if (error.code === '23505') return { error: 'That already exists (must be unique).' };
    if (error.code === '23514') return { error: `Invalid value: ${error.message}` };
    return { error: error.message };
}

function revalidate(paths: string[]) {
    for (const p of paths) revalidatePath(p);
}

export async function insertRow(table: string, fields: Fields, paths: string[]): Promise<FormState> {
    const admin = await requireAdmin();
    if (!admin) return NOT_ADMIN;
    const { error } = await admin.supabase.from(table).insert(fields);
    if (error) return friendly(error);
    revalidate(paths);
    return { error: null, saved: true };
}

export async function updateRow(table: string, id: number, fields: Fields, paths: string[]): Promise<FormState> {
    const admin = await requireAdmin();
    if (!admin) return NOT_ADMIN;
    const { data, error } = await admin.supabase.from(table).update(fields).eq('id', id).select('id');
    if (error) return friendly(error);
    if (!data?.length) return { error: 'Nothing was updated (missing row or no permission).' };
    revalidate(paths);
    return { error: null, saved: true };
}

export async function deleteRow(table: string, id: number, paths: string[]): Promise<FormState> {
    const admin = await requireAdmin();
    if (!admin) return NOT_ADMIN;
    const { data, error } = await admin.supabase.from(table).delete().eq('id', id).select('id');
    if (error) return friendly(error);
    if (!data?.length) return { error: 'Nothing was deleted (missing row or no permission).' };
    revalidate(paths);
    return { error: null };
}

export function setActive(table: string, id: number, isActive: boolean, paths: string[]) {
    return updateRow(table, id, { is_active: isActive }, paths);
}
