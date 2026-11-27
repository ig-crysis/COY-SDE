import { connection } from "next/server";
import { getDb } from "@/lib/db";
import { getMatches } from "@/lib/discovery";
import { errorResponse } from "@/lib/http";
import { CURRENT_USER_ID } from "@/lib/seed-data";

/** GET /matches — the user's mutual matches, newest first. */
export async function GET() {
  await connection();
  try {
    return Response.json({ matches: getMatches(getDb(), CURRENT_USER_ID) });
  } catch (err) {
    return errorResponse(err);
  }
}
