export function Avatar({ url, name }: { url: string | null | undefined; name: string }) {
    if (!url) {
        return <span className="avatar avatar-fallback">{name.trim().charAt(0).toUpperCase() || '?'}</span>;
    }
    // Avatars come from Google and Supabase storage; plain <img> avoids configuring every host for next/image.
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="avatar" src={url} alt="" referrerPolicy="no-referrer" />;
}
