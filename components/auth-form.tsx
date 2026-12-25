"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [returnQuery, setReturnQuery] = useState("");
  const isSignup = mode === "signup";

  useEffect(() => setReturnQuery(window.location.search), []);

  async function completeJoin(destination: string) {
    const slug = destination.match(/^\/event\/([^/?]+)/)?.[1];
    if (!slug) throw new Error("The event link is not valid.");
    const client = getSupabase();
    if (!client) throw new Error("GiftMate sign-in is not connected.");
    const { data: { user }, error: userError } = await client.auth.getUser();
    if (userError || !user) throw new Error(userError?.message ?? "Sign in before joining an event.");
    const { data: event, error: eventError } = await client.from("events").select("id,join_mode").eq("slug", slug).single();
    if (eventError || !event) throw new Error(eventError?.message ?? "This event could not be found.");
    const { error: joinError } = await client.from("event_participants").insert({
      event_id: event.id,
      user_id: user.id,
      status: event.join_mode === "approval" ? "pending" : "approved",
    });
    if (joinError && joinError.code !== "23505") throw new Error(joinError.message);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    const client = getSupabase();
    if (!client) {
      setError("GiftMate sign-in is not connected yet. Add your Supabase URL and anon key to .env.local.");
      return;
    }
    setBusy(true);
    const values = new FormData(event.currentTarget);
    const email = String(values.get("email") ?? "");
    const password = String(values.get("password") ?? "");
    const result = isSignup
      ? await client.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: String(values.get("full_name") ?? ""),
              username: String(values.get("username") ?? ""),
            },
            emailRedirectTo: `${window.location.origin}/auth/callback${window.location.search}`,
          },
        })
      : await client.auth.signInWithPassword({ email, password });

    if (result.error) {
      setError(result.error.message);
      setBusy(false);
      return;
    }
    if (isSignup && !result.data.session) {
      setMessage("Check your email to confirm your new GiftMate account.");
      setBusy(false);
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const destination = params.get("next") || "/dashboard";
    if (params.get("join") === "1") {
      try {
        await completeJoin(destination);
        router.push("/dashboard");
      } catch (joinError) {
        setError(joinError instanceof Error ? joinError.message : "Could not join this event.");
        setBusy(false);
        return;
      }
    } else {
      router.push(destination);
    }
    router.refresh();
    setBusy(false);
  }

  async function googleLogin() {
    const client = getSupabase();
    if (!client) {
      setError("Add your Supabase URL and anon key to .env.local to enable Google sign-in.");
      return;
    }
    const { error: authError } = await client.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback${window.location.search}` },
    });
    if (authError) setError(authError.message);
  }

  return (
    <div>
      <button type="button" onClick={googleLogin} className="flex w-full items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-bold text-ink transition hover:border-rose-200 hover:bg-rose-50">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white font-bold text-[#4285F4]">G</span>
        Continue with Google
      </button>
      <div className="my-5 flex items-center gap-3 text-xs font-medium text-slate-400"><span className="h-px flex-1 bg-slate-200" />or with email<span className="h-px flex-1 bg-slate-200" /></div>
      <form onSubmit={submit} className="space-y-4">
        {isSignup && (
          <>
            <label className="field-label">Your name<input className="field-input" name="full_name" autoComplete="name" required placeholder="e.g. Amara Okafor" /></label>
            <label className="field-label">Choose a username<input className="field-input" name="username" autoComplete="username" minLength={3} maxLength={24} required placeholder="e.g. amara.gifts" /></label>
          </>
        )}
        <label className="field-label">Email address<input className="field-input" name="email" type="email" autoComplete="email" required placeholder="you@example.com" /></label>
        <label className="field-label">Password<input className="field-input" name="password" type="password" autoComplete={isSignup ? "new-password" : "current-password"} minLength={8} required placeholder="At least 8 characters" /></label>
        {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</p>}
        {message && <p role="status" className="rounded-xl bg-green-50 px-3 py-2.5 text-sm text-green-700">{message}</p>}
        <button disabled={busy} className="w-full rounded-full bg-rose px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-rose/20 transition hover:bg-rose-deep disabled:opacity-60">
          {busy ? "One moment…" : isSignup ? "Create my GiftMate account" : "Log in to GiftMate"}
        </button>
      </form>
      <p className="mt-5 text-center text-sm text-slate-500">
        {isSignup ? "Already have an account?" : "New to GiftMate?"}{" "}
        <Link href={`${isSignup ? "/auth/login" : "/auth/signup"}${returnQuery}`} className="font-bold text-rose hover:underline">{isSignup ? "Log in" : "Create an account"}</Link>
      </p>
    </div>
  );
}
