"use client";

import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { SparkRenderer, SplatMesh } from "@sparkjsdev/spark";
import { Text } from "@react-three/drei";
import { clampCircle } from "@/lib/world/collision";
import { captureUrl, type Capture } from "@/lib/world/captures";
import type { Exhibit } from "@/lib/world/layout";
import { world } from "@/lib/world/store";
import { fonts, makeGlowMaterial, palette } from "./materials";
import { Player } from "./Player";

// Inside an exhibit that has a 3D capture: a Gaussian splat (Spark) or a 360° panorama
// made from my own gameplay. This file is loaded on its own, only when someone steps
// into a capture, so the hall never downloads Spark.

function Splat({ capture }: { capture: Extract<Capture, { kind: "splat" }> }) {
  const gl = useThree((s) => s.gl);
  // Created in an effect (not useMemo) so React's dev double-mount can't hand us
  // objects that its first cleanup already disposed.
  const [objects, setObjects] = useState<{ spark: SparkRenderer; mesh: SplatMesh } | null>(null);

  useEffect(() => {
    const spark = new SparkRenderer({ renderer: gl, maxStdDev: Math.sqrt(5) });
    const mesh = new SplatMesh({ url: captureUrl(capture.file) });
    if (capture.position) mesh.position.set(...capture.position);
    if (capture.rotation) mesh.rotation.set(...capture.rotation);
    if (capture.scale) mesh.scale.setScalar(capture.scale);
    let alive = true;
    world.set({ captureLoading: true });
    mesh.initialized
      .then(() => alive && world.set({ captureLoading: false }))
      .catch((err) => {
        console.error("capture failed to load", err);
        if (alive) world.set({ captureLoading: false });
      });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- these are external objects owned by this effect
    setObjects({ spark, mesh });
    return () => {
      alive = false;
      setObjects(null);
      mesh.dispose();
      spark.dispose?.();
      world.set({ captureLoading: false });
    };
  }, [gl, capture]);

  if (!objects) return null;
  return (
    <>
      <primitive object={objects.spark} />
      <primitive object={objects.mesh} />
    </>
  );
}

function Pano({ capture }: { capture: Extract<Capture, { kind: "pano" }> }) {
  const material = useMemo(() => {
    const mat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, toneMapped: false });
    new THREE.TextureLoader().load(captureUrl(capture.file), (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      mat.map = t;
      mat.needsUpdate = true;
      world.set({ captureLoading: false });
    });
    return mat;
  }, [capture]);
  useEffect(() => {
    if (!material.map) world.set({ captureLoading: true });
    return () => material.map?.dispose();
  }, [material]);
  return (
    <mesh material={material} rotation={[0, capture.yaw ?? 0, 0]} scale={[-1, 1, 1]}>
      <sphereGeometry args={[40, 48, 32]} />
    </mesh>
  );
}

export default function CaptureRoom({ e, capture, onExit }: { e: Exhibit; capture: Capture; onExit: () => void }) {
  const radius = capture.kind === "splat" ? (capture.walkRadius ?? 6) : 0.4;
  const door = useMemo(() => makeGlowMaterial(palette.amber, 0.5), []);

  // Show the exhibit's info card while inside.
  useEffect(() => {
    world.set({ near: e.id, cardOpen: false });
  }, [e.id]);

  const bounds = (x: number, z: number) => clampCircle(x, z, radius);
  const onStep = (x: number, z: number) => {
    if (world.get().fading) return;
    if (capture.kind === "splat" && z > radius - 0.35 && Math.abs(x) < 0.9) onExit();
  };

  return (
    <>
      <color attach="background" args={["#0b0908"]} />
      <hemisphereLight args={["#c9bba9", "#0c0a09", 1]} />
      {capture.kind === "splat" ? <Splat capture={capture} /> : <Pano capture={capture} />}

      {capture.kind === "splat" ? (
        // The way back: an amber cut standing behind where you arrive.
        <group position={[0, 0, radius + 0.2]} rotation={[0, Math.PI, 0]}>
          <mesh position={[0, 1.3, 0]}>
            <planeGeometry args={[1.5, 2.6]} />
            <meshBasicMaterial color="#ffcf8a" toneMapped={false} />
          </mesh>
          <mesh material={door} position={[0, 1.3, 0.05]} scale={[4.5, 4.5, 1]}>
            <planeGeometry />
          </mesh>
          <Text font={fonts.sans} position={[0, 2.9, 0.02]} fontSize={0.14} color={palette.textMuted} anchorX="center">
            Back to the hall
          </Text>
        </group>
      ) : null}

      <Player bounds={bounds} onStep={onStep} firstPerson />
    </>
  );
}
