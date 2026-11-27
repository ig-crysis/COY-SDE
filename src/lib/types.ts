export type SwipeDirection = "like" | "pass";

/**
 * The public shape of a profile, as sent to the client.
 *
 * It deliberately has no field that says whether this person has liked the
 * viewer. Inbound likes live only in the `swipes` table and never leave the
 * server unless they turn into a mutual match.
 */
export interface PublicProfile {
  id: string;
  name: string;
  age: number;
  photo: string;
  bio: string;
  location: string;
  interests: string[];
}

export interface Match {
  profile: PublicProfile;
  matchedAt: string;
}

export interface SwipeResult {
  matched: boolean;
  /** Present only when `matched` is true. */
  match?: Match;
}
