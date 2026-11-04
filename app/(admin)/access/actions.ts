'use server';

import { deleteRow, insertRow, setActive } from '@/app/lib/crud';
import { formText } from '@/app/lib/form-data';
import type { FormState } from '@/app/lib/types';

const PATHS = ['/access'];

export async function addDomain(formData: FormData): Promise<FormState> {
    // Accept "@Example.com" or "example.com"; store the bare lowercase domain.
    const domain = formText(formData, 'value')?.toLowerCase().replace(/^@/, '') ?? null;
    if (!domain) return { error: 'Domain is required.' };
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain)) return { error: 'Enter a domain like example.edu.' };
    return insertRow('allowed_signup_domains', { domain, note: formText(formData, 'note') }, PATHS);
}

export async function deleteDomain(id: number) {
    return deleteRow('allowed_signup_domains', id, PATHS);
}

export async function setDomainActive(id: number, isActive: boolean) {
    return setActive('allowed_signup_domains', id, isActive, PATHS);
}

export async function addEmail(formData: FormData): Promise<FormState> {
    const email = formText(formData, 'value')?.toLowerCase() ?? null;
    if (!email) return { error: 'Email is required.' };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Enter a valid email address.' };
    return insertRow('whitelisted_emails', { email, note: formText(formData, 'note') }, PATHS);
}

export async function deleteEmail(id: number) {
    return deleteRow('whitelisted_emails', id, PATHS);
}

export async function setEmailActive(id: number, isActive: boolean) {
    return setActive('whitelisted_emails', id, isActive, PATHS);
}
