import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabaseServer";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();
  if (!q) return NextResponse.json({ items: [] });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ items: [] }, { status: 401 });

  // `full=1` is used by the home page's search (needs every field ItemCard
  // renders, matches more columns, and allows more results); the default,
  // lean shape is for the compact item-picker dropdown used when adding a
  // sale/reservation/transfer line.
  const full = searchParams.get("full") === "1";
  const term = `%${q}%`;

  let query = supabase
    .from("item_catalog")
    .select(full ? "*" : "id, code, name, category_name, total_stock")
    .eq("active", true);

  query = full
    ? query.or(`code.ilike.${term},name.ilike.${term},description.ilike.${term},size_cm.ilike.${term}`)
    : query.or(`code.ilike.${term},name.ilike.${term}`);

  const { data } = await query.order(full ? "category_name" : "code").limit(full ? 100 : 20);

  return NextResponse.json({ items: data || [] });
}
