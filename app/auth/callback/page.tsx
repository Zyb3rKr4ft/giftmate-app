"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState("");

  useEffect(() => {
    const client = getSupabase();
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    if (!client || !code) {
      setError("This sign-in link is invalid or has expired.");
      return;
    }
    client.auth.exchangeCodeForSession(code).then(({ error: exchangeError }) => {
      if (exchangeError) setError(exchangeError.message);
      else if (params.get("join") === "1") {
        void (async () => {
          const destination = params.get("next") || "";
          const slug = destination.match(/^\/event\/([^/?]+)/)?.[1];
          if (!slug) { setError("The event link is not valid."); return; }
          const { data: { user }, error: userError } = await client.auth.getUser();
          if (userError || !user) { setError(userError?.message ?? "Sign in before joining an event."); return; }
          const { data: event, error: eventError } = await client.from("events").select("id,join_mode").eq("slug", slug).single();
          if (eventError || !event) { setError(eventError?.message ?? "This event could not be found."); return; }
          const { error: joinError } = await client.from("event_participants").insert({
            event_id: event.id,
            user_id: user.id,
            status: event.join_mode === "approval" ? "pending" : "approved",
          });
          if (joinError && joinError.code !== "23505") { setError(joinError.message); return; }
          router.replace("/dashboard");
        })();
      } else router.replace(params.get("next") || "/dashboard");
    });
  }, [router]);

  return <div className="mx-auto max-w-xl px-5 py-24 text-center"><h1 className="font-heading text-2xl font-bold text-ink">{error ? "We couldn’t finish signing you in" : "Finishing your sign-in…"}</h1>{error && <p className="mt-3 text-sm text-red-600">{error}</p>}</div>;
}
