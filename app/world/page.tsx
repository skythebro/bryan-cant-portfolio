import type { Metadata } from "next";
import Link from "next/link";
import { WorldGate } from "@/components/world/WorldGate";
import { exhibits } from "@/lib/world/layout";

export const metadata: Metadata = {
  title: "Bryan Cant, the walk-through version",
  description:
    "A 3D hall of the game mods I've made. Each game is a sealed slab with a cut you can walk into.",
  alternates: { canonical: "/" },
};

export default function WorldPage() {
  return (
    <main>
      {/* Plain list for search engines and anyone without JavaScript. The 3D view covers it. */}
      <noscript>
        <div style={{ padding: 24 }}>
          <p>This is the 3D version of my site and it needs JavaScript.</p>
          <p>
            <Link href="/">Go to the plain version</Link>
          </p>
        </div>
      </noscript>
      <section className="sr-only">
        <h1>Bryan Cant, game mods in 3D</h1>
        <ul>
          {exhibits.map((e) => (
            <li key={e.id}>
              {e.title} ({e.game}): {e.projects.map((p) => p.title).join(", ")}
            </li>
          ))}
        </ul>
      </section>
      <WorldGate />
    </main>
  );
}
