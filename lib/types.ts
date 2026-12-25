export type PairingMode = "secret" | "open";
export type JoinMode = "auto" | "approval";
export type EventStatus = "open" | "paired" | "complete";
export type ParticipantStatus = "pending" | "approved" | "removed";

export interface GiftEvent {
  id: string;
  slug: string;
  title: string;
  description: string;
  cover: string;
  host: string;
  city: string;
  participants: number;
  budgetMin: number;
  budgetMax: number;
  joinDeadline: string;
  exchangeDate: string;
  pairingMode: PairingMode;
  joinMode: JoinMode;
  status: EventStatus;
}

export interface WishlistItem {
  name: string;
  url?: string;
  price?: number;
}
