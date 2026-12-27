# configure-software

Per-repo OpenCode plugin: **docs-first, hypothesis-verified software
configuration**. A repo opts in with one line; the discipline rides with the
plugin, the mandate stays in the repo.

Payload shape: **generic core + domain reference files**. The skill phases
(establish reality → verify hypotheses → write → validate) are
domain-neutral; domain-specific commands, tables, worked examples,
conventions, and parameter traps live in `references/<domain>.md`, read only
when the target matches that domain (dispatch table at the end of
SKILL.md). The Nix domain is complete: `nix.md` (reality checks,
conventions, static/apply mechanics, parameter traps), `nixpkgs-source.md`
(pinned-source recipes), `nix-gotchas.md` (Nix mechanics that fail
silently). To add a domain: drop a `references/<domain>.md` + one dispatch
row (and extend the auditor's reader allowlist only if that domain's readers
need new allow rules — a re-pinned block change).

Provenance: the review-converged setup that lived in `nixos-config/.opencode/`
(review-convergence loop R1–R9, closed 2026-12-04; source head `13c626a`),
ported into this package (byte-exact except five path strings), then
re-scoped to the generic-core + domain-files shape — the re-scope is a
relocation: the Nix details moved into `references/nix.md` verbatim
  (cross-references updated for the new home, same-directory path
  references shortened), the
core keeps stable section numbering (0.1–0.6, 1.1–1.4, 2 A/B, 3.1–3.7), and
`nixpkgs-source.md` / `nix-gotchas.md` remain byte-identical.

## What it registers

No symlinks — OpenCode never scans plugin directories, so everything goes
through the V2 transform editors (`opencode/index.ts`):

| Piece | Registered via | Notes |
|---|---|---|
| skill `configure-software` (+ `references/`) | `ctx.skill.transform` → `shared/v2-skills.ts` | base dir = the real `SKILL.md` dir, so `references/*` resolve inside this package |
| skill `validate-command` | same | gates state-changing commands |
| agent `software-config-auditor` | `ctx.agent.transform` | subagent, `model: proxy/11-l-lieutenant`, **95-rule deny-by-default permission block** (58 allow / 37 deny) |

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
- The auditor's `model: proxy/11-l-lieutenant` must resolve. A repo can override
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
│   └── permissions.test.ts # 23 tests incl. the ruleset hash pin
├── agents/
│   └── software-config-auditor.md
└── skills/
    ├── configure-software/
    │   ├── SKILL.md                      # generic core + domain dispatch table
    │   └── references/
    │       ├── nix.md                    # Nix domain (reality checks, conventions, static/apply, traps)
    │       ├── nixpkgs-source.md         # Nix: pinned-source recipes (byte-identical, converged)
    │       └── nix-gotchas.md            # Nix: mechanics that fail silently (byte-identical, converged)
    └── validate-command/SKILL.md         # generic gate; Nix traps dispatched to nix.md
```
