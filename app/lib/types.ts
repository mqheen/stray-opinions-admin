export type Kind = 'spotted' | 'generated';

export type AdminUser = {
    id: string;
    email: string | null;
    created_at: string;
    last_sign_in_at: string | null;
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
    streak: number | null;
    best_streak: number | null;
    last_active: string | null;
    is_superadmin: boolean | null;
};

export type Generation = {
    id: number;
    user_id: string | null;
    image_url: string | null;
    kind: Kind;
    neighborhood: string | null;
    location: string | null;
    prompt: string | null;
    image_prompt: string | null;
    model: string | null;
    cat_name: string | null;
    bio: string | null;
    tip: string | null; // the roast (column name kept from the old "tips" feature)
    tone: string | null;
    is_published: boolean;
    created_at: string;
};

export type AdminStats = {
    users: number;
    profiles_complete: number;
    generations: number;
    generated: number;
    spotted: number;
    votes: number;
    upvotes: number;
    downvotes: number;
    active_streaks: number;
    by_neighborhood: { neighborhood: string | null; cats: number; score: number }[] | null;
    by_day: { day: string; cats: number; votes: number }[] | null;
    top_cats: { id: number; cat_name: string | null; neighborhood: string | null; image_url: string | null; score: number }[] | null;
    by_model: { model: string | null; cats: number }[] | null;
    streak_titles: { new_in_town: number; regular: number; local: number; block_captain: number; mayor: number } | null;
};

export type FormState = { error: string | null; saved?: boolean };

export type AdminInsights = {
    vote_heat: { dow: number; hour: number; n: number }[] | null;
    vibes: { vibe: string; cats: number; score: number }[] | null;
    approval: { neighborhood: string; up: number; down: number }[] | null;
    kind_perf: { kind: Kind; cats: number; votes: number; up: number }[] | null;
    tip_words: { word: string; n: number }[] | null;
    daily_winners: { day: string; id: number; cat_name: string | null; neighborhood: string | null; image_url: string | null; score: number }[] | null;
    text_stats: {
        avg_bio_chars: number | null;
        avg_tip_chars: number | null;
        longest_tip: string | null;
        shortest_tip: string | null;
    } | null;
    trains: { line: string; n: number }[] | null;
};

// ---------- generation pipeline ----------

export type ModelKind = 'text' | 'vision' | 'image';

export type LlmProvider = {
    id: number;
    name: string;
    base_url: string | null;
    api_key_env: string | null;
    is_active: boolean;
    created_at: string;
};

export type LlmModel = {
    id: number;
    provider_id: number;
    model_id: string;
    display_name: string | null;
    kind: ModelKind;
    supports_temperature: boolean;
    is_active: boolean;
    created_at: string;
};

export type Term = {
    id: number;
    category: string;
    term: string;
    description: string | null;
    weight: number;
    is_active: boolean;
    created_at: string;
};

export type PromptChain = {
    id: number;
    slug: string;
    name: string;
    description: string | null;
    is_active: boolean;
    created_at: string;
};

export type PromptChainStep = {
    id: number;
    chain_id: number;
    step_order: number;
    name: string;
    model_id: number | null;
    system_prompt: string | null;
    prompt_template: string;
    temperature: number | null;
    max_tokens: number | null;
    output_key: string;
    term_category: string | null;
    is_active: boolean;
};

export type PromptChainMix = {
    id: number;
    slug: string;
    name: string;
    description: string | null;
    is_active: boolean;
    updated_at: string;
};

export type PromptChainMixItem = {
    id: number;
    mix_id: number;
    chain_id: number;
    weight: number;
    run_order: number;
    is_enabled: boolean;
};

export const EXAMPLE_KINDS = ['bio', 'tip', 'image_prompt', 'caption'] as const;
export type ExampleKind = (typeof EXAMPLE_KINDS)[number];

export type GenerationExample = {
    id: number;
    kind: ExampleKind;
    neighborhood: string | null;
    input: string | null;
    output: string;
    notes: string | null;
    is_active: boolean;
    created_at: string;
};

export type RequestStatus = 'pending' | 'running' | 'succeeded' | 'failed';

export type GenerationRequest = {
    id: number;
    user_id: string | null;
    mix_id: number | null;
    kind: Kind;
    inputs: unknown;
    status: RequestStatus;
    generation_id: number | null;
    error: string | null;
    started_at: string;
    finished_at: string | null;
    duration_ms: number | null;
};

export type LlmResponse = {
    id: number;
    request_id: number;
    step_id: number | null;
    model_id: number | null;
    prompt_sent: string | null;
    response_text: string | null;
    response_json: unknown;
    temperature: number | null;
    prompt_tokens: number | null;
    completion_tokens: number | null;
    latency_ms: number | null;
    error: string | null;
    created_at: string;
};

// ---------- access & shelter ----------

export type AccessEntry = { id: number; value: string; note: string | null; is_active: boolean; created_at: string };

export type ShelterImage = {
    id: number;
    image_url: string;
    name: string | null;
    breed: string | null;
    age: string | null;
    description: string | null;
    caption: string | null;
    created_at: string;
};
