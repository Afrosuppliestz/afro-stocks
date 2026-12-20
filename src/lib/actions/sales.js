"use server";

import crypto from "node:crypto";
import { createClient } from "../supabaseServer";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { requireEditor, friendlyError, friendlyDbError, parseLines, queueForApproval } from "./shared";

const VALID_RETURN_REASONS = ["damaged", "wrong_item", "changed_mind", "other"];

export async function recordSale(prevState, formData) {
  try {
    const profile = await requireEditor();
    const supabase = await createClient();

    const customerName = formData.get("customer_name");
    const warehouseId = formData.get("warehouse_id");
    const bay = formData.get("bay") || null;

    if (!customerName || !warehouseId) {
      return { error: "Fill in the customer and warehouse." };
    }

    const parsed = parseLines(formData);
    if (parsed.error) return { error: parsed.error };

    const pending = await queueForApproval(
      profile,
      "sale",
      { customer_name: customerName, warehouse_id: warehouseId, bay, lines: parsed.lines },
      `${parsed.lines.length} item(s) to ${customerName}`
    );
    if (pending) return pending;

    const batchId = crypto.randomUUID();
    const rows = parsed.lines.map((line) => ({
      item_id: line.item_id,
      quantity: line.quantity,
      customer_name: customerName,
      warehouse_id: warehouseId,
      bay,
      sold_by: profile.id,
      batch_id: batchId,
    }));

    const { error } = await supabase.from("sales").insert(rows);

    if (error) return { error: friendlyDbError(error) };

    revalidatePath("/sales");
    revalidatePath("/");
    revalidatePath("/reports/sales");
    return { ok: true };
  } catch (err) {
    unstable_rethrow(err);
    return { error: friendlyError(err) };
  }
}

export async function createReturn(prevState, formData) {
  try {
    const profile = await requireEditor();
    const supabase = await createClient();

    const saleId = formData.get("sale_id");
    const quantity = Number(formData.get("quantity"));
    const warehouseId = formData.get("warehouse_id");
    const bay = formData.get("bay") || null;
    const reason = formData.get("reason");
    const note = formData.get("note") || null;

    if (!saleId) return { error: "Missing sale reference - please reload and try again." };
    if (!quantity || quantity <= 0 || !warehouseId) {
      return { error: "Enter a quantity and choose a warehouse." };
    }
    if (!VALID_RETURN_REASONS.includes(reason)) {
      return { error: "Choose a reason for the return." };
    }

    const { error } = await supabase.from("returns").insert({
      sale_id: saleId,
      quantity,
      warehouse_id: warehouseId,
      bay,
      reason,
      note,
      returned_by: profile.id,
    });

    // The database itself enforces that returns can't exceed what was
    // actually sold (across one or more partial returns), so a validation
    // failure here is a real, meaningful error worth showing as-is.
    if (error) return { error: friendlyDbError(error) };

    revalidatePath("/sales");
    revalidatePath("/");
    revalidatePath("/reports/sales");
    revalidatePath("/reports/returns");
    return { ok: true };
  } catch (err) {
    unstable_rethrow(err);
    return { error: friendlyError(err) };
  }
}
