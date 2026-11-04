import Link from 'next/link';
import { CatEditor, CatForm, SaveButton } from '../CatForm';
import { createCat } from '../actions';

export default function NewCatPage() {
    return (
        <CatEditor action={createCat}>
            <div className="page-head">
                <h1>New cat</h1>
                <div className="form-actions">
                    <Link className="btn" href="/cats">Cancel</Link>
                    <SaveButton label="Create cat" />
                </div>
            </div>
            <div className="card" style={{ maxWidth: 820 }}>
                <CatForm />
            </div>
        </CatEditor>
    );
}
