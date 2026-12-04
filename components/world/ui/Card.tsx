"use client";

import { ArrowUpRight, DoorOpen, Expand, Mail, X } from "lucide-react";
import { profile, type Project } from "@/lib/content";
import { exhibitById, shelf, shotsOf, type Exhibit } from "@/lib/world/layout";
import { useWorld, world } from "@/lib/world/store";
import { switches } from "@/lib/world/mods";

const linkClass =
  "inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border px-3 text-sm text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function ProjectBlock({ p, compact }: { p: Project; compact?: boolean }) {
  return (
    <article className="space-y-2">
      <header>
        <h3 className="text-base font-semibold text-foreground">{p.title}</h3>
        {compact ? null : <p className="text-xs text-muted-foreground">{p.context}</p>}
      </header>
      <p className="text-sm leading-relaxed text-muted-foreground">{p.description}</p>
      {p.numbers ? <p className="font-mono text-xs tabular-nums text-primary">{p.numbers}</p> : null}
      <p className="text-xs text-muted-foreground">{p.stack.join(" · ")}</p>
      {p.links.length ? (
        <div className="flex flex-wrap gap-2 pt-1">
          {p.links.map((l) => (
            <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className={linkClass}>
              {l.label}
              <ArrowUpRight className="size-3.5" aria-hidden />
            </a>
          ))}
        </div>
      ) : null}
    </article>
  );
}

function ExhibitCard({ e, onEnter }: { e: Exhibit; onEnter: (id: string) => void }) {
  const many = e.projects.length > 2;
  const inside = useWorld((s) => s.scene === e.id);
  return (
    <>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{e.game}</p>
      <h2 className="mt-1 text-xl font-semibold text-foreground">{e.title}</h2>
      {e.state === "sealed" ? (
        <p className="mt-1 text-sm text-primary/80">Private, still being made. Nothing to show yet.</p>
      ) : null}
      {e.state !== "sealed" && !inside ? (
        <button
          type="button"
          onClick={() => onEnter(e.id)}
          className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <DoorOpen className="size-4" aria-hidden />
          Step inside
          {shotsOf(e).length ? <span className="opacity-70">· {shotsOf(e).length} screenshots</span> : null}
        </button>
      ) : null}
      <div className="mt-5 space-y-6">
        {e.projects.map((p) => (
          <ProjectBlock key={p.id} p={p} compact={!many} />
        ))}
      </div>
    </>
  );
}

function WorkbenchCard() {
  const mods = useWorld((s) => s.mods);
  return (
    <>
      <h2 className="text-xl font-semibold text-foreground">{profile.name}</h2>
      <p className="text-xs text-muted-foreground">
        {profile.role} · {profile.location}
      </p>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{profile.intro}</p>
      <p className="mt-2 text-sm text-primary">{profile.status}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a
          href={`mailto:${profile.email}`}
          className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Mail className="size-4" aria-hidden />
          Email me
        </a>
        <a href={profile.links.github} target="_blank" rel="noreferrer" className={linkClass}>
          GitHub <ArrowUpRight className="size-3.5" aria-hidden />
        </a>
        <a href={profile.links.linkedin} target="_blank" rel="noreferrer" className={linkClass}>
          LinkedIn <ArrowUpRight className="size-3.5" aria-hidden />
        </a>
        <a href={profile.links.nexus} target="_blank" rel="noreferrer" className={linkClass}>
          Nexus <ArrowUpRight className="size-3.5" aria-hidden />
        </a>
      </div>

      <h3 className="mt-6 text-sm font-semibold text-foreground">Mods for this room</h3>
      <p className="text-xs text-muted-foreground">These are the switches on the desk. Each one is a mod I made, applied to this hall.</p>
      <ul className="mt-2 divide-y divide-border">
        {switches.map((s) => (
          <li key={s.key}>
            <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 py-1">
              <span>
                <span className="block text-sm text-foreground">{s.label}</span>
                <span className="block text-xs text-muted-foreground">{s.hint}</span>
              </span>
              <input
                type="checkbox"
                role="switch"
                checked={mods[s.key]}
                onChange={() => world.toggleMod(s.key)}
                className="peer sr-only"
              />
              <span
                aria-hidden
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring ${mods[s.key] ? "bg-primary" : "bg-muted"}`}
              >
                <span
                  className={`absolute top-0.5 size-5 rounded-full bg-background transition-transform ${mods[s.key] ? "translate-x-5.5" : "translate-x-0.5"}`}
                />
              </span>
            </label>
          </li>
        ))}
      </ul>
    </>
  );
}

function ShelfCard({ i }: { i: number }) {
  const item = shelf.items[i];
  if (!item) return null;
  return (
    <>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">Smaller project</p>
      <h2 className="mt-1 text-xl font-semibold text-foreground">{item.title}</h2>
      <p className="text-xs text-muted-foreground">{item.context}</p>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{item.description}</p>
      <a href={item.href} target="_blank" rel="noreferrer" className={`${linkClass} mt-3`}>
        Open <ArrowUpRight className="size-3.5" aria-hidden />
      </a>
    </>
  );
}

function ShotCard({ e, index }: { e: Exhibit; index: number }) {
  const shot = shotsOf(e)[index];
  const p = e.projects.find((x) => x.id === shot?.projectId);
  if (!shot || !p) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => world.set({ lightbox: { exhibit: e.id, index } })}
        className={`${linkClass} mb-4`}
      >
        <Expand className="size-4" aria-hidden />
        View larger
      </button>
      <ProjectBlock p={p} />
    </>
  );
}

// The info panel for whatever the visitor is standing next to.
// A side panel on wide screens, a bottom sheet on phones.
export function Card({ onEnter }: { onEnter: (id: string) => void }) {
  const near = useWorld((s) => s.near);
  const open = useWorld((s) => s.cardOpen);
  const scene = useWorld((s) => s.scene);
  if (!near) return null;

  let body: React.ReactNode = null;
  let label = "";
  if (near === "workbench") {
    body = <WorkbenchCard />;
    label = "About me";
  } else if (near.startsWith("shelf:")) {
    const i = Number(near.slice(6));
    body = <ShelfCard i={i} />;
    label = shelf.items[i]?.title ?? "";
  } else if (near.startsWith("shot:")) {
    const e = exhibitById(scene);
    if (e) {
      const i = Number(near.slice(5));
      body = <ShotCard e={e} index={i} />;
      label = shotsOf(e)[i]?.projectTitle ?? "";
    }
  } else {
    const e = exhibitById(near);
    if (e) {
      body = <ExhibitCard e={e} onEnter={onEnter} />;
      label = e.title;
    }
  }
  if (!body) return null;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => world.set({ cardOpen: true })}
        className="pointer-events-auto fixed right-4 bottom-4 z-20 inline-flex min-h-11 items-center rounded-full border border-border bg-card/90 px-4 text-sm text-foreground backdrop-blur-md hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:top-20 sm:bottom-auto"
      >
        {label}
      </button>
    );
  }

  return (
    <aside
      aria-label={label}
      className="pointer-events-auto fixed inset-x-0 bottom-0 z-20 max-h-[44dvh] overflow-y-auto rounded-t-2xl border border-border bg-card/92 p-5 pb-8 shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-bottom-4 duration-200 sm:inset-x-auto sm:top-20 sm:right-4 sm:bottom-auto sm:max-h-[calc(100dvh-7rem)] sm:w-[380px] sm:rounded-2xl sm:slide-in-from-right-4 sm:slide-in-from-bottom-0"
    >
      <button
        type="button"
        onClick={() => world.set({ cardOpen: false })}
        aria-label="Close panel"
        className="float-right -mt-1 -mr-1 inline-flex size-11 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <X className="size-4" aria-hidden />
      </button>
      {body}
    </aside>
  );
}
