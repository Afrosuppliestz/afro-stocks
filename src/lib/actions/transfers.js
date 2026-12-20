"use server";

import crypto from "node:crypto";
import { createClient } from "../supabaseServer";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { requireEditor, friendlyError, friendlyDbError, parseLines, queueForApproval } from "./shared";

export async function createTransfer(prevState, formData) {
  try {
    const profile = await requireEditor();
    const supabase = await createClient();

    const fromWarehouseId = formData.get("from_warehouse_id");
    const toWarehouseId = formData.get("to_warehouse_id");
    const fromBay = formData.get("from_bay") || null;
    const toBay = formData.get("to_bay") || null;
    const note = formData.get("note") || null;

    if (!fromWarehouseId || !toWarehouseId) {
      return { error: "Choose both locations." };
    }
    if (fromWarehouseId === toWarehouseId && fromBay === toBay) {
      return { error: "Choose two different locations to transfer between." };
    }

    const parsed = parseLines(formData);
    if (parsed.error) return { error: parsed.error };

    const pending = await queueForApproval(
      profile,
      "transfer",
      { from_warehouse_id: fromWarehouseId, from_bay: fromBay, to_warehouse_id: toWarehouseId, to_bay: toBay, note, lines: parsed.lines },
      `${parsed.lines.length} item(s)`
    );
    if (pending) return pending;

    const batchId = crypto.randomUUID();
    const rows = parsed.lines.map((line) => ({
      item_id: line.item_id,
      quantity: line.quantity,
      from_warehouse_id: fromWarehouseId,
      from_bay: fromBay,
      to_warehouse_id: toWarehouseId,
      to_bay: toBay,
      transferred_by: profile.id,
      note,
      batch_id: batchId,
    }));

    const { error } = await supabase.from("transfers").insert(rows);

    if (error) return { error: friendlyDbError(error) };

    revalidatePath("/transfers");
    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    unstable_rethrow(err);
    return { error: friendlyError(err) };
  }
}
