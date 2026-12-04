import { featured, inProgress, smaller, type Project, type Shot } from "@/lib/content";

// Spatial layout of the hub. Everything shown in the world comes from lib/content.ts;
// this file only decides where it stands.

export type ExhibitState = "open" | "cutting" | "sealed";

export type Exhibit = {
  id: string; // also the share hash: /world#<id>
  title: string;
  game: string;
  projects: Project[];
  state: ExhibitState;
  position: [number, number]; // x, z on the floor
  width: number;
  height: number;
  sign: string; // the one number on the plinth
  seed: number; // shape of the cut
};

const byId = (id: string) => {
  const p = [...featured, ...inProgress].find((x) => x.id === id);
  if (!p) throw new Error(`world layout: unknown project ${id}`);
  return p;
};

// "16.8k unique downloads · 338 endorsements" -> 16800
export function uniqueDownloads(p: Project): number {
  const m = p.numbers?.match(/([\d.]+)(k?)\s+unique downloads/);
  if (!m) return 0;
  return Math.round(parseFloat(m[1]) * (m[2] ? 1000 : 1));
}

export function formatCount(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(n);
}

function downloadsSign(projects: Project[]): string {
  const total = projects.reduce((s, p) => s + uniqueDownloads(p), 0);
  return total > 0 ? `${formatCount(total)} downloads` : "";
}

// Place on an arc around the workbench (origin). Angle 0 = straight north (-z).
function arc(radius: number, degrees: number): [number, number] {
  const a = (degrees * Math.PI) / 180;
  return [Math.sin(a) * radius, -Math.cos(a) * radius];
}

const foaIds = [
  "avalon-mod-manager",
  "better-movement",
  "wyrd-sight",
  "better-ui",
  "avalon-atlas",
  "better-mounts",
];
const foa = foaIds.map(byId);

export const exhibits: Exhibit[] = [
  {
    id: "tainted-grail",
    title: "Tainted Grail mods",
    game: "Tainted Grail: Fall of Avalon",
    projects: [...foa, byId("avalon-coop")],
    state: "open",
    position: arc(13, 0),
    width: 9,
    height: 9,
    sign: downloadsSign(foa),
    seed: 3,
  },
  {
    id: "nestmates",
    title: "Nestmates",
    game: "IRON NEST: Heavy Turret Simulator",
    projects: [byId("nestmates")],
    state: "open",
    position: arc(12, -42),
    width: 6,
    height: 8,
    sign: downloadsSign([byId("nestmates")]),
    seed: 7,
  },
  {
    id: "nms-rs",
    title: "NMS.rs",
    game: "No Man's Sky",
    projects: [byId("nms-rs")],
    state: "open",
    position: arc(12, 40),
    width: 6,
    height: 8,
    sign: downloadsSign([byId("nms-rs")]),
    seed: 11,
  },
  {
    id: "hytale",
    title: "Hytale mods",
    game: "Hytale",
    projects: [byId("hytale-mounts"), byId("hytale-nemesis")],
    state: "sealed",
    position: arc(14, 70),
    width: 5,
    height: 8,
    sign: "work in progress",
    seed: 5,
  },
  {
    id: "restored-land",
    title: "Restored Land Co-op",
    game: "Dying Light: The Beast",
    projects: [byId("restored-land-coop")],
    state: "open",
    position: arc(24, -20),
    width: 6,
    height: 9,
    sign: downloadsSign([byId("restored-land-coop")]),
    seed: 13,
  },
  {
    id: "icarus",
    title: "Icarus Workshop",
    game: "Icarus",
    projects: [byId("icarus-workshop"), byId("take-home")],
    state: "open",
    position: arc(24, 20),
    width: 6,
    height: 9,
    sign: "mod manager + mod",
    seed: 17,
  },
];

export const exhibitById = (id: string) => exhibits.find((e) => e.id === id);

// Smaller projects sit on a shelf along the west side.
export const shelf = {
  start: [-15, -3] as [number, number],
  end: [-15, 9] as [number, number],
  items: smaller,
};

export const spawn: [number, number] = [0, 13];
export const workbench: [number, number] = [0, 3];

// Rotation (around y) that makes an object at p face the workbench.
export function facingCenter(p: [number, number]): number {
  return Math.atan2(-p[0], -p[1]);
}

// A point in front of an exhibit where the visitor stands to read it.
export function standPoint(e: Exhibit, distance = 4.2): [number, number] {
  const r = facingCenter(e.position);
  return [e.position[0] + Math.sin(r) * distance, e.position[1] + Math.cos(r) * distance];
}

// Guided tour. Each stop is also a share link.
export type TourStop = {
  id: string;
  label: string;
  at: [number, number];
  look: [number, number];
  line: string;
};

const exhibitStop = (id: string, line: string): TourStop => {
  const e = exhibitById(id)!;
  return { id, label: e.title, at: standPoint(e, 6.5), look: e.position, line };
};

export const tour: TourStop[] = [
  {
    id: "workbench",
    label: "The workbench",
    at: [0, 6.3],
    look: workbench,
    line: "This is my desk. The switches are my own mods, applied to this room. Try them.",
  },
  exhibitStop(
    "tainted-grail",
    "Most of my mods are for Tainted Grail. They all use the mod manager, which hangs first inside.",
  ),
  exhibitStop("nestmates", "Nestmates adds online co-op to a game built for one player. Up to five people crew the same turret."),
  exhibitStop("nms-rs", "A mod loader and a pack of mods for No Man's Sky, written in Rust."),
  exhibitStop("hytale", "This is what I'm working on now. It isn't open yet."),
  {
    id: "shelf",
    label: "Smaller projects",
    at: [-12, 3],
    look: [-15, 3],
    line: "Smaller things, like a VR mod I made for my dad and a server for a game whose official servers shut down.",
  },
  exhibitStop("restored-land", "Co-op for up to four players in the Restored Land mode of Dying Light: The Beast."),
  exhibitStop("icarus", "A mod manager for Icarus, and a mod that lets you take your stuff home."),
  {
    id: "contact",
    label: "Get in touch",
    at: [0, 6.3],
    look: workbench,
    line: "That's everything. I'm looking for a junior developer job. My contact details are on the desk.",
  },
];

export type FramedShot = Shot & { projectId: string; projectTitle: string };

export function shotsOf(e: Exhibit): FramedShot[] {
  return e.projects.flatMap((p) =>
    (p.shots ?? []).map((s) => ({ ...s, projectId: p.id, projectTitle: p.title })),
  );
}
