'use client';

import { useState } from 'react';
import { CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { SegToggle } from '@/app/components/filters';

const C = { red: '#F26B5B', butter: '#FFE8A3', sky: '#CFE4FF', ink: '#26211F', muted: '#6b625d', hair: '#e6dccf' };

const tooltipBox = {
    background: '#fffdf9', border: `1.5px solid ${C.ink}`, borderRadius: 6, fontSize: 12, padding: '6px 9px', color: C.ink,
};

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '±0');
const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

type Metric = 'cats' | 'votes';
const METRIC_OPTIONS: { value: Metric; label: string }[] = [{ value: 'cats', label: 'Cats' }, { value: 'votes', label: 'Votes' }];

/* ---------- neighborhood leaderboard (replaces the transit diagram) ---------- */

export type NeighborhoodRow = { name: string; cats: number; votes: number; score: number };
type RankBy = Metric | 'score';

export function Leaderboard({ rows }: { rows: NeighborhoodRow[] }) {
    const [metric, setMetric] = useState<Metric>('cats');
    const [rankBy, setRankBy] = useState<RankBy>('cats');

    if (rows.length === 0) return <p className="muted">No cats with a neighborhood yet.</p>;

    // Ties fall back to the other numbers, then the name, so the order is stable.
    const sorted = [...rows].sort((a, b) =>
        b[rankBy] - a[rankBy] || b.cats - a.cats || b.votes - a.votes || a.name.localeCompare(b.name));
    const max = Math.max(1, ...rows.map((r) => r[metric]));

    return (
        <>
            <div className="chart-controls">
                <SegToggle
                    label="Bar length" value={metric} options={METRIC_OPTIONS}
                    onChange={(m) => { setMetric(m); setRankBy(m); }}
                />
                <label className="small">
                    Rank by{' '}
                    <select className="select" value={rankBy} onChange={(e) => setRankBy(e.target.value as RankBy)}>
                        <option value="cats">Cats</option>
                        <option value="votes">Votes</option>
                        <option value="score">Net score</option>
                    </select>
                </label>
            </div>
            <ol className="lb">
                {sorted.map((r, i) => (
                    <li key={r.name} className="lb-row has-tip" tabIndex={0}>
                        <span className="lb-rank muted">{i + 1}</span>
                        <span className="lb-name">{r.name}</span>
                        <span className="lb-track">
                            <span
                                className="lb-fill"
                                style={{ width: `${(r[metric] / max) * 100}%`, background: metric === 'cats' ? C.sky : C.butter }}
                            />
                        </span>
                        <span className="tip" role="tooltip">
                            <b>{r.name}</b>
                            <span>{plural(r.cats, 'cat')} · {plural(r.votes, 'vote')}</span>
                            <span>Net score {signed(r.score)}</span>
                        </span>
                    </li>
                ))}
            </ol>
        </>
    );
}

/* ---------- last 14 days ---------- */

export type DayRow = { day: string; cats: number; votes: number };

const dayShort = (day: string) =>
    new Date(`${day.slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' });

export function DailyLine({ days }: { days: DayRow[] }) {
    const [metric, setMetric] = useState<Metric>('cats');
    if (days.length === 0) return <p className="muted">No activity yet.</p>;

    return (
        <>
            <div className="chart-controls">
                <SegToggle label="Line shows" value={metric} options={METRIC_OPTIONS} onChange={setMetric} />
            </div>
            <div style={{ width: '100%', height: 220 }}>
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={days} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
                        <CartesianGrid stroke={C.hair} vertical={false} />
                        <XAxis dataKey="day" tickFormatter={dayShort} tick={{ fontSize: 11, fill: C.muted }} tickLine={false} axisLine={{ stroke: C.hair }} interval="preserveStartEnd" minTickGap={24} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: C.muted }} tickLine={false} axisLine={false} />
                        <Tooltip
                            cursor={{ stroke: C.muted, strokeDasharray: '3 3' }}
                            content={({ active, payload }) => {
                                const d = active ? (payload?.[0]?.payload as DayRow | undefined) : undefined;
                                if (!d) return null;
                                return (
                                    <div style={tooltipBox}>
                                        <b>{dayShort(d.day)}</b>
                                        <div>{plural(d.cats, 'cat')}</div>
                                        <div>{plural(d.votes, 'vote')}</div>
                                    </div>
                                );
                            }}
                        />
                        <Line
                            type="monotone" dataKey={metric} stroke={metric === 'cats' ? C.red : C.ink} strokeWidth={2.5}
                            dot={{ r: 3, fill: '#fffdf9', stroke: C.ink, strokeWidth: 1.5 }} activeDot={{ r: 5 }} isAnimationActive={false}
                        />
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </>
    );
}

/* ---------- spotted vs AI-made ---------- */

export function KindDonut({ cats, votes }: { cats: { spotted: number; generated: number }; votes: { spotted: number; generated: number } }) {
    const [metric, setMetric] = useState<Metric>('cats');
    const data = metric === 'cats' ? cats : votes;
    const total = data.spotted + data.generated;
    const rows = [
        { name: 'AI-made', value: data.generated, color: C.red },
        { name: 'Spotted', value: data.spotted, color: C.butter },
    ];
    const pct = (v: number) => (total > 0 ? `${Math.round((v / total) * 100)}%` : '—');

    return (
        <>
            <div className="chart-controls">
                <SegToggle label="Split by" value={metric} options={METRIC_OPTIONS} onChange={setMetric} />
            </div>
            {total === 0 ? <p className="muted">No {metric} yet.</p> : (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 120, height: 120, flex: 'none' }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={rows} dataKey="value" nameKey="name" innerRadius={34} outerRadius={56} paddingAngle={2} stroke={C.ink} strokeWidth={1.5} isAnimationActive={false}>
                                    {rows.map((r) => <Cell key={r.name} fill={r.color} />)}
                                </Pie>
                                <Tooltip
                                    content={({ active, payload }) => {
                                        const p = active ? payload?.[0] : undefined;
                                        if (!p) return null;
                                        const v = Number(p.value);
                                        return <div style={tooltipBox}><b>{p.name}</b><div>{plural(v, metric === 'cats' ? 'cat' : 'vote')} · {pct(v)}</div></div>;
                                    }}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="legend" style={{ flexDirection: 'column', margin: 0 }}>
                        {rows.map((r) => (
                            <span key={r.name}><i className="swatch" style={{ background: r.color }} />{r.name}</span>
                        ))}
                    </div>
                </div>
            )}
        </>
    );
}
