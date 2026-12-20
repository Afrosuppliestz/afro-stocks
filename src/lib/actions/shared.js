import { requireProfile, canEdit, isAdmin, canApprove } from "../auth";
import { createAdminClient } from "../supabaseAdmin";
import { notifyApprovers } from "../notifications";

export async function requireEditor() {
  const profile = await requireProfile();
  if (!canEdit(profile)) {
    throw new Error("You don't have permission to make changes.");
  }
  return profile;
}

export async function requireAdmin() {
  const profile = await requireProfile();
  if (!isAdmin(profile)) {
    throw new Error("Only admin accounts can do this.");
  }
  return profile;
}

export async function requireApprover() {
  const profile = await requireProfile();
  if (!canApprove(profile)) {
    throw new Error("Only managers and admins can do this.");
  }
  return profile;
}

export function slugify(name) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Turns any unexpected error into text a user can actually read, instead of
// letting it bubble up and crash the whole page with the generic
// "This page couldn't load" screen.
export function friendlyError(err) {
  return err?.message || "Something went wrong. Please try again.";
}

// Translates raw Postgres error codes into text a non-technical user can
// act on, instead of exposing things like
// 'duplicate key value violates unique constraint "items_code_key"'.
// A custom RAISE EXCEPTION we wrote ourselves (code P0001, e.g. the
// returns-quantity-exceeded check) is already human-authored, so it's
// passed through as-is rather than genericized.
export function friendlyDbError(error) {
  if (!error) return "Something went wrong. Please try again.";
  switch (error.code) {
    case "23505":
      return "That already exists - check for a duplicate and try again.";
    case "23503":
      return "That record is linked to other data and can't be changed this way.";
    case "23502":
      return "A required field is missing - please fill in every field and try again.";
    case "23514":
      return "That value isn't allowed there.";
    default:
      return error.message || "Something went wrong. Please try again.";
  }
}

// Shared by recordSale, createReservation, and createTransfer - each of
// those forms submits one or more {item_id, quantity} lines as a single
// JSON field, built up by the LineItemCart component.
export function parseLines(formData) {
  const raw = formData.get("lines");
  if (!raw) return { error: "Add at least one item." };

  let lines;
  try {
    lines = JSON.parse(raw);
  } catch {
    return { error: "Something went wrong reading the item list - please try again." };
  }

  if (!Array.isArray(lines) || lines.length === 0) {
    return { error: "Add at least one item." };
  }

  for (const line of lines) {
    if (!line.item_id || !Number.isFinite(Number(line.quantity)) || Number(line.quantity) <= 0) {
      return { error: "Every line needs an item and a quantity greater than zero." };
    }
  }

  return { lines: lines.map((l) => ({ item_id: l.item_id, quantity: Number(l.quantity) })) };
}

export function parseAttributes(formData) {
  const brand = formData.get("attr_brand");
  const type = formData.get("attr_type");
  const style = formData.get("attr_style");
  const attrs = {};
  if (brand) attrs.brand = brand;
  if (type) attrs.type = type;
  if (style) attrs.style = style;
  return attrs;
}

export function parseLowStockThreshold(formData) {
  const raw = formData.get("low_stock_threshold");
  if (raw === null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

// Used by recordSale/createReservation/createTransfer: a profile flagged
// needs_approval gets queued instead of taking effect immediately - nothing
// touches stock_ledger until an admin approves it (see approvals.js).
// Returns null when the profile doesn't need approval (caller should
// proceed with the real insert); otherwise returns the response to send
// straight back to the form.
export async function queueForApproval(profile, type, payload, summary) {
  if (!profile.needs_approval) return null;

  const supabaseAdmin = createAdminClient();
  const { error } = await supabaseAdmin.from("pending_requests").insert({
    type,
    payload,
    requested_by: profile.id,
  });
  if (error) return { error: friendlyDbError(error) };

  await notifyApprovers({
    type: "approval_requested",
    title: `${profile.display_name} requested approval`,
    body: summary,
    link: "/account/approvals",
  });

  return { ok: true, pending: true };
}
