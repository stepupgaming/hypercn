# kinetic-headline

**Kind:** component · **Provenance:** parity-pending (Remocn-inspired, MIT)

> STATUS: This is a reimplementation of Remocn's `kinetic-headline`. It is
> **NOT** an `exact-port` until it passes the zero-difference RGBA parity gate
> under the canonical toolchain (PRD §2.2). Until then its provenance class is
> `parity-pending` and must not be relabeled.

## Purpose
A high-energy headline that animates word-by-word with a staggered spring/slide.

## Good use cases
- Opening titles
- Section openers that need punch
- Product or feature names (<= 46 chars)

## Bad use cases
- Body copy (too energetic)
- Anything needing a calm, editorial feel (use blur-rise)

## Required slots
- `headline` (text, <= 46 chars)

## Optional slots
- `eyebrow` (text, <= 24 chars)

## Controls
- `entrance` (enum): rise | slam | blur | mask — default rise
- `intensity` (0..1): motion energy — default 0.65
- `staggerSeconds` (0..0.2): per-word delay — default 0.04

## Constraints
- Max two font families.
- Keep headline in title-safe region.
- Do not combine `slam` entrance with a whip-pan transition.

## Compatible transitions
flash-through-white, soft-push, focus-pull

## Render requirements
- Deterministic word split (whitespace only).
- Paused GSAP timeline on `window.__timelines`.
- No `Date.now()`, no unseeded `Math.random()`, no network fonts.

## Exact-port path
1. Pin the upstream Remocn commit (remocn#<sha>).
2. Capture canonical lossless frames under the canonical toolchain.
3. Port DOM/CSS/animation math; reproduce interpolate/spring exactly via @hfm/remotion-compat.
4. Run `hfm parity test kinetic-headline` — zero differing RGBA bytes required.
5. Only then set provenance.class = "exact-port" and exactPort = true.
