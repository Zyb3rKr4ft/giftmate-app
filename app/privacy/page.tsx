import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return <article className="prose mx-auto max-w-3xl px-5 py-12 prose-headings:font-heading prose-headings:text-ink prose-p:text-slate-600 prose-li:text-slate-600">
    <p className="text-xs font-bold uppercase tracking-[.18em] text-rose">Your trust matters</p><h1>Privacy at GiftMate</h1>
    <p><strong>Last updated: December 25, 2026</strong></p><p>GiftMate is a standalone gift-exchange service operated by The Creative Qube Studios. This policy explains what information the service uses and how it is shared.</p>
    <h2>Information you provide</h2><p>When you create an account, we store your name, username, email address, optional avatar, city, wishlist, likes and dislikes. WhatsApp is optional. Event hosts can see event participation and the profile details needed to manage an exchange; your matched GiftMate may see your wishlist when enabled for the event and your WhatsApp number after identities are revealed.</p>
    <h2>Pairings, messages, and photos</h2><p>Pairings and chat messages are visible only to the matched participants and authorized service operations. In Secret mode, your real name and avatar are shown to your GiftMate on the exchange date. Open mode shows names immediately. Photos you choose to share in chat are available to participants in that chat.</p>
    <h2>How information is used</h2><p>We use information to operate accounts, event membership, pairing, chat, gift status, notifications, and safety features. GiftMate does not sell personal information. Authentication, database, and storage are provided by the separate GiftMate Supabase project configured by the service operator.</p>
    <h2>Your choices and safety</h2><p>You can edit your profile and wishlist at any time. Avoid putting sensitive information in a wishlist or chat. Contact the event host about an event, or The Creative Qube Studios to request account support or deletion.</p>
    <h2>Retention and changes</h2><p>Information is retained while needed to provide the service and meet legitimate record-keeping needs. We may update this policy as the service changes; the current version will remain posted here.</p>
    <p className="not-prose mt-8 rounded-2xl bg-white p-4 text-xs leading-5 text-slate-500">This policy is a product disclosure template and should be reviewed for the operator’s jurisdiction and actual deployment practices before public launch.</p>
  </article>;
}
