import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSessionProfile } from '@/app/lib/auth';
import { fetchAll } from '@/app/lib/fetch-all';
import { fmtDateTime, fmtTokens, fullName } from '@/app/lib/format';
import type { GenerationRequest, LlmResponse } from '@/app/lib/types';
import { Avatar } from '@/app/components/Avatar';
import { KindTag } from '@/app/components/KindTag';
import { StatusTag } from '@/app/components/StatusTag';

type RequestRow = GenerationRequest & {
    profiles: { first_name: string | null; last_name: string | null; avatar_url: string | null } | null;
    prompt_chain_mixes: { id: number; name: string } | null;
};
type ResponseRow = LlmResponse & {
    prompt_chain_steps: { name: string; step_order: number; chain_id: number } | null;
    llm_models: { model_id: string; display_name: string | null } | null;
};

export default async function RequestPage({ params }: PageProps<'/requests/[id]'>) {
    const id = Number((await params).id);
    if (!Number.isSafeInteger(id)) notFound();

    const { supabase } = await getSessionProfile();
    const [{ data: req }, responses] = await Promise.all([
        supabase.from('generation_requests')
            .select('*, profiles(first_name, last_name, avatar_url), prompt_chain_mixes(id, name)')
            .eq('id', id).maybeSingle<RequestRow>(),
        fetchAll<ResponseRow>((from, to) => supabase.from('llm_responses')
            .select('*, prompt_chain_steps(name, step_order, chain_id), llm_models(model_id, display_name)')
            .eq('request_id', id).order('created_at').order('id').range(from, to)
            .overrideTypes<ResponseRow[], { merge: false }>()),
    ]);
    if (!req) notFound();

    const user = req.user_id ? fullName(req.profiles, 'Unknown user') : '—';

    return (
        <>
            <div className="page-head">
                <div>
                    <div className="small"><Link href="/requests">← Requests</Link></div>
                    <h1>Request #{req.id}</h1>
                </div>
                <StatusTag status={req.status} />
            </div>

            <div className="edit-layout">
                <div className="stack">
                    <div className="card">
                        <h2>Inputs</h2>
                        <pre className="prompt-box">{JSON.stringify(req.inputs, null, 2)}</pre>
                        {req.error && (
                            <>
                                <h3 className="error">Error</h3>
                                <pre className="prompt-box error-box">{req.error}</pre>
                            </>
                        )}
                    </div>

                    <div className="section-head"><h2>LLM responses ({responses.length})</h2></div>
                    {responses.length === 0 && <p className="muted">No LLM calls were logged for this request.</p>}
                    {responses.map((r, i) => (
                        <section key={r.id} className="card">
                            <div className="step-head">
                                <span className="step-num">{i + 1}</span>
                                <h2>{r.prompt_chain_steps?.name ?? <span className="muted">Deleted step</span>}</h2>
                                {r.prompt_chain_steps && (
                                    <Link className="small" href={`/chains/${r.prompt_chain_steps.chain_id}`}>chain step {r.prompt_chain_steps.step_order}</Link>
                                )}
                                {r.error && <span className="tag tag-red">error</span>}
                            </div>
                            <div className="step-meta">
                                <span><b>Model</b>{r.llm_models ? r.llm_models.display_name ?? r.llm_models.model_id : '—'}</span>
                                <span><b>Temperature</b>{r.temperature ?? <span className="muted">n/a</span>}</span>
                                <span><b>Latency</b>{r.latency_ms === null ? '—' : `${r.latency_ms.toLocaleString('en-US')} ms`}</span>
                                <span><b>Tokens</b>{fmtTokens(r)}</span>
                                <span><b>At</b>{fmtDateTime(r.created_at)}</span>
                            </div>
                            <h3>Prompt sent</h3>
                            <pre className="prompt-box">{r.prompt_sent || '—'}</pre>
                            <h3>Response</h3>
                            <pre className="prompt-box">{r.response_text || '—'}</pre>
                            {r.error && (
                                <>
                                    <h3 className="error">Error</h3>
                                    <pre className="prompt-box error-box">{r.error}</pre>
                                </>
                            )}
                        </section>
                    ))}
                </div>

                <div className="card">
                    <dl className="kv">
                        <dt>User</dt>
                        <dd><span className="cell-user"><Avatar url={req.profiles?.avatar_url} name={user} />{user}</span></dd>
                        <dt>Kind</dt><dd><KindTag kind={req.kind} /></dd>
                        <dt>Mix</dt>
                        <dd>{req.prompt_chain_mixes ? <Link href={`/mixes/${req.prompt_chain_mixes.id}`}>{req.prompt_chain_mixes.name}</Link> : '—'}</dd>
                        <dt>Started</dt><dd>{fmtDateTime(req.started_at)}</dd>
                        <dt>Finished</dt><dd>{fmtDateTime(req.finished_at)}</dd>
                        <dt>Duration</dt><dd>{req.duration_ms === null ? '—' : `${req.duration_ms.toLocaleString('en-US')} ms`}</dd>
                        <dt>Cat</dt>
                        <dd>{req.generation_id ? <Link href={`/cats/${req.generation_id}`}>Cat #{req.generation_id}</Link> : '—'}</dd>
                    </dl>
                </div>
            </div>
        </>
    );
}

