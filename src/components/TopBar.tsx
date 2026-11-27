import Link from "next/link";

/** Coy's header: the wordmark on the left, an optional action on the right. */
export function TopBar({ children }: { children?: React.ReactNode }) {
  return (
    <header className="top">
      <Link href="/" className="wordmark" aria-label="Coy home">
        coy
      </Link>
      {children}
    </header>
  );
}
