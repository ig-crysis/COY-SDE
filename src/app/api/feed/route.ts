import { connection } from "next/server";
import { getDb } from "@/lib/db";
import { DEFAULT_FEED_LIMIT, getFeed } from "@/lib/discovery";
import { errorResponse } from "@/lib/http";
import { CURRENT_USER_ID } from "@/lib/seed-data";

/** GET /feed?limit=20 — profiles the user has not swiped on yet. */
export async function GET(request: Request) {
  await connection(); // the SQLite driver is synchronous; never prerender this
  try {
    const raw = new URL(request.url).searchParams.get("limit");
    const limit = raw === null ? DEFAULT_FEED_LIMIT : Number(raw);
    const profiles = getFeed(getDb(), CURRENT_USER_ID, { limit });
    return Response.json({ profiles });
  } catch (err) {
    return errorResponse(err);
  }
}
