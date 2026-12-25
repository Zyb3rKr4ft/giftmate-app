import { createClient } from "@supabase/supabase-js";

export async function getPublicEvent(slug: string): Promise<Record<string, unknown> | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  const client = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.rpc("public_event_info", { p_slug: slug });
  if (error) throw new Error(`Could not load this GiftMate event: ${error.message}`);
  return Array.isArray(data) ? (data[0] as Record<string, unknown> | undefined) ?? null : null;
}
