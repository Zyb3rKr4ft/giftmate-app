"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ImagePlus, PartyPopper, Send, Sparkles } from "lucide-react";
import { getSupabase } from "@/lib/supabase";

type Pair = { id: string; user1_id: string; user2_id: string; event_id: string; event: { title: string; pairing_mode: string; exchange_date: string } | null };
type Profile = { id: string; full_name: string; avatar_url: string | null; whatsapp: string | null; wishlist_text: unknown; likes: string | null; dislikes: string | null };
type Message = { id: string; sender_id: string | null; content_text: string; image_url: string | null; is_system: boolean; created_at: string };
type GiftStatus = { user_id: string; status: string };

export default function PairChatPage() {
  const params = useParams<{ pairId: string }>();
  const router = useRouter();
  const [pair, setPair] = useState<Pair | null>(null);
  const [me, setMe] = useState("");
  const [partner, setPartner] = useState<Profile | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [giftState, setGiftState] = useState<GiftStatus | null>(null);
  const [celebrate, setCelebrate] = useState(false);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const bottom = useRef<HTMLDivElement>(null);
  const photoUrls = useRef<string[]>([]);

  useEffect(() => () => {
    photoUrls.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  useEffect(() => {
    const availableClient = getSupabase();
    if (!availableClient) { setLoading(false); setError("Connect Supabase to open private chats."); return; }
    const client = availableClient;
    let channel: ReturnType<typeof client.channel> | undefined;
    let cancelled = false;
    async function load() {
      const { data: { user } } = await client.auth.getUser();
      if (!user) { router.replace("/auth/login"); return; }
      setMe(user.id);
      const { data: pairData, error: pairError } = await client.from("pairs").select("id,user1_id,user2_id,event_id,event:events(title,pairing_mode,exchange_date)").eq("id", params.pairId).single();
      if (pairError || !pairData) { setError(pairError?.message ?? "This private GiftMate chat is unavailable."); setLoading(false); return; }
      const row = pairData as unknown as Pair;
      if (row.user1_id !== user.id && row.user2_id !== user.id) { setError("This chat is only for its matched GiftMates."); setLoading(false); return; }
      setPair(row);
      const [profileResult, messageResult, giftResult] = await Promise.all([
        client.rpc("paired_profile", { p_pair_id: row.id }),
        client.from("pair_messages").select("id,sender_id,content_text,image_url,is_system,created_at").eq("pair_id", row.id).order("created_at", { ascending: true }),
        client.from("gift_status").select("user_id,status").eq("pair_id", row.id).eq("user_id", user.id).maybeSingle(),
      ]);
      if (profileResult.error) setError(profileResult.error.message);
      if (messageResult.error) setError(messageResult.error.message);
      if (giftResult.error) setError(giftResult.error.message);
      if (cancelled) return;
      setPartner(profileResult.data as Profile | null);
      const loadedMessages = (messageResult.data ?? []) as Message[];
      const localMessages = await Promise.all(loadedMessages.map(async (message) => {
        if (!message.image_url) return message;
        const { data: image, error: imageError } = await client.storage.from("giftmate-chat").download(message.image_url);
        if (imageError) {
          setError(imageError.message);
          return { ...message, image_url: null };
        }
        const imageUrl = URL.createObjectURL(image);
        photoUrls.current.push(imageUrl);
        return { ...message, image_url: imageUrl };
      }));
      setMessages(localMessages);
      setGiftState(giftResult.data as GiftStatus | null);
      channel = client.channel(`pair-${row.id}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "pair_messages", filter: `pair_id=eq.${row.id}` }, async (payload) => {
          const nextMessage = { ...(payload.new as Message) };
          if (nextMessage.image_url) {
            const { data: image, error: imageError } = await client.storage.from("giftmate-chat").download(nextMessage.image_url);
            if (imageError) setError(imageError.message);
            else {
              const imageUrl = URL.createObjectURL(image);
              photoUrls.current.push(imageUrl);
              nextMessage.image_url = imageUrl;
            }
          }
          setMessages((current) => current.some((message) => message.id === nextMessage.id) ? current : [...current, nextMessage]);
        })
        .subscribe();
      setLoading(false);
    }
    void load();
    return () => {
      cancelled = true;
      if (channel) void client.removeChannel(channel);
    };
  }, [params.pairId, router]);

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const revealed = pair?.event?.pairing_mode === "open" || Boolean(pair?.event?.exchange_date && new Date(pair.event.exchange_date) <= new Date());

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const client = getSupabase();
    if (!client || !pair || !me || !text.trim()) return;
    const body = text.trim();
    setText("");
    const { error: sendError } = await client.from("pair_messages").insert({ pair_id: pair.id, sender_id: me, content_text: body });
    if (sendError) { setError(sendError.message); setText(body); }
  }

  async function uploadPhoto(file: File | undefined) {
    const client = getSupabase();
    if (!client || !pair || !me || !file) return;
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      setError("Choose an image under 5 MB.");
      return;
    }
    const path = `${pair.id}/${me}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "")}`;
    const { error: uploadError } = await client.storage.from("giftmate-chat").upload(path, file, { contentType: file.type });
    if (uploadError) { setError(uploadError.message); return; }
    const { error: messageError } = await client.from("pair_messages").insert({ pair_id: pair.id, sender_id: me, content_text: "Shared a photo 🎁", image_url: path });
    if (messageError) setError(messageError.message);
  }

  async function updateGiftStatus(status: "bought" | "sent" | "received") {
    const client = getSupabase();
    if (!client || !pair || !me) return;
    const { error: statusError } = await client.from("gift_status").upsert({ pair_id: pair.id, user_id: me, status, updated_at: new Date().toISOString() }, { onConflict: "pair_id,user_id" });
    if (statusError) setError(statusError.message);
    else {
      setGiftState({ user_id: me, status });
      if (status === "received") setCelebrate(true);
    }
  }

  if (loading) return <div className="mx-auto max-w-4xl px-5 py-20 text-center text-sm text-slate-500">Opening your private chat…</div>;
  if (!pair) return <div className="mx-auto max-w-xl px-5 py-20 text-center"><p role="alert" className="text-sm text-slate-600">{error || "This chat is unavailable."}</p><Link href="/inbox" className="mt-4 inline-block font-bold text-rose">Back to inbox</Link></div>;

  return (
    <div className="mx-auto grid max-w-6xl gap-5 px-5 py-7 lg:grid-cols-[1fr_300px] lg:px-8">
      <section className="flex min-h-[72vh] flex-col overflow-hidden rounded-[26px] border border-rose-100 bg-white">
        <header className="flex items-center gap-3 border-b border-rose-50 px-4 py-4 sm:px-6">
          <Link href="/inbox" className="rounded-full p-2 text-slate-500 hover:bg-rose-50" aria-label="Back to inbox"><ArrowLeft size={18} /></Link>
          <span className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-rose-50 text-xl">{revealed && partner?.avatar_url ? <img src={partner.avatar_url} alt="" className="h-full w-full object-cover" /> : "🎅"}</span>
          <div className="min-w-0 flex-1"><h1 className="truncate font-heading font-bold text-ink">{revealed ? partner?.full_name ?? "Your GiftMate" : "Your GiftMate 🎅"}</h1><p className="truncate text-xs text-slate-500">{pair.event?.title ?? "Gift exchange"} · {revealed ? "Names revealed" : "Secret until exchange day"}</p></div>
          <span className="hidden rounded-full bg-green-50 px-3 py-1 text-[10px] font-bold text-forest sm:inline">PRIVATE CHAT</span>
        </header>
        <div className="flex-1 space-y-3 overflow-y-auto bg-[#fffafb] p-4 sm:p-6">
          {celebrate && <div role="status" className="mx-auto flex max-w-sm animate-bounce items-center justify-center gap-2 rounded-full bg-amber-50 px-4 py-3 text-sm font-bold text-amber-700">🎉 A lovely gift moment! 🎁 ✨</div>}
          <div className="mx-auto mb-5 max-w-sm rounded-2xl bg-white px-4 py-3 text-center text-xs leading-5 text-slate-500 shadow-sm"><Sparkles size={15} className="mx-auto mb-1 text-gold" />This chat is just for your exchange group. Keep it kind and full of surprises.</div>
          {messages.map((message) => message.is_system ? <div key={message.id} className="mx-auto max-w-sm rounded-full bg-rose-50 px-4 py-2 text-center text-xs font-semibold text-rose">{message.content_text}</div> : <div key={message.id} className={`flex ${message.sender_id === me ? "justify-end" : "justify-start"}`}><div className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-6 ${message.sender_id === me ? "rounded-br-sm bg-rose text-white" : "rounded-bl-sm bg-white text-slate-700 shadow-sm"}`}>{message.content_text && <p>{message.content_text}</p>}{message.image_url && <img src={message.image_url} alt="Shared in your GiftMate chat" className="mt-2 max-h-64 rounded-xl" />}<time className={`mt-1 block text-[10px] ${message.sender_id === me ? "text-white/70" : "text-slate-400"}`}>{new Date(message.created_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time></div></div>)}
          <div ref={bottom} />
        </div>
        {error && <p role="status" className="mx-4 mt-2 text-xs text-rose sm:mx-6">{error}</p>}
        <form onSubmit={sendMessage} className="flex items-center gap-2 border-t border-rose-50 p-3 sm:p-4">
          <label className="cursor-pointer rounded-full p-2.5 text-slate-500 hover:bg-rose-50 hover:text-rose" aria-label="Share a photo"><ImagePlus size={19} /><input type="file" accept="image/*" className="hidden" onChange={(event) => { void uploadPhoto(event.target.files?.[0]); event.currentTarget.value = ""; }} /></label>
          <input value={text} onChange={(event) => setText(event.target.value)} maxLength={4000} placeholder="Send a thoughtful hello…" className="min-w-0 flex-1 rounded-full bg-slate-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-rose/15" />
          <button disabled={!text.trim()} aria-label="Send message" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-rose text-white transition hover:bg-rose-deep disabled:opacity-40"><Send size={17} /></button>
        </form>
      </section>
      <aside className="h-fit space-y-4">
        <section className="rounded-[24px] border border-rose-100 bg-white p-5">
          <div className="flex items-center gap-2"><Sparkles size={17} className="text-gold" /><h2 className="font-heading font-bold text-ink">Their wishlist</h2></div>
          {partner ? <><div className="mt-4 space-y-2">{Array.isArray(partner.wishlist_text) && partner.wishlist_text.length ? partner.wishlist_text.map((item, index) => <div key={index} className="rounded-xl bg-rose-50/70 p-3 text-sm"><p className="font-semibold text-ink">{(item as { name?: string }).name}</p>{(item as { url?: string }).url && <a className="mt-1 block truncate text-xs text-rose underline" href={(item as { url?: string }).url} target="_blank" rel="noreferrer">View idea ↗</a>}</div>) : <p className="text-sm text-slate-500">No wishlist ideas available for this exchange.</p>}</div><p className="mt-4 text-xs leading-5 text-slate-500">Likes: {partner.likes || "Not added yet"}<br />Avoid: {partner.dislikes || "No notes yet"}</p>{revealed && partner.whatsapp && <p className="mt-3 rounded-xl bg-green-50 p-3 text-xs font-semibold text-forest">WhatsApp: {partner.whatsapp}</p>}</> : <p className="mt-3 text-sm leading-6 text-slate-500">Their wishlist will be revealed after pairing. You can still chat and plan a lovely surprise.</p>}
        </section>
        <section className="rounded-[24px] border border-rose-100 bg-white p-5">
          <h2 className="font-heading font-bold text-ink">Gift moments</h2>
          <button onClick={() => void updateGiftStatus("bought")} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-rose-50 px-4 py-3 text-sm font-bold text-rose hover:bg-rose-100"><GiftIcon />{giftState?.status === "bought" ? "Gift bought ✓" : "I bought your gift"}</button>
          <button onClick={() => void updateGiftStatus("sent")} className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-amber-50 px-4 py-3 text-sm font-bold text-amber-700 hover:bg-amber-100">📦{giftState?.status === "sent" ? "Gift sent ✓" : "I sent your gift"}</button>
          <button onClick={() => void updateGiftStatus("received")} className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-green-50 px-4 py-3 text-sm font-bold text-forest hover:bg-green-100"><PartyPopper size={16} />{giftState?.status === "received" ? "Gift received 🎉" : "I received my gift"}</button>
          <p className="mt-3 text-[11px] leading-5 text-slate-400">A tiny celebration, just for you. Your exchange group will know the gift moment was marked.</p>
        </section>
      </aside>
    </div>
  );
}

function GiftIcon() {
  return <span aria-hidden="true">🎁</span>;
}
