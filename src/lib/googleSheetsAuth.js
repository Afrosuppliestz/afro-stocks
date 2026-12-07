import crypto from "node:crypto";

function base64url(input) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function normalizePrivateKey(raw) {
  let key = (raw || "").trim();
  // If the whole value got pasted with surrounding quotes, strip them.
  if ((key.startsWith('"') && key.endsWith('"')) || (key.startsWith("'") && key.endsWith("'"))) {
    key = key.slice(1, -1).trim();
  }
  // Convert literal "\n" text into real line breaks - needed if the value
  // was pasted as one long line (this is normal and expected).
  key = key.replace(/\\n/g, "\n");
  return key;
}

async function getAccessToken() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = normalizePrivateKey(process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY);

  if (!privateKey.includes("BEGIN PRIVATE KEY")) {
    throw new Error(
      "GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY doesn't look like a valid key - it should start with -----BEGIN PRIVATE KEY-----. Re-copy it from the service account JSON file's \"private_key\" value into Vercel."
    );
  }

  const now = Math.floor(Date.now() / 1000);
  const header = { alg: "RS256", typ: "JWT" };
  const claims = {
    iss: email,
    scope: "https://www.googleapis.com/auth/spreadsheets.readonly",
    aud: "https://oauth2.googleapis.com/token",
    exp: now + 3600,
    iat: now,
  };

  const signingInput = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(claims))}`;

  let signature;
  try {
    signature = crypto.createSign("RSA-SHA256").update(signingInput).sign(privateKey);
  } catch (err) {
    throw new Error(
      `Couldn't sign the request with GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY (${err.message}). The key value in Vercel is likely missing line breaks or has extra characters - re-copy it fresh from the service account JSON file's "private_key" field.`
    );
  }

  const jwt = `${signingInput}.${base64url(signature)}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(`Google sign-in failed: ${json.error_description || json.error || res.status}`);
  }
  return json.access_token;
}

export async function fetchSheetTab(tabName) {
  const token = await getAccessToken();
  const sheetId = process.env.GOOGLE_SHEET_ID;
  const range = encodeURIComponent(tabName);
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${range}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Couldn't read the "${tabName}" tab (${res.status}). Check the tab name matches exactly. ${body}`);
  }
  const json = await res.json();
  return json.values || [];
}
