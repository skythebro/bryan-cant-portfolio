"use client";

import { Edges, Text } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { shelf } from "@/lib/world/layout";
import { live, useWorld } from "@/lib/world/store";
import { fonts, palette } from "./materials";
import { WyrdOutline } from "./WyrdOutline";

export function shelfItemPosition(i: number): [number, number] {
  const n = shelf.items.length;
  const t = n === 1 ? 0.5 : i / (n - 1);
  return [shelf.start[0], shelf.start[1] + (shelf.end[1] - shelf.start[1]) * t];
}

// Smaller projects: a waist-high ledge with one small block each.
export function Shelf() {
  const wyrd = useWorld((s) => s.mods.wyrdSight);
  const near = useWorld((s) => s.near);
  const length = Math.abs(shelf.end[1] - shelf.start[1]) + 1.6;
  const midZ = (shelf.start[1] + shelf.end[1]) / 2;

  return (
    <group>
      <mesh position={[shelf.start[0], 0.5, midZ]}>
        <boxGeometry args={[0.9, 1, length]} />
        <meshStandardMaterial color={palette.edge} roughness={0.9} flatShading />
        <Edges color={palette.line} />
      </mesh>
      <Text
        font={fonts.sansBold}
        position={[shelf.start[0] + 0.46, 0.92, shelf.start[1] - 0.7]}
        rotation={[0, Math.PI / 2, 0]}
        fontSize={0.12}
        anchorX="left"
        anchorY="top"
        color={palette.textMuted}
      >
        Smaller projects
      </Text>
      {shelf.items.map((item, i) => {
        const [x, z] = shelfItemPosition(i);
        const active = near === `shelf:${i}`;
        const walk = (e: ThreeEvent<MouseEvent>) => {
          if (e.delta > 6) return;
          e.stopPropagation();
          live.moveTo = { x: x + 2.2, z, look: [x, z] };
        };
        return (
          <group key={item.title} position={[x, 1, z]} rotation={[0, Math.PI / 2, 0]}>
            <mesh position={[0, 0.3, 0]} onClick={walk}>
              <boxGeometry args={[0.7, 0.6, 0.5]} />
              <meshStandardMaterial color={palette.slab} roughness={0.9} flatShading />
              <Edges color={palette.line} />
              {wyrd ? <WyrdOutline /> : null}
            </mesh>
            {/* amber slot */}
            <mesh position={[0, 0.3, 0.252]}>
              <planeGeometry args={[0.05, 0.36]} />
              <meshBasicMaterial color={active ? "#ffd99a" : palette.amber} toneMapped={false} />
            </mesh>
            <Text
              font={fonts.sans}
              position={[0, 0.66, 0]}
              fontSize={0.1}
              maxWidth={1.25}
              textAlign="center"
              anchorX="center"
              anchorY="bottom"
              color={active ? palette.text : palette.textMuted}
            >
              {item.title}
            </Text>
          </group>
        );
      })}
    </group>
  );
}
