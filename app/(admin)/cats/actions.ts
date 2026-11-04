'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/app/lib/auth';
import type { FormState } from '@/app/lib/types';

const NOT_ADMIN: FormState = { error: 'Not authorized.' };

function parseCat(formData: FormData) {
    const text = (key: string) => {
        const v = String(formData.get(key) ?? '').trim();
        return v === '' ? null : v;
    };
    const kind = text('kind');
    const fields = {
        image_url: text('image_url'),
        cat_name: text('cat_name'),
        kind,
        neighborhood: text('neighborhood'),
        bio: text('bio'),
        tip: text('tip'),
        prompt: text('prompt'),
        image_prompt: text('image_prompt'),
        model: text('model'),
        // Unchecked checkboxes are absent from FormData.
        is_published: formData.get('is_published') !== null,
    };
    if (!fields.image_url) return { error: 'Image URL is required.' };
    if (!fields.cat_name) return { error: 'Name is required.' };
    if (kind !== 'spotted' && kind !== 'generated') return { error: 'Kind must be spotted or generated.' };
    return { fields };
}

function revalidateCat(id?: number) {
    revalidatePath('/');
    revalidatePath('/cats');
    revalidatePath('/votes');
    revalidatePath('/users');
    if (id !== undefined) revalidatePath(`/cats/${id}`);
}

export async function createCat(_prev: FormState, formData: FormData): Promise<FormState> {
    const admin = await requireAdmin();
    if (!admin) return NOT_ADMIN;
    const parsed = parseCat(formData);
    if (!parsed.fields) return { error: parsed.error };

    const { data, error } = await admin.supabase
        .from('generations')
        .insert({ ...parsed.fields, user_id: admin.user.id })
        .select('id')
        .single();
    if (error) return { error: error.message };

    revalidateCat();
    redirect(`/cats/${data.id}`);
}

export async function updateCat(id: number, _prev: FormState, formData: FormData): Promise<FormState> {
    const admin = await requireAdmin();
    if (!admin) return NOT_ADMIN;
    const parsed = parseCat(formData);
    if (!parsed.fields) return { error: parsed.error };

    // .select() so an RLS-filtered no-op shows up as zero rows instead of silent success.
    const { data, error } = await admin.supabase
        .from('generations')
        .update(parsed.fields)
        .eq('id', id)
        .select('id');
    if (error) return { error: error.message };
    if (!data?.length) return { error: 'Nothing was updated (missing cat or no permission).' };

    revalidateCat(id);
    return { error: null, saved: true };
}

export async function setCatPublished(id: number, isPublished: boolean): Promise<FormState> {
    const admin = await requireAdmin();
    if (!admin) return NOT_ADMIN;

    const { data, error } = await admin.supabase
        .from('generations')
        .update({ is_published: isPublished })
        .eq('id', id)
        .select('id');
    if (error) return { error: error.message };
    if (!data?.length) return { error: 'Nothing was updated (missing cat or no permission).' };

    revalidateCat(id);
    return { error: null, saved: true };
}

// Deletes without redirecting, so it can be used from the list (the row just disappears).
export async function deleteCatFromList(id: number): Promise<FormState> {
    const admin = await requireAdmin();
    if (!admin) return NOT_ADMIN;

    const { data, error } = await admin.supabase.from('generations').delete().eq('id', id).select('id');
    if (error) return { error: error.message };
    if (!data?.length) return { error: 'Nothing was deleted (missing cat or no permission).' };

    revalidateCat(id);
    return { error: null };
}

export async function deleteCat(id: number): Promise<FormState> {
    const res = await deleteCatFromList(id);
    if (res.error) return res;
    redirect('/cats');
}
