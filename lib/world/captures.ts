// 3D captures of the games, made from my own gameplay. An exhibit with a capture opens
// into it; without one it opens into the screenshot room. Files are large, so they are
// expected to live on R2 in production (set NEXT_PUBLIC_CAPTURE_BASE) and only load
// when someone steps inside.

export type Capture =
  | {
      kind: "splat"; // .spz, .splat, .ply, .sog, .rad (Spark)
      file: string;
      // Where the visitor stands, and how the capture is placed around them.
      position?: [number, number, number];
      rotation?: [number, number, number];
      scale?: number;
      walkRadius?: number;
    }
  | {
      kind: "pano"; // equirectangular 2:1 image
      file: string;
      yaw?: number;
    };

export const captures: Record<string, Capture> = {
  // Filled in as captures get made, e.g.
  // "tainted-grail": { kind: "splat", file: "tainted-grail/castle.spz", walkRadius: 6 },
};

export function captureUrl(file: string): string {
  const base = process.env.NEXT_PUBLIC_CAPTURE_BASE ?? `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/world/captures`;
  return `${base.replace(/\/$/, "")}/${file}`;
}

// Local testing: /world/?testcapture=<exhibit id> loads a procedural test splat
// (scripts/make-test-splat.py) or ?testpano=<id> with an image in captures-dev/.
export function captureFor(exhibitId: string): Capture | undefined {
  if (typeof window !== "undefined") {
    const q = new URLSearchParams(window.location.search);
    if (q.get("testcapture") === exhibitId) {
      const file = q.get("file") ?? "test.splat";
      const flip = q.has("flip"); // many captures are y-down
      return {
        kind: "splat",
        file: `../captures-dev/${file}`,
        walkRadius: 9,
        position: flip ? [0, 1.5, -3] : undefined,
        rotation: flip ? [Math.PI, 0, 0] : undefined,
      };
    }
    if (q.get("testpano") === exhibitId) {
      return { kind: "pano", file: "../captures-dev/test-pano.jpg" };
    }
  }
  return captures[exhibitId];
}
