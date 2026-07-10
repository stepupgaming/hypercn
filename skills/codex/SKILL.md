---
name: hfm-codex
description: HyperFrames Motion Kit guidance tuned for Codex / general coding agents.
---

# hfm for Codex-style agents

Same rules as the generic skill, with non-interactive emphasis:

- Always pass `--json` and `--no-input` so output is parseable and no prompt blocks execution.
- Exit codes matter: 0 success, 2 invalid-input, 3 validation, 4 parity, 5 determinism.
  Treat non-zero as a hard stop and read the JSON diagnostics.
- Prefer `hfm create --from spec.json` (JSON over YAML) for machine generation.
- When a port cannot achieve zero-difference parity, set provenance `parity-pending`
  and document the gap in `agent.md`. Do not claim `exact-port`.
