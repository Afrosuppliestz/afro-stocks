"use server";

import crypto from "node:crypto";
import { createClient } from "./supabaseServer";
import { createAdminClient } from "./supabaseAdmin";
import { fetchSheetTab } from "./googleSheetsAuth";
import { IMPORT_CATEGORIES } from "./importCategories";
import * as XLSX from "xlsx";
import { requireProfile, canEdit, isAdmin, usernameToEmail } from "./auth";
import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";

async function requireEditor() {
  const profile = await requireProfile();
  if (!canEdit(profile)) {
    throw new Error("You don't have permission to make changes.");
  }
  return profile;
}

async function requireAdmin() {
  const profile = await requireProfile();
  if (!isAdmin(profile)) {
    throw new Error("Only admin accounts can do this.");
  }
  return profile;
}

function slugify(name) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Turns any unexpected error into text a user can actually read, instead of
// letting it bubble up and crash the whole page with the generic
// "This page couldn't load" screen.
function friendlyError(err) {
  return err?.message || "Something went wrong. Please try again.";
}

// Shared by recordSale, createReservation, and createTransfer - each of
// those forms submits one or more {item_id, quantity} lines as a single
// JSON field, built up by the LineItemCart component.
function parseLines(formData) {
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

function parseAttributes(formData) {
  const brand = formData.get("attr_brand");
  const type = formData.get("attr_type");
  const style = formData.get("attr_style");
  const attrs = {};
  if (brand) attrs.brand = brand;
  if (type) attrs.type = type;
  if (style) attrs.style = style;
  return attrs;
}

function parseLowStockThreshold(formData) {
  const raw = formData.get("low_stock_threshold");
  if (raw === null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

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

  if (error) return { error: error.message };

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
      return { item, error: `Item saved, but opening stock couldn't be recorded: ${ledgerError.message}` };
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

    if (error) return { error: error.message };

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
    if (error) return { error: error.message };
    revalidatePath(`/categories/${categorySlug}`);
    redirect(`/categories/${categorySlug}`);
  } catch (err) {
    unstable_rethrow(err);
    return { error: friendlyError(err) };
  }
}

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
    if (error) return { error: error.message };

    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    unstable_rethrow(err);
    return { error: friendlyError(err) };
  }
}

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

    if (error) return { error: error.message };

    revalidatePath("/sales");
    revalidatePath("/");
    revalidatePath("/reports/sales");
    return { ok: true };
  } catch (err) {
    unstable_rethrow(err);
    return { error: friendlyError(err) };
  }
}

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

    if (error) return { error: error.message };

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

    if (saleError) return { error: `Couldn't record the sale: ${saleError.message}` };

    const { error: updateError } = await supabase
      .from("reservations")
      .update({ status: "fulfilled", released_at: new Date().toISOString() })
      .eq("id", reservationId);

    if (updateError) {
      return { error: `The sale was recorded, but the hold's status couldn't be updated: ${updateError.message}` };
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

    if (error) return { error: error.message };

    revalidatePath("/transfers");
    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    unstable_rethrow(err);
    return { error: friendlyError(err) };
  }
}

export async function updatePassword(prevState, formData) {
  try {
    await requireProfile();
    const supabase = await createClient();

    const password = formData.get("password");
    const confirmPassword = formData.get("confirm_password");

    if (!password || password.length < 8) {
      return { error: "Choose a password with at least 8 characters." };
    }
    if (password !== confirmPassword) {
      return { error: "Those two passwords don't match." };
    }

    const { error } = await supabase.auth.updateUser({ password });
    if (error) return { error: error.message };

    return { ok: true };
  } catch (err) {
    unstable_rethrow(err);
    return { error: friendlyError(err) };
  }
}

export async function createCategory(prevState, formData) {
  try {
    await requireAdmin();
    const supabase = await createClient();

    const name = (formData.get("name") || "").trim();
    if (!name) return { error: "Enter a category name." };

    const baseSlug = slugify(name);
    if (!baseSlug) return { error: "That name needs at least one letter or number." };

    const { data: existing } = await supabase.from("categories").select("slug, sort_order");

    const existingSlugs = new Set((existing || []).map((c) => c.slug));
    let slug = baseSlug;
    let suffix = 2;
    while (existingSlugs.has(slug)) {
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }

    const nextSortOrder = (existing || []).reduce((max, c) => Math.max(max, c.sort_order ?? 0), -1) + 1;

    const { error } = await supabase.from("categories").insert({
      name,
      slug,
      sort_order: nextSortOrder,
    });

    if (error) return { error: error.message };

    revalidatePath("/categories");
    redirect(`/categories/${slug}`);
  } catch (err) {
    unstable_rethrow(err);
    return { error: friendlyError(err) };
  }
}

export async function updateNotificationEmail(prevState, formData) {
  try {
    await requireProfile();
    const supabase = await createClient();

    const email = (formData.get("notification_email") || "").trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { error: "Enter a valid email address." };
    }

    // Uses a narrow database function rather than a direct table update, so
    // a user can only ever change their own notification email - not their
    // role, username, or active status.
    const { error } = await supabase.rpc("update_own_notification_email", {
      new_email: email || null,
    });

    if (error) return { error: error.message };

    revalidatePath("/account");
    return { ok: true };
  } catch (err) {
    unstable_rethrow(err);
    return { error: friendlyError(err) };
  }
}

const VALID_ROLES = ["admin", "stock_editor", "viewer"];

export async function createUserAccount(prevState, formData) {
  try {
    await requireAdmin();
    const supabase = await createClient();

    const displayName = (formData.get("display_name") || "").trim();
    const role = formData.get("role");
    const password = formData.get("password");

    if (!displayName || !password) {
      return { error: "Fill in a name and password." };
    }
    if (!VALID_ROLES.includes(role)) {
      return { error: "Choose a valid role." };
    }
    if (password.length < 8) {
      return { error: "Choose a password with at least 8 characters." };
    }

    const baseUsername = slugify(displayName);
    if (!baseUsername) return { error: "That name needs at least one letter or number." };

    // The login username is derived automatically from the name - nobody
    // needs to think about it. If it's already taken, quietly disambiguate
    // (anwar, anwar-2, anwar-3...) the same way category slugs do.
    const { data: existingProfiles } = await supabase.from("profiles").select("username");
    const existingUsernames = new Set((existingProfiles || []).map((p) => p.username));
    let username = baseUsername;
    let suffix = 2;
    while (existingUsernames.has(username)) {
      username = `${baseUsername}-${suffix}`;
      suffix += 1;
    }

    const supabaseAdmin = createAdminClient();
    const { error } = await supabaseAdmin.auth.admin.createUser({
      email: usernameToEmail(username),
      password,
      email_confirm: true,
      user_metadata: {
        username,
        display_name: displayName,
        role,
      },
    });

    if (error) {
      return { error: error.message };
    }

    revalidatePath("/account/users");
    redirect("/account/users");
  } catch (err) {
    unstable_rethrow(err);
    return { error: friendlyError(err) };
  }
}

export async function updateUserRole(userId, formData) {
  try {
    const actor = await requireAdmin();
    if (actor.id === userId) {
      // Prevent an admin from accidentally locking themselves out of
      // admin access via their own user-management screen.
      return;
    }

    const role = formData.get("role");
    if (!VALID_ROLES.includes(role)) return;

    const supabase = await createClient();
    await supabase.from("profiles").update({ role }).eq("id", userId);
    revalidatePath("/account/users");
  } catch (err) {
    unstable_rethrow(err);
    console.error("updateUserRole failed:", err);
  }
}

export async function setUserActive(userId, nextActive) {
  try {
    const actor = await requireAdmin();
    if (actor.id === userId) return;

    const supabase = await createClient();
    await supabase.from("profiles").update({ active: nextActive }).eq("id", userId);

    // Block/unblock sign-in at the auth level too, not just app-level
    // permissions - so "Deactivate" actually locks them out, not just
    // demotes them to read-only.
    const supabaseAdmin = createAdminClient();
    await supabaseAdmin.auth.admin.updateUserById(userId, {
      ban_duration: nextActive ? "none" : "876000h",
    });

    revalidatePath("/account/users");
  } catch (err) {
    unstable_rethrow(err);
    console.error("setUserActive failed:", err);
  }
}

export async function resetUserPassword(prevState, formData) {
  try {
    await requireAdmin();

    const userId = formData.get("user_id");
    const password = formData.get("password");

    if (!password || password.length < 8) {
      return { error: "Choose a password with at least 8 characters." };
    }

    const supabaseAdmin = createAdminClient();
    const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, { password });
    if (error) return { error: error.message };

    return { ok: true };
  } catch (err) {
    unstable_rethrow(err);
    return { error: friendlyError(err) };
  }
}

// ========== Catalog import, from a Google Sheet tab or an uploaded file ==========

const TAB_TO_CATEGORY_SLUG = Object.fromEntries(IMPORT_CATEGORIES.map((c) => [c.label, c.slug]));

function normalizeHeader(h) {
  return (h || "").toString().trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

function toNumber(v) {
  const n = Number(String(v ?? "").replace(/,/g, "").trim());
  return Number.isFinite(n) ? n : 0;
}

// Pulls warehouse codes (N1, N2, G1, G2, G3) out of a free-text location
// cell like "N1-R6" or "N2-T4/R10/L17 / G2".
const WAREHOUSE_CODE_PATTERN = /\b(N1|N2|G1|G2|G3)\b/g;

function parseGodownLocations(text) {
  if (!text) return [];
  const matches = text.toString().toUpperCase().match(WAREHOUSE_CODE_PATTERN);
  if (!matches) return [];
  return [...new Set(matches)];
}

function rowsToObjects(rows) {
  if (rows.length < 2) return [];
  const headerRow = rows[0].map(normalizeHeader);
  // Some real-world sheets label the identifying column "ITEM CODE" or "SKU
  // CODE" instead of plain "CODE" - prefer an exact "code" match, then fall
  // back to those aliases, so a stray unrelated "SKU CODE" column (present
  // but blank) doesn't get picked over the real data.
  const codeIdx = ["code", "itemcode", "skucode"].reduce(
    (found, key) => (found >= 0 ? found : headerRow.indexOf(key)),
    -1
  );
  // Some sheets use "LOCATION" instead of "GODOWN LOCATION".
  const locationAliasIdx = headerRow.indexOf("godownlocation") >= 0 ? -1 : headerRow.indexOf("location");
  // Some categories (e.g. roofing tiles) reuse the same name across several
  // colour variants, each with its own distinct stock - fold the colour into
  // the code so each variant is tracked as its own item.
  const colourIdx = headerRow.indexOf("colour") >= 0 ? headerRow.indexOf("colour") : headerRow.indexOf("color");

  return rows.slice(1).map((row) => {
    const obj = {};
    headerRow.forEach((key, i) => {
      if (key) obj[key] = row[i];
    });

    let code;
    if (codeIdx >= 0) {
      code = (row[codeIdx] || "").toString().trim();
    } else {
      // No column clearly meant as the code - some tabs have a stray blank
      // leading column that pushes everything over by one, so take the
      // first non-blank cell as the code. Skip bare numbers, which are
      // almost always a stray quantity rather than a real product code.
      const candidate = row.find((v) => {
        const s = (v ?? "").toString().trim();
        return s !== "" && !/^-?\d+(\.\d+)?$/.test(s);
      });
      code = (candidate || "").toString().trim();
    }

    if (colourIdx >= 0 && code) {
      const colour = (row[colourIdx] || "").toString().trim();
      if (colour) code = `${code} - ${colour}`;
    }

    obj.code = code;
    if (locationAliasIdx >= 0 && !obj.godownlocation) obj.godownlocation = row[locationAliasIdx];
    return obj;
  });
}

// Shared by both import sources (Google Sheet tab or an uploaded file) -
// everything past this point only cares about the raw grid of cell values,
// not where they came from.
async function importRowsIntoCategory(categorySlug, rawRows, commit) {
    const supabaseAdmin = createAdminClient();

    const { data: category } = await supabaseAdmin.from("categories").select("id").eq("slug", categorySlug).single();
    if (!category) return { error: `Category "${categorySlug}" wasn't found in the database.` };

    const { data: warehouses } = await supabaseAdmin.from("warehouses").select("id, code");
    const warehouseIdByCode = Object.fromEntries((warehouses || []).map((w) => [w.code, w.id]));

    const rows = rowsToObjects(rawRows);
    if (rows.length === 0) {
      return { error: `No data rows found - check there's a header row plus at least one data row.` };
    }

    const result = {
      itemsCreated: 0,
      itemsAlreadyExisted: 0,
      rowsMissingCode: 0,
      townStockImported: 0,
      godownStockImportedByWarehouse: 0,
      godownStockNeedsManualReview: 0,
      issues: [],
    };

    for (const row of rows) {
      const code = (row.code || "").toString().trim();
      if (!code) {
        result.rowsMissingCode += 1;
        continue;
      }

      const { data: existingItem } = await supabaseAdmin
        .from("items")
        .select("id")
        .eq("code", code)
        .eq("category_id", category.id)
        .maybeSingle();

      let itemId = existingItem?.id;

      if (!itemId) {
        result.itemsCreated += 1;
        if (commit) {
          const attributes = {};
          if (row.brand) attributes.brand = row.brand;
          if (row.type) attributes.type = row.type;
          if (row.style) attributes.style = row.style;

          const { data: created, error: insertError } = await supabaseAdmin
            .from("items")
            .insert({
              code,
              name: code,
              category_id: category.id,
              description: row.description || null,
              size_cm: row.size || null,
              packaging: row.sqmbox || null,
              attributes,
            })
            .select()
            .single();

          if (insertError) {
            result.issues.push(`${code}: item creation failed - ${insertError.message}`);
            continue;
          }
          itemId = created.id;
        }
      } else {
        result.itemsAlreadyExisted += 1;
        // Already-imported item - never re-seed its opening stock, so
        // running this more than once can't double-count anything.
        continue;
      }

      const townQty = toNumber(row.townstock);
      if (townQty > 0 && warehouseIdByCode["TOWN"]) {
        result.townStockImported += 1;
        if (commit && itemId) {
          const { error } = await supabaseAdmin.from("stock_ledger").insert({
            item_id: itemId,
            warehouse_id: warehouseIdByCode["TOWN"],
            bay: null,
            qty_delta: townQty,
            reason: "opening_balance",
          });
          if (error) result.issues.push(`${code}: Town stock insert failed - ${error.message}`);
        }
      }

      const godownQty = toNumber(row.godownstock);
      if (godownQty > 0) {
        const locations = parseGodownLocations(row.godownlocation);
        if (locations.length === 1 && warehouseIdByCode[locations[0]]) {
          result.godownStockImportedByWarehouse += 1;
          if (commit && itemId) {
            const { error } = await supabaseAdmin.from("stock_ledger").insert({
              item_id: itemId,
              warehouse_id: warehouseIdByCode[locations[0]],
              bay: null,
              qty_delta: godownQty,
              reason: "opening_balance",
            });
            if (error) result.issues.push(`${code}: Godown stock insert failed - ${error.message}`);
          }
        } else {
          result.godownStockNeedsManualReview += 1;
          result.issues.push(
            `${code}: Godown stock of ${godownQty} NOT imported - location "${row.godownlocation || "(blank)"}" wasn't a single clear warehouse. Add it manually via Adjust Stock.`
          );
        }
      }
    }

    revalidatePath("/categories");
    return { ok: true, result };
}

export async function importSheetTab(prevState, formData) {
  try {
    await requireAdmin();

    const tabName = formData.get("tab_name");
    const commit = formData.get("commit") === "on";
    const categorySlug = TAB_TO_CATEGORY_SLUG[tabName];
    if (!categorySlug) return { error: `Unknown tab "${tabName}".` };

    let rawRows;
    try {
      rawRows = await fetchSheetTab(tabName);
    } catch (err) {
      return { error: err.message };
    }

    const outcome = await importRowsIntoCategory(categorySlug, rawRows, commit);
    if (outcome.error) return { error: outcome.error };
    return { ok: true, commit, tabName, result: outcome.result };
  } catch (err) {
    unstable_rethrow(err);
    return { error: friendlyError(err) };
  }
}

const IMPORT_FILE_EXTENSIONS = [".xlsx", ".xls", ".csv"];

export async function importCatalogFile(prevState, formData) {
  try {
    await requireAdmin();

    const categorySlug = formData.get("category_slug");
    const commit = formData.get("commit") === "on";
    const file = formData.get("file");

    if (!categorySlug) return { error: "Missing category." };
    if (!file || typeof file === "string" || file.size === 0) {
      return { error: "Choose a file to upload (.xlsx, .xls, or .csv)." };
    }
    const nameLower = (file.name || "").toLowerCase();
    if (!IMPORT_FILE_EXTENSIONS.some((ext) => nameLower.endsWith(ext))) {
      return { error: `"${file.name}" isn't a supported file type - use .xlsx, .xls, or .csv.` };
    }

    let rawRows;
    try {
      const buffer = Buffer.from(await file.arrayBuffer());
      const workbook = XLSX.read(buffer, { type: "buffer" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      rawRows = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: "" });
    } catch (err) {
      return { error: `Couldn't read "${file.name}" - make sure it's a valid .xlsx, .xls, or .csv file. (${err.message})` };
    }

    const outcome = await importRowsIntoCategory(categorySlug, rawRows, commit);
    if (outcome.error) return { error: outcome.error };
    return { ok: true, commit, fileName: file.name, result: outcome.result };
  } catch (err) {
    unstable_rethrow(err);
    return { error: friendlyError(err) };
  }
}

// ========== Returns ==========

const VALID_RETURN_REASONS = ["damaged", "wrong_item", "changed_mind", "other"];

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
    if (error) return { error: error.message };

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
