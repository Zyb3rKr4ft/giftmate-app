import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms of service" };

export default function TermsPage() {
  return <article className="prose mx-auto max-w-3xl px-5 py-12 prose-headings:font-heading prose-headings:text-ink prose-p:text-slate-600 prose-li:text-slate-600">
    <p className="text-xs font-bold uppercase tracking-[.18em] text-rose">A kind exchange starts here</p><h1>GiftMate terms of service</h1>
    <p><strong>Last updated: December 25, 2026</strong></p><p>GiftMate is a standalone gift-exchange platform operated by The Creative Qube Studios. By using GiftMate, you agree to use it lawfully, respectfully, and in a way that protects other people’s privacy.</p>
    <h2>Your account</h2><p>Keep your account credentials private and provide accurate profile details. You are responsible for activity under your account and may not impersonate another person or use the service to harass, scam, or harm people.</p>
    <h2>Events and gifts</h2><p>Hosts set event rules, dates, participant limits, and gift budgets. Participants are responsible for joining events they can attend, treating their GiftMate with respect, and making a good-faith effort to follow the exchange rules. GiftMate does not sell, ship, or guarantee gifts.</p>
    <h2>Messages and content</h2><p>You are responsible for the text and images you share. Do not send unlawful, abusive, threatening, or privacy-invasive content. We may remove content or restrict access to protect the community and operate the service.</p>
    <h2>Availability and safety</h2><p>GiftMate is provided as available. Pairings are generated after the host starts a shuffle and are intended to be final unless the host removes someone and reopens the event. Do not rely on the service for urgent communication or disclose sensitive information in chat.</p>
    <h2>Updates</h2><p>We may update these terms as GiftMate evolves. Continued use after an update means you accept the current terms. Contact the event host for event-specific matters or The Creative Qube Studios for platform support.</p>
    <p className="not-prose mt-8 rounded-2xl bg-white p-4 text-xs leading-5 text-slate-500">This terms page is a product disclosure template and should be reviewed by the operator before public launch.</p>
  </article>;
}
