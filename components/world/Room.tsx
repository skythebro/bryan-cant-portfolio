"use client";

import { Suspense, useMemo } from "react";
import * as THREE from "three";
import { Text, useTexture } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { assetPath } from "@/lib/paths";
import { clampRect } from "@/lib/world/collision";
import { shotsOf, type Exhibit, type FramedShot } from "@/lib/world/layout";
import { live, useWorld, world } from "@/lib/world/store";
import { fonts, makeGlowMaterial, palette } from "./materials";
import { Player } from "./Player";
import { WyrdOutline } from "./WyrdOutline";

// Inside an exhibit. Until a 3D capture exists this is a small dark room with the
// project's screenshots framed under an amber strip. A capture replaces the room later.

const FRAME_W = 2.4;
const FRAME_H = 1.5;
const SPACING = 3.3;
const ROOM_W = 9;
const DOOR_Z = 5; // the way out, behind you when you arrive
const SHELL_BACK = DOOR_Z; // room shell spans from -depth to DOOR_Z

export type RoomLayout = {
  frames: { shot: FramedShot; index: number; pos: [number, number, number]; rotY: number }[];
  depth: number;
};

export function roomLayout(e: Exhibit): RoomLayout {
  const shots = shotsOf(e);
  // Alternate left and right walls, back wall gets the last one if the count is odd.
  const perSide = Math.ceil(shots.length / 2);
  const depth = Math.max(10, perSide * SPACING + 5);
  const frames = shots.map((shot, index) => {
    const side = index % 2 === 0 ? -1 : 1;
    const row = Math.floor(index / 2);
    const z = -3 - row * SPACING;
    return {
      shot,
      index,
      pos: [side * (ROOM_W / 2 - 0.06), 1.75, z] as [number, number, number],
      rotY: side === -1 ? Math.PI / 2 : -Math.PI / 2,
    };
  });
  return { frames, depth };
}

function Frame({ f, exhibitId }: { f: RoomLayout["frames"][number]; exhibitId: string }) {
  const tex = useTexture(assetPath(`/world/frames/${f.shot.src.split("/").pop()}`), (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
  });
  const near = useWorld((s) => s.near === `shot:${f.index}`);
  const wyrd = useWorld((s) => s.mods.wyrdSight);
  const strip = useMemo(() => makeGlowMaterial(palette.amber, near ? 0.7 : 0.4), [near]);

  const click = (ev: ThreeEvent<MouseEvent>) => {
    if (ev.delta > 6) return;
    ev.stopPropagation();
    const s = world.get();
    if (s.near === `shot:${f.index}`) {
      world.set({ lightbox: { exhibit: exhibitId, index: f.index } });
      return;
    }
    // Walk up to it.
    const inward = f.pos[0] < 0 ? 1 : -1;
    live.moveTo = { x: f.pos[0] + inward * 2.6, z: f.pos[2], look: [f.pos[0], f.pos[2]] };
  };

  return (
    <group position={f.pos} rotation={[0, f.rotY, 0]}>
      <mesh position={[0, 0, -0.03]}>
        <boxGeometry args={[FRAME_W + 0.14, FRAME_H + 0.14, 0.05]} />
        <meshStandardMaterial color={palette.edge} roughness={0.7} />
        {wyrd ? <WyrdOutline /> : null}
      </mesh>
      <mesh onClick={click}>
        <planeGeometry args={[FRAME_W, FRAME_H]} />
        <meshBasicMaterial map={tex} toneMapped={false} color={near ? "#ffffff" : "#e2dcd5"} />
      </mesh>
      {/* amber strip above */}
      <mesh position={[0, FRAME_H / 2 + 0.22, 0.01]}>
        <planeGeometry args={[FRAME_W, 0.03]} />
        <meshBasicMaterial color={palette.amber} toneMapped={false} />
      </mesh>
      <mesh material={strip} position={[0, FRAME_H / 2 + 0.05, 0.02]} scale={[FRAME_W * 1.3, 0.9, 1]}>
        <planeGeometry />
      </mesh>
      <Text
        font={fonts.sans}
        position={[-FRAME_W / 2, -FRAME_H / 2 - 0.14, 0]}
        anchorX="left"
        anchorY="top"
        fontSize={0.1}
        maxWidth={FRAME_W}
        color={palette.text}
      >
        {f.shot.projectTitle}
      </Text>
      <Text
        font={fonts.sans}
        position={[-FRAME_W / 2, -FRAME_H / 2 - 0.3, 0]}
        anchorX="left"
        anchorY="top"
        fontSize={0.075}
        maxWidth={FRAME_W}
        color={palette.textMuted}
      >
        {f.shot.caption}
      </Text>
    </group>
  );
}

export function Room({ e, onExit }: { e: Exhibit; onExit: () => void }) {
  const layout = useMemo(() => roomLayout(e), [e]);
  const { depth } = layout;
  const doorGlow = useMemo(() => makeGlowMaterial(palette.amber, 0.5), []);
  const wallMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#221d19", roughness: 0.95, side: THREE.BackSide }),
    [],
  );

  const bounds = (x: number, z: number) => clampRect(x, z, -ROOM_W / 2 + 0.5, ROOM_W / 2 - 0.5, -depth + 0.6, DOOR_Z - 0.3);
  const camBounds = (x: number, z: number) => clampRect(x, z, -ROOM_W / 2 + 0.4, ROOM_W / 2 - 0.4, -depth + 0.4, DOOR_Z - 0.15);

  const onStep = (x: number, z: number) => {
    const s = world.get();
    if (s.fading) return;
    if (z > DOOR_Z - 0.45 && Math.abs(x) < 1) {
      onExit();
      return;
    }
    // The frame you're closest to among the ones you're facing.
    let near: string | null = null;
    let best = 4.2;
    const fx = Math.sin(live.yaw);
    const fz = -Math.cos(live.yaw);
    for (const f of layout.frames) {
      const dx = f.pos[0] - x;
      const dz = f.pos[2] - z;
      const d = Math.hypot(dx, dz);
      const facing = (dx * fx + dz * fz) / (d || 1); // 1 = straight ahead
      if (facing < 0.35) continue;
      const score = d * (1.6 - facing * 0.6);
      if (score < best) {
        best = score;
        near = `shot:${f.index}`;
      }
    }
    if (near !== s.near) world.set({ near, cardOpen: true });
  };

  const clickFloor = (ev: ThreeEvent<MouseEvent>) => {
    if (ev.delta > 6) return;
    ev.stopPropagation();
    live.moveTo = { x: ev.point.x, z: ev.point.z };
  };

  return (
    <>
      <color attach="background" args={["#0b0908"]} />
      <fog attach="fog" args={["#0b0908", 8, depth + 12]} />
      <hemisphereLight args={["#c9bba9", "#0c0a09", 1.6]} />
      <ambientLight intensity={0.25} />

      {/* room shell */}
      <mesh position={[0, 2.5, (SHELL_BACK - depth) / 2]} material={wallMat}>
        <boxGeometry args={[ROOM_W, 5, depth + SHELL_BACK]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, (SHELL_BACK - depth) / 2]} onClick={clickFloor}>
        <planeGeometry args={[ROOM_W, depth + SHELL_BACK]} />
        <meshStandardMaterial color="#141110" roughness={1} />
      </mesh>
      {/* amber runner down the middle */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, -depth / 2 + 1]}>
        <planeGeometry args={[0.03, depth - 1]} />
        <meshBasicMaterial color={palette.amberDim} toneMapped={false} />
      </mesh>

      {/* back wall title */}
      <Text
        font={fonts.sansBold}
        position={[0, 3.6, -depth - 0.2]}
        fontSize={0.42}
        anchorX="center"
        color={palette.line}
        maxWidth={ROOM_W - 1}
        textAlign="center"
      >
        {e.game}
      </Text>

      {/* the way out, behind you when you arrive */}
      <group position={[0, 0, DOOR_Z - 0.02]}>
        <mesh position={[0, 1.3, 0]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[1.6, 2.6]} />
          <meshBasicMaterial color="#ffcf8a" toneMapped={false} />
        </mesh>
        <mesh material={doorGlow} position={[0, 1.3, -0.05]} rotation={[0, Math.PI, 0]} scale={[4.5, 4.5, 1]}>
          <planeGeometry />
        </mesh>
        <Text font={fonts.sans} position={[0, 2.95, -0.02]} rotation={[0, Math.PI, 0]} fontSize={0.14} color={palette.textMuted} anchorX="center">
          Back to the hall
        </Text>
      </group>

      <Suspense fallback={null}>
        {layout.frames.map((f) => (
          <Frame key={f.index} f={f} exhibitId={e.id} />
        ))}
      </Suspense>

      <Player bounds={bounds} onStep={onStep} camBounds={camBounds} firstPerson />
    </>
  );
}
