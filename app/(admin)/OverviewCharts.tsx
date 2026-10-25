'use client';

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

const C = { red: '#F26B5B', butter: '#FFE8A3', ink: '#26211F' };
const tooltipStyle = {
    contentStyle: { background: '#fffdf9', border: `1.5px solid ${C.ink}`, borderRadius: 6, fontSize: 12 },
    labelStyle: { fontWeight: 800, color: C.ink },
    itemStyle: { color: C.ink },
};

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
