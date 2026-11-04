import { getSessionProfile } from '@/app/lib/auth';
import { fetchAll } from '@/app/lib/fetch-all';
import type { Term } from '@/app/lib/types';
import { TermsManager } from './TermsManager';

export default async function TermsPage() {
    const { supabase } = await getSessionProfile();
    const terms = await fetchAll<Term>((from, to) =>
        supabase.from('terms').select('*').order('category').order('term').order('id').range(from, to));

    return (
        <>
            <div className="page-head">
                <h1>Terms</h1>
                <span className="muted">{terms.length} total</span>
            </div>
            <p className="lede muted">
                Word lists that chain steps draw from by category (a step&apos;s term category). Higher weight means picked more often.
            </p>
            <TermsManager terms={terms} />
        </>
    );
}
