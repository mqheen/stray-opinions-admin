export const SPOTS_BUCKET = 'spots';

// Object path inside the spots bucket for one of our own public URLs, or null for any other URL
// (e.g. the seeded Unsplash images), which we must never try to delete.
export function spotsPath(url: string | null | undefined) {
    if (!url) return null;
    const prefix = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${SPOTS_BUCKET}/`;
    return url.startsWith(prefix) ? decodeURIComponent(url.slice(prefix.length).split('?')[0]) : null;
}
