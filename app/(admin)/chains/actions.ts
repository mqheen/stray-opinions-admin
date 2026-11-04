'use server';

import { setActive } from '@/app/lib/crud';

export async function setChainActive(id: number, isActive: boolean) {
    return setActive('prompt_chains', id, isActive, ['/chains', `/chains/${id}`, '/mixes']);
}
