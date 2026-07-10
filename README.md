# HyperFrames Motion Kit (`hfm`)

> An agent-native component, scene, template, and composition system for
> HyperFrames — compiles structured creative intent into editable HTML and
> seekable animation timelines, with machine-readable contracts, deterministic
> validation, and a **zero-difference** programmatic render-parity gate for
> exact Remocn ports.

This is a from-scratch implementation of the *HyperFrames Motion Kit* PRD
(47 sections, 7 delivery phases). It is a real, installable, tested TypeScript
monorepo — not a design doc. Where the PRD requires infrastructure we cannot
stand up here (a pinned Chromium renderer, vendored fonts, a captured Remocn
reference), the code and docs are explicit about it and **never fake a pass**.

## What is built and tested

| Package | Status | Notes |
|---------|--------|-------|
| `@hfm/remotion-compat` | ✅ tested | `interpolate`, `Easing`/`cubicBezier`, `spring` (damped harmonic oscillator), `interpolateColor`, seeded `random`. Function-level tests cover boundaries, clamping, easing, negative frames, seeds. |
| `@hfm/parity-core` | ✅ tested | Zero-tolerance RGBA byte comparator, SHA-256 frame hasher, absolute-difference image. `differingBytes === 0` is the only pass condition. |
| `@hfm/schema` | ✅ tested | JSON Schemas + TS types for composition spec, motion contract, parity manifest; dependency-free validator. |
| `@hfm/compiler` | ✅ tested | Spec → valid HyperFrames project (root `data-composition-id`, `class="clip"` clips, paused GSAP timelines on `window.__timelines`), deterministic byte-identical output, managed regions, source map, lockfile. |
| `@hfm/validator` | ✅ tested | Static HF structure checks + determinism scan (`Date.now()`, unseeded `Math.random()`, network calls, remote scripts/fonts). |
| `@hfm/cli` | ✅ wired | `hfm init/search/info/list/add/create/compile/inspect/validate/parity/status/diff` with `--json` + exit codes. |
| `@hfm/parity-runner` | ✅ tested | Exact-parity lab: reference vs candidate frame comparison, repeat-render determinism, diff-image output. |

## What is scaffolded (honest status)

- **Registry content** — real `motion-contract.json` / `agent.md` / `src` / `fixtures` / `parity` / `license` for `blur-rise` (primitive, original), `kinetic-headline` (component, **parity-pending**), `product-hero` (scene, original), `saas-launch-trailer` (composition, original). `kinetic-headline` is **not** labeled `exact-port` until it passes zero-difference parity — per PRD §2.2.
- **Canonical toolchain manifest** — pins every render layer (PRD §18); values that need a pinned version say `PINNED` and must be filled before capturing baselines.
- **Agent skills** — generic + codex/claude-code/opencode variants.
- **Creative validator, inspector CLI richness, semantic search, Gemmy adapter, parity dashboard, gallery** — named in the architecture; not yet implemented (tracked below).

## Quick start

```bash
pnpm install
pnpm build
pnpm test          # vitest: remotion-compat, parity-core, schema, compiler, validator, parity-runner
```

Try the CLI (non-interactive, agent-friendly):

```bash
node packages/cli/dist/index.js list
node packages/cli/dist/index.js search "premium hero title"
node packages/cli/dist/index.js info kinetic-headline
node packages/cli/dist/index.js validate <some-composition.html> --json
```

Compile a composition from a spec:

```bash
node packages/cli/dist/index.js create --from examples/gemmy-launch.json --output ./out
```

## Exact-port parity: the defining bar

> A Remocn port is not complete when it looks correct. It is complete only when
> every canonical frame matches exactly (PRD §47).

`hfm parity test <id>` enforces `rgbaTolerance: 0` (no threshold, SSIM, blur,
or ignored regions). It **blocks** a component labeled `exact-port` that has no
real captured Remocn baseline — and it will not invent a passing result. The
parity-runner is real and tested against synthetic frames; wiring it to a
pinned Chromium + vendored fonts is the remaining Phase 1 work (PRD §43).

## Repository layout

```
packages/      remotion-compat, parity-core, schema, compiler, validator, cli, parity-runner
registry/      primitives, components, scenes, compositions, themes
toolchains/    canonical/ (reproducibility manifest + pinned toolchain.json)
skills/        generic, codex, claude-code, opencode
docs/          architecture, parity, agents (to be expanded)
examples/      gemmy-launch.json sample spec
```

## Implementation language

TypeScript + Node (PRD §33). No Python required. Generated HyperFrames output
is plain HTML/CSS/JS with no React runtime (PRD §5.1).

## License

Apache-2.0 (this project). Remocn-derived components retain MIT attribution in
their `license/NOTICE` and stay `parity-pending` until parity passes.
