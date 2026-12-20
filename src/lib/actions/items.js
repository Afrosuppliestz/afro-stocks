"use server";

import { createClient } from "../supabaseServer";
import { createAdminClient } from "../supabaseAdmin";
import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { requireEditor, friendlyError, friendlyDbError, parseAttributes, parseLowStockThreshold } from "./shared";

async function insertItemRow(categorySlug, formData) {
  const supabase = await createClient();

  if (!categorySlug) return { error: "Choose a category." };

  const { data: category } = await supabase
    .from("categories")
    .select("id")
    .eq("slug", categorySlug)
    .single();

  if (!category) return { error: "That category doesn't exist." };

  const { data: item, error } = await supabase
    .from("items")
    .insert({
      code: formData.get("code"),
      name: formData.get("name"),
      category_id: category.id,
      description: formData.get("description") || null,
      size_cm: formData.get("size_cm") || null,
      packaging: formData.get("packaging") || null,
      photo_url: formData.get("photo_url") || null,
      attributes: parseAttributes(formData),
      low_stock_threshold: parseLowStockThreshold(formData),
    })
    .select()
    .single();

  if (error) return { error: friendlyDbError(error) };

  const openingQty = Number(formData.get("opening_qty") || 0);
  const warehouseId = formData.get("opening_warehouse_id");
  if (openingQty > 0 && warehouseId) {
    const { error: ledgerError } = await supabase.from("stock_ledger").insert({
      item_id: item.id,
      warehouse_id: warehouseId,
      bay: formData.get("opening_bay") || null,
      qty_delta: openingQty,
      reason: "opening_balance",
    });
    // Don't fail the whole item creation over this, but don't hide it either -
    // previously this error was silently discarded.
    if (ledgerError) {
      return { item, error: `Item saved, but opening stock couldn't be recorded: ${friendlyDbError(ledgerError)}` };
    }
  }

  return { item };
}

export async function createItem(categorySlug, formData) {
  try {
    await requireEditor();
    const result = await insertItemRow(categorySlug, formData);
    if (result.error) return { error: result.error };
    revalidatePath("/");
    revalidatePath(`/categories/${categorySlug}`);
    redirect(`/categories/${categorySlug}`);
  } catch (err) {
    unstable_rethrow(err); // let real redirects/navigation through untouched
    return { error: friendlyError(err) };
  }
}

export async function createItemGeneric(prevState, formData) {
  try {
    await requireEditor();
    const categorySlug = formData.get("category_slug");
    const result = await insertItemRow(categorySlug, formData);
    if (result.error) return { error: result.error };
    revalidatePath("/");
    revalidatePath(`/categories/${categorySlug}`);
    redirect(`/categories/${categorySlug}`);
  } catch (err) {
    unstable_rethrow(err);
    return { error: friendlyError(err) };
  }
}

export async function updateItem(categorySlug, itemId, formData) {
  try {
    await requireEditor();
    const supabase = await createClient();

    const { error } = await supabase
      .from("items")
      .update({
        code: formData.get("code"),
        name: formData.get("name"),
        description: formData.get("description") || null,
        size_cm: formData.get("size_cm") || null,
        packaging: formData.get("packaging") || null,
        photo_url: formData.get("photo_url") || null,
        attributes: parseAttributes(formData),
        low_stock_threshold: parseLowStockThreshold(formData),
        updated_at: new Date().toISOString(),
      })
      .eq("id", itemId);

    if (error) return { error: friendlyDbError(error) };

    revalidatePath("/");
    revalidatePath(`/categories/${categorySlug}`);
    redirect(`/categories/${categorySlug}`);
  } catch (err) {
    unstable_rethrow(err);
    return { error: friendlyError(err) };
  }
}

export async function archiveItem(categorySlug, itemId) {
  try {
    await requireEditor();
    const supabase = await createClient();
    const { error } = await supabase.from("items").update({ active: false }).eq("id", itemId);
    if (error) return { error: friendlyDbError(error) };
    revalidatePath(`/categories/${categorySlug}`);
    redirect(`/categories/${categorySlug}`);
  } catch (err) {
    unstable_rethrow(err);
    return { error: friendlyError(err) };
  }
}

// Hides one or more items that are no longer stocked - this never touches
// stock_ledger or any past sale/transfer/hold record, it only stops the
// item showing up in search, the catalog, and new transactions.
export async function archiveItems(prevState, formData) {
  try {
    const profile = await requireEditor();
    const supabase = await createClient();

    let ids;
    try {
      ids = JSON.parse(formData.get("item_ids") || "[]");
    } catch {
      return { error: "Something went wrong reading the item list - please try again." };
    }
    if (!Array.isArray(ids) || ids.length === 0) {
      return { error: "Select at least one item to archive." };
    }

    const { data: archived, error } = await supabase
      .from("items")
      .update({ active: false })
      .in("id", ids)
      .select("code");

    if (error) return { error: friendlyDbError(error) };

    await createAdminClient().from("audit_log").insert({
      actor_id: profile.id,
      action: "items_archived",
      target_type: "item",
      detail: `${profile.display_name} archived ${archived.length} item${archived.length === 1 ? "" : "s"}: ${archived
        .map((i) => i.code)
        .join(", ")}`,
    });

    revalidatePath("/stock");
    revalidatePath("/categories");
    revalidatePath("/");
    return { ok: true, count: archived.length };
  } catch (err) {
    unstable_rethrow(err);
    return { error: friendlyError(err) };
  }
}
