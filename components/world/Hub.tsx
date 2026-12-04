"use client";

import { useMemo } from "react";
import * as THREE from "three";
import type { ThreeEvent } from "@react-three/fiber";
import { PLAYER_RADIUS, clampCircle, hubObstacles, resolve } from "@/lib/world/collision";
import { buildGrid } from "@/lib/world/nav";
import { exhibits, facingCenter, standPoint, workbench } from "@/lib/world/layout";
import { live, useWorld, world } from "@/lib/world/store";
import { Crewmates } from "./Crewmates";
import { Motes } from "./Motes";
import { Exhibit, cutSize } from "./Exhibit";
import { makeFloorMaterial } from "./materials";
import { Player } from "./Player";
import { Shelf, shelfItemPosition } from "./Shelf";
import { Workbench } from "./Workbench";
import { shelf } from "@/lib/world/layout";

const HUB_RADIUS = 30;

export function Hub({ onEnter }: { onEnter: (id: string) => void }) {
  const obstacles = useMemo(() => hubObstacles(), []);
  const floor = useMemo(() => makeFloorMaterial(), []);
  const nav = useMemo(
    () =>
      buildGrid((x, z) => {
        if (Math.hypot(x, z) > HUB_RADIUS - 0.5) return true;
        const [rx, rz] = resolve(x, z, obstacles, PLAYER_RADIUS + 0.15);
        return Math.hypot(rx - x, rz - z) > 0.01;
      }),
    [obstacles],
  );
  const coop = useWorld((s) => s.mods.coop);

  const bounds = (x: number, z: number) => {
    [x, z] = clampCircle(x, z, HUB_RADIUS);
    return resolve(x, z, obstacles);
  };

  // What is the visitor standing next to? Also: did they just walk into a cut?
  const onStep = (x: number, z: number) => {
    const s = world.get();
    if (s.fading) return;
    let near: string | null = null;
    let best = Infinity;
    for (const e of exhibits) {
      const rot = facingCenter(e.position);
      const dx = x - e.position[0];
      const dz = z - e.position[1];
      // local coordinates in front of the slab
      const lx = dx * Math.cos(rot) - dz * Math.sin(rot);
      const lz = dx * Math.sin(rot) + dz * Math.cos(rot);
      const [cw] = cutSize(e);
      if (e.state !== "sealed" && lz > 0 && lz < 1.12 && Math.abs(lx) < cw / 2) {
        onEnter(e.id);
        return;
      }
      const [sx, sz] = standPoint(e);
      const d = Math.hypot(x - sx, z - sz);
      if (d < 4.6 && lz > 0 && d < best) {
        best = d;
        near = e.id;
      }
    }
    const dw = Math.hypot(x - workbench[0], z - workbench[1]);
    if (dw < 3.6 && dw < best) {
      best = dw;
      near = "workbench";
    }
    if (Math.abs(x - shelf.start[0]) < 3.4) {
      shelf.items.forEach((_, i) => {
        const [sx, sz] = shelfItemPosition(i);
        const d = Math.hypot(x - sx, z - sz);
        if (d < 3.2 && d < best) {
          best = d;
          near = `shelf:${i}`;
        }
      });
    }
    if (near !== s.near) world.set({ near, cardOpen: true });
  };

  const clickFloor = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6) return;
    e.stopPropagation();
    live.moveTo = { x: e.point.x, z: e.point.z };
    if (world.get().tourIndex !== null) world.set({ tourIndex: null });
  };

  return (
    <>
      <color attach="background" args={["#100e0c"]} />
      <fogExp2 attach="fog" args={["#100e0c", 0.03]} />
      <hemisphereLight args={["#c9bba9", "#0c0a09", 1.5]} />
      <directionalLight position={[6, 12, 8]} intensity={0.6} color="#e8dccd" />

      <mesh rotation={[-Math.PI / 2, 0, 0]} material={floor} onClick={clickFloor}>
        <circleGeometry args={[60, 48]} />
      </mesh>

      {exhibits.map((e) => (
        <Exhibit key={e.id} e={e} />
      ))}
      <Motes />
      <Workbench />
      <Shelf />
      {coop ? <Crewmates /> : null}
      <Player bounds={bounds} onStep={onStep} nav={nav} />
      <FloorPointer />
    </>
  );
}

// Small amber ring where a click sent the visitor.
function FloorPointer() {
  const geo = useMemo(() => new THREE.RingGeometry(0.22, 0.28, 24), []);
  return (
    <mesh
      geometry={geo}
      rotation={[-Math.PI / 2, 0, 0]}
      onUpdate={(m) => (m.userData.target = true)}
      ref={(m) => {
        if (!m) return;
        m.onBeforeRender = () => {
          const t = live.moveTo;
          m.visible = !!t;
          if (t) m.position.set(t.x, 0.02, t.z);
        };
      }}
    >
      <meshBasicMaterial color="#f5b75b" toneMapped={false} transparent opacity={0.8} />
    </mesh>
  );
}
