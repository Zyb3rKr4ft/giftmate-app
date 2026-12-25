"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";
import type { JoinMode } from "@/lib/types";

export function JoinEventButton({
  eventId,
  slug,
  joinMode,
  isPaired,
}: {
  eventId: string;
  slug: string;
  joinMode: JoinMode;
  isPaired: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function join() {
    const client = getSupabase();
    if (!client) {
      setMessage("Connect your GiftMate Supabase project to join events.");
      return;
    }
    setBusy(true);
    setMessage("");
    const { data: { user }, error: authError } = await client.auth.getUser();
    if (authError || !user) {
      router.push(`/auth/signup?next=${encodeURIComponent(`/event/${slug}`)}&join=1`);
      setBusy(false);
      return;
    }
    const { error } = await client.from("event_participants").insert({
      event_id: eventId,
      user_id: user.id,
      status: joinMode === "auto" ? "approved" : "pending",
    });
    if (error?.code === "23505") {
      setMessage("You’re already on the list for this event.");
    } else if (error) {
      setMessage(error.message);
    } else {
      setMessage(joinMode === "auto" ? "You’re in! See you at the exchange 🎁" : "Request sent! The host will approve your spot.");
      router.refresh();
    }
    setBusy(false);
  }

  return (
    <div>
      <button onClick={join} disabled={busy || isPaired} className="w-full rounded-full bg-rose px-7 py-4 text-sm font-bold text-white shadow-lg shadow-rose/20 transition hover:bg-rose-deep disabled:cursor-not-allowed disabled:opacity-50">
        {busy ? "Joining…" : isPaired ? "Pairing is complete" : joinMode === "approval" ? "Request to join" : "Join this exchange"}
      </button>
      {message && <p role="status" className="mt-3 text-center text-sm font-medium text-slate-600">{message}</p>}
    </div>
  );
}
