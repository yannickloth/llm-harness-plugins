# configure-software

Per-repo OpenCode plugin: **docs-first, hypothesis-verified software
configuration**. A repo opts in with one line; the discipline rides with the
plugin, the mandate stays in the repo.

Ported 1:1 from the review-converged setup that lived in
`nixos-config/.opencode/` (review-convergence loop R1–R9, closed 2026-12-04;
source head `6dcd2cd`). The port is byte-exact except five path strings —
the skill moved from `.opencode/skills/configure-software/` into this package,
and four references in the auditor body plus one in `validate-command` point
at the new location (pure path substitution, no wording changes).

## What it registers

No symlinks — OpenCode never scans plugin directories, so everything goes
through the V2 transform editors (`opencode/index.ts`):

| Piece | Registered via | Notes |
|---|---|---|
| skill `configure-software` (+ `references/`) | `ctx.skill.transform` → `shared/v2-skills.ts` | base dir = the real `SKILL.md` dir, so `references/*` resolve inside this package |
| skill `validate-command` | same | gates state-changing commands |
| agent `software-config-auditor` | `ctx.agent.transform` | subagent, `model: proxy/lieutenant`, **95-rule deny-by-default permission block** (58 allow / 37 deny) |

The auditor's ruleset is the authoritative enforcement list
(`agents/software-config-auditor.md` frontmatter); the prose follows it, never
the other way round. Matching is whole-value wildcard on the scanner's command
string, **last match wins**, so order is part of the meaning: deny-by-default
openers → shell allowlist → narrow denies → `git branch` list-form re-allows →
read denies on plaintext secret paths.

## Enable per repo

`opencode.json` (path relative to the repo root):

```json
"plugins": [ "…", "../llm-harness-plugins/configure-software/opencode" ]
```

and keep the mandate in the repo's own `AGENTS.md` (auto-discovered; reaches
every session including subagents). The mandate is repo-specific prose — each
repo owns its copy; the reference text is the "Software configuration" section
of `~/code/nixos-config/AGENTS.md`.

## Requirements & overrides

- **OpenCode V2 only.** The V1 permission schema is a closed verb→effect map
  (no per-resource patterns), so a V1 path could not express the converged
  ruleset — it would be a silent downgrade, which is why there is no V1
  `server` entrypoint here.
- The auditor's `model: proxy/lieutenant` must resolve. A repo can override
  by defining an agent with the same id in its config: the transform skips
  ids already registered (config wins).
- The auditor is read-only by construction (deny-by-default); live unit state
  (systemctl/journal) is out of scope by design — it asks the writer.

## Verify after any change

1. `bun test configure-software/` — includes the **sha256 pin** of the full
   95-rule block (any rule edit/reorder/drop changes the hash). Re-pin
   deliberately with the command in `opencode/permissions.test.ts`.
2. `opencode reload`, then in the repo: `opencode debug agents` — the
   auditor must list **101** rules: 4 runtime defaults + the 95-rule block
   (middle, in order) + 2 platform tail.
3. `shared/canary_preflight.sh opencode <repo>/opencode.json` — fails closed
   if this plugin (or any configured plugin) fails to load.

## Layout

```
configure-software/
├── opencode/
│   ├── index.ts            # V2 plugin (skill + agent transforms)
│   ├── permissions.ts      # V2 `permissions:` list parser (no deps, fails loudly)
│   └── permissions.test.ts # 18 tests incl. the ruleset hash pin
├── agents/
│   └── software-config-auditor.md
└── skills/
    ├── configure-software/{SKILL.md, references/nixpkgs-source.md, references/nix-gotchas.md}
    └── validate-command/SKILL.md
```
