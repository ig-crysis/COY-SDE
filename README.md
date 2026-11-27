# Coy Discover

A swipe-based **Discover** tab for Coy, built as a standalone Next.js app for the Coy SDE Intern assignment (Part B).

## Demo

<p align="center">
  <img src="docs/demo.gif" alt="Swiping through profiles, getting a match and opening the Matches list" width="320" />
</p>

<p align="center"><a href="docs/demo.mp4">Watch the full-resolution video (MP4)</a></p>

| Discover | Dragging (LIKE stamp) | It's a match! | Matches |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/1-discover.png" width="190" alt="Discover tab" /> | <img src="docs/screenshots/2-like-stamp.png" width="190" alt="Card mid-drag with the LIKE stamp" /> | <img src="docs/screenshots/3-match.png" width="190" alt="It's a match screen" /> | <img src="docs/screenshots/4-matches.png" width="190" alt="Matches list" /> |

Recorded at phone size (390×844) from the running app.

There is a tab bar with a blank **Home** tab (a stand-in for Coy's existing experience) and a **Discover** tab with:

- one profile card at a time: drag right to like and left to pass on mobile, or use the buttons (or ← / →) on desktop
- LIKE / NOPE stamps that follow the drag, a spring snap-back, and a fly-out animation on every swipe
- an **"It's a match!"** screen the moment a like turns out to be mutual
- a **Matches** list with every mutual match, newest first
- an empty state once every profile has been seen, with a **Reset demo** button to replay the demo

## Look and feel

The UI follows Coy's current design system, taken from the live web app's stylesheet, so the tab feels native to Coy:

- **Type and colour:** Bricolage Grotesque, ink `#15121d`, pink `#ff3d81`, and Coy's pastels (lilac, peach, mint, sky, yellow).
- **Shapes:** 2px ink edges with hard offset "pop" shadows. Pill buttons press down on tap.
- **Coy's own components:** the `coy●` wordmark and app icon, the bottom tab bar with the pink active pill, the crush-list rows with a `match●` tag, the counter chip, empty cards, the yellow sticker, and the lilac dot grid where two lit dots mean a match. That grid is reused on the match screen.
- **Mobile first:** a 480px column with safe-area insets. On short phones the page title hides so the card keeps its height.

## Running it

Requires **Node.js 22.13 or newer**. The app uses Node's built-in `node:sqlite`, so there are no native modules to compile.

```bash
npm install
npm run dev        # http://localhost:3000/discover
npm test           # backend and API tests (Vitest)
npm run build && npm start   # production build
```

The SQLite database is created at `data/coy.db` on the first request and seeded automatically. Delete the file, or press **Reset demo**, to start over.

### Demo tip

Ten of the 32 seeded profiles have already liked you (see `src/lib/seed-data.ts`). Like a few profiles and you will hit a match within the first handful of cards. You can't tell from the UI which ones they are, and that's the point.

## API

The endpoints live under `/api` (the Next.js convention). `next.config.ts` also serves them at the bare paths the brief names.

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/feed?limit=20` (`/api/feed`) | Profiles the user has not swiped on yet. `limit` is 1 to 50, default 20. |
| `POST` | `/swipe` (`/api/swipe`) | Body `{ "profileId": "p01", "direction": "like" \| "pass" }`. Returns `{ "matched": false }` or `{ "matched": true, "match": { "profile", "matchedAt" } }`. |
| `GET` | `/matches` (`/api/matches`) | The user's mutual matches, newest first. |
| `POST` | `/api/reset` | Demo helper that restores the seed data. |

Errors use one JSON shape, `{ "error": { "code": "...", "message": "..." } }`, with these statuses: `400 INVALID_INPUT` (bad body, bad direction, swiping on yourself, bad limit), `404 NOT_FOUND` (unknown profile), `409 ALREADY_SWIPED`.

## Privacy: never reveal a one-sided like

This is Coy's core promise, so it is enforced in the backend rather than left to the UI:

1. **Inbound likes never leave the server.** Profiles go out through one explicit column list and a `PublicProfile` type that has no "liked you" field. The tests assert that the feed's keys are exactly the public fields.
2. **Swipe responses don't leak.** Every pass, and every like that isn't mutual, returns the identical `{ "matched": false }`. Passing on someone who liked you looks exactly like passing on someone who didn't.
3. **Feed order doesn't leak.** Many apps put people who already liked you at the top of the deck. Here that would let anyone work out their admirers from the card order. The feed is instead a stable, per-user hash shuffle that ignores likes completely, and a test checks that likers don't form a prefix.
4. **Seed data stays on the server.** `seed-data.ts`, `db.ts` and `discovery.ts` import `server-only`, so the build fails if a client component ever imports them. I also checked that the client bundle contains no seed data.
5. **Matches need both rows.** A match row is written only inside the same transaction that finds the reciprocal like. `GET /matches` reads only that table, never the raw swipes.

## Design notes

**Data model** (`src/lib/db.ts`)

- `profiles`: the logged-in user (`u_me`) plus the 32 seeded profiles
- `swipes(swiper_id, target_id, direction, created_at)` has **primary key `(swiper_id, target_id)`**. The database itself guarantees one swipe per pair, which is what keeps a swiped profile from ever coming back. It also has a `CHECK` that stops anyone swiping on themselves.
- `matches(user_a, user_b, created_at)` stores each pair once, in sorted order (`CHECK (user_a < user_b)`), so either side can look it up.

**Swipe logic** (`src/lib/discovery.ts`) runs in a single `BEGIN IMMEDIATE` transaction: validate, check the target exists, reject a repeat swipe, insert, look for a reciprocal like, then insert the match. Matching is symmetric. If you like someone first and they like you back later, the match is created on their swipe (this case is tested).

**Frontend** (`src/components/`)

- Swipes are optimistic: the card animates away immediately and the POST runs in the background. If the request fails, the card comes back and a toast explains why. A `409` counts as already saved.
- The deck tops itself up when 3 cards are left, and it skips ids that were just swiped and are still in flight, so a refill that races a pending POST can't put a card back.
- Card physics use `motion` (Framer Motion). A swipe counts after 110px of drag or a fast flick.
- Accessibility: swipes are announced in an `aria-live` region, the buttons have labels, there are keyboard shortcuts, the match dialog takes focus and closes on Esc, and floating hearts respect `prefers-reduced-motion`.

**Persistence**: everything is stored in SQLite (WAL mode), so swipes and matches survive page reloads and server restarts. This is covered by a test that closes and reopens the database file.

## Tests

`npm test` runs 22 tests:

- `tests/discovery.test.ts`: feed filtering, limits, stable ordering, every privacy property above, mutual and delayed matching, match ordering, duplicate and invalid swipes, rollback on rejected swipes, persistence across reopen, and reset.
- `tests/swipe-route.test.ts`: the real `POST /swipe` handler (status codes, error shape, match payload, 409 on repeat).

## Project structure

```
src/
  app/
    page.tsx                 Home tab (intentionally blank)
    discover/page.tsx        Discover tab
    discover/matches/page.tsx
    api/{feed,swipe,matches,reset}/route.ts
  components/                TabBar, DiscoverView, SwipeCard, MatchModal, MatchesView, ProfilePhoto
  lib/
    db.ts                    schema, seeding, transactions
    discovery.ts             feed / swipe / match logic
    seed-data.ts             32 mock profiles and their pre-existing swipes
    api.ts                   typed client for the API
tests/
```

## With more time

- Real auth: the user id would come from the session instead of a constant.
- Rate-limit swipes, and add a small random delay to like responses so a match can't be inferred from timing.
- Cursor-based pagination and filters (age range, city or college).
- Unmatch and block, which would remove the match for both sides.
- Image hosting with proper sizes instead of placeholder avatars (photos are from pravatar.cc, with an initials fallback if they don't load).
