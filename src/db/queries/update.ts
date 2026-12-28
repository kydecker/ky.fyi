import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "../index";
import { guestbookTable } from "../schema";

/** Records the first decision only. Returns false if already reviewed. */
export async function reviewGuestbookEntry(id: number, isSpam: boolean) {
  const db = await getDb();
  const updated = await db
    .update(guestbookTable)
    .set({ isSpam })
    .where(and(eq(guestbookTable.id, id), isNull(guestbookTable.isSpam)))
    .returning({ id: guestbookTable.id });
  return updated.length > 0;
}
