"use server";

import crypto from "node:crypto";
import { createClient } from "../supabaseServer";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { requireEditor, friendlyError, friendlyDbError, parseLines } from "./shared";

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

// Logs new stock arriving for one or more items in a single submission -
// a dedicated multi-line entry point for receiving, separate from the
// quick single-item +/- adjustment on an item's edit page. Not gated by
// approval: only sales, holds, and transfers go through that workflow.
export async function recordStockIn(prevState, formData) {
  try {
    const profile = await requireEditor();
    const supabase = await createClient();

    const warehouseId = formData.get("warehouse_id");
    const bay = formData.get("bay") || null;
    const note = formData.get("note") || null;

    if (!warehouseId) {
      return { error: "Choose which warehouse this stock is going into." };
    }

    const parsed = parseLines(formData);
    if (parsed.error) return { error: parsed.error };

    const batchId = crypto.randomUUID();
    const rows = parsed.lines.map((line) => ({
      item_id: line.item_id,
      warehouse_id: warehouseId,
      bay,
      qty_delta: line.quantity,
      reason: "adjustment_in",
      created_by: profile.id,
      batch_id: batchId,
      note,
    }));

    const { error } = await supabase.from("stock_ledger").insert(rows);

    if (error) return { error: friendlyDbError(error) };

    revalidatePath("/stock-in");
    revalidatePath("/");
    revalidatePath("/reports/stock-in");
    return { ok: true };
  } catch (err) {
    unstable_rethrow(err);
    return { error: friendlyError(err) };
  }
}
