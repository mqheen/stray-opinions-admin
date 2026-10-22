'use client';

import {
    Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, Pie, PieChart,
    ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import type { AdminStats } from '@/app/lib/types';

const C = { red: '#F26B5B', butter: '#FFE8A3', mint: '#BFE8D4', sky: '#CFE4FF', ink: '#26211F' };
const MUTED = '#6b625d';
const GRID = '#e6dccf';
const axisTick = { fill: MUTED, fontSize: 11 };
const tooltipStyle = {
    contentStyle: { background: '#fffdf9', border: `1.5px solid ${C.ink}`, borderRadius: 6, fontSize: 12 },
    labelStyle: { fontWeight: 800, color: C.ink },
    itemStyle: { color: C.ink },
};

function shortDay(day: string) {
    const [, m, d] = day.slice(0, 10).split('-').map(Number);
    return `${m}/${d}`;
}

// Cats and votes differ in scale by an order of magnitude, so they get two
// stacked charts on a shared x-axis rather than one dual-axis chart.
export function DayCharts({ data }: { data: NonNullable<AdminStats['by_day']> }) {
    const rows = data.map((d) => ({ ...d, label: shortDay(d.day) }));
    if (rows.length === 0) return <p className="muted">No activity yet.</p>;

    const series = [
        { key: 'cats', name: 'Cats posted', color: C.red },
        { key: 'votes', name: 'Votes cast', color: C.ink },
    ] as const;

    return (
        <div className="stack" style={{ gap: 6 }}>
            {series.map((s) => (
                <div key={s.key}>
                    <p className="chart-label">
                        <span className="swatch" style={{ background: s.color, verticalAlign: -1 }} /> {s.name}
                    </p>
                    <ResponsiveContainer width="100%" height={110}>
                        <LineChart data={rows} margin={{ top: 6, right: 12, bottom: 0, left: -18 }}>
                            <CartesianGrid stroke={GRID} vertical={false} />
                            <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={{ stroke: C.ink }} interval="preserveStartEnd" />
                            <YAxis allowDecimals={false} tick={axisTick} tickLine={false} axisLine={false} width={44} />
                            <Tooltip {...tooltipStyle} cursor={{ stroke: MUTED, strokeDasharray: '3 3' }} />
                            <Line
                                type="monotone" dataKey={s.key} name={s.name} stroke={s.color} strokeWidth={2}
                                dot={false} activeDot={{ r: 4, stroke: '#fffdf9', strokeWidth: 2 }} isAnimationActive={false}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            ))}
        </div>
    );
}

export function NeighborhoodChart({ data }: { data: { neighborhood: string; cats: number; score: number }[] }) {
    if (data.length === 0) return <p className="muted">No neighborhoods yet.</p>;

    return (
        <ResponsiveContainer width="100%" height={Math.max(120, data.length * 28 + 30)}>
            <BarChart data={data} layout="vertical" margin={{ top: 0, right: 64, bottom: 0, left: 0 }} barCategoryGap={4}>
                <CartesianGrid stroke={GRID} horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={axisTick} tickLine={false} axisLine={{ stroke: C.ink }} />
                <YAxis type="category" dataKey="neighborhood" width={120} tick={{ ...axisTick, fill: C.ink }} tickLine={false} axisLine={false} />
                <Tooltip {...tooltipStyle} cursor={{ fill: 'rgba(38,33,31,0.05)' }} />
                <Bar dataKey="score" name="Score" fill={C.red} stroke={C.ink} strokeWidth={1.5} radius={[0, 4, 4, 0]} isAnimationActive={false}>
                    <LabelList dataKey="cats" position="right" fill={MUTED} fontSize={11} formatter={(v) => `${v} cats`} />
                </Bar>
            </BarChart>
        </ResponsiveContainer>
    );
}

// Ordered low → high; mint and sky are kept apart since they're nearly identical.
const STREAKS = [
    { key: 'new_in_town', label: 'New in town', range: '<3', color: C.butter },
    { key: 'regular', label: 'Regular', range: '3–6', color: C.mint },
    { key: 'local', label: 'Local', range: '7–13', color: C.red },
    { key: 'block_captain', label: 'Block captain', range: '14–29', color: C.sky },
    { key: 'mayor', label: 'Mayor', range: '30+', color: C.ink },
] as const;

export function StreakBar({ data }: { data: AdminStats['streak_titles'] }) {
    const rows = STREAKS.map((s) => ({ ...s, value: data?.[s.key] ?? 0 }));
    const total = rows.reduce((sum, r) => sum + r.value, 0);
    if (total === 0) return <p className="muted">No users yet.</p>;

    return (
        <>
            <div className="stackbar" role="img" aria-label="Users by streak title">
                {rows.filter((r) => r.value > 0).map((r) => (
                    <div key={r.key} title={`${r.label}: ${r.value}`} style={{ flexGrow: r.value, background: r.color }} />
                ))}
            </div>
            <div className="legend">
                {rows.map((r) => (
                    <span key={r.key}>
                        <i className="swatch" style={{ background: r.color }} />
                        {r.label} <span className="muted">({r.range})</span> <b>{r.value}</b>
                    </span>
                ))}
            </div>
        </>
    );
}

export function KindDonut({ spotted, generated }: { spotted: number; generated: number }) {
    const total = spotted + generated;
    if (total === 0) return <p className="muted">No cats yet.</p>;
    const rows = [
        { name: 'AI-made', value: generated, color: C.red },
        { name: 'Spotted', value: spotted, color: C.butter },
    ];
    const pct = (v: number) => `${Math.round((v / total) * 100)}%`;

    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 120, height: 120, flex: 'none' }}>
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie data={rows} dataKey="value" nameKey="name" innerRadius={34} outerRadius={56} paddingAngle={2} stroke={C.ink} strokeWidth={1.5} isAnimationActive={false}>
                            {rows.map((r) => <Cell key={r.name} fill={r.color} />)}
                        </Pie>
                        <Tooltip {...tooltipStyle} />
                    </PieChart>
                </ResponsiveContainer>
            </div>
            <div className="legend" style={{ flexDirection: 'column', margin: 0 }}>
                {rows.map((r) => (
                    <span key={r.name}>
                        <i className="swatch" style={{ background: r.color }} />
                        {r.name} <b>{r.value.toLocaleString('en-US')}</b> <span className="muted">{pct(r.value)}</span>
                    </span>
                ))}
            </div>
        </div>
    );
}
