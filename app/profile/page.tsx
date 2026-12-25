"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

type WishlistEntry = { name?: string; url?: string; price?: number };

export default function ProfilePage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [wishlist, setWishlist] = useState<WishlistEntry[]>([{ name: "" }, { name: "" }, { name: "" }]);
  const [profile, setProfile] = useState({
    full_name: "",
    username: "",
    avatar_url: "",
    city: "",
    whatsapp: "",
    likes: "",
    dislikes: "",
    family_group: "",
  });

  useEffect(() => {
    const client = getSupabase();
    if (!client) {
      setLoading(false);
      setError("Connect Supabase to create and edit your profile.");
      return;
    }
    client.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) {
        router.replace("/auth/login?next=%2Fprofile");
        return;
      }
      setUserId(user.id);
      const { data, error: profileError } = await client.from("profiles").select("*").eq("id", user.id).single();
      if (profileError) setError(profileError.message);
      if (data) {
        setProfile({
          full_name: data.full_name ?? "",
          username: data.username ?? "",
          avatar_url: data.avatar_url ?? "",
          city: data.city ?? "",
          whatsapp: data.whatsapp ?? "",
          likes: data.likes ?? "",
          dislikes: data.dislikes ?? "",
          family_group: data.family_group ?? "",
        });
        const items = Array.isArray(data.wishlist_text) ? data.wishlist_text as WishlistEntry[] : [];
        setWishlist([...items.slice(0, 3), ...Array.from({ length: Math.max(0, 3 - items.length) }, () => ({ name: "" }))]);
      }
      setLoading(false);
    });
  }, [router]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const client = getSupabase();
    if (!client || !userId) return;
    setBusy(true);
    setError("");
    setNotice("");
    const values = new FormData(event.currentTarget);
    const nextProfile = {
      full_name: String(values.get("full_name") ?? "").trim(),
      username: String(values.get("username") ?? "").trim().toLowerCase(),
      avatar_url: String(values.get("avatar_url") ?? "").trim() || null,
      city: String(values.get("city") ?? "").trim() || null,
      whatsapp: String(values.get("whatsapp") ?? "").trim() || null,
      likes: String(values.get("likes") ?? "").trim() || null,
      dislikes: String(values.get("dislikes") ?? "").trim() || null,
      family_group: String(values.get("family_group") ?? "").trim() || null,
      wishlist_text: wishlist.filter((item) => item.name?.trim()).map((item) => ({
        name: item.name?.trim(),
        url: item.url?.trim() || undefined,
        price: item.price ? Number(item.price) : undefined,
      })),
    };
    const { error: saveError } = await client.from("profiles").update(nextProfile).eq("id", userId);
    if (saveError) setError(saveError.code === "23505" ? "That username is already taken. Try another one." : saveError.message);
    else setNotice("Your profile and wishlist are saved. A little more you, ready to be gifted with care.");
    setBusy(false);
  }

  function setItem(index: number, field: keyof WishlistEntry, value: string) {
    setWishlist((current) => current.map((item, i) => i === index ? { ...item, [field]: field === "price" ? (value ? Number(value) : undefined) : value } : item));
  }

  if (loading) return <div className="mx-auto max-w-3xl px-5 py-20 text-center text-sm text-slate-500">Loading your profile…</div>;

  return (
    <div className="mx-auto max-w-3xl px-5 py-10 lg:px-8">
      <div className="mb-8"><p className="text-xs font-bold uppercase tracking-[.18em] text-rose">A little more you</p><h1 className="mt-2 font-heading text-3xl font-bold text-ink">Your profile & wishlist</h1><p className="mt-2 text-sm text-slate-500">Help your GiftMate choose something that feels just right.</p></div>
      <form onSubmit={save} className="space-y-6">
        <section className="rounded-[26px] border border-rose-100 bg-white p-6 md:p-8">
          <h2 className="mb-5 font-heading text-lg font-bold text-ink">Your details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="field-label">Full name<input name="full_name" className="field-input" required value={profile.full_name} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} /></label>
            <label className="field-label">Username<input name="username" className="field-input" minLength={3} maxLength={24} required value={profile.username} onChange={(e) => setProfile({ ...profile, username: e.target.value })} /></label>
            <label className="field-label">City<input name="city" className="field-input" value={profile.city} onChange={(e) => setProfile({ ...profile, city: e.target.value })} placeholder="Lagos, Nigeria" /></label>
            <label className="field-label">WhatsApp number <span className="font-normal text-slate-400">(only paired people)</span><input name="whatsapp" className="field-input" type="tel" value={profile.whatsapp} onChange={(e) => setProfile({ ...profile, whatsapp: e.target.value })} placeholder="+234…" /></label>
            <label className="field-label sm:col-span-2">Avatar image URL<input name="avatar_url" className="field-input" type="url" value={profile.avatar_url} onChange={(e) => setProfile({ ...profile, avatar_url: e.target.value })} placeholder="https://…" /></label>
            <label className="field-label">Things you love<input name="likes" className="field-input" value={profile.likes} onChange={(e) => setProfile({ ...profile, likes: e.target.value })} placeholder="Tea, plants, handmade things…" /></label>
            <label className="field-label">Things to avoid<input name="dislikes" className="field-input" value={profile.dislikes} onChange={(e) => setProfile({ ...profile, dislikes: e.target.value })} placeholder="Strong scents, chocolate…" /></label>
            <label className="field-label sm:col-span-2">Family group (optional)<input name="family_group" className="field-input" value={profile.family_group} onChange={(e) => setProfile({ ...profile, family_group: e.target.value })} placeholder="Use the same label for people in the same household" /><span className="mt-1 block text-[11px] font-normal text-slate-400">If your host enables family avoidance, we’ll try not to pair people with the same label.</span></label>
          </div>
        </section>
        <section className="rounded-[26px] border border-rose-100 bg-white p-6 md:p-8">
          <div className="mb-5"><h2 className="font-heading text-lg font-bold text-ink">Your wishlist</h2><p className="mt-1 text-xs text-slate-500">Add up to three ideas. Your GiftMate sees these after pairing.</p></div>
          <div className="space-y-4">{wishlist.map((item, index) => <div key={index} className="grid gap-3 rounded-2xl bg-rose-50/60 p-4 sm:grid-cols-[1.2fr_1.2fr_.7fr]">
            <label className="field-label">Idea {index + 1}<input className="field-input" value={item.name ?? ""} onChange={(e) => setItem(index, "name", e.target.value)} placeholder="Cozy socks" /></label>
            <label className="field-label">Link<input className="field-input" type="url" value={item.url ?? ""} onChange={(e) => setItem(index, "url", e.target.value)} placeholder="https://…" /></label>
            <label className="field-label">Price (₦)<input className="field-input" type="number" min="0" value={item.price ?? ""} onChange={(e) => setItem(index, "price", e.target.value)} placeholder="5000" /></label>
          </div>)}</div>
        </section>
        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">{notice}</p>}
        <button disabled={busy} className="rounded-full bg-rose px-7 py-3.5 text-sm font-bold text-white transition hover:bg-rose-deep disabled:opacity-60">{busy ? "Saving…" : "Save my profile"}</button>
      </form>
    </div>
  );
}
