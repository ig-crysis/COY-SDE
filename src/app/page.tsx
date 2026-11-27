import { TopBar } from "@/components/TopBar";

// The Home tab is intentionally blank: it stands in for Coy's existing experience.
export default function HomePage() {
  return (
    <main className="sheet">
      <TopBar />
      <h1 className="sr-only">Home</h1>
    </main>
  );
}
