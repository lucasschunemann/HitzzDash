import { db, schema } from "@/db";
import { buildWrapped } from "@/lib/wrapped";
import { loadVideos } from "./data";

export const WRAPPED_YEAR = 2026;

export async function getWrapped() {
  const [{ rows }, accounts, snaps] = await Promise.all([
    loadVideos(),
    db.select({ id: schema.accounts.id, handle: schema.accounts.handle }).from(schema.accounts).all(),
    db.select().from(schema.accountSnapshots).all(),
  ]);
  const handle = new Map(accounts.map((a) => [a.id, a.handle]));
  const inYear = snaps.filter((s) => new Date(s.capturedAt).getFullYear() === WRAPPED_YEAR && handle.has(s.accountId));
  return buildWrapped(rows, inYear.map((s) => ({ handle: handle.get(s.accountId)!, followers: s.followers, capturedAt: s.capturedAt })), WRAPPED_YEAR);
}
