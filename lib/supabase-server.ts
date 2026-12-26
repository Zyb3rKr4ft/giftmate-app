import { createClient } from "@supabase/supabase-js";

export async function getPublicEvent(slug: string): Promise<Record<string, unknown> | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  const client = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.rpc("public_event_info", { p_slug: slug });
  if (error && error.code !== "PGRST202" && error.code !== "42883") {
    throw new Error(`Could not load this GiftMate event: ${error.message}`);
  }
  if (error) {
    const { data: event, error: eventError } = await client
      .from("events")
      .select("id,slug,title,description,cover_url,city,budget_min,budget_max,join_deadline,exchange_date,pairing_mode,join_mode,status")
      .eq("slug", slug)
      .eq("is_public", true)
      .maybeSingle();
    if (eventError) throw new Error(`Could not load this GiftMate event: ${eventError.message}`);
    return event
      ? { ...event, host: "GiftMate host", participants: 0 }
      : null;
  }
  return Array.isArray(data) ? (data[0] as Record<string, unknown> | undefined) ?? null : null;
}
