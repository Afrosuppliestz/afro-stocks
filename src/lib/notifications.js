import { createAdminClient } from "./supabaseAdmin";
import * as webpush from "web-push";

const vapidConfigured = Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
if (vapidConfigured) {
  webpush.setVapidDetails(
    "mailto:noreply@mail.afro.co.tz",
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );
}

// Writes the in-app notification (the bell icon's feed) and, if the
// recipient has any browser/device subscribed, pushes it there too -
// this is the one place both are triggered from, so callers never forget
// one or the other.
export async function notify(recipientId, { type, title, body, link }) {
  const supabaseAdmin = createAdminClient();
  const { data: notification } = await supabaseAdmin
    .from("notifications")
    .insert({ recipient_id: recipientId, type, title, body, link })
    .select()
    .single();

  await sendPush(recipientId, { title, body, link });
  return notification;
}

export async function notifyApprovers({ type, title, body, link }) {
  const supabaseAdmin = createAdminClient();
  const { data: approvers } = await supabaseAdmin
    .from("profiles")
    .select("id")
    .in("role", ["admin", "manager"])
    .eq("active", true);
  await Promise.all((approvers || []).map((a) => notify(a.id, { type, title, body, link })));
}

async function sendPush(recipientId, { title, body, link }) {
  if (!vapidConfigured) return;

  const supabaseAdmin = createAdminClient();
  const { data: subs } = await supabaseAdmin.from("push_subscriptions").select("*").eq("profile_id", recipientId);
  const payload = JSON.stringify({ title, body, link });

  await Promise.all(
    (subs || []).map(async (sub) => {
      try {
        await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload);
      } catch (err) {
        // Expired/revoked subscription (uninstalled, browser data cleared,
        // etc.) - clean it up rather than retrying it forever.
        if (err.statusCode === 404 || err.statusCode === 410) {
          await supabaseAdmin.from("push_subscriptions").delete().eq("id", sub.id);
        } else {
          console.error("Push send failed:", err.message);
        }
      }
    })
  );
}
