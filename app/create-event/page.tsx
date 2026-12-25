"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, ImagePlus } from "lucide-react";
import { getSupabase } from "@/lib/supabase";

const coverOptions = [
  { key: "christmas", label: "Christmas", emoji: "🎄", color: "from-rose-400 to-red-600" },
  { key: "books", label: "Book club", emoji: "📚", color: "from-amber-300 to-orange-500" },
  { key: "kindness", label: "Kindness", emoji: "💚", color: "from-green-300 to-emerald-600" },
  { key: "celebration", label: "Celebration", emoji: "🎉", color: "from-violet-300 to-fuchsia-500" },
  { key: "birthday", label: "Birthday", emoji: "🎂", color: "from-pink-300 to-rose-500" },
  { key: "cozy", label: "Cozy season", emoji: "🧣", color: "from-orange-300 to-rose-500" },
];

export default function CreateEventPage() {
  const router = useRouter();
  const [cover, setCover] = useState("christmas");
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const client = getSupabase();
    if (!client) {
      setError("Connect your GiftMate Supabase project first. See the setup steps in README.md.");
      return;
    }
    setBusy(true);
    const { data: { user }, error: authError } = await client.auth.getUser();
    if (authError || !user) {
      router.push("/auth/login?next=%2Fcreate-event");
      setBusy(false);
      return;
    }
    const form = new FormData(event.currentTarget);
    const slug = String(form.get("slug") ?? "")
      .trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const joinDeadline = new Date(String(form.get("join_deadline")));
    const exchangeDate = new Date(String(form.get("exchange_date")));
    if (exchangeDate <= joinDeadline) {
      setError("Your exchange date should be after the join deadline.");
      setBusy(false);
      return;
    }
    let coverUrl: string | null = cover;
    const image = form.get("cover_upload");
    if (image instanceof File && image.size > 0) {
      if (image.size > 5 * 1024 * 1024) {
        setError("Choose a cover image smaller than 5 MB.");
        setBusy(false);
        return;
      }
      const path = `${user.id}/${crypto.randomUUID()}-${image.name.replace(/[^a-zA-Z0-9._-]/g, "")}`;
      const { error: uploadError } = await client.storage.from("giftmate-media").upload(path, image, { contentType: image.type, upsert: false });
      if (uploadError) {
        setError(uploadError.message);
        setBusy(false);
        return;
      }
      coverUrl = client.storage.from("giftmate-media").getPublicUrl(path).data.publicUrl;
    }
    const { data, error: insertError } = await client.from("events").insert({
      host_id: user.id,
      title: String(form.get("title") ?? "").trim(),
      description: String(form.get("description") ?? "").trim(),
      slug,
      cover_url: coverUrl,
      budget_min: Number(form.get("budget_min")),
      budget_max: Number(form.get("budget_max")),
      join_deadline: joinDeadline.toISOString(),
      exchange_date: exchangeDate.toISOString(),
      pairing_mode: form.get("pairing_mode"),
      join_mode: form.get("join_mode"),
      max_participants: Number(form.get("max_participants")),
      allow_wishlist: form.get("allow_wishlist") === "on",
      invite_code: String(form.get("invite_code") ?? "").trim().toUpperCase() || undefined,
      city: String(form.get("city") ?? "").trim() || null,
      avoid_family_group: form.get("avoid_family_group") === "on",
    }).select("slug").single();
    if (insertError) {
      setError(insertError.code === "23505" ? "That event link is already taken. Try another one." : insertError.message);
      setBusy(false);
      return;
    }
    router.push(`/event/${data.slug}`);
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-4xl px-5 py-10 lg:px-8">
      <div className="mb-8"><p className="text-xs font-bold uppercase tracking-[.18em] text-rose">Make a little magic</p><h1 className="mt-2 font-heading text-3xl font-bold text-ink sm:text-4xl">Create your gift exchange</h1><p className="mt-2 text-sm text-slate-500">A few details, one lovely event for your people.</p></div>
      <div className="mb-6 flex items-center gap-3"><span className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold ${step === 1 ? "bg-rose text-white" : "bg-green-100 text-forest"}`}>1</span><span className={`h-1 w-14 rounded-full ${step === 2 ? "bg-rose" : "bg-rose-100"}`} /><span className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold ${step === 2 ? "bg-rose text-white" : "bg-rose-100 text-rose"}`}>2</span><span className="text-xs font-semibold text-slate-500">Step {step} of 2</span></div>
      <form onSubmit={submit} className="space-y-6">
        <section className={`${step === 1 ? "" : "hidden"} rounded-[26px] border border-rose-100 bg-white p-6 md:p-8`}>
          <div className="mb-6 flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 font-heading font-bold text-rose">1</span><div><h2 className="font-heading text-lg font-bold">Tell us about it</h2><p className="text-xs text-slate-500">Give your exchange a name and a little personality.</p></div></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="field-label sm:col-span-2">Event title<input name="title" className="field-input" minLength={4} maxLength={100} required placeholder="e.g. Community Christmas Gift Exchange" /></label>
            <label className="field-label sm:col-span-2">Description<textarea name="description" className="field-input min-h-24 resize-y" maxLength={2000} placeholder="What makes this exchange special?" /></label>
            <label className="field-label">Event link<input name="slug" className="field-input" required minLength={3} pattern="[A-Za-z0-9-]+" placeholder="my-wonderful-exchange" /><span className="mt-1 block text-[11px] font-normal text-slate-400">giftmate.myng.net/event/your-link</span></label>
            <label className="field-label">Invite code (optional)<input name="invite_code" className="field-input" maxLength={20} placeholder="A little secret code" /></label>
            <label className="field-label sm:col-span-2">City or community<input name="city" className="field-input" maxLength={100} placeholder="Lagos, Nigeria or Online" /></label>
          </div>
          <div className="mt-6"><span className="field-label">Choose a festive cover</span><div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {coverOptions.map((option) => <button key={option.key} type="button" onClick={() => setCover(option.key)} className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${cover === option.key ? "border-rose bg-rose-50 ring-2 ring-rose/10" : "border-slate-200 hover:border-rose-200"}`}><span className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${option.color} text-xl`}>{option.emoji}</span><span className="text-xs font-bold text-ink">{option.label}</span></button>)}
          </div></div>
          <label className="mt-5 block"><span className="field-label">Or upload your own cover</span><span className="mt-2 flex items-center gap-3 rounded-2xl border border-dashed border-slate-300 p-4 text-sm text-slate-500"><ImagePlus size={19} className="text-rose" /><span>Choose an image <span className="block text-xs">PNG, JPG, or WebP · 5 MB max</span></span><input type="file" name="cover_upload" accept="image/png,image/jpeg,image/webp" className="ml-auto w-36 text-xs" /></span></label>
        </section>
        <section className={`${step === 2 ? "" : "hidden"} rounded-[26px] border border-rose-100 bg-white p-6 md:p-8`}>
          <div className="mb-6 flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 font-heading font-bold text-rose">2</span><div><h2 className="font-heading text-lg font-bold">Set the thoughtful details</h2><p className="text-xs text-slate-500">A clear budget and a date make everyone feel included.</p></div></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="field-label">Minimum budget (₦)<input name="budget_min" className="field-input" type="number" min="0" required defaultValue="5000" /></label>
            <label className="field-label">Maximum budget (₦)<input name="budget_max" className="field-input" type="number" min="0" required defaultValue="10000" /></label>
            <label className="field-label">Join deadline<span className="relative mt-2 block"><CalendarDays size={16} className="absolute left-3 top-3 text-rose" /><input name="join_deadline" className="field-input !mt-0 !pl-10" type="datetime-local" required /></span></label>
            <label className="field-label">Exchange date<span className="relative mt-2 block"><CalendarDays size={16} className="absolute left-3 top-3 text-forest" /><input name="exchange_date" className="field-input !mt-0 !pl-10" type="datetime-local" required /></span></label>
            <label className="field-label">Maximum participants<input name="max_participants" className="field-input" type="number" min="4" max="500" defaultValue="50" required /></label>
            <label className="field-label">Pairing mode<select name="pairing_mode" className="field-input"><option value="secret">Secret — names reveal on exchange day</option><option value="open">Open — names visible right away</option></select></label>
            <label className="field-label sm:col-span-2">Who can join?<select name="join_mode" className="field-input"><option value="auto">Auto-join — everyone can join right away</option><option value="approval">Host approval — review requests first</option></select></label>
          </div>
          <label className="mt-5 flex items-start gap-3 rounded-2xl bg-rose-50/70 p-4 text-sm"><input type="checkbox" name="allow_wishlist" defaultChecked className="mt-0.5 accent-rose" /><span><strong className="block text-ink">Let your guests share their wishlists</strong><span className="mt-1 block text-xs leading-5 text-slate-500">They can add up to three ideas to help their GiftMate choose.</span></span></label>
          <label className="mt-3 flex items-start gap-3 rounded-2xl bg-rose-50/70 p-4 text-sm"><input type="checkbox" name="avoid_family_group" className="mt-0.5 accent-rose" /><span><strong className="block text-ink">Avoid matching people from the same family</strong><span className="mt-1 block text-xs leading-5 text-slate-500">We’ll try to avoid shared family groups when profiles include that detail.</span></span></label>
          <p className="mt-4 text-xs text-slate-500">Every exchange needs at least 4 people. Gift wishlists can be added from profile settings.</p>
        </section>
        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        {step === 1 ? <button type="button" onClick={() => setStep(2)} className="rounded-full bg-rose px-6 py-4 text-sm font-bold text-white shadow-lg shadow-rose/20 transition hover:bg-rose-deep">Next: set dates & rules →</button> : <div className="flex flex-wrap gap-3"><button type="button" onClick={() => setStep(1)} className="rounded-full border border-rose-200 bg-white px-6 py-4 text-sm font-bold text-ink">← Back</button><button disabled={busy} className="rounded-full bg-rose px-6 py-4 text-sm font-bold text-white shadow-lg shadow-rose/20 transition hover:bg-rose-deep disabled:opacity-60">{busy ? "Creating your exchange…" : "Create my exchange 🎁"}</button></div>}
      </form>
    </div>
  );
}
