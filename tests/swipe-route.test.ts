import { beforeAll, describe, expect, it } from "vitest";

// Point the app's database at a throwaway in-memory instance before the route loads it.
process.env.COY_DB_PATH = ":memory:";

let POST: (req: Request) => Promise<Response>;
let likedMe: string;

beforeAll(async () => {
  ({ POST } = await import("@/app/api/swipe/route"));
  const { SEED_INBOUND_SWIPES } = await import("@/lib/seed-data");
  likedMe = SEED_INBOUND_SWIPES.find((s) => s.direction === "like")!.swiperId;
});

function swipe(body: unknown) {
  return POST(
    new Request("http://localhost/api/swipe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

describe("POST /swipe", () => {
  it("returns 400 for a body that is not JSON", async () => {
    const res = await swipe("not json");
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("INVALID_INPUT");
  });

  it("returns 400 for a bad direction and 404 for an unknown profile", async () => {
    expect((await swipe({ profileId: likedMe, direction: "maybe" })).status).toBe(400);
    expect((await swipe({ profileId: "ghost", direction: "like" })).status).toBe(404);
  });

  it("returns the match on a mutual like, then 409 on a repeat swipe", async () => {
    const res = await swipe({ profileId: likedMe, direction: "like" });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.matched).toBe(true);
    expect(body.match.profile.id).toBe(likedMe);

    const again = await swipe({ profileId: likedMe, direction: "pass" });
    expect(again.status).toBe(409);
  });
});
