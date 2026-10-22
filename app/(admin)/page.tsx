import Link from 'next/link';
import { getSessionProfile } from '@/app/lib/auth';
import type { AdminStats } from '@/app/lib/types';
import { Thumb } from '@/app/components/Thumb';
import { DayCharts, KindDonut, NeighborhoodChart, StreakBar } from './OverviewCharts';

const n = (v: number | null | undefined) => (v ?? 0).toLocaleString('en-US');

export default async function OverviewPage() {
    const { supabase } = await getSessionProfile();
    const { data, error } = await supabase.rpc('admin_stats');
    const stats = data as AdminStats | null;

    if (error || !stats) {
        return (
            <>
                <div className="page-head"><h1>Overview</h1></div>
                <p className="error">Couldn&apos;t load stats{error ? `: ${error.message}` : '.'}</p>
            </>
        );
    }

    const neighborhoods = [...(stats.by_neighborhood ?? [])]
        .map((r) => ({ ...r, neighborhood: r.neighborhood ?? 'Unknown' }))
        .sort((a, b) => b.score - a.score);
    const models = [...(stats.by_model ?? [])].sort((a, b) => b.cats - a.cats);

    return (
        <>
            <div className="page-head"><h1>Overview</h1></div>

            <div className="tiles">
                <div className="card tile">
                    <div className="label">Users</div>
                    <div className="value display">{n(stats.users)}</div>
                    <div className="small muted">{n(stats.profiles_complete)} with complete profiles</div>
                </div>
                <div className="card tile">
                    <div className="label">Cats</div>
                    <div className="value display">{n(stats.generations)}</div>
                    <div className="small muted">{n(stats.generated)} AI-made · {n(stats.spotted)} spotted</div>
                </div>
                <div className="card tile">
                    <div className="label">Votes</div>
                    <div className="value display">{n(stats.votes)}</div>
                    <div className="small muted">▲ {n(stats.upvotes)} up · ▼ {n(stats.downvotes)} down</div>
                </div>
                <div className="card tile">
                    <div className="label">Active streaks</div>
                    <div className="value display">{n(stats.active_streaks)}</div>
                    <div className="small muted">users with streak &gt; 0</div>
                </div>
            </div>

            <div className="grid grid-2" style={{ marginBottom: 14 }}>
                <section className="card">
                    <h2>Cats and votes, last 14 days</h2>
                    <DayCharts data={stats.by_day ?? []} />
                </section>
                <section className="card">
                    <h2>Neighborhood leaderboard</h2>
                    <NeighborhoodChart data={neighborhoods} />
                </section>
            </div>

            <section className="card" style={{ marginBottom: 14 }}>
                <h2>Top 5 cats</h2>
                {(stats.top_cats ?? []).length === 0 ? (
                    <p className="muted">No votes yet.</p>
                ) : (
                    <div className="top-cats">
                        {(stats.top_cats ?? []).slice(0, 5).map((c) => (
                            <Link key={c.id} href={`/cats/${c.id}`} className="cat-card">
                                <Thumb url={c.image_url} className="ph" />
                                <div className="body">
                                    <div className="name">{c.cat_name ?? 'Unnamed'}</div>
                                    <div className="small muted">{c.neighborhood ?? '—'}</div>
                                    <div className="small"><b>{c.score > 0 ? '+' : ''}{c.score}</b> score</div>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </section>

            <div className="grid grid-3">
                <section className="card">
                    <h2>Streak titles</h2>
                    <StreakBar data={stats.streak_titles} />
                </section>
                <section className="card">
                    <h2>Spotted vs AI-made</h2>
                    <KindDonut spotted={stats.spotted ?? 0} generated={stats.generated ?? 0} />
                </section>
                <section className="card">
                    <h2>Models used</h2>
                    {models.length === 0 ? (
                        <p className="muted">No models recorded.</p>
                    ) : (
                        <table className="data compact">
                            <thead><tr><th>Model</th><th className="num">Cats</th></tr></thead>
                            <tbody>
                                {models.map((m) => (
                                    <tr key={m.model ?? 'none'}>
                                        <td>{m.model ?? <span className="muted">none (spotted)</span>}</td>
                                        <td className="num">{n(m.cats)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </section>
            </div>
        </>
    );
}
