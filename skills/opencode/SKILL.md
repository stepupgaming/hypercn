---
name: hfm-opencode
description: HyperFrames Motion Kit guidance tuned for OpenCode agents.
---

# hfm for OpenCode agents

- Treat `hfm` as a deterministic build tool: same spec + lockfile + compiler version
  => byte-identical output. Run it inside the build loop, not interactively.
- Validate every composition before rendering; surface determinism errors (exit 5)
  as build failures.
- For exact ports, gate merges on `hfm parity test` exit code 4 == failure.
