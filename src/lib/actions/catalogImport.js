"use server";

import * as XLSX from "xlsx";
import { createAdminClient } from "../supabaseAdmin";
import { fetchSheetTab } from "../googleSheetsAuth";
import { IMPORT_CATEGORIES } from "../importCategories";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { requireAdmin, friendlyError } from "./shared";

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
