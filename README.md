# Hypercn

Hypercn is an installable [HyperFrames](https://hyperframes.heygen.com) registry containing **239 frame-accurate ports** of the pinned [Remocn](https://github.com/Remocn/remocn) catalog.

- 83 motion compositions
- 100 animated icons
- 12 transitions
- 44 UI primitives and flows

Browse every exact install name, title, duration, and canvas size in [CATALOG.md](./CATALOG.md).

Every published item has a real Remotion reference MP4 and a real HyperFrames candidate MP4. The parity gate compares MP4 against MP4 with exact frame counts and ffmpeg SSIM; it does not use temporal resampling or a self-invented validator.

## Requirements

- Node.js **22 or newer**
- npm, pnpm, or another Node package manager
- `hyperframes` **0.7.55 or newer**

The repository pins `hyperframes@0.7.55` as a development dependency.

## Install an item with the official HyperFrames CLI

Create a HyperFrames project:

```bash
npx hyperframes@0.7.55 init my-video --example blank --non-interactive
cd my-video
```

Point `hyperframes.json` at Hypercn:

```json
{
  "$schema": "https://hyperframes.heygen.com/schema/hyperframes.json",
  "registry": "https://raw.githubusercontent.com/stepupgaming/hypercn/main/registry",
  "paths": {
    "blocks": "compositions",
    "components": "compositions/components",
    "assets": "assets"
  }
}
```

Install any exact item name through the official package:

```bash
npx hyperframes@0.7.55 add accordion --no-clipboard
npx hyperframes@0.7.55 add telegram-chat-flow --no-clipboard
```

The CLI writes each block to its own directory:

```text
compositions/
  accordion/
    index.html
  telegram-chat-flow/
    index.html
```

It also prints the include snippet. Add that snippet to the project timeline, for example:

```html
<div
  data-composition-src="compositions/accordion/index.html"
  data-duration="4"
  data-width="1280"
  data-height="720"
></div>
```

Then use the normal HyperFrames workflow:

```bash
npm run dev
npm run check
npm run render
```

> Install by exact item name. Hypercn's development clean-room test installs all 239 entries sequentially through `hyperframes add <name>` so every manifest and file is exercised independently.

## Registry contract

Hypercn uses the official `@hyperframes/core` schemas and directory conventions:

```text
registry/
  registry.json
  blocks/
    <item-name>/
      registry-item.json
      index.html
```

Published entries are `hyperframes:block` items. Their manifests declare:

- canvas dimensions
- duration in seconds
- minimum official CLI version
- safe install targets
- self-contained composition files
- MIT upstream license and attribution

The production registry currently contains:

- **239** item manifests
- **239** installable self-contained HTML files
- **0** runtime-relative bundle dependencies
- **239** standalone compositions

## Verification

### Render parity

| Gate | Result |
|---|---:|
| Real Remotion reference MP4s | 239/239 |
| Real HyperFrames candidate MP4s | 239/239 |
| Exact frame-count matches | 239/239 |
| ffmpeg MP4-vs-MP4 SSIM ≥ 0.95 | 239/239 |
| Combined minimum SSIM | 0.950913 |
| Combined mean SSIM | 0.993362 |
| UI source/fixture audit | 44/44 |
| UI exact Geist face audit | 44/44 |
| UI browser seek audit | 132/132 |
| Official registry browser seek audit | 717/717 |
| Official schema/file audit | 239 items, 239 files, 0 failures |
| Generated-runtime determinism audit | 48/48 exact screenshot pairs |

The UI batch's lowest aggregate score is `telegram-chat-flow` at **0.993087**; its lowest individual frame is **0.989391**. Content-local sampled-frame MAE, bbox/centroid diagnostics, contact sheets, and manual visual inspection supplement SSIM for sparse UI scenes.

### Evidence catalog

The complete side-by-side catalog contains **239 unique pairs**, **17 reels**, and preserves **28,945 source frames as 28,945 reel frames**:

https://discord.com/channels/1189814193667440700/1526060846181253170

The four UI reel attachments were downloaded back from Discord and compared against local media. All decoded pixels match with ffmpeg `SSIM All = 1.000000`; the 239-entry JSON manifest matches byte-for-byte.

Machine-readable local audit reports are written under `comparisons/` and are intentionally separate from committed comparison MP4s.

## Development

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm test
pnpm typecheck
pnpm registry:validate
```

Regenerate official registry files from the evidence-backed source allowlist:

```bash
pnpm registry:build
```

Key production audits:

```bash
node scripts/official-registry-runtime-audit.js
python scripts/validate-official-registry.py
python scripts/verify-clean-install.py \
  --project F:/tmp/hypercn-cleanroom \
  --result F:/tmp/hypercn-cleanroom-add-sequential.json
```

## Provenance

- Upstream repository: `Remocn/remocn`
- Pinned upstream commit: `33d2fe89183f9301673924768756baa2b9f78aeb`
- Port target: official HyperFrames HTML composition/runtime contract
- Upstream registry items: MIT
- Hypercn tooling and original repository code: Apache-2.0 unless a file states otherwise

Generated ports preserve upstream attribution in every `registry-item.json`.
