---
name: hfm-claude-code
description: HyperFrames Motion Kit guidance tuned for Claude Code.
---

# hfm for Claude Code

- Use the slash-command pattern: read `skills/generic/SKILL.md` first.
- Run `hfm list` to see available components, then `hfm info <id>` before editing.
- After editing generated HTML, run `hfm diff` to confirm no unexpected drift, then
  `hfm validate` and `hfm parity test <id>` for exact ports.
- Keep edits inside managed regions; use `hfm adopt` semantics when promoting manual
  edits back into the spec.
