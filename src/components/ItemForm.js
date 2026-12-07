"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabaseClient";

export default function ItemForm({
  mode,
  categorySlug,
  item,
  warehouses,
  onSubmit,
  onArchive,
}) {
  const [photoUrl, setPhotoUrl] = useState(item?.photo_url || "");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);

  async function handlePhotoChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const supabase = createClient();
      const path = `${Date.now()}-${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from("item-photos")
        .upload(path, file, { upsert: true });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from("item-photos").getPublicUrl(path);
      setPhotoUrl(data.publicUrl);
    } catch (err) {
      setError(err.message || "Photo upload failed.");
    } finally {
      setUploading(false);
    }
  }

  const attrs = item?.attributes || {};

  return (
    <form action={onSubmit} className="flex flex-col gap-3">
      <input type="hidden" name="photo_url" value={photoUrl} />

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

      <Field label="Item name / code" name="code" defaultValue={item?.code} required />
      <Field label="Description" name="name" defaultValue={item?.name} required />
      <Field label="Size (cm)" name="size_cm" defaultValue={item?.size_cm} placeholder="e.g. 60 X 60" />
      <Field label="Packaging" name="packaging" defaultValue={item?.packaging} placeholder="e.g. 1.44 sq.m / 4 pcs per box" />
      <div>
        <label className="text-xs text-muted">Extra description</label>
        <textarea
          name="description"
          defaultValue={item?.description}
          rows={2}
          className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm"
        />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Field label="Brand" name="attr_brand" defaultValue={attrs.brand} />
        <Field label="Type" name="attr_type" defaultValue={attrs.type} />
        <Field label="Style" name="attr_style" defaultValue={attrs.style} />
      </div>

      <div>
        <label className="text-xs text-muted">Low stock threshold (optional)</label>
        <input
          name="low_stock_threshold"
          type="number"
          min="0"
          defaultValue={item?.low_stock_threshold ?? ""}
          placeholder="e.g. 10 - leave blank to never flag this item"
          className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 font-mono text-sm"
        />
      </div>

      {mode === "new" ? (
        <div className="rounded-lg border border-line p-3">
          <p className="mb-2 text-xs font-medium text-muted">Opening stock (optional)</p>
          <div className="grid grid-cols-3 gap-2">
            <input
              name="opening_qty"
              type="number"
              min="0"
              placeholder="Quantity"
              className="rounded-lg border border-line-strong px-3 py-2 text-sm"
            />
            <select name="opening_warehouse_id" className="rounded-lg border border-line-strong px-2 py-2 text-sm">
              <option value="">Warehouse…</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
            <input
              name="opening_bay"
              placeholder="Bay (e.g. L6)"
              className="rounded-lg border border-line-strong px-3 py-2 text-sm"
            />
          </div>
        </div>
      ) : null}

      {error ? <p className="text-sm text-bad">{error}</p> : null}

      <div className="flex gap-2">
        <button type="submit" className="rounded-lg bg-ink px-4 py-2 text-sm text-white">
          {mode === "new" ? "Add item" : "Save changes"}
        </button>
        {mode === "edit" && onArchive ? (
          <button
            formAction={onArchive}
            className="rounded-lg border border-red-200 px-4 py-2 text-sm text-bad"
          >
            Remove item
          </button>
        ) : null}
      </div>
    </form>
  );
}

function Field({ label, name, defaultValue, required, placeholder }) {
  return (
    <div>
      <label className="text-xs text-muted">{label}</label>
      <input
        name={name}
        defaultValue={defaultValue}
        required={required}
        placeholder={placeholder}
        className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm"
      />
    </div>
  );
}
