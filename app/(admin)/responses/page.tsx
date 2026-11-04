import { getSessionProfile } from '@/app/lib/auth';
import { fetchAll } from '@/app/lib/fetch-all';
import type { LlmResponse } from '@/app/lib/types';
import { ResponsesTable, type ResponseRow } from './ResponsesTable';

type Row = Pick<LlmResponse, 'id' | 'request_id' | 'model_id' | 'response_text' | 'prompt_tokens' | 'completion_tokens' | 'latency_ms' | 'error' | 'created_at'> & {
    prompt_chain_steps: { name: string } | null;
    llm_models: { model_id: string; display_name: string | null } | null;
};

const SEARCH_CHARS = 2000;

export default async function ResponsesPage() {
    const { supabase } = await getSessionProfile();
    const responses = await fetchAll<Row>((from, to) => supabase.from('llm_responses')
        .select('id, request_id, model_id, response_text, prompt_tokens, completion_tokens, latency_ms, error, created_at, prompt_chain_steps(name), llm_models(model_id, display_name)')
        .order('created_at', { ascending: false }).order('id', { ascending: false }).range(from, to)
        .overrideTypes<Row[], { merge: false }>());

    const rows: ResponseRow[] = responses.map((r) => ({
        id: r.id,
        request_id: r.request_id,
        model_id: r.model_id,
        model: r.llm_models ? r.llm_models.display_name ?? r.llm_models.model_id : null,
        step: r.prompt_chain_steps?.name ?? null,
        // Capped so the payload stays small; the full text is on the request page.
        // Search on this page covers these first characters only.
        response_text: r.response_text ? r.response_text.slice(0, SEARCH_CHARS) : null,
        prompt_tokens: r.prompt_tokens,
        completion_tokens: r.completion_tokens,
        latency_ms: r.latency_ms,
        error: r.error,
        created_at: r.created_at,
    }));

    return (
        <>
            <div className="page-head">
                <h1>Responses</h1>
                <span className="muted">{rows.length.toLocaleString('en-US')} total</span>
            </div>
            <ResponsesTable responses={rows} />
        </>
    );
}
