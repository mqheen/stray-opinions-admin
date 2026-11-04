import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSessionProfile } from '@/app/lib/auth';
import { fetchAll } from '@/app/lib/fetch-all';
import { fmtDateTime, fullName } from '@/app/lib/format';
import type { Generation } from '@/app/lib/types';
import { Thumb } from '@/app/components/Thumb';
import { Tag } from '@/app/components/StatusTag';
import { KindTag, VoteMark } from '@/app/components/KindTag';
import { CatEditor, CatForm, SaveButton } from '../CatForm';
import { DeleteCatButton } from '../DeleteCatButton';
import { updateCat } from '../actions';

type Profile = { id: string; first_name: string | null; last_name: string | null };

export default async function EditCatPage({ params }: PageProps<'/cats/[id]'>) {
    const id = Number((await params).id);
    if (!Number.isSafeInteger(id)) notFound();

    const { supabase } = await getSessionProfile();
    const [{ data: cat }, votes] = await Promise.all([
        supabase.from('generations').select('*').eq('id', id).maybeSingle<Generation>(),
        fetchAll<{ id: number; user_id: string | null; value: number; created_at: string }>((from, to) =>
            supabase.from('votes').select('id, user_id, value, created_at')
                .eq('generation_id', id).order('created_at', { ascending: false }).order('id').range(from, to)),
    ]);
    if (!cat) notFound();

    const profileIds = [...new Set([cat.user_id, ...votes.map((v) => v.user_id)].filter((x): x is string => !!x))];
    const { data: profiles } = profileIds.length
        ? await supabase.from('profiles').select('id, first_name, last_name').in('id', profileIds)
        : { data: [] as Profile[] };
    const names = new Map(((profiles ?? []) as Profile[]).map((p) => [p.id, fullName(p)]));

    const up = votes.filter((v) => v.value > 0).length;
    const down = votes.length - up;
    const name = cat.cat_name ?? 'Unnamed';

    return (
        <CatEditor action={updateCat.bind(null, cat.id)}>
            <div className="page-head">
                <div>
                    <div className="small"><Link href="/cats">← Cats</Link></div>
                    <h1>{name}</h1>
                </div>
                <div className="form-actions">
                    <Link className="btn" href={`/requests?generation_id=${cat.id}`}>Requests</Link>
                    <SaveButton label="Save changes" />
                </div>
            </div>

            <div className="edit-layout">
                <div className="card">
                    <CatForm initial={cat} />
                </div>

                <div className="stack">
                    <div className="card">
                        <Thumb url={cat.image_url} className="preview" />
                        <dl className="kv" style={{ marginTop: 10 }}>
                            <dt>Status</dt><dd>{cat.is_published ? <Tag tone="mint">Live</Tag> : <Tag tone="butter">Draft</Tag>}</dd>
                            <dt>Kind</dt><dd><KindTag kind={cat.kind} /></dd>
                            <dt>Posted by</dt><dd>{cat.user_id ? names.get(cat.user_id) ?? '—' : '—'}</dd>
                            <dt>Created</dt><dd>{fmtDateTime(cat.created_at)}</dd>
                            {cat.location && (<><dt>Location</dt><dd>{cat.location}</dd></>)}
                            {cat.tone && (<><dt>Tone</dt><dd>{cat.tone}</dd></>)}
                            <dt>Score</dt><dd><b>{up - down > 0 ? '+' : ''}{up - down}</b> <span className="muted">(▲ {up} · ▼ {down})</span></dd>
                        </dl>
                    </div>

                    <div className="card">
                        <h2>Saved text &amp; prompts</h2>
                        <h3>The roast</h3>
                        <pre className="prompt-box">{cat.tip || '—'}</pre>
                        <h3>Prompt</h3>
                        <pre className="prompt-box">{cat.prompt || '—'}</pre>
                        <h3>Image prompt</h3>
                        <pre className="prompt-box">{cat.image_prompt || '—'}</pre>
                        <div className="small muted">Model: {cat.model ?? '—'}</div>
                    </div>

                    <div className="card">
                        <h2>Votes ({votes.length})</h2>
                        {votes.length === 0 ? <p className="muted">No votes yet.</p> : (
                            <ul className="list">
                                {votes.map((v) => (
                                    <li key={v.id}>
                                        <VoteMark value={v.value} />
                                        <span style={{ flex: 1 }}>{v.user_id ? names.get(v.user_id) ?? '—' : '—'}</span>
                                        <span className="small muted nowrap">{fmtDateTime(v.created_at)}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            </div>

            <div className="page-foot">
                <DeleteCatButton id={cat.id} name={name} />
            </div>
        </CatEditor>
    );
}
