const INK = '#26211F';
const PAPER = '#FFF7EE';
const MUTED = '#6b625d';
const RED = '#F26B5B';
const BUTTER = '#FFE8A3';
const MINT = '#BFE8D4';
const SKY = '#CFE4FF';

// One straight line per borough, top to bottom.
const LINES = [
    {
        borough: 'Manhattan',
        color: RED,
        stations: [
            'Morningside Heights', 'Harlem', 'Upper West Side', 'Upper East Side', "Hell's Kitchen",
            'Chelsea', 'West Village', 'East Village', 'Lower East Side', 'Chinatown',
        ],
    },
    { borough: 'Brooklyn', color: BUTTER, stations: ['Williamsburg', 'Bushwick', 'Greenpoint', 'Park Slope'] },
    { borough: 'Queens', color: MINT, stations: ['Astoria', 'Long Island City', 'Jackson Heights', 'Flushing'] },
    { borough: 'The Bronx', color: SKY, stations: ['The Bronx'] },
    { borough: 'Staten Island', color: SKY, stations: ['Staten Island'] },
];

export const MAPPED_NEIGHBORHOODS = new Set(LINES.flatMap((l) => l.stations));

// viewBox units. The SVG renders ~745px wide at a 1024px window (scale ~0.745),
// so 16.5-unit station names land at ~12.3px.
const W = 1000;
const LINE_GAP = 90;
const FIRST_LINE_Y = 64; // room for Manhattan's above-the-line labels
const H = FIRST_LINE_Y + LINE_GAP * (LINES.length - 1) + 58;

const BULLET_X = 8;
const BULLET_W = 140;
const BULLET_H = 28;
const STATIONS_START = BULLET_X + BULLET_W + 16;
const STATIONS_END = W - 8;

const R_MIN = 5;
const R_MAX = 16;
const R_EMPTY = 4;
const NAME_SIZE = 16.5;
const DETAIL_SIZE = 14;
const ALTERNATE_ABOVE = 6; // more stations than this → alternate labels above/below

export type NeighborhoodStat = { neighborhood: string | null; cats: number; score: number };

function signed(n: number) {
    return n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '±0';
}

export function TransitDiagram({ stats }: { stats: NeighborhoodStat[] }) {
    const byName = new Map(stats.filter((s) => s.neighborhood).map((s) => [s.neighborhood!, s]));
    const maxCats = Math.max(1, ...stats.map((s) => s.cats));

    return (
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Transit diagram of cats by neighborhood" style={{ display: 'block' }}>
            {LINES.map((line, li) => {
                const y = FIRST_LINE_Y + li * LINE_GAP;
                // Each station sits in the middle of an equal slot, so a lone station centers on its line.
                const slot = (STATIONS_END - STATIONS_START) / line.stations.length;
                const alternate = line.stations.length > ALTERNATE_ABOVE;

                return (
                    <g key={line.borough}>
                        <g strokeLinecap="round">
                            <line x1={BULLET_X + BULLET_H} x2={W - BULLET_X} y1={y} y2={y} stroke={INK} strokeWidth={10} />
                            <line x1={BULLET_X + BULLET_H} x2={W - BULLET_X} y1={y} y2={y} stroke={line.color} strokeWidth={6} />
                        </g>

                        <rect x={BULLET_X} y={y - BULLET_H / 2} width={BULLET_W} height={BULLET_H} rx={BULLET_H / 2}
                            fill={line.color} stroke={INK} strokeWidth={2} />
                        <text x={BULLET_X + BULLET_W / 2} y={y + 5.5} textAnchor="middle" fontSize={17} fontWeight={800}
                            letterSpacing={0.4} fill={INK} style={{ fontVariant: 'all-small-caps' }}>
                            {line.borough}
                        </text>

                        {line.stations.map((name, si) => {
                            const x = STATIONS_START + slot * (si + 0.5);
                            const stat = byName.get(name);
                            const cats = stat?.cats ?? 0;
                            const score = stat?.score ?? 0;
                            const r = cats > 0 ? R_MIN + (R_MAX - R_MIN) * Math.sqrt(cats / maxCats) : R_EMPTY;
                            const fill = cats > 0 && score > 0 ? MINT : cats > 0 && score < 0 ? RED : PAPER;
                            const detail = cats > 0 ? `${cats} cat${cats === 1 ? '' : 's'} · ${signed(score)}` : null;

                            // Below: name then detail. Above (mirrored): name nearest the circle, detail over it.
                            const above = alternate && si % 2 === 1;
                            const nameY = above ? y - R_MAX - 9 : y + R_MAX + 18;
                            const detailY = above ? nameY - 17 : nameY + 17;

                            return (
                                <g key={name}>
                                    <title>{`${name}: ${detail ?? 'no cats yet'}`}</title>
                                    <circle cx={x} cy={y} r={r} fill={fill} stroke={INK} strokeWidth={cats > 0 ? 2 : 1.5} />
                                    <text x={x} y={nameY} textAnchor="middle" fontSize={NAME_SIZE}
                                        fontWeight={cats > 0 ? 700 : 600} fill={cats > 0 ? INK : MUTED}>
                                        {name}
                                    </text>
                                    {detail && (
                                        <text x={x} y={detailY} textAnchor="middle" fontSize={DETAIL_SIZE} fill={MUTED}>{detail}</text>
                                    )}
                                </g>
                            );
                        })}
                    </g>
                );
            })}
        </svg>
    );
}
