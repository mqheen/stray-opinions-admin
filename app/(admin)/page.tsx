import { getSessionProfile } from '@/app/lib/auth';
import type { AdminInsights, AdminStats } from '@/app/lib/types';
import { KindDonut } from './OverviewCharts';
import { MAPPED_NEIGHBORHOODS, TransitDiagram } from './TransitDiagram';
import {
    Approval, Board, KindScorecard, PunchCard, Receipt, TipWords, Trains, VibeCheck, WinnersStrip,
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

    const neighborhoods = stats.by_neighborhood ?? [];
    const offMap = neighborhoods
        .filter((r) => !r.neighborhood || !MAPPED_NEIGHBORHOODS.has(r.neighborhood))
        .reduce((sum, r) => sum + r.cats, 0);

    return (
        <div className="overview">
            <div className="page-head"><h1>Overview</h1></div>

            <Board stats={stats} drafts={drafts} />

            <section className="card">
                <h2 className="section-title">Where the cats are</h2>
                <TransitDiagram stats={neighborhoods} />
                <div className="legend">
                    <span><i className="swatch round" style={{ background: 'var(--mint)' }} />Net score above 0</span>
                    <span><i className="swatch round" style={{ background: 'var(--red)' }} />Net score below 0</span>
                    <span><i className="swatch round" style={{ background: 'var(--paper)' }} />Even, or no cats</span>
                    <span className="muted">Bigger station = more cats.</span>
                    {offMap > 0 && <span className="muted">Not on the map: {offMap} cat{offMap === 1 ? '' : 's'} with no or unknown neighborhood.</span>}
                </div>
            </section>

            <div className="grid ov-2-1">
                <section className="card">
                    <h2 className="section-title">What the cats say</h2>
                    <p className="small muted section-sub">Most-used words in the cats&apos; roasts.</p>
                    <TipWords words={insights.tip_words ?? []} />
                </section>
                <Trains trains={insights.trains ?? []} />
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
                    <p className="small muted section-sub">Cats per vibe, with net score.</p>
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
                    <KindDonut spotted={stats.spotted ?? 0} generated={stats.generated ?? 0} />
                    <KindScorecard perf={insights.kind_perf ?? []} />
                </section>
                <section className="card receipt-card">
                    <h2 className="section-title">Text stats</h2>
                    <Receipt stats={insights.text_stats} />
                </section>
            </div>
        </div>
    );
}
