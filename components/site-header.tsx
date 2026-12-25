"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { Logo } from "@/components/logo";

export function SiteHeader() {
  const [signedIn, setSignedIn] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const client = getSupabase();
    if (!client) return;
    client.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session));
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const links = [
    { href: "/events", label: "Explore events" },
    { href: "/create-event", label: "Create an event" },
    ...(signedIn
      ? [
          { href: "/dashboard", label: "My dashboard" },
          { href: "/inbox", label: "Inbox" },
        ]
      : []),
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-rose-100/80 bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 lg:px-8">
        <Logo compact />
        <nav className="hidden items-center gap-8 md:flex">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="text-sm font-semibold text-slate-600 transition hover:text-rose">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          {signedIn ? (
            <Link href="/profile" className="rounded-full border border-rose-100 px-5 py-2.5 text-sm font-bold text-ink hover:border-rose">
              My profile
            </Link>
          ) : (
            <>
              <Link href="/auth/login" className="px-3 py-2 text-sm font-bold text-ink hover:text-rose">Log in</Link>
              <Link href="/auth/signup" className="rounded-full bg-rose px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-rose-deep">
                Join GiftMate
              </Link>
            </>
          )}
        </div>
        <button className="rounded-xl p-2 text-ink md:hidden" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
          {open ? <X size={21} /> : <Menu size={21} />}
        </button>
      </div>
      {open && (
        <div className="border-t border-rose-100 bg-white px-5 py-4 md:hidden">
          <nav className="mx-auto flex max-w-7xl flex-col gap-1">
            {links.map((link) => (
              <Link onClick={() => setOpen(false)} key={link.href} href={link.href} className="rounded-xl px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-rose-50">{link.label}</Link>
            ))}
            <Link onClick={() => setOpen(false)} href={signedIn ? "/profile" : "/auth/login"} className="rounded-xl px-3 py-3 text-sm font-semibold text-rose">
              {signedIn ? "My profile" : "Log in or sign up"}
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
