import { getSessionProfile } from '@/app/lib/auth';
import { fetchAll } from '@/app/lib/fetch-all';
import type { ShelterImage } from '@/app/lib/types';
import { ImagesManager } from './ImagesManager';

export default async function ImagesPage() {
    const { supabase } = await getSessionProfile();
    const images = await fetchAll<ShelterImage>((from, to) =>
        supabase.from('images').select('*').order('created_at', { ascending: false }).order('id').range(from, to));

    return (
        <>
            <div className="page-head">
                <h1>Images</h1>
                <span className="muted">{images.length} total</span>
            </div>
            <p className="lede muted">Shelter cats shown on the Adopt page. Uploads go to the <span className="mono">spots</span> bucket under <span className="mono">shelter/</span>.</p>
            <ImagesManager images={images} />
        </>
    );
}
