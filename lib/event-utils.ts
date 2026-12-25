import type { GiftEvent } from "@/lib/types";

export function mapEvent(row: Record<string, unknown>, host = "GiftMate host"): GiftEvent {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    description: String(row.description ?? ""),
    cover: String(row.cover_url ?? "christmas"),
    host,
    city: String(row.city ?? "Online"),
    participants: Number(row.participants ?? 0),
    budgetMin: Number(row.budget_min ?? 0),
    budgetMax: Number(row.budget_max ?? 0),
    joinDeadline: String(row.join_deadline),
    exchangeDate: String(row.exchange_date),
    pairingMode: row.pairing_mode === "open" ? "open" : "secret",
    joinMode: row.join_mode === "approval" ? "approval" : "auto",
    status: row.status === "paired" || row.status === "complete" ? row.status : "open",
  };
}
