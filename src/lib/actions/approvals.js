"use server";

import crypto from "node:crypto";
import { createClient } from "../supabaseServer";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { requireApprover, friendlyError, friendlyDbError } from "./shared";
import { notify } from "../notifications";

// Actually performs the sale/reservation/transfer from a pending request's
// stored payload, attributed to the person who originally requested it
// (not the manager/admin approving it) - this is the only place the real insert
// happens for a needs_approval user, so stock only moves once approved.
async function applyApprovedRequest(supabase, request) {
  const { type, payload, requested_by } = request;
  const batchId = crypto.randomUUID();

  if (type === "sale") {
    const rows = payload.lines.map((line) => ({
      item_id: line.item_id,
      quantity: line.quantity,
      customer_name: payload.customer_name,
      warehouse_id: payload.warehouse_id,
      bay: payload.bay || null,
      sold_by: requested_by,
      batch_id: batchId,
    }));
    return supabase.from("sales").insert(rows);
  }

  if (type === "reservation") {
    const rows = payload.lines.map((line) => ({
      item_id: line.item_id,
      quantity: line.quantity,
      customer_name: payload.customer_name,
      hold_until: payload.hold_until,
      reserved_by: requested_by,
      batch_id: batchId,
    }));
    return supabase.from("reservations").insert(rows);
  }

  if (type === "transfer") {
    const rows = payload.lines.map((line) => ({
      item_id: line.item_id,
      quantity: line.quantity,
      from_warehouse_id: payload.from_warehouse_id,
      from_bay: payload.from_bay || null,
      to_warehouse_id: payload.to_warehouse_id,
      to_bay: payload.to_bay || null,
      transferred_by: requested_by,
      note: payload.note || null,
      batch_id: batchId,
    }));
    return supabase.from("transfers").insert(rows);
  }

  return { error: { message: `Unknown request type "${type}".` } };
}

export async function decidePendingRequest(prevState, formData) {
  try {
    const approver = await requireApprover();
    const supabase = await createClient();

    const requestId = formData.get("request_id");
    const decision = formData.get("decision"); // 'approved' | 'rejected'
    const note = formData.get("note") || null;

    if (!requestId || !["approved", "rejected"].includes(decision)) {
      return { error: "Missing or invalid request." };
    }

    const { data: request, error: fetchError } = await supabase
      .from("pending_requests")
      .select("*")
      .eq("id", requestId)
      .single();

    if (fetchError || !request) {
      return { error: "Couldn't find that request - it may have already been decided." };
    }
    if (request.status !== "pending") {
      return { error: "This request has already been decided." };
    }

    if (decision === "approved") {
      const { error } = await applyApprovedRequest(supabase, request);
      if (error) return { error: `Couldn't apply this request: ${friendlyDbError(error)}` };
    }

    const { error: updateError } = await supabase
      .from("pending_requests")
      .update({ status: decision, decided_by: approver.id, decided_at: new Date().toISOString(), decision_note: note })
      .eq("id", requestId);

    if (updateError) return { error: friendlyDbError(updateError) };

    const typeLabel = { sale: "sale", reservation: "hold", transfer: "transfer" }[request.type] || request.type;
    await notify(request.requested_by, {
      type: "approval_decided",
      title: decision === "approved" ? `Your ${typeLabel} request was approved` : `Your ${typeLabel} request was rejected`,
      body: note || undefined,
      link: "/account/approvals",
    });

    revalidatePath("/account/approvals");
    revalidatePath("/sales");
    revalidatePath("/reservations");
    revalidatePath("/transfers");
    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    unstable_rethrow(err);
    return { error: friendlyError(err) };
  }
}
