import { redirect } from 'next/navigation';
import { getSessionProfile } from '@/app/lib/auth';
import { fullName } from '@/app/lib/format';
import { signOut } from '@/app/actions';
import { Sidebar } from './Sidebar';

/*
 * The admin gate is layered:
 *   1. proxy.ts (formerly middleware) only checks that a Supabase session exists,
 *      refreshing it and redirecting to /login if not. It never looks at roles.
 *   2. This layout checks profiles.is_superadmin for the signed-in user and
 *      refuses to render any admin page (children) unless it is true.
 *   3. RLS in the database is the backstop: even if a bug let a non-admin past
 *      the layout, admin_users()/admin_stats() return nothing and writes to
 *      generations/votes are rejected for non-superadmins. Server Actions also
 *      re-check the flag via requireAdmin().
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
    const { user, profile } = await getSessionProfile();
    if (!user) redirect('/login');

    if (profile?.is_superadmin !== true) {
        return (
            <main className="center-screen">
                <div className="card center-card">
                    <h1>Not authorized</h1>
                    <p>
                        You&apos;re signed in as <b>{user.email}</b>, which isn&apos;t an admin account.
                    </p>
                    <form action={signOut}>
                        <button className="btn btn-primary" type="submit">Sign out</button>
                    </form>
                </div>
            </main>
        );
    }

    return (
        <div className="shell">
            <Sidebar
                email={user.email ?? ''}
                name={fullName(profile, user.email ?? 'Admin')}
                avatarUrl={profile.avatar_url ?? user.user_metadata?.avatar_url ?? null}
            />
            <main className="main">{children}</main>
        </div>
    );
}
