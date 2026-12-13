import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const URL = "https://rexhwwqjmblsmwfyfnwo.supabase.co";
const KEY = "sb_publishable_cSHuHcGW0-zy9Wl4rA-15A_Nq4pNTkG";

let client: SupabaseClient | null = null;

export function supabase() {
  client ??= createClient(URL, KEY, {
    auth: { persistSession: typeof window !== "undefined", autoRefreshToken: true },
  });
  return client;
}
