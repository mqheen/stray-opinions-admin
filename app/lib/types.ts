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
    tip: string | null;
    tone: string | null;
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
