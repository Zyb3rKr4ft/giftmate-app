"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Mail, RefreshCw, Shuffle, Users } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { formatDate } from "@/lib/format";

type EventRow = { id: string; host_id: string; title: string; slug: string; join_deadline: string; status: string };
type Participant = { id: string; user_id: string; status: "pending" | "approved" | "removed"; full_name: string; username: string; avatar_url: string | null; joined_at: string };

export function HostDashboard({ slug }: { slug: string }) {
  const router = useRouter();
  const [event, setEvent] = useState<EventRow | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [metrics, setMetrics] = useState({ paired: 0, gifts_sent: 0, gifts_received: 0 });
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = useCallback(async () => {
    const client = getSupabase();
    if (!client) { setError("Connect Supabase to manage your event."); return; }
    const { data: { user } } = await client.auth.getUser();
    if (!user) { router.replace("/auth/login"); return; }
    const { data, error: eventError } = await client.from("events").select("id,host_id,title,slug,join_deadline,status").eq("slug", slug).single();
    if (eventError || !data) { setError(eventError?.message ?? "Event not found."); return; }
    if (data.host_id !== user.id) { setError("Only this event’s host can open the dashboard."); return; }
    setEvent(data);
    const { data: members, error: membersError } = await client.rpc("host_participant_cards", { p_event_id: data.id });
    if (membersError) setError(membersError.message);
    else setParticipants((members ?? []) as Participant[]);
    const { data: metricsData, error: metricsError } = await client.rpc("host_event_metrics", { p_event_id: data.id });
    if (metricsError) setError(metricsError.message);
    else if (metricsData) setMetrics(metricsData as typeof metrics);
  }, [router, slug]);

  useEffect(() => { void load(); }, [load]);

  const counts = useMemo(() => ({
    joined: participants.filter((person) => person.status === "approved").length,
    pending: participants.filter((person) => person.status === "pending").length,
    removed: participants.filter((person) => person.status === "removed").length,
  }), [participants]);

  async function approve(person: Participant) {
    const client = getSupabase();
    if (!client) return;
    setBusy(person.id); setError(""); setSuccess("");
    const { error: updateError } = await client.from("event_participants").update({ status: "approved" }).eq("id", person.id);
    if (updateError) setError(updateError.message);
    else { setSuccess(`${person.full_name} is approved and ready to join.`); await load(); }
    setBusy("");
  }

  async function remove(person: Participant) {
    const client = getSupabase();
    if (!client || !event) return;
    const wasPaired = event.status === "paired";
    if (!window.confirm(wasPaired ? `Remove ${person.full_name} and reopen the event for a fresh pairing?` : `Remove ${person.full_name} from this event?`)) return;
    setBusy(person.id); setError(""); setSuccess("");
    const result = wasPaired
      ? await client.rpc("host_remove_from_pairing", { p_event_id: event.id, p_user_id: person.user_id })
      : await client.from("event_participants").update({ status: "removed" }).eq("id", person.id);
    if (result.error) setError(result.error.message);
    else { setSuccess(wasPaired ? "Participant removed. All pairs were cleared so the remaining guests can be paired again." : "Participant removed from the guest list."); await load(); }
    setBusy("");
  }

  async function shuffle() {
    const client = getSupabase();
    if (!client || !event) return;
    if (!window.confirm("Are you sure? This cannot be undone.")) return;
    setBusy("pair"); setError(""); setSuccess("");
    const { data, error: pairError } = await client.functions.invoke("pair-users", { body: { event_id: event.id } });
    if (pairError) setError(pairError.message);
    else if (data?.error) setError(data.error);
    else { setSuccess(`${data.paired} participants are paired across ${data.groups} gift group${data.groups === 1 ? "" : "s"}! 🎁`); await load(); }
    setBusy("");
  }

  async function remindAll() {
    const client = getSupabase();
    if (!client || !event) return;
    setBusy("remind"); setError(""); setSuccess("");
    const { data, error: reminderError } = await client.rpc("host_send_reminders", { p_event_id: event.id });
    if (reminderError) setError(reminderError.message);
    else setSuccess(`A gentle reminder was sent to ${data ?? 0} guests.`);
    setBusy("");
  }

  async function exportCsv() {
    if (!event) return;
    const client = getSupabase();
    if (!client) return;
    setBusy("export"); setError("");
    const { data, error: exportError } = await client.rpc("host_participant_cards", { p_event_id: event.id });
    if (exportError) { setError(exportError.message); setBusy(""); return; }
    const rows = data as Participant[];
    const quote = (value: string) => `"${value.replace(/"/g, '""')}"`;
    const csv = [
      ["Name", "Username", "Status", "Joined"],
      ...rows.map((person) => [person.full_name, person.username, person.status, person.joined_at]),
    ].map((row) => row.map(quote).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = `${event.slug}-participants.csv`; anchor.click();
    URL.revokeObjectURL(url);
    setBusy("");
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-rose">Host space</p><h1 className="mt-2 font-heading text-3xl font-bold text-ink">{event?.title ?? "Event dashboard"}</h1><p className="mt-2 text-sm text-slate-500">A calm little place to keep your exchange running smoothly.</p></div>{event && <a href={`/event/${event.slug}`} className="text-sm font-bold text-rose">View public page ↗</a>}</div>
      {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {success && <p role="status" className="mb-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">{success}</p>}
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Stat label="Approved guests" count={counts.joined} color="text-forest" />
        <Stat label="Waiting for approval" count={counts.pending} color="text-gold" />
        <Stat label="Paired guests" count={event?.status === "paired" || event?.status === "complete" ? metrics.paired ?? counts.joined : 0} color="text-rose" />
        <Stat label="Gifts sent" count={metrics.gifts_sent} color="text-gold" />
        <Stat label="Gifts received" count={metrics.gifts_received} color="text-forest" />
      </div>
      <div className="mb-7 flex flex-wrap gap-2">
        <button onClick={() => void shuffle()} disabled={!event || busy !== "" || event.status !== "open" || new Date(event.join_deadline) > new Date()} className="inline-flex items-center gap-2 rounded-full bg-rose px-5 py-3 text-sm font-bold text-white transition hover:bg-rose-deep disabled:cursor-not-allowed disabled:opacity-45"><Shuffle size={16} />{busy === "pair" ? "Pairing…" : "Shuffle & pair now"}</button>
        <button onClick={() => void remindAll()} disabled={!event || busy !== ""} className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-white px-5 py-3 text-sm font-bold text-ink hover:border-rose disabled:opacity-50"><Mail size={16} className="text-rose" />{busy === "remind" ? "Sending…" : "Remind all"}</button>
        <button onClick={() => void exportCsv()} disabled={!event || busy !== ""} className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-white px-5 py-3 text-sm font-bold text-ink hover:border-rose disabled:opacity-50"><Download size={16} className="text-forest" />{busy === "export" ? "Preparing…" : "Export CSV"}</button>
        {event?.status === "paired" && <button onClick={() => void load()} className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:bg-amber-50"><RefreshCw size={16} />Refresh pairing</button>}
      </div>
      <section className="overflow-hidden rounded-[26px] border border-rose-100 bg-white">
        <div className="flex items-center justify-between border-b border-rose-50 px-5 py-4"><div className="flex items-center gap-2"><Users size={18} className="text-rose" /><h2 className="font-heading font-bold text-ink">Guest list</h2></div><span className="text-xs text-slate-500">{participants.length} total</span></div>
        {participants.length ? <div className="divide-y divide-rose-50">{participants.map((person) => <div key={person.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
          <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-rose-50 font-bold text-rose">{person.avatar_url ? <img alt="" src={person.avatar_url} className="h-full w-full object-cover" /> : person.full_name.slice(0, 1).toUpperCase()}</div>
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-ink">{person.full_name || "GiftMate guest"}</p><p className="text-xs text-slate-500">@{person.username || person.user_id.slice(0, 8)} · joined {formatDate(person.joined_at)}</p></div>
          <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase ${person.status === "approved" ? "bg-green-50 text-forest" : person.status === "pending" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-500"}`}>{person.status}</span>
          {person.status === "pending" && <button disabled={busy !== ""} onClick={() => void approve(person)} className="rounded-full bg-green-50 px-3 py-2 text-xs font-bold text-forest disabled:opacity-50">Approve</button>}
          {person.status !== "removed" && <button disabled={busy !== ""} onClick={() => void remove(person)} className="rounded-full bg-rose-50 px-3 py-2 text-xs font-bold text-rose disabled:opacity-50">Remove</button>}
        </div>)}</div> : <div className="px-5 py-12 text-center text-sm text-slate-500">Your guests will appear here after they join.</div>}
      </section>
      <p className="mt-4 text-xs leading-5 text-slate-400">Pairing is locked to the host, available after the join deadline, and requires at least four approved participants. Removing a guest after pairing clears the event’s pairings so the host can reshuffle everyone remaining.</p>
    </div>
  );
}

function Stat({ label, count, color }: { label: string; count: string | number; color: string }) {
  return <div className="rounded-[22px] border border-rose-100 bg-white p-5"><span className="text-xs font-medium text-slate-500">{label}</span><p className={`mt-2 font-heading text-2xl font-bold ${color}`}>{count}</p></div>;
}
