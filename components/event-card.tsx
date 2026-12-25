import Link from "next/link";
import { ArrowUpRight, CalendarDays, MapPin, Users } from "lucide-react";
import { formatDate, formatNaira } from "@/lib/format";
import type { GiftEvent } from "@/lib/types";

const covers: Record<string, string> = {
  christmas: "from-[#ff667c] via-[#f9365b] to-[#b31d3d]",
  books: "from-[#ffbe55] via-[#f08b62] to-[#ce5e7d]",
  kindness: "from-[#63c990] via-[#2fac73] to-[#146e5a]",
};

export function EventCard({ event }: { event: GiftEvent }) {
  return (
    <article className="group overflow-hidden rounded-[26px] border border-rose-100 bg-white shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      <Link href={`/event/${event.slug}`} style={event.cover.startsWith("http") ? { backgroundImage: `linear-gradient(0deg, rgb(11 11 20 / 55%), transparent), url("${event.cover}")`, backgroundPosition: "center", backgroundSize: "cover" } : undefined} className={`relative flex h-44 items-end overflow-hidden ${event.cover.startsWith("http") ? "" : `bg-gradient-to-br ${covers[event.cover] ?? covers.christmas}`} p-6 text-white`}>
        <div className="absolute -right-2 top-1 text-[94px] opacity-20 transition duration-500 group-hover:rotate-12 group-hover:scale-110" aria-hidden="true">🎁</div>
        <div className="absolute left-6 top-5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold uppercase tracking-[.12em] backdrop-blur">
          {event.status === "paired" ? "Pairing complete" : "Open to join"}
        </div>
        <div className="relative">
          <span className="mb-1 block text-xs font-semibold text-white/80">{event.city}</span>
          <h3 className="max-w-[280px] font-heading text-xl font-bold leading-tight">{event.title}</h3>
        </div>
      </Link>
      <div className="p-5">
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-medium text-slate-500">
          <span className="inline-flex items-center gap-1.5"><CalendarDays size={14} className="text-rose" /> Join by {formatDate(event.joinDeadline)}</span>
          <span className="inline-flex items-center gap-1.5"><Users size={14} className="text-forest" /> {event.participants} joined</span>
          <span className="inline-flex items-center gap-1.5"><MapPin size={14} className="text-gold" /> {event.city}</span>
        </div>
        <div className="mt-5 flex items-center justify-between border-t border-rose-50 pt-4">
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">Gift budget</span>
            <span className="mt-1 block text-sm font-bold text-ink">{formatNaira(event.budgetMin)} – {formatNaira(event.budgetMax)}</span>
          </div>
          <Link href={`/event/${event.slug}`} className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-50 text-rose transition group-hover:bg-rose group-hover:text-white" aria-label={`View ${event.title}`}>
            <ArrowUpRight size={18} />
          </Link>
        </div>
      </div>
    </article>
  );
}
