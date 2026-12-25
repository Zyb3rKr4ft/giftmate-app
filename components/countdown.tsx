"use client";

import { useEffect, useState } from "react";

function remaining(time: number) {
  const total = Math.max(0, time);
  const days = Math.floor(total / 86_400_000);
  const hours = Math.floor((total % 86_400_000) / 3_600_000);
  const minutes = Math.floor((total % 3_600_000) / 60_000);
  const seconds = Math.floor((total % 60_000) / 1_000);
  return { days, hours, minutes, seconds, expired: time <= 0 };
}

export function Countdown({ deadline }: { deadline: string }) {
  const [clock, setClock] = useState(() => remaining(new Date(deadline).getTime() - Date.now()));

  useEffect(() => {
    const timer = window.setInterval(() => setClock(remaining(new Date(deadline).getTime() - Date.now())), 1000);
    return () => window.clearInterval(timer);
  }, [deadline]);

  return (
    <div className="mt-4 rounded-2xl bg-rose-50/80 p-4">
      <span className="text-[10px] font-bold uppercase tracking-[.13em] text-rose">Time to join</span>
      {clock.expired ? <p className="mt-1 text-sm font-bold text-ink">Join deadline has passed</p> : <div className="mt-2 flex gap-2">
        {[["Days", clock.days], ["Hours", clock.hours], ["Min", clock.minutes], ["Sec", clock.seconds]].map(([label, value]) => <div key={String(label)} className="min-w-[48px] rounded-xl bg-white px-2 py-2 text-center"><span className="block font-heading text-lg font-bold text-ink">{String(value).padStart(2, "0")}</span><span className="text-[9px] font-semibold uppercase text-slate-400">{label}</span></div>)}
      </div>}
    </div>
  );
}
