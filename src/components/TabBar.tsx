"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Home", Icon: HomeIcon, isActive: (p: string) => p === "/" },
  { href: "/discover", label: "Discover", Icon: DiscoverIcon, isActive: (p: string) => p.startsWith("/discover") },
];

/** Coy's bottom tab bar: the active tab gets a pink, ink-edged pill. */
export function TabBar() {
  const pathname = usePathname();
  return (
    <nav className="tabbar" aria-label="Main">
      <div className="tabbar-in">
        {TABS.map(({ href, label, Icon, isActive }) => {
          const on = isActive(pathname);
          return (
            <Link key={href} href={href} className={`tab${on ? " on" : ""}`} aria-current={on ? "page" : undefined}>
              <span className="tab-ic">
                <Icon />
              </span>
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

function HomeIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 10.2 12 4l8 6.2V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Two stacked cards with a heart, echoing Coy's "How Coy works" card art. */
function DiscoverIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3.2" y="5.2" width="10" height="14" rx="2.2" transform="rotate(-10 8.2 12.2)" stroke="currentColor" strokeWidth="2" />
      <rect x="10" y="4" width="10.5" height="15" rx="2.4" fill="var(--bg)" stroke="currentColor" strokeWidth="2" />
      <path
        d="M15.25 14.6s-2.6-1.6-2.6-3.5a1.4 1.4 0 0 1 2.6-.7 1.4 1.4 0 0 1 2.6.7c0 1.9-2.6 3.5-2.6 3.5z"
        fill="currentColor"
      />
    </svg>
  );
}
