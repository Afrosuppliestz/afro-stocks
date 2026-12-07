import { createClient } from "@supabase/supabase-js";

// Uses the Supabase SERVICE ROLE key, which bypasses Row Level Security
// entirely and can do anything - including creating/banning auth users.
//
// This must only ever be called from server-side code (server actions),
// and SUPABASE_SERVICE_ROLE_KEY must only ever exist as a server-side
// environment variable in Vercel - never prefixed with NEXT_PUBLIC_,
// never sent to the browser, never committed to git.
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
