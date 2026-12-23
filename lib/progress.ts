import type { Page } from "@/content/book";
import type { Row, Session } from "@/lib/types";

const filled = (o: unknown) =>
  Object.values((o ?? {}) as Record<string, unknown>).filter((v) => (typeof v === "string" ? v.trim() !== "" : v !== false && v != null)).length;

export const HONEY_GOAL = 30;

/** Avancement d'une page, entre 0 et 1. */
export function pageProgress(page: Page, rows: Row[], session: Session): number {
  const n = page.items?.length ?? 1;
  const mine = rows.filter((r) => r.page_id === page.id);
  const shared = mine.find((r) => r.slot === "shared")?.data ?? {};
  const people = [session.me.user_id, session.partner?.user_id].map((id) => mine.find((r) => r.slot === id));
  const each = (f: (r: Row) => number) => people.reduce((t, r) => t + (r ? Math.min(1, f(r)) : 0), 0) / 2;

  switch (page.type) {
    case "questions": case "pourtoi": return each((r) => filled(r.data.answers) / n);
    case "guess": return each((r) => (filled(r.data.mine) + filled(r.data.guessOther)) / (2 * n));
    case "whoofus": case "rather": return each((r) => filled(r.data.picks) / n);
    case "drawing": return each((r) => (((r.data.strokes as unknown[]) ?? []).length ? 1 : 0));
    case "letter": return each((r) => (r.sealed ? 1 : 0));
    case "bingo": case "advent": return Math.min(1, filled(shared.checked) / n);
    case "honeyjar": return Math.min(1, ((shared.drops as unknown[]) ?? []).length / HONEY_GOAL);
    case "photo": return Math.min(1, ((shared.photos as unknown[]) ?? []).length / (page.photoSlots ?? 1));
  }
}
