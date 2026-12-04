# Design

One readable page, top to bottom. Dark, mostly neutral, one amber accent.

## Page order

1. Hero: avatar, short intro, contact buttons, three headline numbers
2. Things I've made: project cards in two columns, screenshot on top
3. What I'm working on now
4. Smaller projects: one line each
5. Experience
6. What I work with
7. Get in touch

All copy lives in `lib/content.ts`. Write it the way you'd say it to someone: first person, plain words, no buzzwords. Download numbers are Nexus "unique DLs" and get rechecked whenever `statsDate` changes.

## Color

| Token | Value | Use |
| --- | --- | --- |
| `--background` | `oklch(0.165 0.006 60)` | Page |
| `--card` | `oklch(0.2 0.008 60)` | Project cards |
| `--muted` | `oklch(0.255 0.008 60)` | Tags, hovers |
| `--foreground` | `oklch(0.96 0.008 80)` | Body |
| `--muted-foreground` | `oklch(0.74 0.012 70)` | Secondary text |
| `--border` | `oklch(0.9 0.01 70 / 11%)` | Dividers and card edges |
| `--primary` | `oklch(0.82 0.13 75)` | Links, numbers, the email button |

## Type

Geist for everything. Body text is 16px with relaxed line height; text blocks stay under ~70 characters wide (`max-w-2xl`).

## Polish rules

Checked against [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky (CC BY 4.0) and the ui-ux-pro-max accessibility checklist:

- The hero names me; no greeting headline, no badge above it, one primary and one secondary button.
- Download figures and stats use Geist Mono with tabular numbers. That's the one signature detail.
- No hover zoom, glows or looping animation. Hovers change colour or opacity only.
- Every link and button shows a focus outline, and `scroll-padding-top` keeps focused items out from under the sticky header.
- Tap targets are at least 44px tall.

## Screenshots

Card covers come from `public/foa/` (16:10, cropped). Clicking a cover opens all of that project's shots in a lightbox (Esc, arrow keys, swipe). Projects without screenshots show their logo or name on a plain panel.

## Icons

Lucide only.

## The 3D hall (`/world`)

The plain page above stays the main site. `/world` is the walk-through version and follows its own rules, because a dark 3D room needs light to read at all.

- **Idea:** you stand behind the games. Each game is a tall dark slab with an uneven cut at the bottom; through the cut you see a glimpse of the game (a screenshot set a few metres back, so it shifts as you move). Walk into a cut to step inside.
- **Colour:** the same tokens as the page. Amber means one thing: something I made, that you can use. No second accent.
- **Glow and motion:** amber may glow and the light inside the cuts may flicker slowly. Dust drifting out of the cuts is the only other loop. Bloom and vignette run on desktop only.
- **Camera:** no head bob, no roll, no FOV changes while moving. The tour walks you between stops; any key or tap hands control back.
- **Info:** signs in the world show a title and one number. Everything else (descriptions, links) is HTML in a side panel or bottom sheet with real links, focus outlines and 44px targets.
- **Fallback:** no WebGL2 or `prefers-reduced-motion` gets a message and a link to the plain page (with "Open it anyway" for reduced motion). Every screen has a "Plain version" link.
- **Assets:** nothing ripped from games. Only my screenshots and my own mod UI. Smaller copies for the 3D view come from `scripts/world-assets.py`.
