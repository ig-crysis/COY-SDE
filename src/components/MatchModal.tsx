"use client";

import { motion } from "motion/react";
import { useEffect, useRef } from "react";
import { CURRENT_USER } from "@/lib/current-user";
import type { Match } from "@/lib/types";
import { HeartIcon } from "./icons";

// Coy's dot grid: 27 dots, two of them lit (the pair that matched).
const DOTS = Array.from({ length: 27 }, (_, i) => i === 12 || i === 13);

interface Props {
  match: Match;
  onKeepSwiping: () => void;
  onViewMatches: () => void;
}

export function MatchModal({ match, onKeepSwiping, onViewMatches }: Props) {
  const primary = useRef<HTMLButtonElement>(null);
  useEffect(() => primary.current?.focus(), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onKeepSwiping();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onKeepSwiping]);

  const { profile } = match;

  return (
    <motion.div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div className="overlay-in">
        <div className="top">
          <span className="wordmark">coy</span>
        </div>

        <motion.span
          className="sticker"
          style={{ alignSelf: "flex-start", marginTop: 12 }}
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 400, damping: 15, delay: 0.1 }}
        >
          New match
        </motion.span>
        <h1 id="match-title" style={{ marginTop: 14 }}>
          It&apos;s a match!
        </h1>
        <p className="lede" style={{ marginTop: 8, fontSize: "var(--step-0)" }}>
          You and {profile.name} both liked each other. Only the two of you can see this.
        </p>

        <motion.div
          className="match-art"
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 220, damping: 18, delay: 0.15 }}
        >
          <div className="match-card">
            <div className="first-dots" aria-hidden="true">
              {DOTS.map((lit, i) => (
                <span key={i} className={lit ? "lit" : undefined} />
              ))}
            </div>
            <div className="pair">
              <span className="avatar lg c-yellow">{CURRENT_USER.name.charAt(0)}</span>
              <motion.span
                className="pair-heart"
                initial={{ scale: 0 }}
                animate={{ scale: [0, 1.3, 1] }}
                transition={{ delay: 0.45, duration: 0.45 }}
              >
                <HeartIcon size={18} />
              </motion.span>
              <span className="avatar lg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={profile.photo} alt="" />
              </span>
            </div>
            <strong>You &amp; {profile.name}</strong>
            <span>
              {profile.age} · {profile.location}
            </span>
          </div>
        </motion.div>

        <div style={{ display: "grid", gap: 12, marginTop: "auto", paddingTop: 28 }}>
          <button ref={primary} className="btn block" onClick={onViewMatches}>
            See your matches
          </button>
          <button className="btn quiet block" onClick={onKeepSwiping}>
            Keep swiping
          </button>
        </div>
      </div>
    </motion.div>
  );
}
