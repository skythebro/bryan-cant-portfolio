"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight, CircleHelp, Map as MapIcon, Route, X } from "lucide-react";
import { profile } from "@/lib/content";
import { tour, type Exhibit } from "@/lib/world/layout";
import { live, useWorld, world } from "@/lib/world/store";
import { Card } from "./Card";
import { Joystick } from "./Joystick";
import { Lightbox } from "./Lightbox";
import { Minimap } from "./Minimap";

const pill =
  "pointer-events-auto inline-flex min-h-11 whitespace-nowrap items-center gap-2 rounded-full border border-white/12 bg-black/45 px-4 text-sm text-foreground backdrop-blur-md transition-colors hover:bg-black/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const coarseQuery = "(pointer: coarse)";
function useCoarsePointer() {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia(coarseQuery);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => matchMedia(coarseQuery).matches,
    () => false,
  );
}

function startTour(onExit: () => void) {
  if (world.get().scene !== "hub") onExit();
  world.set({ started: true, tourIndex: 0 });
}

// Moves the visitor to the current tour stop.
function TourDriver() {
  const index = useWorld((s) => s.tourIndex);
  const scene = useWorld((s) => s.scene);
  useEffect(() => {
    if (index === null || scene !== "hub") return;
    const stop = tour[index];
    live.moveTo = { x: stop.at[0], z: stop.at[1], look: stop.look };
    history.replaceState(null, "", `#${stop.id}`);
  }, [index, scene]);
  return null;
}

function TourBar() {
  const index = useWorld((s) => s.tourIndex);
  if (index === null) return null;
  const stop = tour[index];
  const last = index === tour.length - 1;
  return (
    <div className="pointer-events-auto fixed inset-x-3 bottom-4 z-30 mx-auto max-w-xl rounded-2xl border border-border bg-card/92 p-4 shadow-2xl backdrop-blur-md sm:bottom-6">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          Tour · <span className="font-mono tabular-nums">{index + 1}/{tour.length}</span> · {stop.label}
        </p>
        <button
          type="button"
          onClick={() => world.set({ tourIndex: null })}
          className="-mr-2 -mt-2 inline-flex size-11 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="End the tour"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
      <p className="mt-1 text-[15px] leading-relaxed text-foreground" aria-live="polite">
        {stop.line}
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={index === 0}
          onClick={() => world.set({ tourIndex: index - 1 })}
          className="inline-flex min-h-11 items-center gap-1 rounded-md border border-border px-3 text-sm text-foreground hover:bg-muted disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronLeft className="size-4" aria-hidden /> Back
        </button>
        <button
          type="button"
          onClick={() => world.set({ tourIndex: last ? null : index + 1 })}
          className="inline-flex min-h-11 items-center gap-1 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {last ? "Finish" : "Next"} <ChevronRight className="size-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}

function Intro({ onExit }: { onExit: () => void }) {
  const started = useWorld((s) => s.started);
  if (started) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center bg-gradient-to-t from-black/70 via-black/30 to-transparent px-5 pt-24 pb-8">
      <div className="pointer-events-auto max-w-xl text-center animate-in fade-in slide-in-from-bottom-2 duration-700">
        <p className="text-lg leading-relaxed text-foreground sm:text-xl">
          I&apos;m Bryan. I make mods. Each of these is a game I opened up.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            autoFocus
            onClick={() => startTour(onExit)}
            className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Route className="size-4" aria-hidden /> Take the tour
          </button>
          <button
            type="button"
            onClick={() => world.set({ started: true })}
            className="inline-flex min-h-11 items-center rounded-md border border-white/20 px-5 text-sm text-foreground hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Look around myself
          </button>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-md px-4 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Plain version
          </Link>
        </div>
      </div>
    </div>
  );
}

function Help({ coarse, onClose }: { coarse: boolean; onClose: () => void }) {
  return (
    <div className="pointer-events-auto fixed top-20 left-4 z-30 w-[300px] rounded-2xl border border-border bg-card/94 p-4 text-sm shadow-2xl backdrop-blur-md">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-foreground">Getting around</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close help"
          className="-mr-2 inline-flex size-11 items-center justify-center rounded-full text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
      <ul className="mt-1 space-y-1.5 text-muted-foreground">
        {coarse ? (
          <>
            <li>Tap the floor to walk there, or use the stick.</li>
            <li>Drag with one finger to look around.</li>
            <li>Tap a glowing cut to step inside.</li>
          </>
        ) : (
          <>
            <li>
              <Kbd>W</Kbd>
              <Kbd>A</Kbd>
              <Kbd>S</Kbd>
              <Kbd>D</Kbd> or click the floor to walk.
            </li>
            <li>
              Drag or <Kbd>Q</Kbd>
              <Kbd>E</Kbd> to turn.
            </li>
            <li>Walk into a glowing cut to step inside.</li>
            <li>
              <Kbd>Esc</Kbd> leaves a room.
            </li>
          </>
        )}
        <li>Everything here is also on the plain page.</li>
      </ul>
    </div>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="mr-1 inline-flex min-w-6 justify-center rounded border border-border bg-muted px-1 font-mono text-xs text-foreground">
      {children}
    </kbd>
  );
}

function CaptureLoading() {
  const loading = useWorld((s) => s.captureLoading);
  if (!loading) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-1/2 z-20 flex justify-center" role="status">
      <p className="rounded-full bg-black/60 px-4 py-2 text-sm text-muted-foreground backdrop-blur-md">Loading the capture…</p>
    </div>
  );
}

function Stats() {
  const show = useWorld((s) => s.showStats);
  const quality = useWorld((s) => s.quality);
  const [fps, setFps] = useState(0);
  useEffect(() => {
    if (!show) return;
    const t = setInterval(() => setFps(live.fps), 500);
    return () => clearInterval(t);
  }, [show]);
  if (!show) return null;
  return (
    <div className="pointer-events-none fixed bottom-2 right-2 z-50 rounded bg-black/70 px-2 py-1 font-mono text-xs text-white tabular-nums">
      {fps} fps · {quality}
    </div>
  );
}

export function Overlay({
  onEnter,
  onExit,
}: {
  onEnter: (id: string) => void;
  onExit: () => void;
  exhibits: Exhibit[];
}) {
  const scene = useWorld((s) => s.scene);
  const started = useWorld((s) => s.started);
  const atlas = useWorld((s) => s.mods.atlas);
  const touring = useWorld((s) => s.tourIndex !== null);
  const coarse = useCoarsePointer();
  const [help, setHelp] = useState(false);

  return (
    <div className="pointer-events-none fixed inset-0 z-10">
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-2 p-4">
        <div className="flex items-center gap-2">
          {scene !== "hub" ? (
            <button type="button" onClick={onExit} className={pill}>
              <ArrowLeft className="size-4" aria-hidden /> <span className="sm:hidden">Back</span><span className="hidden sm:inline">Back to the hall</span>
            </button>
          ) : (
            <span className="pointer-events-auto hidden rounded-full bg-black/35 px-4 py-2.5 text-sm font-medium whitespace-nowrap text-foreground backdrop-blur-md sm:inline">
              {profile.name}
            </span>
          )}
          <button type="button" onClick={() => setHelp((v) => !v)} className={`${pill} px-3`} aria-label="How to move around" aria-expanded={help}>
            <CircleHelp className="size-4" aria-hidden />
          </button>
        </div>
        <nav className="flex items-center gap-2" aria-label="World">
          {started && !touring ? (
            <button type="button" onClick={() => startTour(onExit)} className={pill}>
              <Route className="size-4" aria-hidden />
              <span className="hidden sm:inline">Tour</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => world.toggleMod("atlas")}
            className={`${pill} px-3 ${atlas ? "border-primary/60 text-primary" : ""}`}
            aria-label="Minimap"
            aria-pressed={atlas}
          >
            <MapIcon className="size-4" aria-hidden />
          </button>
          <Link href="/" className={pill}>
            <span className="sm:hidden">Plain</span>
            <span className="hidden sm:inline">Plain version</span>
          </Link>
        </nav>
      </header>

      {help ? <Help coarse={coarse} onClose={() => setHelp(false)} /> : null}
      <TourDriver />
      <Intro onExit={onExit} />
      {started ? <TourBar /> : null}
      {started && !touring ? <Card onEnter={onEnter} /> : null}
      {atlas ? <Minimap /> : null}
      {coarse && started && !touring ? <Joystick /> : null}
      <CaptureLoading />
      <Lightbox />
      <Stats />
    </div>
  );
}
