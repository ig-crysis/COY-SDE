import type { Match, PublicProfile, SwipeDirection, SwipeResult } from "./types";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: "no-store", ...init });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, body?.error?.code ?? "UNKNOWN", body?.error?.message ?? res.statusText);
  }
  return body as T;
}

export const FEED_PAGE_SIZE = 20;

export async function fetchFeed(limit = FEED_PAGE_SIZE): Promise<PublicProfile[]> {
  const { profiles } = await request<{ profiles: PublicProfile[] }>(`/api/feed?limit=${limit}`);
  return profiles;
}

export function postSwipe(profileId: string, direction: SwipeDirection): Promise<SwipeResult> {
  return request<SwipeResult>("/api/swipe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ profileId, direction }),
  });
}

export async function fetchMatches(): Promise<Match[]> {
  const { matches } = await request<{ matches: Match[] }>("/api/matches");
  return matches;
}

export async function resetDemo(): Promise<void> {
  await request("/api/reset", { method: "POST" });
}
