"use client";

import { Outlines } from "@react-three/drei";
import { palette } from "./materials";

// The Wyrd Sight switch: anything you can use gets an amber outline, like loot in the mod.
export function WyrdOutline({ thickness = 0.1 }: { thickness?: number }) {
  return <Outlines thickness={thickness} color={palette.amber} toneMapped={false} />;
}
