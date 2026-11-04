import type { RequestStatus } from '@/app/lib/types';

export function StatusTag({ status }: { status: RequestStatus }) {
    return <span className={`tag tag-status-${status}`}>{status}</span>;
}

export function Tag({ children, tone }: { children: React.ReactNode; tone?: 'sky' | 'butter' | 'mint' | 'red' | 'grey' }) {
    return <span className={`tag${tone ? ` tag-${tone}` : ''}`}>{children}</span>;
}
