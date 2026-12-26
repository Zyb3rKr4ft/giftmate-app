"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { EventCard } from "@/components/event-card";
import { demoEvents } from "@/lib/demo-data";
import { mapEvent } from "@/lib/event-utils";
import { getSupabase } from "@/lib/supabase";
import type { GiftEvent } from "@/lib/types";

export function EventBrowser({ featured = false }: { featured?: boolean }) {
  const [events, setEvents] = useState<GiftEvent[]>(demoEvents);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const client = getSupabase();
    if (!client) return;
    client.rpc("public_event_list").then(({ data, error }) => {
      if (!error && data) {
        setEvents(data.map((row: Record<string, unknown>) => mapEvent(row)));
        return;
      }
      if (error?.code !== "PGRST202" && error?.code !== "42883") return;
      client.from("events")
        .select("id,slug,title,description,cover_url,city,budget_min,budget_max,join_deadline,exchange_date,pairing_mode,join_mode,status")
        .eq("is_public", true)
        .order("created_at", { ascending: false })
        .then(({ data: publicEvents, error: fallbackError }) => {
          if (!fallbackError && publicEvents) {
            setEvents(publicEvents.map((row) => mapEvent({ ...row, participants: 0 })));
          }
        });
    });
  }, []);

  const visible = events.filter((event) =>
    `${event.title} ${event.description} ${event.city}`.toLowerCase().includes(query.toLowerCase()),
  ).slice(0, featured ? 3 : undefined);

  return (
    <>
      <label className="mx-auto mb-9 flex max-w-xl items-center gap-3 rounded-full border border-rose-100 bg-white px-5 py-3.5 shadow-sm">
        <Search size={18} className="text-rose" />
        <input aria-label="Search events" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by event, city, or community…" className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400" />
      </label>
      {visible.length ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((event) => <EventCard key={event.id} event={event} />)}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-rose-200 bg-white/70 py-16 text-center">
          <div className="text-4xl">🔎</div>
          <h2 className="mt-4 font-heading text-xl font-bold">No matching exchanges just yet</h2>
          <p className="mt-2 text-sm text-slate-500">Try another search or start one of your own.</p>
        </div>
      )}
    </>
  );
}
