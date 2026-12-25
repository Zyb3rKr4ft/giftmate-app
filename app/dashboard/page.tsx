"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Gift, PartyPopper, Sparkles } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { formatDate } from "@/lib/format";

type Membership = { id: string; status: string; event: { id: string; slug: string; title: string; exchange_date: string; status: string } | null };
type Pairing = { id: string; user1_id: string; user2_id: string; event: { title: string; slug: string; pairing_mode: string; exchange_date: string } | null; partner: { full_name: string; avatar_url: string | null; wishlist_text: unknown; likes: string | null; dislikes: string | null; whatsapp: string | null } | null };

export default function DashboardPage() {
  const router = useRouter();
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [pairings, setPairings] = useState<Pairing[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const client = getSupabase();
    if (!client) { setLoading(false); setError("Connect Supabase to load your private dashboard."); return; }
    client.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) { router.replace("/auth/login?next=%2Fdashboard"); return; }
      const [profileResult, membershipResult, pairResult] = await Promise.all([
        client.from("profiles").select("full_name").eq("id", user.id).single(),
        client.from("event_participants").select("id,status,event:events(id,slug,title,exchange_date,status)").eq("user_id", user.id).neq("status", "removed"),
        client.from("pairs").select("id,user1_id,user2_id,event:events(title,slug,pairing_mode,exchange_date)").or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`),
      ]);
      if (profileResult.error) setError(profileResult.error.message);
      if (membershipResult.error) setError(membershipResult.error.message);
      if (pairResult.error) setError(pairResult.error.message);
      setName(profileResult.data?.full_name?.split(" ")[0] ?? "friend");
      setMemberships((membershipResult.data ?? []) as unknown as Membership[]);
      const pairedRows = (pairResult.data ?? []) as unknown as Omit<Pairing, "partner">[];
      const partnerResults = await Promise.all(pairedRows.map(async (pair) => {
        const { data, error: partnerError } = await client.rpc("paired_profile", { p_pair_id: pair.id });
        if (partnerError) setError(partnerError.message);
        return [pair.id, data as Pairing["partner"]] as const;
      }));
      const partnerMap = new Map(partnerResults);
      setPairings(pairedRows.map((pair) => ({ ...pair, partner: partnerMap.get(pair.id) ?? null })));
      setLoading(false);
    });
  }, [router]);

  if (loading) return <div className="mx-auto max-w-6xl px-5 py-20 text-center text-sm text-slate-500">Loading your little corner…</div>;

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-bold uppercase tracking-[.18em] text-rose">Your GiftMate home</p><h1 className="mt-2 font-heading text-3xl font-bold text-ink sm:text-4xl">Hello, {name} <span>👋</span></h1><p className="mt-2 text-sm text-slate-500">A little joy is waiting for you.</p></div>
        <Link href="/create-event" className="rounded-full bg-rose px-5 py-3 text-sm font-bold text-white hover:bg-rose-deep">Create an exchange +</Link>
      </div>
      {error && <p role="alert" className="mb-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{error}</p>}
      {pairings.length > 0 && <section className="mb-8">
        <div className="mb-4 flex items-center gap-2"><Sparkles size={18} className="text-gold" /><h2 className="font-heading text-xl font-bold text-ink">Your GiftMate pairings</h2></div>
        <div className="grid gap-4 md:grid-cols-2">{pairings.map((pair) => {
          const revealed = pair.event?.pairing_mode === "open" || !pair.event?.exchange_date || new Date(pair.event.exchange_date) <= new Date();
          return <article key={pair.id} className="rounded-[26px] border border-rose-100 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3"><div className="flex items-center gap-3"><div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-rose-50 text-2xl">{revealed && pair.partner?.avatar_url ? <img src={pair.partner.avatar_url} alt="" className="h-full w-full object-cover" /> : "🎅"}</div><div><span className="text-[10px] font-bold uppercase tracking-wider text-rose">{pair.event?.title ?? "Gift exchange"}</span><h3 className="mt-0.5 font-heading font-bold text-ink">{revealed ? pair.partner?.full_name ?? "Your GiftMate" : "Your GiftMate 🎅"}</h3></div></div><PartyPopper size={20} className="text-gold" /></div>
            {pair.partner && <div className="mt-4 rounded-2xl bg-rose-50/70 p-4 text-sm">
              <p className="font-bold text-ink">A few things they love</p><p className="mt-1 text-slate-600">Likes: {pair.partner.likes || "They haven’t added this yet."}</p><p className="mt-1 text-slate-600">Avoid: {pair.partner.dislikes || "No notes yet."}</p>
              <div className="mt-3 flex flex-wrap gap-2">{Array.isArray(pair.partner.wishlist_text) && pair.partner.wishlist_text.map((item, index) => <span key={index} className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-600">{(item as { name?: string }).name}</span>)}</div>
              {pair.partner.whatsapp && <p className="mt-3 text-xs font-semibold text-forest">WhatsApp: {pair.partner.whatsapp}</p>}
            </div>}
            <div className="mt-4 flex items-center justify-between border-t border-rose-50 pt-4"><span className="text-xs text-slate-500">Exchange {pair.event?.exchange_date ? formatDate(pair.event.exchange_date) : "date soon"}</span><Link href={`/chat/${pair.id}`} className="inline-flex items-center gap-1 text-sm font-bold text-rose">Say hello <ArrowRight size={15} /></Link></div>
          </article>;
        })}</div>
      </section>}
      <section>
        <div className="mb-4 flex items-center gap-2"><Gift size={18} className="text-rose" /><h2 className="font-heading text-xl font-bold text-ink">Your exchanges</h2></div>
        {memberships.length ? <div className="grid gap-4 md:grid-cols-2">{memberships.map((membership) => <Link key={membership.id} href={`/event/${membership.event?.slug}`} className="flex items-center justify-between rounded-[24px] border border-rose-100 bg-white p-5 transition hover:shadow-soft"><div><span className="text-xs font-bold uppercase tracking-wider text-slate-400">{membership.status === "pending" ? "Waiting for host approval" : membership.event?.status === "paired" ? "You’re paired" : "You’re in"}</span><h3 className="mt-1 font-heading font-bold text-ink">{membership.event?.title ?? "Gift exchange"}</h3><span className="mt-1 block text-xs text-slate-500">{membership.event?.exchange_date ? `Exchange ${formatDate(membership.event.exchange_date)}` : "Date coming soon"}</span></div><ArrowRight size={18} className="text-rose" /></Link>)}</div> : <div className="rounded-[26px] border border-dashed border-rose-200 bg-white/70 px-6 py-14 text-center"><div className="text-4xl">🎁</div><h3 className="mt-4 font-heading text-xl font-bold text-ink">Your next lovely surprise is out there</h3><p className="mt-2 text-sm text-slate-500">Join an exchange and meet your GiftMate.</p><Link href="/events" className="mt-5 inline-block rounded-full bg-rose px-5 py-3 text-sm font-bold text-white">Explore exchanges</Link></div>}
      </section>
    </div>
  );
}
