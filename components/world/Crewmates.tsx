"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { Billboard, Text } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { exhibits, standPoint, workbench } from "@/lib/world/layout";
import { fonts, palette } from "./materials";

const names = ["Mira", "Joost", "Ana", "Kenji"];

// The Co-op switch: a few scripted visitors who wander between the exhibits.
export function Crewmates() {
  const spots = useMemo<[number, number][]>(
    () => [...exhibits.map((e) => standPoint(e, 5.2)), [workbench[0] + 2.5, workbench[1] + 1.8], [-11, 4]],
    [],
  );
  const refs = useRef<(THREE.Group | null)[]>([]);
  const agents = useRef(
    names.map((_, i) => {
      const s = spots[(i * 2) % spots.length];
      return { x: s[0] + i * 0.7, z: s[1], target: (i * 2 + 1) % spots.length, wait: i * 1.3, heading: 0 };
    }),
  );

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    agents.current.forEach((a, i) => {
      const g = refs.current[i];
      if (!g) return;
      if (a.wait > 0) {
        a.wait -= dt;
      } else {
        const [tx, tz] = spots[a.target];
        const ox = tx + ((i % 2) - 0.5) * 1.4;
        const dx = ox - a.x;
        const dz = tz - a.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.1) {
          a.wait = 4 + ((i * 7.3) % 5);
          a.target = (a.target + 1 + (i % 3)) % spots.length;
        } else {
          const step = Math.min(d, 2.4 * dt);
          a.x += (dx / d) * step;
          a.z += (dz / d) * step;
          a.heading = Math.atan2(dx, dz);
        }
      }
      g.position.set(a.x, 0, a.z);
      (g.children[0] as THREE.Object3D).rotation.y = a.heading;
    });
  });

  return (
    <>
      {names.map((name, i) => (
        <group key={name} ref={(el) => void (refs.current[i] = el)}>
          <group>
            <mesh position={[0, 0.78, 0]}>
              <capsuleGeometry args={[0.28, 0.75, 4, 10]} />
              <meshStandardMaterial color="#38332e" roughness={0.85} />
            </mesh>
            <mesh position={[0, 1.33, 0.22]}>
              <boxGeometry args={[0.3, 0.07, 0.12]} />
              <meshBasicMaterial color={palette.amberDim} toneMapped={false} />
            </mesh>
          </group>
          <Billboard position={[0, 1.95, 0]}>
            <Text font={fonts.sans} fontSize={0.16} color={palette.textMuted} anchorX="center">
              {name}
            </Text>
          </Billboard>
        </group>
      ))}
    </>
  );
}
