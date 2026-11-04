'use client';

import { useEffect, useMemo, useState, useTransition, type FormEvent } from 'react';
import { createClient } from '@/app/lib/supabase/client';
import { SPOTS_BUCKET } from '@/app/lib/storage';
import type { FormState, ShelterImage } from '@/app/lib/types';
import { ConfirmDelete } from '@/app/components/ConfirmDelete';
import { Thumb } from '@/app/components/Thumb';
import { FilterBar, matchesQuery, useSearchQuery } from '@/app/components/filters';
import { createImage, deleteImage, updateImage } from './actions';

type Editing = ShelterImage | 'new' | null;

export function ImagesManager({ images }: { images: ShelterImage[] }) {
    const [editing, setEditing] = useState<Editing>(null);
    const [query, setQuery] = useSearchQuery();
    const rows = useMemo(() => images.filter((i) => matchesQuery(query, i.name, i.breed)), [images, query]);

    return (
        <>
            <FilterBar
                query={query} onQuery={setQuery} placeholder="Search name or breed"
                shown={rows.length} total={images.length}
                actions={editing === null && <button className="btn btn-primary btn-sm" onClick={() => setEditing('new')}>New image</button>}
            />

            {editing !== null && (
                <ImageForm key={editing === 'new' ? 'new' : editing.id} image={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />
            )}

            <div className="table-wrap">
                <table className="data">
                    <thead>
                        <tr>
                            <th style={{ width: 52 }}></th>
                            <th>Name</th>
                            <th>Breed</th>
                            <th>Age</th>
                            <th>Caption</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((img) => (
                            <tr key={img.id} className={editing !== 'new' && editing?.id === img.id ? 'editing' : undefined}>
                                <td><Thumb url={img.image_url} /></td>
                                <td><b>{img.name ?? 'Unnamed'}</b></td>
                                <td>{img.breed ?? '—'}</td>
                                <td className="nowrap">{img.age ?? '—'}</td>
                                <td><div className="truncate" title={img.caption ?? ''}>{img.caption ?? '—'}</div></td>
                                <td>
                                    <div className="row-actions">
                                        <button className="btn btn-sm" onClick={() => setEditing(img)}>Edit</button>
                                        <ConfirmDelete title={`Delete “${img.name ?? 'this image'}”?`} action={deleteImage.bind(null, img.id)}>
                                            <p>Removes the cat from the Adopt page and deletes the uploaded file. This can&apos;t be undone.</p>
                                        </ConfirmDelete>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {rows.length === 0 && <tr><td colSpan={6} className="muted">{images.length === 0 ? 'No images yet.' : 'No images match.'}</td></tr>}
                    </tbody>
                </table>
            </div>
        </>
    );
}

function ImageForm({ image, onDone }: { image: ShelterImage | null; onDone: () => void }) {
    const [state, setState] = useState<FormState>({ error: null });
    const [pending, startTransition] = useTransition();
    const [preview, setPreview] = useState<string | null>(null);

    useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

    // Upload with the browser client first (the file never passes through our server),
    // then hand the public URL to the Server Action that writes the row.
    const onSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const file = formData.get('file');
        formData.delete('file');
        const hasFile = file instanceof File && file.size > 0;

        if (!hasFile && !image) return setState({ error: 'Choose an image to upload.' });
        if (hasFile && !file.type.startsWith('image/')) return setState({ error: 'That file isn’t an image.' });

        startTransition(async () => {
            const supabase = createClient();
            let uploaded: string | null = null;

            if (hasFile) {
                const ext = (file.name.split('.').pop() ?? '').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
                const path = `shelter/${crypto.randomUUID()}.${ext}`;
                const { error } = await supabase.storage.from(SPOTS_BUCKET).upload(path, file, { contentType: file.type });
                if (error) return setState({ error: `Upload failed: ${error.message}` });
                uploaded = path;
                formData.set('image_url', supabase.storage.from(SPOTS_BUCKET).getPublicUrl(path).data.publicUrl);
            }

            const res = image ? await updateImage(image.id, formData) : await createImage(formData);
            setState(res);
            if (res.error) {
                // Don't leave an orphaned upload behind when the row couldn't be saved.
                if (uploaded) await supabase.storage.from(SPOTS_BUCKET).remove([uploaded]);
                return;
            }
            onDone();
        });
    };

    return (
        <form className="card form inline-form" onSubmit={onSubmit}>
            <h3>{image ? `Edit “${image.name ?? 'image'}”` : 'New image'}</h3>
            <div className="edit-layout" style={{ gridTemplateColumns: 'minmax(0, 1fr) 180px' }}>
                <div className="form">
                    <label className="field">
                        <span>{image ? 'Replace image' : 'Image *'}</span>
                        <input
                            className="input" name="file" type="file" accept="image/*" required={!image}
                            onChange={(e) => {
                                const f = e.target.files?.[0];
                                setPreview(f ? URL.createObjectURL(f) : null);
                            }}
                        />
                    </label>
                    <div className="form-row">
                        <label className="field">
                            <span>Name</span>
                            <input className="input" name="name" defaultValue={image?.name ?? ''} />
                        </label>
                        <label className="field">
                            <span>Breed</span>
                            <input className="input" name="breed" defaultValue={image?.breed ?? ''} />
                        </label>
                        <label className="field">
                            <span>Age</span>
                            <input className="input" name="age" placeholder="e.g. 2 years" defaultValue={image?.age ?? ''} />
                        </label>
                    </div>
                    <label className="field">
                        <span>Caption</span>
                        <input className="input" name="caption" defaultValue={image?.caption ?? ''} />
                    </label>
                    <label className="field">
                        <span>Description</span>
                        <textarea className="textarea" name="description" rows={3} defaultValue={image?.description ?? ''} />
                    </label>
                </div>
                <Thumb url={preview ?? image?.image_url} className="preview" />
            </div>
            <div className="form-actions">
                <button className="btn btn-primary" type="submit" disabled={pending}>
                    {pending ? 'Saving…' : image ? 'Save changes' : 'Create image'}
                </button>
                <button className="btn" type="button" onClick={onDone}>Cancel</button>
                {state.error && <span className="error">{state.error}</span>}
            </div>
        </form>
    );
}
