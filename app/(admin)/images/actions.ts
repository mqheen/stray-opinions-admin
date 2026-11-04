'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/app/lib/auth';
import { NOT_ADMIN, formText } from '@/app/lib/form-data';
import { SPOTS_BUCKET, spotsPath } from '@/app/lib/storage';
import type { FormState } from '@/app/lib/types';

type Admin = NonNullable<Awaited<ReturnType<typeof requireAdmin>>>;

function parseImage(formData: FormData) {
    const fields = {
        name: formText(formData, 'name'),
        breed: formText(formData, 'breed'),
        age: formText(formData, 'age'),
        description: formText(formData, 'description'),
        caption: formText(formData, 'caption'),
    };
    // Set by the form only after it has uploaded a new file to storage.
    const imageUrl = formText(formData, 'image_url');
    if (imageUrl && !/^https?:\/\//.test(imageUrl)) return { error: 'Image URL must be http(s).' };
    return { fields, imageUrl };
}

// Best-effort: a leftover object only wastes space, so storage errors never fail the action.
async function removeObject(admin: Admin, url: string | null | undefined) {
    const path = spotsPath(url);
    if (path) await admin.supabase.storage.from(SPOTS_BUCKET).remove([path]);
}

export async function createImage(formData: FormData): Promise<FormState> {
    const admin = await requireAdmin();
    if (!admin) return NOT_ADMIN;
    const parsed = parseImage(formData);
    if (!parsed.fields) return { error: parsed.error };
    if (!parsed.imageUrl) return { error: 'An image is required.' };

    const { error } = await admin.supabase.from('images').insert({ ...parsed.fields, image_url: parsed.imageUrl });
    if (error) return { error: error.message };

    revalidatePath('/images');
    return { error: null, saved: true };
}

export async function updateImage(id: number, formData: FormData): Promise<FormState> {
    const admin = await requireAdmin();
    if (!admin) return NOT_ADMIN;
    const parsed = parseImage(formData);
    if (!parsed.fields) return { error: parsed.error };

    const { data: before } = await admin.supabase.from('images').select('image_url').eq('id', id).maybeSingle();
    const { data, error } = await admin.supabase
        .from('images')
        .update(parsed.imageUrl ? { ...parsed.fields, image_url: parsed.imageUrl } : parsed.fields)
        .eq('id', id)
        .select('id');
    if (error) return { error: error.message };
    if (!data?.length) return { error: 'Nothing was updated (missing image or no permission).' };

    if (parsed.imageUrl && before?.image_url !== parsed.imageUrl) await removeObject(admin, before?.image_url);

    revalidatePath('/images');
    return { error: null, saved: true };
}

export async function deleteImage(id: number): Promise<FormState> {
    const admin = await requireAdmin();
    if (!admin) return NOT_ADMIN;

    const { data, error } = await admin.supabase.from('images').delete().eq('id', id).select('image_url');
    if (error) return { error: error.message };
    if (!data?.length) return { error: 'Nothing was deleted (missing image or no permission).' };

    await removeObject(admin, data[0].image_url);
    revalidatePath('/images');
    return { error: null };
}
