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

  const term = `%${q}%`;
  const { data } = await supabase
    .from("item_catalog")
    .select("id, code, name, category_name, total_stock")
    .eq("active", true)
    .or(`code.ilike.${term},name.ilike.${term}`)
    .order("code")
    .limit(20);

  return NextResponse.json({ items: data || [] });
}
