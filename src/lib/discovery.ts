import "server-only";
import { withTransaction, type Db } from "./db";
import type { Match, PublicProfile, SwipeDirection, SwipeResult } from "./types";

export type DiscoveryErrorCode = "INVALID_INPUT" | "NOT_FOUND" | "ALREADY_SWIPED";

const STATUS: Record<DiscoveryErrorCode, number> = {
  INVALID_INPUT: 400,
  NOT_FOUND: 404,
  ALREADY_SWIPED: 409,
};

export class DiscoveryError extends Error {
  readonly status: number;
  constructor(
    readonly code: DiscoveryErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "DiscoveryError";
    this.status = STATUS[code];
  }
}

interface ProfileRow {
  id: string;
  name: string;
  age: number;
  photo: string;
  bio: string;
  location: string;
  interests: string;
}

// Selecting explicit columns (never `*` across a join with swipes) is what
// keeps like information from ever reaching a response by accident.
const PROFILE_COLUMNS = "p.id, p.name, p.age, p.photo, p.bio, p.location, p.interests";

function toPublicProfile(row: ProfileRow): PublicProfile {
  return {
    id: row.id,
    name: row.name,
    age: row.age,
    photo: row.photo,
    bio: row.bio,
    location: row.location,
    interests: JSON.parse(row.interests) as string[],
  };
}

/** FNV-1a with a murmur3 finaliser, so ids that differ by one character land far apart. */
function hash(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/**
 * Feed order is a stable per-viewer shuffle of profile ids.
 *
 * It must not depend on who has liked the viewer: putting likers first (a
 * common engagement trick) would let anyone infer their admirers from card
 * order, which breaks Coy's promise. Being stable also means a reload shows
 * the same next card.
 */
function feedRank(viewerId: string, profileId: string): number {
  return hash(`${viewerId}:${profileId}`);
}

export const DEFAULT_FEED_LIMIT = 20;
export const MAX_FEED_LIMIT = 50;

/** Profiles the viewer has not swiped on yet, excluding themselves. */
export function getFeed(db: Db, viewerId: string, { limit = DEFAULT_FEED_LIMIT } = {}): PublicProfile[] {
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_FEED_LIMIT) {
    throw new DiscoveryError("INVALID_INPUT", `limit must be an integer from 1 to ${MAX_FEED_LIMIT}`);
  }
  const rows = db
    .prepare(
      `SELECT ${PROFILE_COLUMNS}
         FROM profiles p
        WHERE p.id <> :viewer
          AND NOT EXISTS (
                SELECT 1 FROM swipes s
                 WHERE s.swiper_id = :viewer AND s.target_id = p.id
              )`,
    )
    .all({ viewer: viewerId }) as unknown as ProfileRow[];

  return rows
    .sort((a, b) => feedRank(viewerId, a.id) - feedRank(viewerId, b.id) || a.id.localeCompare(b.id))
    .slice(0, limit)
    .map(toPublicProfile);
}

function isDirection(value: unknown): value is SwipeDirection {
  return value === "like" || value === "pass";
}

/**
 * Records a swipe and creates a match if the like is mutual.
 *
 * Privacy: the result is `{ matched: false }` for every pass and for every
 * like that is not mutual, so the response never reveals whether the other
 * person liked the viewer unless both sides did.
 */
export function recordSwipe(
  db: Db,
  swiperId: string,
  targetId: unknown,
  direction: unknown,
  { now = new Date() }: { now?: Date } = {},
): SwipeResult {
  if (typeof targetId !== "string" || targetId.length === 0) {
    throw new DiscoveryError("INVALID_INPUT", "profileId must be a non-empty string");
  }
  if (!isDirection(direction)) {
    throw new DiscoveryError("INVALID_INPUT", 'direction must be "like" or "pass"');
  }
  if (targetId === swiperId) {
    throw new DiscoveryError("INVALID_INPUT", "You cannot swipe on yourself");
  }

  const createdAt = now.toISOString();

  return withTransaction(db, () => {
    const target = db
      .prepare(`SELECT ${PROFILE_COLUMNS} FROM profiles p WHERE p.id = ?`)
      .get(targetId) as ProfileRow | undefined;
    if (!target) throw new DiscoveryError("NOT_FOUND", "Profile not found");

    const existing = db
      .prepare("SELECT 1 FROM swipes WHERE swiper_id = ? AND target_id = ?")
      .get(swiperId, targetId);
    if (existing) throw new DiscoveryError("ALREADY_SWIPED", "You have already swiped on this profile");

    db.prepare("INSERT INTO swipes (swiper_id, target_id, direction, created_at) VALUES (?, ?, ?, ?)").run(
      swiperId,
      targetId,
      direction,
      createdAt,
    );

    if (direction === "pass") return { matched: false };

    const likedBack = db
      .prepare("SELECT 1 FROM swipes WHERE swiper_id = ? AND target_id = ? AND direction = 'like'")
      .get(targetId, swiperId);
    if (!likedBack) return { matched: false };

    const [a, b] = swiperId < targetId ? [swiperId, targetId] : [targetId, swiperId];
    db.prepare("INSERT OR IGNORE INTO matches (user_a, user_b, created_at) VALUES (?, ?, ?)").run(a, b, createdAt);

    return { matched: true, match: { profile: toPublicProfile(target), matchedAt: createdAt } };
  });
}

/** The viewer's mutual matches, newest first. */
export function getMatches(db: Db, viewerId: string): Match[] {
  const rows = db
    .prepare(
      `SELECT ${PROFILE_COLUMNS}, m.created_at AS matched_at
         FROM matches m
         JOIN profiles p
           ON p.id = CASE WHEN m.user_a = :viewer THEN m.user_b ELSE m.user_a END
        WHERE m.user_a = :viewer OR m.user_b = :viewer
        ORDER BY m.created_at DESC, p.name ASC`,
    )
    .all({ viewer: viewerId }) as unknown as (ProfileRow & { matched_at: string })[];

  return rows.map((row) => ({ profile: toPublicProfile(row), matchedAt: row.matched_at }));
}
