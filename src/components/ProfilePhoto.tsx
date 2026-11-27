"use client";

import { useState } from "react";

const PASTELS = ["c-lilac", "c-peach", "c-mint", "c-sky", "c-yellow", "c-pink"];

/** A photo with Coy's initial-on-pastel fallback, used if the placeholder image host is unreachable. */
export function ProfilePhoto({ src, name, className = "" }: { src: string; name: string; className?: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    const pastel = PASTELS[name.charCodeAt(0) % PASTELS.length];
    return (
      <div
        role="img"
        aria-label={name}
        className={`${pastel} ${className}`}
        style={{ display: "grid", placeItems: "center", width: "100%", height: "100%", fontWeight: 800, fontSize: "2.5em" }}
      >
        {name.charAt(0)}
      </div>
    );
  }

  return (
    // Plain <img>: placeholder portraits come from an external host and need no optimisation.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={name} draggable={false} onError={() => setFailed(true)} className={className} />
  );
}
