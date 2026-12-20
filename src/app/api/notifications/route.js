import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabaseServer";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ notifications: [], unreadCount: 0 }, { status: 401 });

  const { data } = await supabase
    .from("notifications")
    .select("*")
    .eq("recipient_id", user.id)
    .order("created_at", { ascending: false })
    .limit(30);

  const notifications = data || [];
  const unreadCount = notifications.filter((n) => !n.read_at).length;
  return NextResponse.json({ notifications, unreadCount });
}

export async function PATCH(request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const now = new Date().toISOString();

  if (body.all) {
    await supabase.from("notifications").update({ read_at: now }).eq("recipient_id", user.id).is("read_at", null);
  } else if (body.id) {
    await supabase.from("notifications").update({ read_at: now }).eq("id", body.id).eq("recipient_id", user.id);
  }

  return NextResponse.json({ ok: true });
}
