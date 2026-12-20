import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabaseServer";
import { buildIlikeTerm } from "@/lib/search";

const PAGE_SIZE = 20;

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();

  // `full=1` is used by the home page's search (needs every field ItemCard
  // renders, matches more columns, supports category/stock filters, and is
  // paginated); the default, lean shape is for the compact item-picker
  // dropdown used when adding a sale/reservation/transfer line.
  const full = searchParams.get("full") === "1";
  const category = searchParams.get("category") || "";
  const stockStatus = searchParams.get("stock_status") || ""; // 'in' | 'out'
  const offset = Math.max(0, Number(searchParams.get("offset")) || 0);

  if (!full && !q) return NextResponse.json({ items: [] });
  if (full && !q && !category && !stockStatus) return NextResponse.json({ items: [], total: 0, hasMore: false });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ items: [] }, { status: 401 });

  let query = supabase
    .from("item_catalog")
    .select(full ? "*" : "id, code, name, category_name, total_stock", full ? { count: "exact" } : undefined)
    .eq("active", true);

  if (q) {
    const term = buildIlikeTerm(q);
    query = full
      ? query.or(`code.ilike.${term},name.ilike.${term},description.ilike.${term},size_cm.ilike.${term}`)
      : query.or(`code.ilike.${term},name.ilike.${term}`);
  }

  if (full && category) query = query.eq("category_slug", category);
  if (full && stockStatus === "out") query = query.eq("total_stock", 0);
  if (full && stockStatus === "in") query = query.gt("total_stock", 0);

  if (!full) {
    const { data } = await query.order("code").limit(PAGE_SIZE);
    return NextResponse.json({ items: data || [] });
  }

  const { data, count } = await query.order("category_name").range(offset, offset + PAGE_SIZE - 1);
  const total = count ?? 0;
  return NextResponse.json({ items: data || [], total, hasMore: offset + PAGE_SIZE < total });
}
