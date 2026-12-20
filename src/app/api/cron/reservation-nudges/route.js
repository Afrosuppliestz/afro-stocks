import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabaseAdmin";
import { notify } from "@/lib/notifications";

const NUDGE_WINDOW_DAYS = 2;

// Runs on a daily Vercel Cron schedule (see vercel.json). Vercel sends
// Authorization: Bearer <CRON_SECRET> automatically for cron-triggered
// requests, so this checks that rather than a real user session.
export async function GET(request) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabaseAdmin = createAdminClient();

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() + NUDGE_WINDOW_DAYS);
  const cutoffDate = cutoff.toISOString().slice(0, 10);
  const today = new Date().toISOString().slice(0, 10);

  const { data: reservations, error } = await supabaseAdmin
    .from("reservations")
    .select("id, customer_name, hold_until, reserved_by, items(code, name)")
    .eq("status", "active")
    .is("nudge_sent_at", null)
    .gte("hold_until", today)
    .lte("hold_until", cutoffDate);

  if (error) {
    console.error("reservation-nudges query failed:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  let sent = 0;
  for (const r of reservations || []) {
    if (!r.reserved_by) continue;
    await notify(r.reserved_by, {
      type: "reservation_expiring",
      title: "Hold expiring soon",
      body: `${r.items?.code || "Item"} held for ${r.customer_name} until ${r.hold_until}`,
      link: "/reservations",
    });
    await supabaseAdmin.from("reservations").update({ nudge_sent_at: new Date().toISOString() }).eq("id", r.id);
    sent++;
  }

  return NextResponse.json({ checked: reservations?.length || 0, sent });
}
