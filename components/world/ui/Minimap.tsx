"use client";

import { useEffect, useRef, useState } from "react";
import { exhibits, facingCenter, shelf, workbench } from "@/lib/world/layout";
import { live, useWorld } from "@/lib/world/store";

const SIZE = 168;
const SCALE = SIZE / 64; // metres across the map

// The Avalon Atlas switch: a round minimap. F8 lets you drag it somewhere else,
// like the HUD edit mode in the real mod.
export function Minimap() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useWorld((s) => s.scene);
  const [pos, setPos] = useState({ left: 16, top: 80 });
  const [editing, setEditing] = useState(false);
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "F8") {
        e.preventDefault();
        setEditing((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const dpr = Math.min(window.devicePixelRatio, 2);
    c.width = SIZE * dpr;
    c.height = SIZE * dpr;
    const ctx = c.getContext("2d")!;
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, SIZE, SIZE);
      ctx.save();
      ctx.beginPath();
      ctx.arc(SIZE / 2, SIZE / 2, SIZE / 2 - 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = "rgba(16,14,12,0.88)";
      ctx.fillRect(0, 0, SIZE, SIZE);
      // Map is centred on the visitor, north up.
      ctx.translate(SIZE / 2, SIZE / 2);
      ctx.scale(SCALE, SCALE);
      ctx.translate(-live.x, -live.z);
      if (scene === "hub") {
        ctx.strokeStyle = "rgba(60,55,51,0.9)";
        ctx.lineWidth = 0.15;
        for (let g = -30; g <= 30; g += 4) {
          ctx.beginPath();
          ctx.moveTo(g, -30);
          ctx.lineTo(g, 30);
          ctx.moveTo(-30, g);
          ctx.lineTo(30, g);
          ctx.stroke();
        }
        for (const e of exhibits) {
          ctx.save();
          ctx.translate(e.position[0], e.position[1]);
          ctx.rotate(-facingCenter(e.position));
          ctx.fillStyle = "#2e2925";
          ctx.fillRect(-e.width / 2, -0.6, e.width, 1.2);
          ctx.fillStyle = e.state === "open" ? "#f5b75b" : "#90692f";
          ctx.fillRect(-0.8, 0.4, 1.6, 0.5);
          ctx.restore();
        }
        ctx.fillStyle = "#3c3733";
        ctx.fillRect(workbench[0] - 1.6, workbench[1] - 0.65, 3.2, 1.3);
        ctx.fillRect(shelf.start[0] - 0.45, shelf.start[1] - 0.8, 0.9, shelf.end[1] - shelf.start[1] + 1.6);
      }
      // the visitor
      ctx.translate(live.x, live.z);
      ctx.rotate(live.yaw);
      ctx.fillStyle = "#f5f1ec";
      ctx.beginPath();
      ctx.moveTo(0, -1.3);
      ctx.lineTo(0.85, 0.9);
      ctx.lineTo(0, 0.4);
      ctx.lineTo(-0.85, 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = editing ? "#f5b75b" : "rgba(245,241,236,0.18)";
      ctx.lineWidth = editing ? 2 : 1;
      ctx.beginPath();
      ctx.arc(SIZE / 2, SIZE / 2, SIZE / 2 - 2, 0, Math.PI * 2);
      ctx.stroke();
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [scene, editing]);

  return (
    <div
      className={`fixed z-10 ${editing ? "pointer-events-auto cursor-grab" : "pointer-events-none"}`}
      style={{ left: pos.left, top: pos.top, width: SIZE }}
      onPointerDown={(e) => {
        if (!editing) return;
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, y: e.clientY, ...pos };
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        setPos({
          left: Math.max(0, drag.current.left + (e.clientX - drag.current.x)),
          top: Math.max(0, drag.current.top + (e.clientY - drag.current.y)),
        });
      }}
      onPointerUp={() => (drag.current = null)}
    >
      <canvas ref={canvas} style={{ width: SIZE, height: SIZE }} aria-hidden />
      <p className="mt-1 text-center text-[11px] text-muted-foreground">
        {editing ? "Drag to move · F8 to lock" : "F8 to move"}
      </p>
    </div>
  );
}
