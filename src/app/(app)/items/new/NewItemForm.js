"use client";

import { useActionState, useState } from "react";
import { createClient } from "@/lib/supabaseClient";
import { createItemGeneric } from "@/lib/actions";

const initialState = { error: null };

export default function NewItemForm({ categories, warehouses }) {
  const [state, formAction, pending] = useActionState(createItemGeneric, initialState);
  const [photoUrl, setPhotoUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);

  async function handlePhotoChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const supabase = createClient();
      const path = `${Date.now()}-${file.name}`;
      const { error } = await supabase.storage.from("item-photos").upload(path, file, { upsert: true });
      if (error) throw error;
      const { data } = supabase.storage.from("item-photos").getPublicUrl(path);
      setPhotoUrl(data.publicUrl);
    } catch (err) {
      setUploadError(err.message || "Photo upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="photo_url" value={photoUrl} />

      <div>
        <label className="text-xs text-muted">Category</label>
        <select name="category_slug" required className="mt-1 w-full rounded-lg border border-line-strong px-2 py-2 text-sm">
          <option value="">Choose a category…</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>{c.name}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-xs text-muted">Photo (optional)</label>
        <div className="mt-1 flex items-center gap-3">
          {photoUrl ? (
            <img src={photoUrl} alt="" className="h-14 w-14 rounded-lg object-cover" />
          ) : (
            <div className="h-14 w-14 rounded-lg bg-chip-alt" />
          )}
          <input type="file" accept="image/*" onChange={handlePhotoChange} className="text-xs" />
        </div>
        {uploading ? <p className="mt-1 text-xs text-faint">Uploading…</p> : null}
      </div>

      <div>
        <label className="text-xs text-muted">Item name / code</label>
        <input name="code" required className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm" />
      </div>
      <div>
        <label className="text-xs text-muted">Description</label>
        <input name="name" required className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-xs text-muted">Size (cm)</label>
          <input name="size_cm" placeholder="e.g. 60 X 60" className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="text-xs text-muted">Packaging</label>
          <input name="packaging" placeholder="e.g. 1.44 sq.m / 4 pcs per box" className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm" />
        </div>
      </div>
      <div>
        <label className="text-xs text-muted">Extra description</label>
        <textarea name="description" rows={2} className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm" />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="text-xs text-muted">Brand</label>
          <input name="attr_brand" className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="text-xs text-muted">Type</label>
          <input name="attr_type" className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="text-xs text-muted">Style</label>
          <input name="attr_style" className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm" />
        </div>
      </div>

      <div className="rounded-lg border border-line p-3">
        <p className="mb-2 text-xs font-medium text-muted">Opening stock (optional)</p>
        <div className="grid grid-cols-3 gap-2">
          <input name="opening_qty" type="number" min="0" placeholder="Quantity" className="rounded-lg border border-line-strong px-3 py-2 text-sm" />
          <select name="opening_warehouse_id" className="rounded-lg border border-line-strong px-2 py-2 text-sm">
            <option value="">Warehouse…</option>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>{w.name}</option>
            ))}
          </select>
          <input name="opening_bay" placeholder="Bay (e.g. L6)" className="rounded-lg border border-line-strong px-3 py-2 text-sm" />
        </div>
      </div>

      {uploadError ? <p className="text-sm text-bad">{uploadError}</p> : null}
      {state?.error ? <p className="text-sm text-bad">{state.error}</p> : null}

      <button disabled={pending} className="rounded-lg bg-ink px-4 py-2 text-sm text-white disabled:opacity-60">
        {pending ? "Adding…" : "Add item"}
      </button>
    </form>
  );
}