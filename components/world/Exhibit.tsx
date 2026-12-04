"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { Edges, Text } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { facingCenter, standPoint, type Exhibit as ExhibitT } from "@/lib/world/layout";
import { live, useWorld } from "@/lib/world/store";
import { WyrdOutline } from "./WyrdOutline";
import { assetPath } from "@/lib/paths";
import { cutShape, fonts, makeCutMaterial, makeGlowMaterial, palette } from "./materials";

const DEPTH = 1.2;

export function cutSize(e: ExhibitT): [number, number] {
  if (e.state === "sealed") return [0.32, 2.9];
  return e.width >= 8 ? [3.0, 2.9] : [1.5, 2.65];
}

// One game: a tall sealed slab with an amber cut at the bottom you can walk into.
export function Exhibit({ e }: { e: ExhibitT }) {
  const rot = facingCenter(e.position);
  const [cw, ch] = cutSize(e);
  const color = e.state === "open" ? palette.amber : palette.amberDim;

  const { inner, rim, glow, halo } = useMemo(() => {
    const innerGeo = new THREE.ShapeGeometry(cutShape(e.seed, cw, ch));
    const rimGeo = new THREE.ShapeGeometry(cutShape(e.seed, cw, ch, 0.07));
    return {
      inner: { geo: innerGeo, mat: makeCutMaterial(color, e.state === "open" ? 1.35 : 0.8, [cw, ch], e.state === "open" ? assetPath(`/world/peek/${e.id}.jpg`) : undefined) },
      rim: { geo: rimGeo, mat: new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.4), toneMapped: false }) },
      glow: makeGlowMaterial(color, e.state === "open" ? 0.55 : 0.18),
      halo: makeGlowMaterial(color, e.state === "open" ? 0.28 : 0.1, e.state === "open"),
    };
  }, [e.seed, e.id, cw, ch, color, e.state]);

  const walkTo = (ev: ThreeEvent<MouseEvent>) => {
    if (ev.delta > 6) return;
    ev.stopPropagation();
    const [x, z] = standPoint(e);
    live.moveTo = { x, z, look: e.position };
  };

  const enter = (ev: ThreeEvent<MouseEvent>) => {
    if (ev.delta > 6) return;
    ev.stopPropagation();
    if (e.state === "sealed") return walkTo(ev);
    // Walk straight into the cut; the scene notices and steps inside.
    const [x, z] = standPoint(e, DEPTH / 2 + 0.1);
    live.moveTo = { x, z, look: e.position };
  };

  const wyrd = useWorld((s) => s.mods.wyrdSight);
  const front = DEPTH / 2 + 0.005;

  return (
    <group position={[e.position[0], 0, e.position[1]]} rotation={[0, rot, 0]}>
      {/* The slab */}
      <mesh position={[0, e.height / 2, 0]} onClick={walkTo} castShadow={false}>
        <boxGeometry args={[e.width, e.height, DEPTH]} />
        <meshStandardMaterial color={palette.slab} roughness={0.95} metalness={0} flatShading />
        <Edges color={palette.line} threshold={20} />
        {wyrd ? <WyrdOutline /> : null}
      </mesh>

      {/* The cut: rim, then the light inside it */}
      <mesh geometry={rim.geo} material={rim.mat} position={[0, 0, front]} />
      <mesh geometry={inner.geo} material={inner.mat} position={[0, 0, front + 0.004]} onClick={enter} />

      {/* Fake light: a halo around the cut and a pool on the floor */}
      <mesh material={halo} position={[0, ch * 0.55, front + 0.02]} scale={[cw * 3.4, ch * 2.2, 1]}>
        <planeGeometry />
      </mesh>
      <mesh material={glow} position={[0, 0.012, front + 1.6]} rotation={[-Math.PI / 2, 0, 0]} scale={[cw * 3 + 2, 4.2, 1]}>
        <planeGeometry />
      </mesh>

      {/* Game name stencilled high on the slab, large and low-contrast */}
      <Text
        font={fonts.sansBold}
        position={[-e.width / 2 + 0.45, e.height - 0.5, front]}
        anchorX="left"
        anchorY="top"
        fontSize={e.width >= 8 ? 0.62 : 0.46}
        maxWidth={e.width - 0.9}
        lineHeight={1.05}
        color={palette.line}
        letterSpacing={-0.01}
      >
        {e.game}
      </Text>

      {/* Plinth sign beside the cut: title and one number */}
      <group position={[cw / 2 + 0.95, 0, front + 0.7]}>
        <mesh position={[0, 0.5, 0]} onClick={walkTo}>
          <boxGeometry args={[1.2, 1, 0.35]} />
          <meshStandardMaterial color={palette.edge} roughness={0.9} flatShading />
        </mesh>
        <Text
          font={fonts.sans}
          position={[-0.52, 0.88, 0.18]}
          anchorX="left"
          anchorY="top"
          fontSize={0.13}
          maxWidth={1.04}
          color={palette.text}
        >
          {e.title}
        </Text>
        {e.sign ? (
          <Text
            font={fonts.mono}
            position={[-0.52, 0.18, 0.18]}
            anchorX="left"
            anchorY="bottom"
            fontSize={0.1}
            maxWidth={1.04}
            color={e.state === "open" ? palette.amber : palette.amberDim}
          >
            {e.sign}
          </Text>
        ) : null}
      </group>
    </group>
  );
}
