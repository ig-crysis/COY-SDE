"use client";

import { animate, motion, useMotionValue, useTransform, type PanInfo } from "motion/react";
import { useImperativeHandle, useRef, type Ref } from "react";
import type { PublicProfile, SwipeDirection } from "@/lib/types";
import { ProfilePhoto } from "./ProfilePhoto";

export interface SwipeCardHandle {
  swipe: (direction: SwipeDirection) => void;
}

const SWIPE_DISTANCE = 110; // px dragged before a release counts as a swipe
const SWIPE_VELOCITY = 550; // px/s flick that counts as a swipe even if short
const FLY_OUT = 560;
const TAG_COLOURS = ["c-lilac", "c-peach", "c-mint", "c-sky", "c-yellow"];

interface Props {
  profile: PublicProfile;
  isTop: boolean;
  onSwiped: (profile: PublicProfile, direction: SwipeDirection) => void;
  ref?: Ref<SwipeCardHandle>;
}

export function SwipeCard({ profile, isTop, onSwiped, ref }: Props) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-300, 0, 300], [-14, 0, 14]);
  const likeOpacity = useTransform(x, [20, SWIPE_DISTANCE], [0, 1]);
  const nopeOpacity = useTransform(x, [-SWIPE_DISTANCE, -20], [1, 0]);
  const leaving = useRef(false);

  function flyOut(direction: SwipeDirection, velocity = 0) {
    if (leaving.current) return;
    leaving.current = true;
    if (typeof navigator !== "undefined") navigator.vibrate?.(12);
    animate(x, direction === "like" ? FLY_OUT : -FLY_OUT, { type: "tween", duration: 0.28, ease: "easeIn", velocity }).then(
      () => onSwiped(profile, direction),
    );
  }

  useImperativeHandle(ref, () => ({ swipe: (direction) => flyOut(direction) }));

  function handleDragEnd(_: unknown, { offset, velocity }: PanInfo) {
    if (offset.x > SWIPE_DISTANCE || velocity.x > SWIPE_VELOCITY) flyOut("like", velocity.x);
    else if (offset.x < -SWIPE_DISTANCE || velocity.x < -SWIPE_VELOCITY) flyOut("pass", velocity.x);
    else animate(x, 0, { type: "spring", stiffness: 500, damping: 30 });
  }

  return (
    <motion.article
      aria-label={`${profile.name}, ${profile.age}`}
      aria-hidden={!isTop}
      className="swipe-card"
      style={{ x, rotate, zIndex: isTop ? 2 : 1 }}
      initial={false}
      animate={{ scale: isTop ? 1 : 0.95, y: isTop ? 0 : 12 }}
      transition={{ type: "spring", stiffness: 300, damping: 28 }}
      drag={isTop ? "x" : false}
      dragElastic={0.9}
      onDragEnd={handleDragEnd}
      whileDrag={{ cursor: "grabbing" }}
    >
      <div className="swipe-photo">
        <ProfilePhoto src={profile.photo} name={profile.name} />
        <motion.div className="stamp like" style={{ opacity: likeOpacity }} aria-hidden="true">
          Like
        </motion.div>
        <motion.div className="stamp nope" style={{ opacity: nopeOpacity }} aria-hidden="true">
          Nope
        </motion.div>
      </div>

      <div className="swipe-body">
        <h2 className="swipe-name">
          {profile.name}, <span>{profile.age}</span>
        </h2>
        <p className="swipe-where">
          <PinIcon /> {profile.location}
        </p>
        <p className="swipe-bio">{profile.bio}</p>
        <ul className="swipe-tags" aria-label="Interests">
          {profile.interests.map((interest, i) => (
            <li key={interest} className={`pill ${TAG_COLOURS[i % TAG_COLOURS.length]}`}>
              {interest}
            </li>
          ))}
        </ul>
      </div>
    </motion.article>
  );
}

function PinIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 21s-6-5.6-6-11a6 6 0 1 1 12 0c0 5.4-6 11-6 11z" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="12" cy="10" r="2.2" fill="currentColor" />
    </svg>
  );
}
