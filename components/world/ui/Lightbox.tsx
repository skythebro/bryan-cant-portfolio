"use client";

import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { assetPath } from "@/lib/paths";
import { exhibitById, shotsOf } from "@/lib/world/layout";
import { useWorld, world } from "@/lib/world/store";

const control =
  "inline-flex size-11 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur-sm transition-colors hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function Lightbox() {
  const lb = useWorld((s) => s.lightbox);
  const ref = useRef<HTMLDivElement>(null);
  const e = lb ? exhibitById(lb.exhibit) : undefined;
  const shots = e ? shotsOf(e) : [];
  const count = shots.length;

  useEffect(() => {
    if (!lb) return;
    ref.current?.focus();
    const onKey = (ev: KeyboardEvent) => {
      const s = world.get().lightbox;
      if (!s) return;
      if (ev.key === "Escape") world.set({ lightbox: null });
      if (ev.key === "ArrowRight") world.set({ lightbox: { ...s, index: (s.index + 1) % count } });
      if (ev.key === "ArrowLeft") world.set({ lightbox: { ...s, index: (s.index - 1 + count) % count } });
      ev.stopPropagation();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [lb, count]);

  if (!lb || !e || !count) return null;
  const shot = shots[lb.index];
  const step = (d: number) => world.set({ lightbox: { ...lb, index: (lb.index + d + count) % count } });

  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={`${shot.projectTitle}: ${shot.caption}`}
      className="pointer-events-auto fixed inset-0 z-40 flex flex-col items-center justify-center bg-black/92 p-4 outline-none"
      onClick={() => world.set({ lightbox: null })}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={assetPath(shot.src)}
        alt={shot.alt}
        className="max-h-[80dvh] max-w-full rounded-md object-contain"
        onClick={(ev) => ev.stopPropagation()}
      />
      <p className="mt-3 text-center text-sm text-white/85">
        <span className="font-medium text-white">{shot.projectTitle}</span> · {shot.caption}
        <span className="ml-2 font-mono text-xs text-white/50 tabular-nums">
          {lb.index + 1}/{count}
        </span>
      </p>
      <div className="mt-3 flex gap-2" onClick={(ev) => ev.stopPropagation()}>
        <button type="button" className={control} onClick={() => step(-1)} aria-label="Previous screenshot">
          <ChevronLeft className="size-5" aria-hidden />
        </button>
        <button type="button" className={control} onClick={() => world.set({ lightbox: null })} aria-label="Close">
          <X className="size-5" aria-hidden />
        </button>
        <button type="button" className={control} onClick={() => step(1)} aria-label="Next screenshot">
          <ChevronRight className="size-5" aria-hidden />
        </button>
      </div>
    </div>
  );
}
