// Grid pathfinding for click-to-move and the tour, so the visitor walks around the
// desk and slabs instead of pressing into them. The hub is small and static, so the
// grid is built once (~120x120 cells) and A* runs in well under a millisecond.

export type NavGrid = {
  walkable: Uint8Array;
  size: number; // cells per side
  cell: number; // metres per cell
  origin: number; // world coordinate of cell 0 edge
};

export function buildGrid(blocked: (x: number, z: number) => boolean, half = 30, cell = 0.5): NavGrid {
  const size = Math.ceil((half * 2) / cell);
  const walkable = new Uint8Array(size * size);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const x = -half + (i + 0.5) * cell;
      const z = -half + (j + 0.5) * cell;
      walkable[j * size + i] = blocked(x, z) ? 0 : 1;
    }
  }
  return { walkable, size, cell, origin: -half };
}

const toCell = (g: NavGrid, v: number) => Math.max(0, Math.min(g.size - 1, Math.floor((v - g.origin) / g.cell)));
const toWorld = (g: NavGrid, c: number) => g.origin + (c + 0.5) * g.cell;

function nearestWalkable(g: NavGrid, i: number, j: number): [number, number] | null {
  if (g.walkable[j * g.size + i]) return [i, j];
  for (let r = 1; r < 12; r++) {
    for (let dj = -r; dj <= r; dj++) {
      for (let di = -r; di <= r; di++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
        const ni = i + di;
        const nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= g.size || nj >= g.size) continue;
        if (g.walkable[nj * g.size + ni]) return [ni, nj];
      }
    }
  }
  return null;
}

// Is the straight line between two points clear? Samples every half cell.
export function lineClear(g: NavGrid, ax: number, az: number, bx: number, bz: number): boolean {
  const d = Math.hypot(bx - ax, bz - az);
  const steps = Math.max(1, Math.ceil(d / (g.cell * 0.5)));
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const i = toCell(g, ax + (bx - ax) * t);
    const j = toCell(g, az + (bz - az) * t);
    if (!g.walkable[j * g.size + i]) return false;
  }
  return true;
}

// Returns waypoints (excluding the start), ending at the target. Empty if no path.
export function findPath(g: NavGrid, sx: number, sz: number, tx: number, tz: number): [number, number][] {
  if (lineClear(g, sx, sz, tx, tz)) return [[tx, tz]];
  const s = nearestWalkable(g, toCell(g, sx), toCell(g, sz));
  const t = nearestWalkable(g, toCell(g, tx), toCell(g, tz));
  if (!s || !t) return [[tx, tz]];
  const N = g.size;
  const start = s[1] * N + s[0];
  const goal = t[1] * N + t[0];
  const gScore = new Float32Array(N * N).fill(Infinity);
  const came = new Int32Array(N * N).fill(-1);
  const closed = new Uint8Array(N * N);
  // Binary heap of [f, index].
  const heap: number[] = [];
  const fOf = new Float32Array(N * N);
  const push = (idx: number, f: number) => {
    fOf[idx] = f;
    heap.push(idx);
    let k = heap.length - 1;
    while (k > 0) {
      const p = (k - 1) >> 1;
      if (fOf[heap[p]] <= fOf[heap[k]]) break;
      [heap[p], heap[k]] = [heap[k], heap[p]];
      k = p;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let k = 0;
      for (;;) {
        const l = 2 * k + 1;
        const r = l + 1;
        let m = k;
        if (l < heap.length && fOf[heap[l]] < fOf[heap[m]]) m = l;
        if (r < heap.length && fOf[heap[r]] < fOf[heap[m]]) m = r;
        if (m === k) break;
        [heap[m], heap[k]] = [heap[k], heap[m]];
        k = m;
      }
    }
    return top;
  };
  const h = (idx: number) => {
    const dx = Math.abs((idx % N) - t[0]);
    const dy = Math.abs(Math.floor(idx / N) - t[1]);
    return Math.max(dx, dy) + 0.414 * Math.min(dx, dy);
  };
  gScore[start] = 0;
  push(start, h(start));
  let found = false;
  let guard = 0;
  while (heap.length && guard++ < 40000) {
    const cur = pop();
    if (cur === goal) {
      found = true;
      break;
    }
    if (closed[cur]) continue;
    closed[cur] = 1;
    const ci = cur % N;
    const cj = Math.floor(cur / N);
    for (let dj = -1; dj <= 1; dj++) {
      for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = ci + di;
        const nj = cj + dj;
        if (ni < 0 || nj < 0 || ni >= N || nj >= N) continue;
        const n = nj * N + ni;
        if (!g.walkable[n] || closed[n]) continue;
        // No corner cutting.
        if (di && dj && (!g.walkable[cj * N + ni] || !g.walkable[nj * N + ci])) continue;
        const cost = gScore[cur] + (di && dj ? 1.414 : 1);
        if (cost < gScore[n]) {
          gScore[n] = cost;
          came[n] = cur;
          push(n, cost + h(n));
        }
      }
    }
  }
  if (!found) return [[tx, tz]];
  const cells: [number, number][] = [];
  for (let c = goal; c !== -1 && c !== start; c = came[c]) cells.push([toWorld(g, c % N), toWorld(g, Math.floor(c / N))]);
  cells.reverse();
  cells.push([tx, tz]);
  // String-pull: skip waypoints we can see past.
  const out: [number, number][] = [];
  let ax = sx;
  let az = sz;
  let k = 0;
  while (k < cells.length) {
    let far = k;
    for (let m = cells.length - 1; m > k; m--) {
      if (lineClear(g, ax, az, cells[m][0], cells[m][1])) {
        far = m;
        break;
      }
    }
    out.push(cells[far]);
    [ax, az] = cells[far];
    k = far + 1;
  }
  return out;
}
