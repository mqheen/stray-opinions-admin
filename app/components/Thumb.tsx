export function Thumb({ url, className = 'thumb' }: { url: string | null | undefined; className?: string }) {
    if (!url) return <div className={className} />;
    // Image URLs are arbitrary (admins can paste any URL), so skip next/image.
    // eslint-disable-next-line @next/next/no-img-element
    return <img className={className} src={url} alt="" loading="lazy" />;
}
