type Named = { first_name?: string | null; last_name?: string | null } | null | undefined;

export function fullName(p: Named, fallback = '—') {
    const name = [p?.first_name, p?.last_name].filter(Boolean).join(' ').trim();
    return name || fallback;
}

export function streakTitle(streak: number | null | undefined) {
    const n = streak ?? 0;
    if (n >= 30) return 'Mayor';
    if (n >= 14) return 'Block captain';
    if (n >= 7) return 'Local';
    if (n >= 3) return 'Regular';
    return 'New in town';
}

export function fmtDate(iso: string | null | undefined) {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function fmtDateTime(iso: string | null | undefined) {
    if (!iso) return '—';
    return new Date(iso).toLocaleString('en-US', {
        month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
    });
}

// YYYY-MM-DD in the viewer's local time, to match <input type="date">.
export function localDay(iso: string) {
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function fmtTokens(r: { prompt_tokens: number | null; completion_tokens: number | null }) {
    if (r.prompt_tokens === null && r.completion_tokens === null) return '—';
    return `${r.prompt_tokens ?? '?'} in / ${r.completion_tokens ?? '?'} out`;
}
