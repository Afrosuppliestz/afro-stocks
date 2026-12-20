"use server";

import crypto from "node:crypto";
import { createClient } from "../supabaseServer";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { requireEditor, friendlyError, friendlyDbError, parseLines, queueForApproval } from "./shared";

export async function createReservation(prevState, formData) {
  try {
    const profile = await requireEditor();
    const supabase = await createClient();

    const customerName = formData.get("customer_name");
    const holdUntil = formData.get("hold_until");

    if (!customerName || !holdUntil) {
      return { error: "Fill in the customer and hold-until date." };
    }

    const parsed = parseLines(formData);
    if (parsed.error) return { error: parsed.error };

    const pending = await queueForApproval(
      profile,
      "reservation",
      { customer_name: customerName, hold_until: holdUntil, lines: parsed.lines },
      `${parsed.lines.length} item(s) held for ${customerName}`
    );
    if (pending) return pending;

    const batchId = crypto.randomUUID();
    const rows = parsed.lines.map((line) => ({
      item_id: line.item_id,
      quantity: line.quantity,
      customer_name: customerName,
      // Warehouse is deliberately not set here - the same item can sit in
      // several locations, so it's chosen at the point of sale instead,
      // whichever warehouse actually has it at that moment.
      hold_until: holdUntil,
      reserved_by: profile.id,
      batch_id: batchId,
    }));

    const { error } = await supabase.from("reservations").insert(rows);

    if (error) return { error: friendlyDbError(error) };

    revalidatePath("/reservations");
    revalidatePath("/");
    revalidatePath("/reports/stock-on-hold");
    return { ok: true };
  } catch (err) {
    unstable_rethrow(err);
    return { error: friendlyError(err) };
  }
}

export async function releaseReservation(reservationId) {
  try {
    await requireEditor();
    const supabase = await createClient();
    await supabase
      .from("reservations")
      .update({ status: "released", released_at: new Date().toISOString() })
      .eq("id", reservationId);
    revalidatePath("/reservations");
    revalidatePath("/");
    revalidatePath("/reports/stock-on-hold");
  } catch (err) {
    unstable_rethrow(err);
    console.error("releaseReservation failed:", err);
  }
}

export async function fulfillReservation(prevState, formData) {
  try {
    const profile = await requireEditor();
    const supabase = await createClient();

    const reservationId = formData.get("reservation_id");
    const warehouseId = formData.get("warehouse_id");
    const bay = formData.get("bay") || null;

    if (!reservationId) {
      return { error: "Missing reservation reference - please reload and try again." };
    }
    if (!warehouseId) {
      return { error: "Choose which warehouse it's being sold from." };
    }

    const { data: reservation, error: fetchError } = await supabase
      .from("reservations")
      .select("*")
      .eq("id", reservationId)
      .single();

    if (fetchError || !reservation) {
      return { error: "Couldn't find that reservation - it may have already been updated." };
    }
    if (reservation.status !== "active") {
      return { error: "This hold isn't active anymore." };
    }

    // This is the actual sale record - previously this action only relabelled
    // the reservation as "fulfilled" without ever creating one, which is why
    // it never showed up under Sales or reduced stock.
    const { error: saleError } = await supabase.from("sales").insert({
      item_id: reservation.item_id,
      quantity: reservation.quantity,
      customer_name: reservation.customer_name,
      warehouse_id: warehouseId,
      bay,
      sold_by: profile.id,
    });

    if (saleError) return { error: `Couldn't record the sale: ${friendlyDbError(saleError)}` };

    const { error: updateError } = await supabase
      .from("reservations")
      .update({ status: "fulfilled", released_at: new Date().toISOString() })
      .eq("id", reservationId);

    if (updateError) {
      return { error: `The sale was recorded, but the hold's status couldn't be updated: ${friendlyDbError(updateError)}` };
    }

    revalidatePath("/reservations");
    revalidatePath("/sales");
    revalidatePath("/");
    revalidatePath("/reports/sales");
    revalidatePath("/reports/stock-on-hold");
    return { ok: true };
  } catch (err) {
    unstable_rethrow(err);
    return { error: friendlyError(err) };
  }
}
