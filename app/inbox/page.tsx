"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, MessageCircle, Sparkles } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { formatDate } from "@/lib/format";

type PairRow = { id: string; user1_id: string; user2_id: string; event: { title: string; slug: string; pairing_mode: string; exchange_date: string } | null; partner: { full_name: string; avatar_url: string | null } | null };
type Notice = { id: string; title: string; message: string; created_at: string; is_read: boolean };

export default function InboxPage() {
  const router = useRouter();
  const [pairs, setPairs] = useState<PairRow[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const client = getSupabase();
    if (!client) { setError("Connect Supabase to open your private inbox."); return; }
    client.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) { router.replace("/auth/login?next=%2Finbox"); return; }
      const [pairResult, noticeResult] = await Promise.all([
        client.from("pairs").select("id,user1_id,user2_id,event:events(title,slug,pairing_mode,exchange_date)").or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`),
        client.from("notifications").select("id,title,message,created_at,is_read").eq("user_id", user.id).order("created_at", { ascending: false }),
      ]);
      if (pairResult.error) setError(pairResult.error.message);
      if (noticeResult.error) setError(noticeResult.error.message);
      const rows = (pairResult.data ?? []) as unknown as Omit<PairRow, "partner">[];
      const partnerResults = await Promise.all(rows.map(async (pair) => {
        const { data, error: profileError } = await client.rpc("paired_profile", { p_pair_id: pair.id });
        if (profileError) setError(profileError.message);
        return [pair.id, data as PairRow["partner"]] as const;
      }));
      const partnerMap = new Map(partnerResults);
      setPairs(rows.map((pair) => ({ ...pair, partner: partnerMap.get(pair.id) ?? null })));
      setNotices((noticeResult.data ?? []) as Notice[]);
      const unreadIds = (noticeResult.data ?? []).filter((notice) => !notice.is_read).map((notice) => notice.id);
      if (unreadIds.length) {
        const { error: updateError } = await client.from("notifications").update({ is_read: true }).in("id", unreadIds);
        if (updateError) setError(updateError.message);
      }
    });
  }, [router]);

  return (
    <div className="mx-auto max-w-4xl px-5 py-10 lg:px-8">
      <div className="mb-8"><p className="text-xs font-bold uppercase tracking-[.18em] text-rose">Your messages & moments</p><h1 className="mt-2 font-heading text-3xl font-bold text-ink">Inbox</h1></div>
      {error && <p role="alert" className="mb-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{error}</p>}
      <section className="mb-9">
        <div className="mb-4 flex items-center gap-2"><MessageCircle size={18} className="text-rose" /><h2 className="font-heading text-xl font-bold">Your chats</h2></div>
        {pairs.length ? <div className="space-y-3">{pairs.map((pair) => {
          const revealed = pair.event?.pairing_mode === "open" || !pair.event?.exchange_date || new Date(pair.event.exchange_date) <= new Date();
          return <Link key={pair.id} href={`/chat/${pair.id}`} className="flex items-center gap-4 rounded-[22px] border border-rose-100 bg-white p-4 transition hover:shadow-soft">
            <span className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-rose-50 text-2xl">{revealed && pair.partner?.avatar_url ? <img src={pair.partner.avatar_url} alt="" className="h-full w-full object-cover" /> : "🎅"}</span>
            <span className="min-w-0 flex-1"><span className="block truncate font-bold text-ink">{revealed ? pair.partner?.full_name ?? "Your GiftMate" : "Your GiftMate 🎅"}</span><span className="mt-1 block truncate text-xs text-slate-500">{pair.event?.title ?? "Gift exchange"} · Exchange {pair.event?.exchange_date ? formatDate(pair.event.exchange_date) : "soon"}</span></span>
            <MessageCircle size={18} className="text-rose" />
          </Link>;
        })}</div> : <div className="rounded-2xl bg-white p-6 text-sm text-slate-500">Your private GiftMate chats will show up here after pairing.</div>}
      </section>
      <section>
        <div className="mb-4 flex items-center gap-2"><Bell size={18} className="text-gold" /><h2 className="font-heading text-xl font-bold">Notifications</h2></div>
        {notices.length ? <div className="space-y-3">{notices.map((notice) => <article key={notice.id} className="flex gap-3 rounded-[22px] border border-rose-100 bg-white p-4"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-50 text-gold"><Sparkles size={18} /></span><div><h3 className="text-sm font-bold text-ink">{notice.title}</h3><p className="mt-1 text-sm leading-5 text-slate-600">{notice.message}</p><time className="mt-2 block text-[11px] text-slate-400">{formatDate(notice.created_at)}</time></div></article>)}</div> : <div className="rounded-2xl bg-white p-6 text-sm text-slate-500">No new notes just yet. We’ll let you know when something lovely happens.</div>}
      </section>
    </div>
  );
}
