import { getSessionProfile } from '@/app/lib/auth';
import { fetchAll } from '@/app/lib/fetch-all';
import type { AccessEntry } from '@/app/lib/types';
import { AccessList } from './AccessList';
import { addDomain, addEmail, deleteDomain, deleteEmail, setDomainActive, setEmailActive } from './actions';

type Row = { id: number; note: string | null; is_active: boolean; created_at: string };

export default async function AccessPage() {
    const { supabase } = await getSessionProfile();

    const [domains, emails] = await Promise.all([
        fetchAll<Row & { domain: string }>((from, to) =>
            supabase.from('allowed_signup_domains').select('id, domain, note, is_active, created_at').order('domain').order('id').range(from, to)),
        fetchAll<Row & { email: string }>((from, to) =>
            supabase.from('whitelisted_emails').select('id, email, note, is_active, created_at').order('email').order('id').range(from, to)),
    ]);

    const domainRows: AccessEntry[] = domains.map(({ domain, ...r }) => ({ ...r, value: domain }));
    const emailRows: AccessEntry[] = emails.map(({ email, ...r }) => ({ ...r, value: email }));
    const open = !domains.some((d) => d.is_active) && !emails.some((e) => e.is_active);

    return (
        <>
            <div className="page-head"><h1>Access</h1></div>
            <div className="card" style={{ marginBottom: 18, maxWidth: 760 }}>
                <p style={{ margin: 0 }}>
                    If both lists are empty, anyone can sign up. Otherwise a new signup must match a domain or be on the whitelist.
                    Existing users are never affected.
                </p>
                <p className="small" style={{ margin: '8px 0 0' }}>
                    {open
                        ? <span className="tag tag-mint">Signups are open to anyone</span>
                        : <span className="tag tag-butter">Signups are restricted</span>}
                    {' '}<span className="muted">Only active entries count.</span>
                </p>
            </div>

            <AccessList
                title="Allowed signup domains"
                placeholder="example.edu"
                inputType="text"
                entries={domainRows}
                addAction={addDomain}
                deleteAction={deleteDomain}
                activeAction={setDomainActive}
            />
            <AccessList
                title="Whitelisted emails"
                placeholder="someone@example.com"
                inputType="email"
                entries={emailRows}
                addAction={addEmail}
                deleteAction={deleteEmail}
                activeAction={setEmailActive}
            />
        </>
    );
}
