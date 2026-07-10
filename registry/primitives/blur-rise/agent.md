# blur-rise

**Kind:** primitive · **Provenance:** original

## Purpose
A soft entrance primitive that combines vertical rise with a blur-to-sharp
reveal. Use it on a single focal element that should feel elegant and cinematic.

## Good use cases
- Hero headlines
- Single product name reveals
- Section openers with one focal subject

## Bad use cases
- Lists of many items (use character stagger instead)
- Elements that need a hard, snappy impact (use slam)

## Required slots
- `target` (text): the element to reveal.

## Controls
- `blurStart` (px, default 16): initial blur radius.
- `distance` (px, default 40): vertical travel distance.
- `duration` (s, default 0.8).

## Constraints
- Keep blur < 40px (GPU-friendly under software rendering, PRD §18.4).
- One focal element only.

## Compatible transitions
soft-push, focus-pull

## Expected output
A paused GSAP timeline on `window.__timelines` animating `opacity`, `y`, and
`filter: blur()` from start to end.

## Render requirements
- Paused GSAP timeline registered on `window.__timelines`.
- No `Date.now()`, no unseeded `Math.random()`, no network fonts (PRD §5.4).
