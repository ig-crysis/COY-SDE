import { getDb, resetDatabase } from "@/lib/db";
import { errorResponse } from "@/lib/http";

/** POST /reset — demo helper that restores the seed data so the demo can be replayed. */
export async function POST() {
  try {
    resetDatabase(getDb());
    return Response.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
