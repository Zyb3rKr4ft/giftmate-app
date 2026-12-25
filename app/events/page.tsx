import type { Metadata } from "next";
import { EventBrowser } from "@/components/event-browser";

export const metadata: Metadata = { title: "Explore gift exchanges" };

export default function EventsPage() {
  return (
    <div className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
      <div className="mb-9 text-center">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-rose">A place for thoughtful surprises</p>
        <h1 className="mt-3 font-heading text-4xl font-bold tracking-tight text-ink sm:text-5xl">Find an exchange to love</h1>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-500">Discover a gift exchange from your community, or start a new tradition of your own.</p>
      </div>
      <EventBrowser />
    </div>
  );
}
