"use client";

import { useSyncExternalStore } from "react";

// A tiny store shared by the 3D scene and the HTML overlay. Values that change every
// frame (player position) live in `live`, outside React, so they never cause renders.

export type Mods = {
  wyrdSight: boolean;
  atlas: boolean;
  betterMovement: boolean;
  coop: boolean;
  vanilla: boolean;
};

export type WorldState = {
  started: boolean; // intro dismissed
  scene: "hub" | string; // "hub" or an exhibit id (inside it)
  fading: boolean;
  near: string | null; // exhibit id, "workbench", "shelf:<index>" or a framed shot id
  cardOpen: boolean;
  tourIndex: number | null;
  mods: Mods;
  lightbox: { exhibit: string; index: number } | null;
  quality: "high" | "low";
  showStats: boolean;
  captureLoading: boolean;
};

const initial: WorldState = {
  started: false,
  scene: "hub",
  fading: false,
  near: null,
  cardOpen: true,
  tourIndex: null,
  mods: { wyrdSight: false, atlas: false, betterMovement: false, coop: false, vanilla: false },
  lightbox: null,
  quality: "high",
  showStats: false,
  captureLoading: false,
};

let state = initial;
const listeners = new Set<() => void>();

export const world = {
  get: () => state,
  set(patch: Partial<WorldState> | ((s: WorldState) => Partial<WorldState>)) {
    const next = typeof patch === "function" ? patch(state) : patch;
    let changed = false;
    for (const k in next) {
      if ((next as Record<string, unknown>)[k] !== (state as Record<string, unknown>)[k]) {
        changed = true;
        break;
      }
    }
    if (!changed) return;
    state = { ...state, ...next };
    listeners.forEach((l) => l());
  },
  toggleMod(key: keyof Mods) {
    world.set((s) => {
      const mods = { ...s.mods, [key]: !s.mods[key] };
      // Vanilla means "no mods": switching it on turns the rest off.
      if (key === "vanilla" && mods.vanilla) {
        mods.wyrdSight = mods.atlas = mods.betterMovement = mods.coop = false;
      } else if (key !== "vanilla" && mods[key]) {
        mods.vanilla = false;
      }
      return { mods };
    });
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

export function useWorld<T>(select: (s: WorldState) => T): T {
  return useSyncExternalStore(
    world.subscribe,
    () => select(state),
    () => select(initial),
  );
}

// Per-frame values. Written by the scene, read by the minimap and tour.
export const live = {
  x: 0,
  z: 13,
  yaw: 0, // camera yaw, radians. 0 = looking north (-z)
  // Requests from the UI to the controller.
  moveTo: null as null | { x: number; z: number; look?: [number, number] },
  joystick: { x: 0, y: 0 },
  sprint: false,
  fps: 0,
};
