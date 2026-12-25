import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <div className="mx-auto grid min-h-[72vh] max-w-6xl items-center gap-10 px-5 py-12 md:grid-cols-2 lg:px-8">
      <div className="hidden rounded-[32px] bg-gradient-to-br from-rose-100 via-[#ffe3d7] to-amber-100 p-10 md:block">
        <div className="text-6xl">💝</div>
        <h1 className="mt-8 max-w-sm font-heading text-4xl font-bold leading-tight text-ink">Your next thoughtful surprise starts here.</h1>
        <p className="mt-4 max-w-sm text-sm leading-7 text-slate-600">Come back to your people, your pairings, and the joy of giving.</p>
        <p className="mt-12 text-xs font-bold tracking-widest text-slate-500">THE CREATIVE QUBE STUDIOS</p>
      </div>
      <section className="mx-auto w-full max-w-md">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-rose">Welcome back</p>
        <h2 className="mt-2 font-heading text-3xl font-bold text-ink">Log in to GiftMate</h2>
        <p className="mb-7 mt-2 text-sm text-slate-500">Your people and pairings are right where you left them.</p>
        <AuthForm mode="login" />
        <p className="mt-5 text-center text-xs leading-5 text-slate-400">By continuing, you agree to GiftMate’s <Link href="/terms" className="underline">Terms</Link> and <Link href="/privacy" className="underline">Privacy Policy</Link>.</p>
      </section>
    </div>
  );
}
