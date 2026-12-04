"use client";

import { useRef, useState } from "react";
import { live, useWorld } from "@/lib/world/store";

const R = 48;

// On-screen stick for touch screens. Tapping the floor also works; this is for
// people who'd rather steer.
export function Joystick() {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const origin = useRef<{ x: number; y: number; id: number } | null>(null);
  const better = useWorld((s) => s.mods.betterMovement);
  const [sprint, setSprint] = useState(false);

  const update = (cx: number, cy: number) => {
    if (!origin.current) return;
    let dx = cx - origin.current.x;
    let dy = cy - origin.current.y;
    const d = Math.hypot(dx, dy);
    if (d > R) {
      dx = (dx / d) * R;
      dy = (dy / d) * R;
    }
    setKnob({ x: dx, y: dy });
    live.joystick.x = dx / R;
    live.joystick.y = -dy / R;
  };
  const release = () => {
    origin.current = null;
    setKnob({ x: 0, y: 0 });
    live.joystick.x = 0;
    live.joystick.y = 0;
  };

  return (
    <>
      <div
        className="pointer-events-auto fixed bottom-6 left-6 z-10 touch-none rounded-full border border-white/15 bg-black/35 backdrop-blur-sm"
        style={{ width: R * 2 + 24, height: R * 2 + 24 }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          const rect = e.currentTarget.getBoundingClientRect();
          origin.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, id: e.pointerId };
          update(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => update(e.clientX, e.clientY)}
        onPointerUp={release}
        onPointerCancel={release}
        role="presentation"
      >
        <div
          className="absolute top-1/2 left-1/2 size-12 rounded-full border border-white/25 bg-white/15"
          style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
        />
      </div>
      {better ? (
        <button
          type="button"
          className={`pointer-events-auto fixed bottom-10 left-44 z-10 size-14 touch-none rounded-full border text-xs ${sprint ? "border-primary bg-primary/25 text-primary" : "border-white/15 bg-black/35 text-white/80"}`}
          onPointerDown={() => {
            live.sprint = true;
            setSprint(true);
          }}
          onPointerUp={() => {
            live.sprint = false;
            setSprint(false);
          }}
          onPointerCancel={() => {
            live.sprint = false;
            setSprint(false);
          }}
        >
          Sprint
        </button>
      ) : null}
    </>
  );
}
