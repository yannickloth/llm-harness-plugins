---
name: typst-write
description: Write or edit Typst (.typ) files with guaranteed syntax correctness. Delegates to typst-writer. Use when writing or editing Typst source files.
compatibility: Requires typst (typst compile)
---
# Typst Write

Writes and edits Typst (.typ) files with guaranteed syntax correctness. Delegates to `typst-writer`.

Usage: `/typst-write <path-to-file>`
- Target: .typ file to write or edit. Required.

Agent: `typst-writer` — reads the project's syntax rules first, verifies against its pre-write checklist, then writes syntax-correct content and verifies the build.
