import type { Mods } from "./store";

// The switchboard on the workbench. Each switch is one of my real mods, applied to the hall.
export const switches: { key: keyof Mods; label: string; hint: string }[] = [
  { key: "wyrdSight", label: "Wyrd Sight", hint: "Outlines everything you can use" },
  { key: "atlas", label: "Avalon Atlas", hint: "Minimap in the corner. F8 to move it" },
  { key: "betterMovement", label: "Better Movement", hint: "Faster walking. Hold Shift to sprint" },
  { key: "coop", label: "Co-op", hint: "Some company in the hall" },
  { key: "vanilla", label: "Vanilla", hint: "No mods at all" },
];
