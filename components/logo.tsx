import { Gift, Heart } from "lucide-react";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <a href="/" className="inline-flex items-center gap-2.5" aria-label="GiftMate home">
      <span className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-rose text-white shadow-sm">
        <Gift size={20} strokeWidth={2.2} />
        <Heart className="absolute -right-1 -top-1 fill-gold text-gold" size={12} />
      </span>
      <span className="leading-tight">
        <span className="block font-heading text-[22px] font-bold tracking-[-1.2px] text-ink">
          giftmate<span className="text-rose">.</span>
        </span>
        {!compact && (
          <span className="block text-[9px] font-semibold tracking-[.04em] text-slate-500">
            THE CREATIVE QUBE STUDIOS
          </span>
        )}
      </span>
    </a>
  );
}
