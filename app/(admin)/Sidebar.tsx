'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from '@/app/actions';
import { Avatar } from '@/app/components/Avatar';

const LINKS = [
    { href: '/', label: 'Overview' },
    { href: '/users', label: 'Users' },
    { href: '/cats', label: 'Cats' },
    { href: '/votes', label: 'Votes' },
];

export function Sidebar({ email, name, avatarUrl }: { email: string; name: string; avatarUrl: string | null }) {
    const pathname = usePathname();
    const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

    return (
        <aside className="sidebar">
            <div className="brand display">Bodega Admin</div>
            <nav className="nav">
                {LINKS.map((l) => (
                    <Link key={l.href} href={l.href} className={isActive(l.href) ? 'active' : undefined}>
                        {l.label}
                    </Link>
                ))}
            </nav>
            <div className="me">
                <div className="me-row">
                    <Avatar url={avatarUrl} name={name} />
                    <div style={{ minWidth: 0 }}>
                        <div className="me-email"><b>{name}</b></div>
                        <div className="me-email muted" title={email}>{email}</div>
                    </div>
                </div>
                <form action={signOut}>
                    <button className="btn btn-sm" type="submit">Sign out</button>
                </form>
            </div>
        </aside>
    );
}
