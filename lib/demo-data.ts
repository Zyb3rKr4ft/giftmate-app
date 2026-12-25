import type { GiftEvent } from "@/lib/types";

export const demoEvents: GiftEvent[] = [
  {
    id: "demo-christmas-2026",
    slug: "community-christmas-2026",
    title: "Community Christmas Gift Exchange 2026",
    description:
      "A little joy, a thoughtful surprise, and a lovely reason to bring our community together. Join our festive gift exchange!",
    cover: "christmas",
    host: "The Creative Qube Community",
    city: "Lagos, Nigeria",
    participants: 10,
    budgetMin: 5000,
    budgetMax: 10000,
    joinDeadline: "2026-12-27T23:59:00+01:00",
    exchangeDate: "2026-12-31T18:00:00+01:00",
    pairingMode: "secret",
    joinMode: "auto",
    status: "open",
  },
  {
    id: "demo-book-club",
    slug: "the-cozy-book-club",
    title: "The Cozy Book Club Swap",
    description:
      "Trade a book you love and share a handwritten note with another reader.",
    cover: "books",
    host: "Cozy Pages Club",
    city: "Abuja, Nigeria",
    participants: 18,
    budgetMin: 3000,
    budgetMax: 7000,
    joinDeadline: "2026-11-28T23:59:00+01:00",
    exchangeDate: "2026-12-05T16:00:00+01:00",
    pairingMode: "open",
    joinMode: "approval",
    status: "open",
  },
  {
    id: "demo-kindness",
    slug: "little-acts-of-kindness",
    title: "Little Acts of Kindness",
    description:
      "A small, cheerful surprise for someone who could use a brighter day.",
    cover: "kindness",
    host: "Kindness Circle",
    city: "Online",
    participants: 26,
    budgetMin: 2000,
    budgetMax: 5000,
    joinDeadline: "2026-12-20T23:59:00+01:00",
    exchangeDate: "2026-12-24T16:00:00+01:00",
    pairingMode: "secret",
    joinMode: "auto",
    status: "paired",
  },
];

export const findDemoEvent = (slug: string) =>
  demoEvents.find((event) => event.slug === slug);

export const demoPeople = [
  "Amara Okafor",
  "Tobi Adebayo",
  "Zara Bello",
  "Chidi Nwosu",
  "Nneka Eze",
  "Ibrahim Musa",
  "Adaeze Obi",
  "Kemi Johnson",
  "Femi Balogun",
  "Seyi Adeyemi",
];
