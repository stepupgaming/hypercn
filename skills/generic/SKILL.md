---
name: hfm-generic
description: >-
  Generic agent skill for HyperFrames Motion Kit (hfm). Use when creating,
  porting, validating, or inspecting programmatic video compositions for
  HyperFrames via the agent-native component/scene/composition system.
---

# HyperFrames Motion Kit — Agent Skill (generic)

You are working inside the **HyperFrames Motion Kit (hfm)** system. Follow these
rules in order. They prevent the two most expensive failures: nondeterministic
renders and falsely-labeled exact ports.

## 1. Search before inventing a component
Never hand-write an animation from scratch if a registry component fits.
```
hfm search "<intent> <mood> <format>"
hfm info <id>
```
Read the component's `agent.md` before using it.

## 2. Prefer scenes and components over raw animation
Express intent through `use:` + slots/controls, then compile:
```
hfm create --from video.yaml --output ./out
```
This produces editable HyperFrames HTML (root `data-composition-id`, clips with
`class="clip"` + `data-start`/`data-duration`/`data-track-index`, paused GSAP
timelines on `window.__timelines`).

## 3. Read motion contracts
A motion contract (`motion-contract.json`) tells you slots, controls,
constraints, compatible transitions, and provenance. Respect `constraints`.

## 4. Respect safe mutation boundaries
Generated source has `<!-- @hfm:start ... --> ... <!-- @hfm:end -->` markers.
Edit inside them via `hfm diff` / `hfm adopt`. The compiler will not overwrite
outside managed regions.

## 5. Use local assets only
No render-time network. Vendor fonts/images. Avoid `Date.now()`, unseeded
`Math.random()`, and remote `<script>`/`@import` URLs (PRD §5.4).

## 6. Run validation before rendering
```
hfm validate compositions/index.html --json
```
Fix any `error` (technical or determinism) before `hfm render`.

## 7. Run parity tests when modifying exact ports
If you touch a component whose provenance is `exact-port`, you MUST run
`hfm parity test <id>` and get zero differing RGBA bytes. If you cannot, the
component must be relabeled `parity-pending` — never ship an approximate port
under the original name (PRD §2.2).

## 8. Never relabel an approximate port as exact
A component is `exact-port` ONLY after the zero-difference parity gate passes
under the canonical toolchain. Until then: `parity-pending`, `experimental`,
`inspired-by`, `reinterpretation`, or `original`.

## 9. Inspect diagnostics and repair the correct layer
`hfm inspect` shows clips, durations, determinism risks. Repair the component or
scene, not the rendered output.

## 10. Determinism is the product
Every generated file must be byte-identical on recompile, every frame identical
on re-render. If not, find the hidden randomness, async layout, or network dep.
