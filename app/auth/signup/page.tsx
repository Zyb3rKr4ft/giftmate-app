import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Create your account" };

export default function SignupPage() {
  return (
    <div className="mx-auto grid min-h-[72vh] max-w-6xl items-center gap-10 px-5 py-12 md:grid-cols-2 lg:px-8">
      <div className="hidden rounded-[32px] bg-gradient-to-br from-[#ffd9e2] via-[#fff0d6] to-[#e1f4e7] p-10 md:block">
        <div className="text-6xl">🎁</div>
        <h1 className="mt-8 max-w-sm font-heading text-4xl font-bold leading-tight text-ink">Thoughtful gifts bring us closer.</h1>
        <p className="mt-4 max-w-sm text-sm leading-7 text-slate-600">Create your free profile, add your wishlist, and find the joy in giving.</p>
        <div className="mt-10 flex gap-2"><span className="rounded-full bg-white/70 px-4 py-2 text-xs font-bold text-forest">Kind community</span><span className="rounded-full bg-white/70 px-4 py-2 text-xs font-bold text-rose">Private pairings</span></div>
      </div>
      <section className="mx-auto w-full max-w-md">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-rose">A lovely place to start</p>
        <h2 className="mt-2 font-heading text-3xl font-bold text-ink">Create your account</h2>
        <p className="mb-7 mt-2 text-sm text-slate-500">Your name, your wishlist, a little more joy.</p>
        <AuthForm mode="signup" />
        <p className="mt-5 text-center text-xs leading-5 text-slate-400">By creating an account, you agree to our <Link href="/terms" className="underline">Terms</Link> and <Link href="/privacy" className="underline">Privacy Policy</Link>.</p>
      </section>
    </div>
  );
}
