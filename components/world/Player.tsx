"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { live, world } from "@/lib/world/store";
import { getGlowTexture, palette } from "./materials";
import { findPath, type NavGrid } from "@/lib/world/nav";

const keys = new Set<string>();

function dampAngle(a: number, b: number, lambda: number, dt: number) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * (1 - Math.exp(-lambda * dt));
}

export type PlayerProps = {
  bounds: (x: number, z: number) => [number, number];
  onStep?: (x: number, z: number, dt: number) => void;
  camDistance?: number;
  camHeight?: number;
  nav?: NavGrid;
  // Rooms are galleries: look through the visitor's eyes instead of over their shoulder.
  firstPerson?: boolean;
  // Keep the camera inside a room.
  camBounds?: (x: number, z: number) => [number, number];
};

// The visitor: a small figure with a third-person camera.
// Moves by WASD/arrows, the on-screen stick, or by clicking the floor (live.moveTo).
// Drag anywhere to turn the camera; Q/E turn it too.
export function Player({ bounds, onStep, camDistance = 7.4, camHeight = 3.6, nav, camBounds, firstPerson = false }: PlayerProps) {
  const path = useRef<[number, number][]>([]);
  const pathFor = useRef<typeof live.moveTo>(null);
  const body = useRef<THREE.Group>(null);
  const { gl } = useThree();
  const vel = useRef(new THREE.Vector2());
  const facing = useRef(live.yaw);
  const targetYaw = useRef<number | null>(null);
  const camPos = useRef(new THREE.Vector3());
  const lookAt = useRef(new THREE.Vector3());
  const first = useRef(true);
  const bob = useRef(0);

  // Keyboard.
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      const k = e.key.toLowerCase();
      if (["w", "a", "s", "d", "q", "e", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift"].includes(k)) {
        keys.add(k);
        if (k.startsWith("arrow")) e.preventDefault();
        if (k !== "shift" && k !== "q" && k !== "e") {
          live.moveTo = null;
          if (world.get().tourIndex !== null) world.set({ tourIndex: null });
        }
      }
    };
    const up = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    const blur = () => keys.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, []);

  // Drag to turn the camera (mouse or one finger).
  useEffect(() => {
    const el = gl.domElement;
    let dragging = false;
    let lastX = 0;
    let id = -1;
    const down = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      id = e.pointerId;
    };
    const move = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== id) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      live.yaw += dx * (e.pointerType === "touch" ? 0.007 : 0.0045);
      if (Math.abs(dx) > 0) targetYaw.current = null;
    };
    const up = () => {
      dragging = false;
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [gl]);

  const shadow = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: getGlowTexture(),
        color: "#000000",
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
      }),
    [],
  );

  useFrame((state, rawDt) => {
    const { camera, size } = state;
    const dt = Math.min(rawDt, 1 / 20);
    const mods = world.get().mods;
    const better = mods.betterMovement;
    const sprinting = better && (keys.has("shift") || live.sprint);
    const maxSpeed = better ? (sprinting ? 8.5 : 5.2) : 3.6;
    const accel = better ? 14 : 6; // stiff by default; Better Movement makes it snappy

    // Camera turning from keys.
    if (keys.has("q")) live.yaw -= 1.8 * dt;
    if (keys.has("e")) live.yaw += 1.8 * dt;

    // Input direction in camera space.
    let ix = 0;
    let iy = 0;
    if (keys.has("w") || keys.has("arrowup")) iy += 1;
    if (keys.has("s") || keys.has("arrowdown")) iy -= 1;
    if (keys.has("d")) ix += 1;
    if (keys.has("a")) ix -= 1;
    if (keys.has("arrowright")) live.yaw += 1.8 * dt;
    if (keys.has("arrowleft")) live.yaw -= 1.8 * dt;
    ix += live.joystick.x;
    iy += live.joystick.y;

    const fx = Math.sin(live.yaw);
    const fz = -Math.cos(live.yaw);
    const rx = Math.cos(live.yaw);
    const rz = Math.sin(live.yaw);

    let wantX = 0;
    let wantZ = 0;
    const inputLen = Math.hypot(ix, iy);
    if (inputLen > 0.05) {
      const n = Math.min(1, inputLen) / inputLen;
      wantX = (fx * iy + rx * ix) * n * maxSpeed;
      wantZ = (fz * iy + rz * ix) * n * maxSpeed;
      live.moveTo = null;
    } else if (live.moveTo) {
      const dx = live.moveTo.x - live.x;
      const dz = live.moveTo.z - live.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.08) {
        if (live.moveTo.look) {
          const [lx, lz] = live.moveTo.look;
          targetYaw.current = Math.atan2(lx - live.x, -(lz - live.z));
        }
        live.moveTo = null;
      } else {
        // Slow down near the target instead of overshooting.
        // Auto-walking (clicks, the tour) is a bit quicker than walking by hand.
        const speed = Math.min(Math.max(maxSpeed, 5.5), d * 2.4);
        let ux = dx / d;
        let uz = dz / d;
        // Follow the path's next corner if there is one.
        if (nav) {
          if (pathFor.current !== live.moveTo) {
            pathFor.current = live.moveTo;
            path.current = findPath(nav, live.x, live.z, live.moveTo.x, live.moveTo.z);
          }
          while (path.current.length > 1 && Math.hypot(path.current[0][0] - live.x, path.current[0][1] - live.z) < 0.45) {
            path.current.shift();
          }
          if (path.current.length > 1) {
            const [wx, wz] = path.current[0];
            const wd = Math.hypot(wx - live.x, wz - live.z) || 1;
            ux = (wx - live.x) / wd;
            uz = (wz - live.z) / wd;
          }
        }
        wantX = ux * speed;
        wantZ = uz * speed;
        // While walking somewhere on its own, turn the camera with the walk so it stays behind.
        const walkYaw = Math.atan2(ux, -uz);
        if (d > 1.5) targetYaw.current = walkYaw;
        else if (live.moveTo.look) {
          const [lx, lz] = live.moveTo.look;
          targetYaw.current = Math.atan2(lx - live.x, -(lz - live.z));
        }
      }
    }

    const k = 1 - Math.exp(-accel * dt);
    vel.current.x += (wantX - vel.current.x) * k;
    vel.current.y += (wantZ - vel.current.y) * k;

    let nx = live.x + vel.current.x * dt;
    let nz = live.z + vel.current.y * dt;
    [nx, nz] = bounds(nx, nz);
    // If a wall stopped us, drop that part of the velocity.
    if (dt > 0) {
      vel.current.x = (nx - live.x) / dt * 0.98 + vel.current.x * 0.02;
      vel.current.y = (nz - live.z) / dt * 0.98 + vel.current.y * 0.02;
    }
    live.x = nx;
    live.z = nz;

    if (targetYaw.current !== null) {
      live.yaw = dampAngle(live.yaw, targetYaw.current, 3, dt);
      let d = targetYaw.current - live.yaw;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      if (Math.abs(d) < 0.002 && !live.moveTo) targetYaw.current = null;
    }

    const speed = Math.hypot(vel.current.x, vel.current.y);
    if (speed > 0.2) facing.current = dampAngle(facing.current, Math.atan2(vel.current.x, vel.current.y), 10, dt);

    if (body.current) {
      body.current.position.set(live.x, 0, live.z);
      body.current.rotation.y = facing.current;
      bob.current += dt * speed * 2.2;
      const lean = Math.min(speed / 9, 0.12);
      body.current.children[0].rotation.x = lean;
      body.current.children[0].position.y = Math.abs(Math.sin(bob.current)) * 0.04;
    }

    // Camera: behind and above, smoothed. No roll, no FOV changes.
    // Tall phone screens get a wider lens and a camera further back, so the slabs fit.
    const portrait = size.width / size.height < 0.8;
    const persp = camera as THREE.PerspectiveCamera;
    const fov = portrait ? (firstPerson ? 75 : 68) : firstPerson ? 62 : 55;
    if (persp.fov !== fov) {
      persp.fov = fov;
      persp.updateProjectionMatrix();
    }
    const dist = firstPerson ? 0.05 : camDistance * (portrait ? 1.3 : 1);
    const height = firstPerson ? 1.62 : camHeight + (portrait ? 1 : 0);
    let cx = live.x - fx * dist;
    let cz = live.z - fz * dist;
    if (camBounds) [cx, cz] = camBounds(cx, cz);
    const target = new THREE.Vector3(cx, height, cz);
    const look = firstPerson
      ? new THREE.Vector3(live.x + fx * 4, 1.5, live.z + fz * 4)
      : // On tall screens the info sheet covers the bottom, so aim lower to lift the scene.
        new THREE.Vector3(live.x + fx * 4, portrait ? 0.7 : 1.9, live.z + fz * 4);
    if (first.current) {
      camPos.current.copy(target);
      lookAt.current.copy(look);
      first.current = false;
    }
    const ck = 1 - Math.exp(-6 * dt);
    camPos.current.lerp(target, ck);
    lookAt.current.lerp(look, ck);
    camera.position.copy(camPos.current);
    camera.lookAt(lookAt.current);

    onStep?.(live.x, live.z, dt);
  });

  return (
    <group ref={body} visible={!firstPerson}>
      <group>
        {/* body */}
        <mesh position={[0, 0.78, 0]}>
          <capsuleGeometry args={[0.28, 0.75, 4, 12]} />
          <meshStandardMaterial color="#6b6259" roughness={0.65} />
        </mesh>
        {/* visor: the one amber detail, shows which way it faces */}
        <mesh position={[0, 1.33, 0.22]}>
          <boxGeometry args={[0.3, 0.07, 0.12]} />
          <meshBasicMaterial color={palette.amber} toneMapped={false} />
        </mesh>
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} material={shadow}>
        <planeGeometry args={[1.5, 1.5]} />
      </mesh>
    </group>
  );
}

export function teleport(x: number, z: number, yaw?: number) {
  live.x = x;
  live.z = z;
  if (yaw !== undefined) live.yaw = yaw;
  live.moveTo = null;
}
