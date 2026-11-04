import Link from 'next/link';
import type { AdminInsights, AdminStats } from '@/app/lib/types';
import { Thumb } from '@/app/components/Thumb';

const n = (v: number | null | undefined) => (v ?? 0).toLocaleString('en-US');
const signed = (v: number) => (v > 0 ? `+${v}` : v < 0 ? `−${Math.abs(v)}` : '±0');
const pct = (part: number, whole: number) => (whole > 0 ? `${Math.round((part / whole) * 100)}%` : '—');

/* ---------- 1. Headline tiles ---------- */

function Tile({ label, value, sub, note }: { label: string; value: string; sub?: string; note?: string }) {
    return (
        <div className="tile">
            <div className="tile-label">{label}</div>
            <div className="tile-value">{value}</div>
            {sub && <div className="tile-sub">{sub}</div>}
            {note && <div className="tile-note muted small">{note}</div>}
        </div>
    );
}

export function StatTiles({ stats, drafts }: { stats: AdminStats; drafts: number | null }) {
    return (
        <section className="tiles" aria-label="Headline stats">
            <Tile label="Users" value={n(stats.users)} />
            <Tile
                label="Cats" value={n(stats.generations)}
                sub={`${n(stats.generated)} AI-made · ${n(stats.spotted)} spotted`}
                note={drafts === null ? undefined : `${n(drafts)} draft${drafts === 1 ? '' : 's'}`}
            />
            <Tile label="Votes" value={n(stats.votes)} sub={`${n(stats.upvotes)} ▲ · ${n(stats.downvotes)} ▼`} />
        </section>
    );
}

/* ---------- 3. What the cats say ---------- */

export function TipWords({ words }: { words: NonNullable<AdminInsights['tip_words']> }) {
    if (words.length === 0) return <p className="muted">No roasts yet.</p>;
    const counts = words.map((w) => w.n);
    const min = Math.min(...counts);
    const max = Math.max(...counts);
    const size = (c: number) => (max === min ? 20 : 14 + ((c - min) / (max - min)) * 14);

    return (
        <div className="word-cloud">
            {words.map((w) => (
                <span
                    key={w.word}
                    className="sticker"
                    title={`“${w.word}” appears ${w.n}×`}
                    style={{ fontSize: size(w.n) }}
                >
                    {w.word}
                    <span className="sticker-count">{w.n}</span>
                </span>
            ))}
        </div>
    );
}

const TRAIN_COLORS: Record<string, { bg: string; fg: string }> = {};
const paint = (lines: string, bg: string, fg = '#ffffff') => {
    for (const l of lines) TRAIN_COLORS[l] = { bg, fg };
};
paint('123', '#EE352E');
paint('456', '#00933C');
paint('7', '#B933AD');
paint('ACE', '#0039A6');
paint('BDFM', '#FF6319');
paint('G', '#6CBE45');
paint('JZ', '#996633');
paint('L', '#A7A9AC');
paint('NQRW', '#FCCC0A', '#26211F');
paint('S', '#808183');

export function Trains({ trains }: { trains: NonNullable<AdminInsights['trains']> }) {
    return (
        <section className="card">
            <h2 className="section-title">Trains the cats talk about</h2>
            {trains.length === 0 ? (
                <p className="muted">No trains mentioned yet.</p>
            ) : (
                <ul className="train-list">
                    {trains.map((t) => {
                        const c = TRAIN_COLORS[t.line] ?? { bg: '#808183', fg: '#ffffff' };
                        return (
                            <li key={t.line}>
                                <span className="bullet" style={{ background: c.bg, color: c.fg }}>{t.line}</span>
                                <span>{t.n} mention{t.n === 1 ? '' : 's'}</span>
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}

/* ---------- 4. When the city votes ---------- */

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const hourLabel = (h: number) => `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? 'a' : 'p'}`;
const hourLong = (h: number) => `${hourLabel(h)}m`;

const CELL = 18;
const PITCH = CELL + 2;
const LEFT = 34;
const TOP = 16;

export function PunchCard({ heat }: { heat: NonNullable<AdminInsights['vote_heat']> }) {
    const grid = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
    for (const c of heat) if (grid[c.dow] && c.hour >= 0 && c.hour < 24) grid[c.dow][c.hour] += c.n;

    let best = { dow: -1, hour: -1, n: 0 };
    grid.forEach((row, dow) => row.forEach((v, hour) => { if (v > best.n) best = { dow, hour, n: v }; }));
    const max = best.n;
    const opacity = (v: number) => (max > 0 ? 0.15 + 0.85 * (v / max) : 0);

    return (
        <div className="punch-wrap">
            <svg width={LEFT + 24 * PITCH} height={TOP + 7 * PITCH} role="img" aria-label="Votes by day of week and hour">
                {Array.from({ length: 8 }, (_, i) => i * 3).map((h) => (
                    <text key={h} x={LEFT + h * PITCH} y={11} fontSize={11} fill="#6b625d">{hourLabel(h)}</text>
                ))}
                {grid.map((row, dow) => (
                    <g key={dow}>
                        <text x={0} y={TOP + dow * PITCH + 13} fontSize={11} fontWeight={700} fill="#26211F">{DAYS[dow]}</text>
                        {row.map((v, hour) => (
                            <rect
                                key={hour}
                                x={LEFT + hour * PITCH} y={TOP + dow * PITCH} width={CELL} height={CELL} rx={3}
                                fill={v > 0 ? '#F26B5B' : '#FFF7EE'} fillOpacity={v > 0 ? opacity(v) : 1}
                                stroke={v > 0 ? 'none' : '#e6dccf'} strokeWidth={1}
                            >
                                <title>{`${DAY_NAMES[dow]} ${hourLong(hour)}: ${v} vote${v === 1 ? '' : 's'}`}</title>
                            </rect>
                        ))}
                    </g>
                ))}
            </svg>
            <div className="punch-side">
                <p className="punch-caption">
                    {max > 0 ? <>Busiest: <b>{DAY_NAMES[best.dow]} {hourLong(best.hour)}</b> <span className="muted">({best.n} vote{best.n === 1 ? '' : 's'})</span></> : 'No votes yet.'}
                </p>
                <div className="heat-legend small muted">
                    Fewer
                    {[0, 0.25, 0.5, 0.75, 1].map((t) => (
                        <i key={t} style={t === 0
                            ? { background: '#FFF7EE', border: '1px solid #e6dccf' }
                            : { background: '#F26B5B', opacity: 0.15 + 0.85 * t }} />
                    ))}
                    More
                </div>
                <p className="small muted">New York time.</p>
            </div>
        </div>
    );
}

/* ---------- 5. Cat of the day ---------- */

// The last N calendar days in New York, oldest first, as YYYY-MM-DD (matching the RPC).
function lastDaysNY(count: number) {
    const today = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(new Date());
    const [y, m, d] = today.split('-').map(Number);
    return Array.from({ length: count }, (_, i) =>
        new Date(Date.UTC(y, m - 1, d - (count - 1 - i))).toISOString().slice(0, 10));
}

const dayLabel = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', {
    timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric',
});

export function WinnersStrip({ winners }: { winners: NonNullable<AdminInsights['daily_winners']> }) {
    const byDay = new Map(winners.map((w) => [w.day.slice(0, 10), w]));

    return (
        <div className="winners">
            {lastDaysNY(14).map((day) => {
                const w = byDay.get(day);
                return w ? (
                    <Link key={day} href={`/cats/${w.id}`} className="flyer">
                        <span className="date-sticker">{dayLabel(day)}</span>
                        <Thumb url={w.image_url} className="flyer-img" />
                        <div className="flyer-name">{w.cat_name ?? 'Unnamed'}</div>
                        <div className="small muted flyer-hood">{w.neighborhood ?? '—'}</div>
                        <div className="small"><b>{signed(w.score)}</b></div>
                    </Link>
                ) : (
                    <div key={day} className="flyer flyer-empty">
                        <span className="date-sticker">{dayLabel(day)}</span>
                        <div className="flyer-img" />
                        <div className="small muted">No votes</div>
                    </div>
                );
            })}
        </div>
    );
}

/* ---------- 6. Vibe check + approval ---------- */

export function VibeCheck({ vibes }: { vibes: NonNullable<AdminInsights['vibes']> }) {
    if (vibes.length === 0) return <p className="muted">No cats yet.</p>;
    const rows = [...vibes].sort((a, b) => b.cats - a.cats);
    const max = Math.max(...rows.map((r) => r.cats));

    return (
        <div className="hbars">
            {rows.map((r) => (
                <div key={r.vibe} className="hbar-row has-tip" tabIndex={0}>
                    <span className="hbar-label">{r.vibe}</span>
                    <div className="hbar-track">
                        <div className="hbar-fill" style={{ width: `${(r.cats / max) * 100}%` }} />
                    </div>
                    <span className="tip" role="tooltip">
                        <b>{r.vibe}</b>
                        <span>{n(r.cats)} cat{r.cats === 1 ? '' : 's'} · net score {signed(r.score)}</span>
                    </span>
                </div>
            ))}
        </div>
    );
}

export function Approval({ rows }: { rows: NonNullable<AdminInsights['approval']> }) {
    if (rows.length === 0) return <p className="muted">No votes yet.</p>;
    const sorted = [...rows].sort((a, b) => b.up + b.down - (a.up + a.down));

    return (
        <div className="hbars">
            {sorted.map((r) => {
                const total = r.up + r.down;
                return (
                    <div key={r.neighborhood} className="hbar-row approval-row has-tip" tabIndex={0}>
                        <span className="hbar-label">{r.neighborhood}</span>
                        <div className="split">
                            {r.up > 0 && <div className="split-up" style={{ flexGrow: r.up }} />}
                            {r.down > 0 && <div className="split-down" style={{ flexGrow: r.down }} />}
                        </div>
                        <span className="split-pct"><b>{pct(r.up, total)}</b></span>
                        <span className="tip" role="tooltip">
                            <b>{r.neighborhood}</b>
                            <span>{n(r.up)} ▲ · {n(r.down)} ▼ ({n(total)} vote{total === 1 ? '' : 's'})</span>
                        </span>
                    </div>
                );
            })}
            <div className="legend">
                <span><i className="swatch" style={{ background: 'var(--mint)' }} />Upvotes</span>
                <span><i className="swatch" style={{ background: 'var(--red)' }} />Downvotes</span>
            </div>
        </div>
    );
}

/* ---------- 7. Spotted vs AI-made scorecard ---------- */

const KIND_LABEL = { generated: 'AI-made', spotted: 'Spotted' } as const;

export function KindScorecard({ perf }: { perf: NonNullable<AdminInsights['kind_perf']> }) {
    const get = (kind: 'generated' | 'spotted') => perf.find((p) => p.kind === kind) ?? { kind, cats: 0, votes: 0, up: 0 };
    const rows = [get('generated'), get('spotted')];
    const vpc = (r: { cats: number; votes: number }) => (r.cats > 0 ? r.votes / r.cats : 0);
    const [ai, spotted] = rows.map(vpc);

    let headline: string;
    if (ai === 0 && spotted === 0) headline = 'No votes on either kind yet.';
    else if (spotted === 0) headline = 'Only AI-made cats have votes so far.';
    else if (ai === 0) headline = 'Only spotted cats have votes so far.';
    else if (Math.abs(ai - spotted) < 0.05) headline = 'AI-made and spotted cats get about the same votes per cat.';
    else if (ai > spotted) headline = `AI-made cats get ${(ai / spotted).toFixed(1)}× more votes per cat than spotted ones.`;
    else headline = `Spotted cats get ${(spotted / ai).toFixed(1)}× more votes per cat than AI-made ones.`;

    return (
        <>
            <p className="headline">{headline}</p>
            <table className="data compact">
                <thead>
                    <tr><th>Kind</th><th className="num">Cats</th><th className="num">Votes</th><th className="num">Votes / cat</th><th className="num">Approval</th></tr>
                </thead>
                <tbody>
                    {rows.map((r) => (
                        <tr key={r.kind}>
                            <td><span className={`tag tag-${r.kind}`}>{KIND_LABEL[r.kind]}</span></td>
                            <td className="num">{n(r.cats)}</td>
                            <td className="num">{n(r.votes)}</td>
                            <td className="num">{vpc(r).toFixed(1)}</td>
                            <td className="num">{pct(r.up, r.votes)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </>
    );
}
