import { getDb } from "@/lib/db";
import { DiscoveryError, recordSwipe } from "@/lib/discovery";
import { errorResponse } from "@/lib/http";
import { CURRENT_USER_ID } from "@/lib/seed-data";

/**
 * POST /swipe  { "profileId": "p01", "direction": "like" | "pass" }
 * → { matched: false } or { matched: true, match: { profile, matchedAt } }
 */
export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new DiscoveryError("INVALID_INPUT", "Request body must be JSON");
    }
    const { profileId, direction } = (body ?? {}) as Record<string, unknown>;
    const result = recordSwipe(getDb(), CURRENT_USER_ID, profileId, direction);
    return Response.json(result);
  } catch (err) {
    return errorResponse(err);
  }
}
