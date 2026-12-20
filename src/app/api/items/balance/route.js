import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabaseServer";

// Looks up the current recorded quantity for one item at one specific
// warehouse (+ optional bay) - used by the Stock Check form to show what
// the system has before someone enters what they actually counted.
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const itemId = searchParams.get("item_id");
  const warehouseId = searchParams.get("warehouse_id");
  const bay = searchParams.get("bay") || null;

  if (!itemId || !warehouseId) {
    return NextResponse.json({ error: "Missing item_id or warehouse_id" }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let query = supabase
    .from("item_location_balance")
    .select("quantity")
    .eq("item_id", itemId)
    .eq("warehouse_id", warehouseId);
  query = bay ? query.eq("bay", bay) : query.is("bay", null);

  const { data } = await query.maybeSingle();
  return NextResponse.json({ quantity: data?.quantity || 0 });
}
