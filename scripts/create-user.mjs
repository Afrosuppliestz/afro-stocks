// One-off helper to create a login for one of the 5 staff accounts.
// Usage:
//   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/create-user.mjs \
//     --username asha --password "Choose-A-Strong-One" --name "Asha K." \
//     --role stock_editor --email asha@example.com
//
// Roles: admin | stock_editor | viewer
// "admin" gets stock-editor rights plus user/warehouse management.
// "email" is optional and only used for reservation-expiry email nudges.

import { createClient } from "@supabase/supabase-js";

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
}

const username = arg("username");
const password = arg("password");
const displayName = arg("name", username);
const role = arg("role", "viewer");
const email = arg("email", null);
const domain = process.env.AUTH_EMAIL_DOMAIN || "afrostocks.local";

if (!username || !password) {
  console.error("Usage: node scripts/create-user.mjs --username X --password Y --name \"Full Name\" --role stock_editor|viewer|admin [--email real@address.com]");
  process.exit(1);
}

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables first (find both under Project Settings > API in Supabase).");
  process.exit(1);
}

const supabase = createClient(url, serviceKey);

const { data, error } = await supabase.auth.admin.createUser({
  email: `${username.toLowerCase()}@${domain}`,
  password,
  email_confirm: true,
  user_metadata: {
    username,
    display_name: displayName,
    role,
    notification_email: email,
  },
});

if (error) {
  console.error("Failed:", error.message);
  process.exit(1);
}

console.log(`Created ${username} (${role}). They can now log in with username "${username}" and the password you set.`);
