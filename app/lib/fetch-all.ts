import type { PostgrestError } from '@supabase/supabase-js';

const PAGE = 1000;

// PostgREST caps responses at 1000 rows, so page through to get complete counts.
// The query passed in must have a stable .order() for the pages to line up.
export async function fetchAll<T>(
    page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: PostgrestError | null }>
): Promise<T[]> {
    const rows: T[] = [];
    for (let from = 0; ; from += PAGE) {
        const { data, error } = await page(from, from + PAGE - 1);
        if (error) throw new Error(error.message);
        rows.push(...(data ?? []));
        if (!data || data.length < PAGE) return rows;
    }
}
