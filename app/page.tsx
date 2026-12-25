import Link from "next/link";
import { ArrowRight, ArrowUpRight, Heart, ShieldCheck, Sparkles } from "lucide-react";
import { EventBrowser } from "@/components/event-browser";
import { Reveal } from "@/components/reveal";

const steps = [
  { n: "01", title: "Create", text: "Set a budget, choose a date, and make your exchange yours.", icon: "✨", color: "bg-[#fff0d6]" },
  { n: "02", title: "Share", text: "Invite your people with one lovely, simple link.", icon: "💌", color: "bg-[#ffe5eb]" },
  { n: "03", title: "Get paired", text: "We find a thoughtful match for everyone. No one gets left out.", icon: "🎁", color: "bg-[#e4f6e9]" },
  { n: "04", title: "Exchange", text: "Say hello, share your wishlist, and make someone feel loved.", icon: "💞", color: "bg-[#f1e9ff]" },
];

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="absolute -left-36 top-12 h-80 w-80 rounded-full bg-[#ffdbe3] blur-3xl" />
        <div className="absolute -right-32 top-20 h-96 w-96 rounded-full bg-[#ffedc5] blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-5 pb-16 pt-12 md:grid-cols-[1.05fr_.95fr] md:pb-24 md:pt-20 lg:px-8">
          <div className="max-w-2xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-rose-100 bg-white/80 px-4 py-2 text-xs font-bold text-rose shadow-sm">
              <Sparkles size={14} /> A little more love in every gift
            </div>
            <h1 className="font-heading text-[clamp(3.35rem,8vw,6.6rem)] font-extrabold leading-[.98] tracking-[-.075em] text-ink">
              Find your<br /><span className="text-rose">GiftMate.</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-8 text-slate-600">
              Gift someone. Feel loved. Make your next gift exchange the start of something wonderful.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/create-event" className="inline-flex items-center gap-2 rounded-full bg-rose px-7 py-4 text-sm font-bold text-white shadow-xl shadow-rose/20 transition hover:-translate-y-0.5 hover:bg-rose-deep">
                Start an exchange <ArrowRight size={17} />
              </Link>
              <Link href="/events" className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-white px-7 py-4 text-sm font-bold text-ink transition hover:border-rose hover:text-rose">
                Explore events <ArrowUpRight size={17} />
              </Link>
            </div>
            <div className="mt-9 flex items-center gap-3 text-sm text-slate-500">
              <div className="flex -space-x-2">
                {["🧑🏽‍🦱", "👩🏾", "🧔🏿", "👩🏻"].map((person, i) => <span key={i} className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-rose-pale bg-white text-lg">{person}</span>)}
              </div>
              <span><strong className="text-ink">Kind people, thoughtful gifts.</strong><br />Made for your community.</span>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-[500px]">
            <div className="absolute -left-3 top-14 z-10 rounded-2xl border border-white bg-white px-4 py-3 shadow-soft sm:-left-5">
              <span className="block text-xs font-medium text-slate-500">A new connection</span>
              <span className="mt-1 flex items-center gap-2 text-sm font-bold text-ink">You found your GiftMate! <span>💝</span></span>
            </div>
            <div className="absolute -right-1 bottom-12 z-10 rounded-2xl bg-forest px-4 py-3 text-white shadow-xl sm:-right-4">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-white/70">A gift that feels like you</span>
              <span className="mt-1 block text-sm font-bold">Made with love ✨</span>
            </div>
            <div className="relative flex aspect-[.94] items-center justify-center overflow-hidden rounded-[48%_52%_42%_58%/43%_43%_57%_57%] bg-gradient-to-br from-[#ffd9e2] via-[#ffc1d0] to-[#ffedc8]">
              <div className="absolute left-12 top-16 text-4xl">✦</div><div className="absolute right-16 top-20 text-2xl text-gold">✦</div><div className="absolute bottom-20 left-16 text-2xl text-rose">✧</div>
              <div className="relative flex flex-col items-center">
                <div className="mb-4 text-[124px] leading-none drop-shadow-xl sm:text-[160px]">🎁</div>
                <div className="flex items-center gap-2 rounded-full border border-white/80 bg-white/80 px-5 py-2.5 text-sm font-bold text-ink shadow-lg backdrop-blur"><Heart size={16} className="fill-rose text-rose" /> A little joy, wrapped up</div>
              </div>
              <span className="absolute bottom-8 right-20 text-5xl">🎀</span>
            </div>
            <div className="mt-3 text-center text-[10px] font-semibold tracking-[.15em] text-slate-500">THE CREATIVE QUBE STUDIOS</div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <div className="mb-10 text-center">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-rose">Thoughtful gifting, made easy</p>
          <h2 className="mt-3 font-heading text-3xl font-bold tracking-tight text-ink sm:text-4xl">Four little steps. So much joy.</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <Reveal key={step.n} delay={index * 0.06}>
            <div key={step.n} className="rounded-[26px] border border-white bg-white/80 p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-soft">
              <div className={`flex h-14 w-14 items-center justify-center rounded-2xl ${step.color} text-2xl`}>{step.icon}</div>
              <div className="mt-6 flex items-baseline justify-between"><h3 className="font-heading text-xl font-bold text-ink">{step.title}</h3><span className="text-xs font-bold text-rose">{step.n}</span></div>
              <p className="mt-2 text-sm leading-6 text-slate-500">{step.text}</p>
            </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-14 lg:px-8">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div><p className="text-xs font-bold uppercase tracking-[.18em] text-forest">Find your people</p><h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-ink">Exchanges with open arms</h2></div>
          <Link href="/events" className="hidden items-center gap-2 text-sm font-bold text-rose sm:flex">All events <ArrowRight size={16} /></Link>
        </div>
        <EventBrowser featured />
        <div className="mt-6 text-center sm:hidden"><Link href="/events" className="text-sm font-bold text-rose">Explore all events →</Link></div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-14 lg:px-8">
        <div className="grid gap-4 rounded-[32px] bg-ink px-7 py-9 text-white md:grid-cols-[1fr_auto] md:items-center md:px-12 md:py-12">
          <div><div className="flex items-center gap-2 text-gold"><ShieldCheck size={18} /><span className="text-xs font-bold uppercase tracking-[.15em]">Made with care</span></div><h2 className="mt-3 font-heading text-2xl font-bold sm:text-3xl">Your personal details stay personal.</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-white/65">Private pairings, one-to-one chats, and WhatsApp details only shared with your GiftMate when the exchange needs them.</p></div>
          <Link href="/privacy" className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-white md:mt-0">How we protect you <ArrowRight size={16} /></Link>
        </div>
      </section>
    </>
  );
}
