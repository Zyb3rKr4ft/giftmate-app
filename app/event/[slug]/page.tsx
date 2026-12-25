import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, Clock3, Gift, MapPin, ShieldCheck, Sparkles, Users } from "lucide-react";
import { JoinEventButton } from "@/components/join-event-button";
import { Countdown } from "@/components/countdown";
import { demoEvents, findDemoEvent } from "@/lib/demo-data";
import { mapEvent } from "@/lib/event-utils";
import { formatDate, formatNaira } from "@/lib/format";
import { getPublicEvent } from "@/lib/supabase-server";

const coverStyles: Record<string, string> = {
  christmas: "from-[#ff667c] via-[#f9365b] to-[#b31d3d]",
  books: "from-[#ffbe55] via-[#f08b62] to-[#ce5e7d]",
  kindness: "from-[#63c990] via-[#2fac73] to-[#146e5a]",
};

export function generateStaticParams() {
  return demoEvents.map((event) => ({ slug: event.slug }));
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const row = await getPublicEvent(params.slug);
  const event = row ? mapEvent(row, String(row.host ?? "GiftMate host")) : findDemoEvent(params.slug);
  return { title: event?.title ?? "Gift exchange", description: event?.description };
}

export default async function EventPage({ params }: { params: { slug: string } }) {
  const row = await getPublicEvent(params.slug);
  const event = row ? mapEvent(row, String(row.host ?? "GiftMate host")) : findDemoEvent(params.slug);
  if (!event) notFound();

  return (
    <div className="mx-auto max-w-6xl px-5 py-9 lg:px-8">
      <div style={event.cover.startsWith("http") ? { backgroundImage: `linear-gradient(0deg, rgb(11 11 20 / 65%), transparent), url("${event.cover}")`, backgroundPosition: "center", backgroundSize: "cover" } : undefined} className={`relative flex min-h-[280px] items-end overflow-hidden rounded-[32px] ${event.cover.startsWith("http") ? "" : `bg-gradient-to-br ${coverStyles[event.cover] ?? coverStyles.christmas}`} px-7 py-8 text-white md:min-h-[380px] md:px-12 md:py-11`}>
        <span className="absolute right-[8%] top-[12%] text-[170px] opacity-20 md:text-[240px]" aria-hidden="true">🎁</span>
        <div className="relative max-w-2xl">
          <span className="rounded-full bg-white/20 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[.12em] backdrop-blur">{event.status === "open" ? "Open to join" : "Pairing is complete"}</span>
          <h1 className="mt-5 font-heading text-3xl font-bold leading-tight tracking-tight md:text-5xl">{event.title}</h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-white/85 md:text-base">{event.description}</p>
          <div className="mt-6 flex flex-wrap items-center gap-4 text-sm font-semibold text-white/90">
            <span className="inline-flex items-center gap-2"><Users size={16} /> {event.participants} lovely people</span>
            <span className="inline-flex items-center gap-2"><MapPin size={16} /> {event.city}</span>
          </div>
        </div>
      </div>
      <div className="mt-7 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="rounded-[26px] border border-rose-100 bg-white p-6 md:p-8">
            <div className="flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose"><Sparkles size={19} /></span><div><h2 className="font-heading text-lg font-bold text-ink">A little about this exchange</h2><p className="text-xs text-slate-500">Hosted with love by {event.host}</p></div></div>
            <p className="mt-5 text-sm leading-7 text-slate-600">{event.description} Bring a thoughtful gift that fits the budget, keep the surprise, and make someone’s day.</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-rose-50/80 p-4"><span className="text-xs font-bold uppercase tracking-wider text-rose">Join by</span><p className="mt-1 font-bold text-ink">{formatDate(event.joinDeadline)}</p></div>
              <div className="rounded-2xl bg-green-50 p-4"><span className="text-xs font-bold uppercase tracking-wider text-forest">Exchange day</span><p className="mt-1 font-bold text-ink">{formatDate(event.exchangeDate)}</p></div>
            </div>
          </section>
          <section className="rounded-[26px] border border-rose-100 bg-white p-6 md:p-8">
            <h2 className="font-heading text-lg font-bold text-ink">The lovely little rules</h2>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-slate-600">
              <li className="flex gap-3"><span className="text-rose">♥</span><span>Stay within the gift budget so every surprise feels fair.</span></li>
              <li className="flex gap-3"><span className="text-rose">♥</span><span>Keep your match a secret until the exchange date.</span></li>
              <li className="flex gap-3"><span className="text-rose">♥</span><span>Be kind in chat and respect everyone’s privacy.</span></li>
              {event.pairingMode === "secret" && <li className="flex gap-3"><span className="text-rose">♥</span><span>Your name stays hidden until exchange day in Secret mode.</span></li>}
            </ul>
          </section>
        </div>
        <aside className="h-fit rounded-[26px] border border-rose-100 bg-white p-6 shadow-soft lg:sticky lg:top-24">
          <div className="flex items-center gap-3 border-b border-rose-50 pb-5"><span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-gold"><Gift size={20} /></span><div><span className="text-xs font-bold uppercase tracking-wider text-slate-400">Gift budget</span><p className="mt-0.5 text-lg font-bold text-ink">{formatNaira(event.budgetMin)} – {formatNaira(event.budgetMax)}</p></div></div>
          <div className="space-y-4 py-5 text-sm">
            <div className="flex items-center gap-3 text-slate-600"><CalendarDays size={17} className="text-rose" /><span>Deadline <strong className="text-ink">{formatDate(event.joinDeadline)}</strong></span></div>
            <div className="flex items-center gap-3 text-slate-600"><Clock3 size={17} className="text-forest" /><span>Exchange <strong className="text-ink">{formatDate(event.exchangeDate)}</strong></span></div>
            <div className="flex items-center gap-3 text-slate-600"><ShieldCheck size={17} className="text-gold" /><span>{event.pairingMode === "secret" ? "Secret pairing" : "Open pairing"}</span></div>
          </div>
          <Countdown deadline={event.joinDeadline} />
          <JoinEventButton eventId={event.id} slug={event.slug} joinMode={event.joinMode} isPaired={event.status !== "open"} />
          <p className="mt-4 text-center text-[11px] leading-5 text-slate-400">By joining, you agree to keep the exchange kind and respectful. <Link href="/terms" className="underline">Terms apply.</Link></p>
          <p className="mt-5 text-center text-xs text-slate-500">Already joined? <Link href="/dashboard" className="font-bold text-rose">View your dashboard</Link></p>
        </aside>
      </div>
    </div>
  );
}
