import { CatForm } from '../CatForm';
import { createCat } from '../actions';

export default function NewCatPage() {
    return (
        <>
            <div className="page-head"><h1>New cat</h1></div>
            <div className="card" style={{ maxWidth: 820 }}>
                <CatForm action={createCat} submitLabel="Create cat" />
            </div>
        </>
    );
}
