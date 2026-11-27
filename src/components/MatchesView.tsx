"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { fetchMatches } from "@/lib/api";
import type { Match } from "@/lib/types";
import { HeartIcon } from "./icons";
import { ProfilePhoto } from "./ProfilePhoto";
import { TopBar } from "./TopBar";

function timeAgo(iso: string): string {
  const seconds = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function MatchesView() {
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetchMatches()
      .then(setMatches)
      .catch(() => setError(true));
  }, []);

  return (
    <main className="sheet">
      <TopBar>
        <Link href="/discover" className="top-link">
          Done
        </Link>
      </TopBar>

      <div className="section-head">
        <h1>Matches</h1>
        {matches && <span className="counter">{matches.length}</span>}
      </div>
      <p className="lede" style={{ marginBottom: 8 }}>
        Only people who liked you back show up here. Nobody ever sees a one-sided like.
      </p>

      <div className="scroll">
        {error && (
          <div className="empty-card" style={{ marginTop: 16 }}>
            <h2>Couldn&apos;t load your matches</h2>
            <p>Check your connection and try again.</p>
          </div>
        )}

        {!error && matches === null && <p className="lede" style={{ padding: "60px 0", textAlign: "center" }}>Loading…</p>}

        {matches?.length === 0 && (
          <div className="empty-card" style={{ marginTop: 16 }}>
            <span className="avatar lg c-pink">
              <HeartIcon size={30} filled={false} />
            </span>
            <h2>No matches yet</h2>
            <p>When someone you like likes you back, they&apos;ll show up here.</p>
            <Link href="/discover" className="btn small">
              Start swiping
            </Link>
          </div>
        )}

        {matches && matches.length > 0 && (
          <ul className="crush-list">
            {matches.map(({ profile, matchedAt }, i) => (
              <motion.li
                key={profile.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i, 8) * 0.04 }}
              >
                <div className="crush-row">
                  <div className="avcol">
                    <span className="avatar">
                      <ProfilePhoto src={profile.photo} name={profile.name} />
                    </span>
                    <span className="cat-tag">match</span>
                  </div>
                  <div className="row-main">
                    <span className="row-name">
                      {profile.name}, {profile.age}
                    </span>
                    <span className="row-sub">{profile.location}</span>
                    <span className="crush-status">{profile.bio}</span>
                  </div>
                  <div className="row-side">
                    <span className="pill matched">Matched</span>
                    <time dateTime={matchedAt} className="row-sub" style={{ fontSize: "0.75rem" }}>
                      {timeAgo(matchedAt)}
                    </time>
                  </div>
                </div>
              </motion.li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
