import { getSessionProfile } from '@/app/lib/auth';
import type { AdminInsights, AdminStats } from '@/app/lib/types';
import { DailyLine, KindDonut, Leaderboard, type NeighborhoodRow } from './OverviewCharts';
import {
    Approval, KindScorecard, PunchCard, StatTiles, TipWords, Trains, VibeCheck, WinnersStrip,
} from './OverviewSections';

export default async function OverviewPage() {
    const { supabase } = await getSessionProfile();
    const [statsRes, insightsRes, draftsRes] = await Promise.all([
        supabase.rpc('admin_stats'),
        supabase.rpc('admin_insights'),
        supabase.from('generations').select('id', { count: 'exact', head: true }).eq('is_published', false),
    ]);
    const drafts = draftsRes.error ? null : draftsRes.count ?? 0;
    const stats = statsRes.data as AdminStats | null;
    const insights = insightsRes.data as AdminInsights | null;

    if (!stats || !insights) {
        const error = statsRes.error ?? insightsRes.error;
        return (
            <>
                <div className="page-head"><h1>Overview</h1></div>
                <p className="error">Couldn&apos;t load stats{error ? `: ${error.message}` : '.'}</p>
            </>
        );
    }

    // Per-neighborhood cats and net score come from admin_stats; vote counts are up + down from admin_insights.
    const hoods = new Map<string, NeighborhoodRow>();
    for (const r of stats.by_neighborhood ?? []) {
        if (r.neighborhood) hoods.set(r.neighborhood, { name: r.neighborhood, cats: r.cats, votes: 0, score: r.score });
    }
    for (const a of insights.approval ?? []) {
        const row = hoods.get(a.neighborhood) ?? { name: a.neighborhood, cats: 0, votes: 0, score: 0 };
        row.votes = a.up + a.down;
        hoods.set(a.neighborhood, row);
    }

    const kindPerf = (kind: 'spotted' | 'generated') => insights.kind_perf?.find((k) => k.kind === kind)?.votes ?? 0;

    return (
        <div className="overview">
            <div className="page-head"><h1>Overview</h1></div>

            <StatTiles stats={stats} drafts={drafts} />

            <div className="grid grid-2">
                <section className="card">
                    <h2 className="section-title">Cats by neighborhood</h2>
                    <p className="small muted section-sub">Hover a row for the numbers.</p>
                    <Leaderboard rows={[...hoods.values()]} />
                </section>
                <section className="card">
                    <h2 className="section-title">Last 14 days</h2>
                    <p className="small muted section-sub">Hover a point for the day&apos;s numbers.</p>
                    <DailyLine days={stats.by_day ?? []} />
                </section>
            </div>

            <section className="card">
                <h2 className="section-title">When the city votes</h2>
                <PunchCard heat={insights.vote_heat ?? []} />
            </section>

            <section className="card">
                <h2 className="section-title">Cat of the day — last 14 days</h2>
                <WinnersStrip winners={insights.daily_winners ?? []} />
            </section>

            <div className="grid grid-2">
                <section className="card">
                    <h2 className="section-title">Vibe check</h2>
                    <p className="small muted section-sub">Cats per vibe. Hover for net score.</p>
                    <VibeCheck vibes={insights.vibes ?? []} />
                </section>
                <section className="card">
                    <h2 className="section-title">Approval by neighborhood</h2>
                    <p className="small muted section-sub">Share of votes that are upvotes.</p>
                    <Approval rows={insights.approval ?? []} />
                </section>
            </div>

            <div className="grid grid-2">
                <section className="card">
                    <h2 className="section-title">Spotted vs AI-made</h2>
                    <KindDonut
                        cats={{ spotted: stats.spotted ?? 0, generated: stats.generated ?? 0 }}
                        votes={{ spotted: kindPerf('spotted'), generated: kindPerf('generated') }}
                    />
                    <KindScorecard perf={insights.kind_perf ?? []} />
                </section>
                <Trains trains={insights.trains ?? []} />
            </div>

            <section className="card">
                <h2 className="section-title">What the cats say</h2>
                <p className="small muted section-sub">Most-used words in the cats&apos; roasts.</p>
                <TipWords words={insights.tip_words ?? []} />
            </section>
        </div>
    );
}
