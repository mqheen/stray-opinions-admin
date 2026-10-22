import type { Kind } from '@/app/lib/types';

export function KindTag({ kind }: { kind: Kind }) {
    return <span className={`tag tag-${kind}`}>{kind === 'generated' ? 'AI-made' : 'Spotted'}</span>;
}

export function VoteMark({ value }: { value: number }) {
    return value > 0
        ? <span className="vote vote-up" aria-label="Upvote">▲</span>
        : <span className="vote vote-down" aria-label="Downvote">▼</span>;
}
