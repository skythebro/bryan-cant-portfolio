"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { Edges, Text, useTexture } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { profile } from "@/lib/content";
import { workbench } from "@/lib/world/layout";
import { live, world, useWorld, type Mods } from "@/lib/world/store";
import { switches } from "@/lib/world/mods";
import { assetPath } from "@/lib/paths";
import { fonts, makeGlowMaterial, palette } from "./materials";
import { WyrdOutline } from "./WyrdOutline";


function Switch({ index, k, label }: { index: number; k: keyof Mods; label: string }) {
  const on = useWorld((s) => s.mods[k]);
  const lever = useRef<THREE.Mesh>(null);
  const wyrd = useWorld((s) => s.mods.wyrdSight);
  useFrame((_, dt) => {
    if (!lever.current) return;
    const target = on ? -0.5 : 0.5;
    lever.current.rotation.x += (target - lever.current.rotation.x) * (1 - Math.exp(-14 * dt));
  });
  const x = -1.05 + index * 0.52;
  const click = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6) return;
    e.stopPropagation();
    world.toggleMod(k);
  };
  return (
    <group position={[x, 0.86, 0.38]}>
      <mesh onClick={click}>
        <boxGeometry args={[0.36, 0.06, 0.24]} />
        <meshStandardMaterial color={palette.edge} roughness={0.8} />
      </mesh>
      <mesh ref={lever} position={[0, 0.06, 0]} onClick={click}>
        <boxGeometry args={[0.07, 0.16, 0.07]} />
        <meshBasicMaterial color={on ? palette.amber : palette.line} toneMapped={false} />
        {wyrd ? <WyrdOutline thickness={0.03} /> : null}
      </mesh>
      {/* bigger invisible hit area for fingers */}
      <mesh onClick={click} visible={false}>
        <boxGeometry args={[0.48, 0.4, 0.5]} />
      </mesh>
      <Text
        font={fonts.sans}
        position={[0, 0.032, 0.2]}
        rotation={[-Math.PI / 2.6, 0, 0]}
        fontSize={0.055}
        maxWidth={0.48}
        textAlign="center"
        anchorX="center"
        anchorY="top"
        color={on ? palette.amber : palette.textMuted}
      >
        {label}
      </Text>
    </group>
  );
}

// The desk in the middle of the hall: About, Contact and the switchboard of mods.
export function Workbench() {
  const avatar = useTexture(assetPath(profile.photo.src), (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
  });
  const lampGlow = useMemo(() => makeGlowMaterial(palette.amber, 0.45), []);
  const wyrd = useWorld((s) => s.mods.wyrdSight);

  const walk = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6) return;
    e.stopPropagation();
    live.moveTo = { x: workbench[0], z: workbench[1] + 2.6, look: workbench };
  };

  return (
    <group position={[workbench[0], 0, workbench[1]]}>
      {/* table */}
      <mesh position={[0, 0.8, 0]} onClick={walk}>
        <boxGeometry args={[3.2, 0.1, 1.3]} />
        <meshStandardMaterial color={palette.edge} roughness={0.85} flatShading />
        <Edges color={palette.line} />
        {wyrd ? <WyrdOutline /> : null}
      </mesh>
      {[-1.45, 1.45].map((x) =>
        [-0.5, 0.5].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0.38, z]}>
            <boxGeometry args={[0.08, 0.76, 0.08]} />
            <meshStandardMaterial color={palette.slab} />
          </mesh>
        )),
      )}

      {/* framed avatar, leaning back on the desk */}
      <group position={[-0.95, 0.85, -0.35]} rotation={[-0.18, 0.25, 0]}>
        <mesh position={[0, 0.36, 0]}>
          <boxGeometry args={[0.62, 0.72, 0.04]} />
          <meshStandardMaterial color={palette.slab} />
        </mesh>
        <mesh position={[0, 0.36, 0.022]}>
          <planeGeometry args={[0.52, 0.62]} />
          <meshBasicMaterial map={avatar} toneMapped={false} color="#d8d2cb" />
        </mesh>
      </group>

      {/* lamp */}
      <group position={[1.15, 0.85, -0.3]}>
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.6, 6]} />
          <meshStandardMaterial color={palette.line} />
        </mesh>
        <mesh position={[0, 0.62, 0]}>
          <coneGeometry args={[0.16, 0.18, 12, 1, true]} />
          <meshStandardMaterial color={palette.edge} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.56, 0]}>
          <sphereGeometry args={[0.06, 10, 8]} />
          <meshBasicMaterial color="#ffe7c2" toneMapped={false} />
        </mesh>
        <mesh material={lampGlow} position={[-0.4, -0.04, 0.3]} rotation={[-Math.PI / 2, 0, 0]} scale={[2.6, 2, 1]}>
          <planeGeometry />
        </mesh>
      </group>
      <pointLight position={[1.15, 1.35, -0.1]} color={palette.amber} intensity={4} distance={6} decay={2} />

      {/* name card on the desk edge */}
      <Text
        font={fonts.sansBold}
        position={[-1.5, 0.86, 0.66]}
        rotation={[-Math.PI / 2.4, 0, 0]}
        fontSize={0.12}
        anchorX="left"
        anchorY="top"
        color={palette.text}
      >
        {profile.name}
      </Text>

      {switches.map((s, i) => (
        <Switch key={s.key} index={i} k={s.key} label={s.label} />
      ))}
    </group>
  );
}
