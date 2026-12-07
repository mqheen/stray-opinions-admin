'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from '@/app/actions';
import { Avatar } from '@/app/components/Avatar';

const SECTIONS: { title: string | null; links: { href: string; label: string }[] }[] = [
    { title: null, links: [{ href: '/', label: 'Overview' }] },
    { title: 'Content', links: [{ href: '/cats', label: 'Cats' }, { href: '/votes', label: 'Votes' }, { href: '/images', label: 'Images' }] },
    {
        title: 'Pipeline',
        links: [
            { href: '/chains', label: 'Chains' },
            { href: '/mixes', label: 'Mixes' },
            { href: '/terms', label: 'Terms' },
            { href: '/examples', label: 'Examples' },
            { href: '/models', label: 'Models' },
        ],
    },
    { title: 'Logs', links: [{ href: '/requests', label: 'Requests' }, { href: '/responses', label: 'Responses' }] },
    { title: 'People', links: [{ href: '/users', label: 'Users' }, { href: '/access', label: 'Access' }] },
];

export function Sidebar({ email, name, avatarUrl }: { email: string; name: string; avatarUrl: string | null }) {
    const pathname = usePathname();
    const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

    return (
        <aside className="sidebar">
            <div className="brand display">Stray Opinions Admin</div>
            <nav className="nav">
                {SECTIONS.map((section) => (
                    <div key={section.title ?? 'top'} className="nav-section">
                        {section.title && <div className="nav-title">{section.title}</div>}
                        {section.links.map((l) => (
                            <Link key={l.href} href={l.href} className={isActive(l.href) ? 'active' : undefined}>
                                {l.label}
                            </Link>
                        ))}
                    </div>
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
