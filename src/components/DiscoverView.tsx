"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, FEED_PAGE_SIZE, fetchFeed, fetchMatches, postSwipe, resetDemo } from "@/lib/api";
import type { Match, PublicProfile, SwipeDirection } from "@/lib/types";
import { CrossIcon, HeartIcon } from "./icons";
import { MatchModal } from "./MatchModal";
import { SwipeCard, type SwipeCardHandle } from "./SwipeCard";
import { TopBar } from "./TopBar";

const REFILL_AT = 3; // fetch the next page when this many cards are left

type Status = "loading" | "ready" | "error";

export function DiscoverView() {
  const router = useRouter();
  const [queue, setQueue] = useState<PublicProfile[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [hasMore, setHasMore] = useState(true);
  const [match, setMatch] = useState<Match | null>(null);
  const [matchCount, setMatchCount] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  // Profiles swiped in this session whose POST may still be in flight, so a
  // refill that races with it can't put the card back in the deck.
  const swiped = useRef(new Set<string>());
  const fetching = useRef(false);
  const topCard = useRef<SwipeCardHandle>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 2800);
  }, []);

  /** Fetches the next page of the feed; resolves to null if a fetch is already running. */
  const requestFeed = useCallback(async (): Promise<PublicProfile[] | null> => {
    if (fetching.current) return null;
    fetching.current = true;
    try {
      return await fetchFeed();
    } finally {
      fetching.current = false;
    }
  }, []);

  const applyFeed = useCallback((profiles: PublicProfile[] | null, replace: boolean) => {
    if (!profiles) return;
    setHasMore(profiles.length === FEED_PAGE_SIZE);
    setQueue((current) => {
      const base = replace ? [] : current;
      const inDeck = new Set(base.map((p) => p.id));
      return [...base, ...profiles.filter((p) => !inDeck.has(p.id) && !swiped.current.has(p.id))];
    });
    setStatus("ready");
  }, []);

  const loadFeed = useCallback(
    ({ replace = false } = {}) =>
      requestFeed()
        .then((profiles) => applyFeed(profiles, replace))
        .catch(() => setStatus((s) => (s === "loading" ? "error" : s))),
    [requestFeed, applyFeed],
  );

  // Initial load. The `cancelled` flag drops results from an unmounted run
  // (React Strict Mode mounts effects twice in development).
  useEffect(() => {
    let cancelled = false;
    fetchFeed()
      .then((profiles) => !cancelled && applyFeed(profiles, true))
      .catch(() => !cancelled && setStatus("error"));
    fetchMatches()
      .then((m) => !cancelled && setMatchCount(m.length))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [applyFeed]);

  // Top up the deck before it runs out.
  useEffect(() => {
    if (status !== "ready" || !hasMore || queue.length > REFILL_AT) return;
    requestFeed()
      .then((profiles) => applyFeed(profiles, false))
      .catch(() => {}); // the next swipe retries
  }, [status, hasMore, queue.length, requestFeed, applyFeed]);

  const handleSwiped = useCallback(
    (profile: PublicProfile, direction: SwipeDirection) => {
      swiped.current.add(profile.id);
      setQueue((q) => q.filter((p) => p.id !== profile.id));
      setAnnouncement(direction === "like" ? `Liked ${profile.name}` : `Passed on ${profile.name}`);

      postSwipe(profile.id, direction)
        .then((result) => {
          if (result.matched && result.match) {
            setMatch(result.match);
            setMatchCount((c) => (c ?? 0) + 1);
          }
        })
        .catch((err) => {
          if (err instanceof ApiError && err.code === "ALREADY_SWIPED") return; // already saved
          swiped.current.delete(profile.id);
          setQueue((q) => [profile, ...q]);
          showToast("Couldn't save that swipe. Please try again.");
        });
    },
    [showToast],
  );

  // Desktop keyboard shortcuts: ← pass, → like.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (match || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowRight") topCard.current?.swipe("like");
      if (e.key === "ArrowLeft") topCard.current?.swipe("pass");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [match]);

  async function handleReset() {
    try {
      await resetDemo();
      swiped.current.clear();
      setQueue([]);
      setStatus("loading");
      setHasMore(true);
      setMatchCount(0);
      await loadFeed({ replace: true });
    } catch {
      showToast("Couldn't reset the demo.");
    }
  }

  const visible = queue.slice(0, 2);
  const outOfProfiles = status === "ready" && queue.length === 0 && !hasMore;
  const canSwipe = status === "ready" && queue.length > 0 && !match;

  return (
    <main className="sheet">
      <TopBar>
        <Link href="/discover/matches" className="filter on" aria-label={`Matches${matchCount ? `, ${matchCount}` : ""}`}>
          <HeartIcon size={15} />
          Matches
          {matchCount ? <span className="filter-badge">{matchCount}</span> : null}
        </Link>
      </TopBar>

      <div className="section-head hide-short">
        <h1>Discover</h1>
      </div>

      <section className="deck" aria-label="Profiles">
        {status === "loading" && <div className="skeleton" aria-label="Loading profiles" />}

        {status === "error" && (
          <div className="empty-card">
            <h2>Couldn&apos;t load profiles</h2>
            <p>Check your connection, then try again.</p>
            <button className="btn small" onClick={() => loadFeed({ replace: true })}>
              Try again
            </button>
          </div>
        )}

        {outOfProfiles && (
          <div className="empty-card">
            <span className="avatar lg c-pink">
              <HeartIcon size={30} filled={false} />
            </span>
            <h2>You&apos;re all caught up</h2>
            <p>You&apos;ve seen everyone for now. New people show up here as they join Coy.</p>
            <button className="btn small" onClick={() => router.push("/discover/matches")}>
              See your matches
            </button>
            <button className="text-btn" onClick={handleReset}>
              Reset demo
            </button>
          </div>
        )}

        {/* Top card last so it paints above the one peeking behind it. */}
        {visible
          .map((profile, i) => (
            <SwipeCard
              key={profile.id}
              ref={i === 0 ? topCard : undefined}
              profile={profile}
              isTop={i === 0}
              onSwiped={handleSwiped}
            />
          ))
          .reverse()}
      </section>

      <div className="actions">
        <button
          type="button"
          className="btn quiet round"
          aria-label="Pass"
          title="Pass (←)"
          disabled={!canSwipe}
          onClick={() => topCard.current?.swipe("pass")}
        >
          <CrossIcon size={26} />
        </button>
        <button
          type="button"
          className="btn round lg"
          aria-label="Like"
          title="Like (→)"
          disabled={!canSwipe}
          onClick={() => topCard.current?.swipe("like")}
        >
          <HeartIcon size={30} />
        </button>
      </div>
      <p className="kbd-tip">Use ← and → to pass and like</p>

      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            className="toast"
            initial={{ opacity: 0, x: "-50%", y: 20 }}
            animate={{ opacity: 1, x: "-50%", y: 0 }}
            exit={{ opacity: 0, x: "-50%", y: 20 }}
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {match && (
          <MatchModal
            key={match.profile.id}
            match={match}
            onKeepSwiping={() => setMatch(null)}
            onViewMatches={() => {
              setMatch(null);
              router.push("/discover/matches");
            }}
          />
        )}
      </AnimatePresence>
    </main>
  );
}
