"use client";

import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { captureFor } from "@/lib/world/captures";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { AdaptiveDpr, Preload } from "@react-three/drei";
import { exhibitById, exhibits, spawn, standPoint, tour, facingCenter } from "@/lib/world/layout";
import { live, useWorld, world } from "@/lib/world/store";
import { glowUniforms } from "./materials";
import { Hub } from "./Hub";
import { Room } from "./Room";
import { teleport } from "./Player";
import { Overlay } from "./ui/Overlay";
import { Effects } from "./Effects";

const FADE_MS = 400;

// Spark (Gaussian splats) only downloads when someone steps into a capture.
const CaptureRoom = lazy(() => import("./CaptureRoom"));

// Shared per-frame work: time, the Vanilla fade, FPS.
function Ticker() {
  const frames = useRef(0);
  const acc = useRef(0);
  const elapsed = useRef(0);
  const slowWindows = useRef(0);
  const { gl, scene } = useThree();
  useEffect(() => {
    // Exposed for local testing: window.__world.renderer etc.
    const g = gl.getContext();
    const dbg = g.getExtension("WEBGL_debug_renderer_info");
    (window as unknown as { __world: unknown }).__world = {
      live,
      world,
      renderer: dbg ? g.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "unknown",
      info: gl.info,
      scene,
    };
  }, [gl, scene]);
  useFrame((_, dt) => {
    glowUniforms.uTime.value += dt;
    const target = world.get().mods.vanilla ? 0 : 1;
    glowUniforms.uOpen.value += (target - glowUniforms.uOpen.value) * (1 - Math.exp(-3 * dt));
    frames.current++;
    acc.current += dt;
    elapsed.current += dt;
    if (acc.current >= 0.5) {
      live.fps = Math.round(frames.current / acc.current);
      // Drop to the cheap preset if the device keeps struggling. Ignore the first
      // seconds (shader compiles, texture uploads) and never flip back.
      if (elapsed.current > 5 && world.get().quality === "high") {
        slowWindows.current = live.fps < 38 ? slowWindows.current + 1 : 0;
        if (slowWindows.current >= 4) world.set({ quality: "low" });
      }
      frames.current = 0;
      acc.current = 0;
    }
  });
  return null;
}

export default function World() {
  const scene = useWorld((s) => s.scene);
  const quality = useWorld((s) => s.quality);
  const fading = useWorld((s) => s.fading);
  const busy = useRef(false);
  // Post-processing only on desktop-class devices.
  const [desktop] = useState(() => !matchMedia("(pointer: coarse)").matches && !new URLSearchParams(location.search).has("lite"));

  // Fade to black, swap what's behind, fade back in.
  const transition = useCallback((swap: () => void) => {
    if (busy.current) return;
    busy.current = true;
    world.set({ fading: true });
    window.setTimeout(() => {
      swap();
      window.setTimeout(() => {
        world.set({ fading: false });
        busy.current = false;
      }, 80);
    }, FADE_MS);
  }, []);

  const enter = useCallback(
    (id: string) => {
      transition(() => {
        teleport(0, 0.6, 0);
        world.set({ scene: id, near: null, tourIndex: null, lightbox: null });
        history.replaceState(null, "", `#${id}`);
      });
    },
    [transition],
  );

  const exit = useCallback(() => {
    const from = world.get().scene;
    transition(() => {
      const e = exhibitById(from);
      if (e) {
        const [x, z] = standPoint(e, 3.4);
        const r = facingCenter(e.position);
        // Stand outside the cut, facing away from it into the hall.
        teleport(x, z, Math.atan2(Math.sin(r), -Math.cos(r)));
      }
      world.set({ scene: "hub", near: null });
      history.replaceState(null, "", location.pathname + location.search);
    });
  }, [transition]);

  // Start position from the share link: /world#nms-rs
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    const e = exhibitById(id);
    const stopIndex = tour.findIndex((t) => t.id === id);
    if (e) {
      const [x, z] = standPoint(e, 6.5);
      teleport(x, z, Math.atan2(e.position[0] - x, -(e.position[1] - z)));
    } else if (stopIndex >= 0) {
      const t = tour[stopIndex];
      teleport(t.at[0], t.at[1], Math.atan2(t.look[0] - t.at[0], -(t.look[1] - t.at[1])));
    } else {
      teleport(spawn[0], spawn[1], 0);
    }
    if (new URLSearchParams(location.search).has("debug")) world.set({ showStats: true });
  }, []);

  // Esc leaves a room.
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape" && world.get().scene !== "hub" && !world.get().lightbox) exit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [exit]);

  // No bloom means the fake glow sprites carry all the light.
  useEffect(() => {
    glowUniforms.uBoost.value = desktop && quality === "high" ? 1 : 1.9;
  }, [desktop, quality]);

  const current = scene === "hub" ? null : exhibitById(scene);

  return (
    <div className="fixed inset-0 touch-none overscroll-none bg-[#100e0c]">
      <Canvas
        dpr={quality === "high" ? [1, 1.75] : [0.75, 1]}
        gl={{ antialias: quality === "high", powerPreference: "high-performance", toneMapping: THREE.NoToneMapping }}
        camera={{ fov: 55, near: 0.1, far: 120, position: [0, 3, 19] }}
        onCreated={({ gl }) => gl.setClearColor("#100e0c")}
        aria-hidden
      >
        <AdaptiveDpr pixelated={false} />
        <Ticker />
        <Suspense fallback={null}>
          {current ? (
            captureFor(current.id) ? (
              <CaptureRoom key={current.id} e={current} capture={captureFor(current.id)!} onExit={exit} />
            ) : (
              <Room key={current.id} e={current} onExit={exit} />
            )
          ) : (
            <Hub onEnter={enter} />
          )}
          <Preload all />
        </Suspense>
        {desktop && quality === "high" ? <Effects /> : null}
      </Canvas>

      <div
        className="pointer-events-none fixed inset-0 bg-[#100e0c] transition-opacity ease-out"
        style={{ opacity: fading ? 1 : 0, transitionDuration: `${FADE_MS}ms` }}
        aria-hidden
      />

      <Overlay onEnter={enter} onExit={exit} exhibits={exhibits} />
    </div>
  );
}
