import { exhibits, facingCenter, shelf, workbench } from "./layout";

// Flat world, so collision is circles against rotated boxes on the floor plane.
// Much lighter than a physics engine and enough for walking around slabs.

export type Box = { x: number; z: number; rot: number; hw: number; hd: number };

export const PLAYER_RADIUS = 0.35;

export function hubObstacles(): Box[] {
  const list: Box[] = exhibits.map((e) => ({
    x: e.position[0],
    z: e.position[1],
    rot: facingCenter(e.position),
    hw: e.width / 2,
    hd: 0.6,
  }));
  // Plinths next to each cut.
  for (const e of exhibits) {
    const rot = facingCenter(e.position);
    const cw = e.state === "sealed" ? 0.32 : e.width >= 8 ? 3 : 1.5;
    const lx = cw / 2 + 0.95;
    const lz = 0.6 + 0.7;
    list.push({
      x: e.position[0] + Math.cos(rot) * lx + Math.sin(rot) * lz,
      z: e.position[1] - Math.sin(rot) * lx + Math.cos(rot) * lz,
      rot,
      hw: 0.6,
      hd: 0.18,
    });
  }
  list.push({ x: workbench[0], z: workbench[1], rot: 0, hw: 1.7, hd: 0.75 });
  const midZ = (shelf.start[1] + shelf.end[1]) / 2;
  list.push({ x: shelf.start[0], z: midZ, rot: 0, hw: 0.45, hd: Math.abs(shelf.end[1] - shelf.start[1]) / 2 + 0.6 });
  return list;
}

// Push the point out of every box. Returns the corrected position.
export function resolve(x: number, z: number, boxes: Box[], r = PLAYER_RADIUS): [number, number] {
  for (let pass = 0; pass < 2; pass++) {
    for (const b of boxes) {
      const c = Math.cos(b.rot);
      const s = Math.sin(b.rot);
      // world -> box local (box rotated by rot around y)
      const dx = x - b.x;
      const dz = z - b.z;
      const lx = dx * c - dz * s;
      const lz = dx * s + dz * c;
      const cx = Math.max(-b.hw, Math.min(b.hw, lx));
      const cz = Math.max(-b.hd, Math.min(b.hd, lz));
      let ox = lx - cx;
      let oz = lz - cz;
      const d2 = ox * ox + oz * oz;
      if (d2 >= r * r) continue;
      let nlx: number, nlz: number;
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2);
        ox /= d;
        oz /= d;
        nlx = cx + ox * r;
        nlz = cz + oz * r;
      } else {
        // Centre inside the box: push out along the shallowest axis.
        const px = b.hw - Math.abs(lx);
        const pz = b.hd - Math.abs(lz);
        if (px < pz) {
          nlx = Math.sign(lx || 1) * (b.hw + r);
          nlz = lz;
        } else {
          nlx = lx;
          nlz = Math.sign(lz || 1) * (b.hd + r);
        }
      }
      // local -> world
      x = b.x + nlx * c + nlz * s;
      z = b.z - nlx * s + nlz * c;
    }
  }
  return [x, z];
}

// Keep the visitor inside a radius (the hub) or a rectangle (a room).
export function clampCircle(x: number, z: number, radius: number): [number, number] {
  const d = Math.hypot(x, z);
  if (d <= radius) return [x, z];
  return [(x / d) * radius, (z / d) * radius];
}

export function clampRect(x: number, z: number, minX: number, maxX: number, minZ: number, maxZ: number): [number, number] {
  return [Math.max(minX, Math.min(maxX, x)), Math.max(minZ, Math.min(maxZ, z))];
}
