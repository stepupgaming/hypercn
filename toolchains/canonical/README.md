# Canonical Toolchain — Reproducibility Manifest

This manifest pins every layer of the render environment so that exact-port
parity is enforceable (PRD §18). When a value says `PINNED` it means: replace
with the concrete version/commit/revision *before* capturing baseline frames,
and record it in the parity manifest for the component.

| Layer | Pinned value | Why |
|-------|--------------|-----|
| OS image | canonical-linux-x64 | removes GPU/OS rasterization drift |
| CPU arch | x86_64 | deterministic layout/math |
| Node | PINNED | JS engine determinism |
| Package manager | pnpm | lockfile reproducibility |
| HyperFrames | PINNED | renderer behavior |
| Remotion | PINNED | upstream animation semantics |
| Remocn commit | PINNED_COMMIT | source-of-truth for ports |
| Chromium | PINNED_REVISION | identical rasterization |
| FFmpeg | PINNED | deterministic encode |
| GSAP | PINNED | timeline math |
| Fonts | vendored .woff2 | no fallback drift |
| Device scale | 1 | 1:1 pixel mapping |
| Locale | en-US | text shaping |
| Timezone | UTC | no wall-clock dependence |
| Color space | srgb (no HDR) | explicit color |
| WebGL | swiftshader (software) | no GPU nondeterminism |
| Audio | 48kHz PCM | exact audio parity |

## Same-browser requirement (§18.2)
The canonical Remocn reference renderer and the HyperFrames candidate renderer
MUST use the same pinned Chromium executable and identical flags. Do not allow
either to auto-download a different browser version.

## Font requirement (§18.3)
All parity fixtures use vendored font files. Forbidden: OS-default fallback,
Google Fonts network requests, environment-dependent emoji fonts. Rendering may
begin only after `await document.fonts.ready`, and the harness must verify the
exact loaded font face for every text node.

## Software rendering (§18.4)
GPU-dependent output may differ by device/driver. Canonical shader/WebGL parity
tests use a pinned software backend. A component that cannot produce
deterministic output through the canonical backend may NOT be published as an
exact port.
