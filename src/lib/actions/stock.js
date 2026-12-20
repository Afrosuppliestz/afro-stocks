"use server";

import { createClient } from "../supabaseServer";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { requireEditor, friendlyError, friendlyDbError } from "./shared";

export async function adjustStock(prevState, formData) {
  try {
    const profile = await requireEditor();
    const supabase = await createClient();

    const itemId = formData.get("item_id");
    const quantity = Number(formData.get("quantity"));
    const direction = formData.get("direction"); // 'in' | 'out'
    const warehouseId = formData.get("warehouse_id");
    const bay = formData.get("bay") || null;

    if (!itemId) {
      return { error: "Missing item reference — please reload the page and try again." };
    }
    if (!quantity || quantity <= 0 || !warehouseId) {
      return { error: "Enter a quantity and choose a warehouse." };
    }

    const { error } = await supabase.from("stock_ledger").insert({
      item_id: itemId,
      warehouse_id: warehouseId,
      bay,
      qty_delta: direction === "out" ? -quantity : quantity,
      reason: direction === "out" ? "adjustment_out" : "adjustment_in",
      created_by: profile.id,
    });

    // Previously this error was ignored, so the form claimed success even
    // when nothing was actually saved (e.g. blocked by a database policy).
    if (error) return { error: friendlyDbError(error) };

    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    unstable_rethrow(err);
    return { error: friendlyError(err) };
  }
}
