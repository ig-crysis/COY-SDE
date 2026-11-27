import { beforeEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { openDatabase, resetDatabase, type Db } from "@/lib/db";
import { DiscoveryError, getFeed, getMatches, recordSwipe } from "@/lib/discovery";
import { CURRENT_USER_ID as ME, SEED_INBOUND_SWIPES, SEED_PROFILES } from "@/lib/seed-data";

const likedMe = SEED_INBOUND_SWIPES.filter((s) => s.direction === "like").map((s) => s.swiperId);
const passedMe = SEED_INBOUND_SWIPES.filter((s) => s.direction === "pass").map((s) => s.swiperId);
const noOpinion = SEED_PROFILES.map((p) => p.id).filter((id) => !likedMe.includes(id) && !passedMe.includes(id));

function expectError(fn: () => unknown, code: string) {
  let caught: unknown;
  try {
    fn();
  } catch (err) {
    caught = err;
  }
  expect(caught).toBeInstanceOf(DiscoveryError);
  expect((caught as DiscoveryError).code).toBe(code);
}

let db: Db;
beforeEach(() => {
  db = openDatabase(":memory:");
});

describe("seed data", () => {
  it("has at least 30 profiles, some of whom already liked the user", () => {
    expect(SEED_PROFILES.length).toBeGreaterThanOrEqual(30);
    expect(likedMe.length).toBeGreaterThan(0);
    expect(passedMe.length).toBeGreaterThan(0);
  });
});

describe("getFeed", () => {
  it("returns every other profile and never the user themself", () => {
    const feed = getFeed(db, ME, { limit: 50 });
    expect(feed).toHaveLength(SEED_PROFILES.length);
    expect(feed.map((p) => p.id)).not.toContain(ME);
  });

  it("never shows a profile again after it has been swiped, whichever way", () => {
    const [first, second] = getFeed(db, ME);
    recordSwipe(db, ME, first.id, "like");
    recordSwipe(db, ME, second.id, "pass");
    const ids = getFeed(db, ME, { limit: 50 }).map((p) => p.id);
    expect(ids).not.toContain(first.id);
    expect(ids).not.toContain(second.id);
    expect(ids).toHaveLength(SEED_PROFILES.length - 2);
  });

  it("returns an empty list once everyone has been swiped", () => {
    for (const p of getFeed(db, ME, { limit: 50 })) recordSwipe(db, ME, p.id, "pass");
    expect(getFeed(db, ME)).toEqual([]);
  });

  it("respects the limit and rejects bad limits", () => {
    expect(getFeed(db, ME, { limit: 5 })).toHaveLength(5);
    for (const limit of [0, -1, 51, 2.5, Number.NaN]) {
      expectError(() => getFeed(db, ME, { limit }), "INVALID_INPUT");
    }
  });

  it("is stable across calls, so a reload shows the same next card", () => {
    expect(getFeed(db, ME).map((p) => p.id)).toEqual(getFeed(db, ME).map((p) => p.id));
  });
});

describe("privacy: inbound likes stay hidden unless mutual", () => {
  it("exposes only public profile fields in the feed", () => {
    for (const p of getFeed(db, ME, { limit: 50 })) {
      expect(Object.keys(p).sort()).toEqual(["age", "bio", "id", "interests", "location", "name", "photo"]);
    }
  });

  it("does not put the people who liked the user at the front of the feed", () => {
    const ids = getFeed(db, ME, { limit: 50 }).map((p) => p.id);
    const positions = likedMe.map((id) => ids.indexOf(id)).sort((a, b) => a - b);
    const likersFormPrefix = positions.every((pos, i) => pos === i);
    expect(likersFormPrefix).toBe(false);
  });

  it("gives the same response for a pass whether or not the person liked the user", () => {
    expect(recordSwipe(db, ME, likedMe[0], "pass")).toEqual({ matched: false });
    expect(recordSwipe(db, ME, noOpinion[0], "pass")).toEqual({ matched: false });
    expect(recordSwipe(db, ME, passedMe[0], "pass")).toEqual({ matched: false });
  });

  it("gives the same response for a one-sided like as for a like on someone who passed", () => {
    expect(recordSwipe(db, ME, noOpinion[0], "like")).toEqual({ matched: false });
    expect(recordSwipe(db, ME, passedMe[0], "like")).toEqual({ matched: false });
  });

  it("does not list one-sided likes, in either direction, as matches", () => {
    recordSwipe(db, ME, noOpinion[0], "like"); // the user likes them; they never liked the user
    recordSwipe(db, ME, likedMe[0], "pass"); // they liked the user; the user passed
    expect(getMatches(db, ME)).toEqual([]);
  });
});

describe("recordSwipe and matching", () => {
  it("creates a match when the user likes someone who already liked them", () => {
    const result = recordSwipe(db, ME, likedMe[0], "like");
    expect(result.matched).toBe(true);
    expect(result.match?.profile.id).toBe(likedMe[0]);
    expect(getMatches(db, ME).map((m) => m.profile.id)).toEqual([likedMe[0]]);
  });

  it("creates the match on the second like when the other person likes back later", () => {
    const target = noOpinion[0];
    expect(recordSwipe(db, ME, target, "like")).toEqual({ matched: false });
    const theirs = recordSwipe(db, target, ME, "like");
    expect(theirs.matched).toBe(true);
    expect(theirs.match?.profile.id).toBe(ME);
    expect(getMatches(db, ME).map((m) => m.profile.id)).toEqual([target]);
    expect(getMatches(db, target).map((m) => m.profile.id)).toEqual([ME]);
  });

  it("lists matches newest first", () => {
    recordSwipe(db, ME, likedMe[0], "like", { now: new Date("2026-11-01T10:00:00Z") });
    recordSwipe(db, ME, likedMe[1], "like", { now: new Date("2026-11-02T10:00:00Z") });
    expect(getMatches(db, ME).map((m) => m.profile.id)).toEqual([likedMe[1], likedMe[0]]);
  });

  it("rejects a second swipe on the same profile and keeps the first", () => {
    recordSwipe(db, ME, likedMe[0], "pass");
    expectError(() => recordSwipe(db, ME, likedMe[0], "like"), "ALREADY_SWIPED");
    expect(getMatches(db, ME)).toEqual([]);
  });

  it("validates input", () => {
    expectError(() => recordSwipe(db, ME, ME, "like"), "INVALID_INPUT");
    expectError(() => recordSwipe(db, ME, "", "like"), "INVALID_INPUT");
    expectError(() => recordSwipe(db, ME, 42, "like"), "INVALID_INPUT");
    expectError(() => recordSwipe(db, ME, noOpinion[0], "superlike"), "INVALID_INPUT");
    expectError(() => recordSwipe(db, ME, "nobody", "like"), "NOT_FOUND");
  });

  it("records nothing when a swipe is rejected", () => {
    expectError(() => recordSwipe(db, ME, "nobody", "like"), "NOT_FOUND");
    expect(getFeed(db, ME, { limit: 50 })).toHaveLength(SEED_PROFILES.length);
  });
});

describe("persistence", () => {
  it("keeps swipes and matches after the database is reopened", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "coy-"));
    const file = path.join(dir, "test.db");
    try {
      const first = openDatabase(file);
      recordSwipe(first, ME, likedMe[0], "like");
      recordSwipe(first, ME, noOpinion[0], "pass");
      first.close();

      const second = openDatabase(file);
      expect(getMatches(second, ME).map((m) => m.profile.id)).toEqual([likedMe[0]]);
      const ids = getFeed(second, ME, { limit: 50 }).map((p) => p.id);
      expect(ids).not.toContain(likedMe[0]);
      expect(ids).not.toContain(noOpinion[0]);
      second.close();
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("reset restores the seed state", () => {
    recordSwipe(db, ME, likedMe[0], "like");
    resetDatabase(db);
    expect(getMatches(db, ME)).toEqual([]);
    expect(getFeed(db, ME, { limit: 50 })).toHaveLength(SEED_PROFILES.length);
  });
});
