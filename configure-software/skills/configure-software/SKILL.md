---
name: Configure Software
description: Use when adding, enabling, changing, or debugging configuration for third-party software — NixOS/home-manager modules, config files, systemd units, env files, containers — on any host, new or existing config.
---

# Configure Software

Configuring third-party software in any delivery form: domain-managed
modules (e.g. NixOS/home-manager), config files (yaml/json/toml), systemd
units, env files, containers — on any host, new or existing config.

**Domain references.** The phases below are domain-neutral. Before Phase 0,
check the **domain dispatch** in References (end of file): if the target
matches a domain, read that domain's reference file(s) first. The core says
*what* to verify and *when*; the domain files say *how* — the domain's
reality-check commands, authoritative-source rules, conventions,
static/apply mechanics, and parameter traps.

**Core principle — verify hypotheses upfront, not trial-and-error.** Before any
edit, every option, flag, or capability you intend to use is a *hypothesis*
(name, type, meaning, version applicability) that must be checked against the
authoritative source of the **pinned** version. Eval/build errors and service
crashes are backstops, not the discovery loop: if one surfaces a wrong option,
the process failed.

**Settle deterministically what can be settled.** Any claim a check can run —
a test, linter, or schema validation, a dry-run, `--help`, an exit code, a
hash, `systemd-analyze verify`, a `curl` with an expected status — is settled
by *running the check*, not by the model reading and asserting. Model
verification (including the auditor) is for what cannot be checked
deterministically: the meaning of an option, cross-referencing a claim set
against sources, judging the serving chain. A check's output is re-runnable
by anyone, including a later auditor; a model's interpretation is not — so
record the command and its output, never a paraphrase of them.

## Errors this skill prevents

| Error | Prevention step |
|---|---|
| Trusting a stale in-repo comment about software behaviour | Phase 1: capability claims → vendor docs + the installed package |
| Assuming runtime state from the config (service up/down, env file present) | Phase 0.3: unit status, journal, ports, cat the on-disk artifacts |
| Configuring the wrong delivery path (one mechanism vs another vs a container) | Phase 0.4: delivery-path map + serving chain |
| Writing an option that does not exist in the pinned version | Phase 1.4: pre-write hypothesis check |
| Fixing only the broken path | Phase 3.4: live-test every path the config claims |
| Stale artifacts of the broken state survive the fix | Phase 3.5: leftover cleanup + re-verify |
| A change silently breaks the other delivery path | Phase 3.2: other-path integrity |
| Committing a config that was never applied/tested | Phase 3: apply → test → commit with root cause |

## Roles

- **Main agent — thin orchestrator, not empty.** Owns the state (target,
  reality, ledger), makes decisions, talks to the user, and is the **sole
  writer**. Runs quick live checks (systemctl, journalctl, curl, grep) and
  one-shot validation commands directly.
- **`software-config-auditor` subagent** — the heavy read-only verification:
  fresh context, re-derives from sources, does not trust the writer's ledger.
  Two modes: *hypothesis-check* (pre-write) and *audit* (post-write).
- **Triviality rule:** single option, known software, version unchanged →
  the main agent self-verifies (one grep in the pinned source), no subagent.
  Anything heavier → auditor.
- Any state-changing command the phases below trigger (apply, perturbation,
  cleanup) goes through the `validate-command` skill first.

## Phase 0 — Establish reality (before touching anything)

### 0.1 Task type
- **Build** (new or extended config): check vendor docs/source *before*
  reading the in-repo config, so the repo's claims don't steer the
  investigation.
- **Fix** (something misbehaves): read the **journal before the config**.
- If the target state is underspecified ("set up litellm"), ask first: which
  providers/models/auth/ports, and on which host.

### 0.2 Host state — where the agent is, what the target runs
```sh
hostname                      # note it — the target may be a different machine
head -3 /etc/os-release
```
Then determine what the target actually runs and **how the software is
delivered there**: system unit, user unit, a domain mechanism (e.g. a Nix
flake), raw files, or a container. The domain-specific detection commands
and the full target-state table are in the domain reference (e.g. Nix:
`references/nix.md`, "Host state").

| Target state | Consequences |
|---|---|
| Target runs the same delivery mechanism as the agent's environment | Standard chain, full local validation |
| Target runs a different/older mechanism or version than the config implies | Flag the divergence before editing |
| Target's delivery mechanism ≠ the agent's environment | The repo's config for this host may apply to nothing on the machine the user means. The same files can be delivered by different mechanisms with **independent version pins** — compare the pins per path (worked example: 0.4). Determine what actually serves the software there |
| Off-system dev box | Static verification only |

### 0.3 Service runtime state (if the software runs or should run)
```sh
systemctl --user status <unit>        # or --system; note the restart count
journalctl --user -u <unit> -n 50 --no-pager
ss -tlnp | grep <port>
systemctl --user cat <unit>           # Unit + Service sections
# then cat the on-disk artifacts the unit references:
# EnvironmentFile=/Environment= targets, /run, /tmp, /var/lib
```
"Config writes X" ≠ "X is on disk".

### 0.4 Delivery-path map + serving chain
List **every** path by which this software reaches a running instance:
- which config files/modules import or define it (grep the repo),
- which machines run a different delivery variant of it,
- containers.

Then state the **serving chain** of the *target* instance: exactly which
file, version pin/lock, profile, and unit feed it. One file can be delivered
by different mechanisms with different pins. Worked example (three delivery
paths, three independent locks): the domain reference (e.g. Nix:
`references/nix.md`, "Delivery paths").

### 0.5 Version pinning — per path
Record the pinned version for *each* path that matters; paths can pin
different versions — say so. Per-domain recipes: the domain reference
(e.g. Nix: `references/nixpkgs-source.md`).

### 0.6 Authoritative source per surface

| Config surface | Authoritative source |
|---|---|
| Domain-managed config option (e.g. NixOS/home-manager) | the **pinned version's source on disk** (option definition + docstring) — not the project's docs website, which tracks a different revision. Recipes + layout gotchas: the domain reference (e.g. Nix: `references/nixpkgs-source.md`) |
| Config file (yaml/json/toml) | vendor docs **at the pinned version**; published schema if any |
| CLI flags | `--help`/man **of the pinned installed binary** |
| systemd unit | `systemd.unit(5)` |
| env vars / .env | vendor docs at the pinned version |
| container | image docs; `podman inspect` of the running container |

What the repo *ships* is never the spec: for every surface above, verify
against the pinned-version source, not against a shipped yaml, env file, or
unit (rule: 1.2).

Presence and absence checks go through `find`/`rg` against the pinned
source — never a directory eyeball. Where the domain hides its definitions,
and what its files are named, is in the domain reference (e.g. Nix:
`references/nixpkgs-source.md`, "Grep option definitions in the pinned
sources"; in-tree layered surfaces: `references/nix.md`).

## Phase 1 — Verify hypotheses

### 1.1 Claim classes
- **Option claims** (config options of the target's domain, config-file
  keys, CLI flags): name, type, meaning, version applicability → sources
  per 0.6.
- **Capability claims** (what the software supports: backends, fallbacks,
  bundled binaries): vendor docs **and the installed package** — grep the
  package for the claimed feature, check schema/manifest files, check that
  claimed binaries exist in the package.

### 1.2 Repo comments and shipped artifacts are never evidence
Comments in this repo are user-written and rot. They may record *why*, never
*what the software does*. The same applies to what the repo *ships* (generated
yaml, env files, units): verify against the pinned-version source (0.6), not
against the shipped artifact.

### 1.3 Live perturbation (fix tasks)
If the root-cause hypothesis is cheaply testable at runtime, run the smallest
reversible experiment **before** writing config (e.g. `rm <stale-env-file> &&
systemctl --user restart <unit>`). Only on the target machine, only what a
"fix it" request implies, and per the `validate-command` skill.

### 1.4 Gate — pre-write check
Non-trivial change → launch `software-config-auditor` (hypothesis-check mode)
with: software, pinned version + source paths, target host + state, serving
chain, the intended option/claim set with your stated meanings, and every
deterministic check you already ran (command + output) — the auditor
re-runs them where its allowlist permits; it does not take the writer's
word for a check's result.
**No option is written that failed the check.** The subagent runs in the
background and reports when it goes idle — the gate closes only when its
report lands, so write nothing before that report arrives. Failed/absent
option → adapt
(correct name/shape) or escalate to the user (bump version? overlay? different
module?). Source unreachable → mark UNVERIFIED and stop; never guess from
memory. If the auditor cannot be launched (the parent agent lacks `subagent`
permission), self-verify the full claim set per the triviality rule instead
and state in the report that the independent check was skipped.

## Phase 2 — Write

### Case A — from scratch
Minimal config; only verified options. Domain conventions (placement,
generated-file mechanics, secret handling) are in the domain reference
(e.g. Nix: `references/nix.md`, "Conventions"; `references/nix-gotchas.md`
items 4–5).
- systemd: user vs system unit; `EnvironmentFile=` targets must exist (or be
  created by a preceding unit).
- config files: the vendor's canonical example for the feature, adapted — not
  remembered.

### Case B — existing config
1. Read the whole block first; note which hosts/users it applies to.
2. Check whether the software's version moved since it was written
   (`git log` on the file; the version-bump history of the pins that supply
   it). If it did, re-verify the **entire** block, not just the touched
   options.
3. Minimal diff; preserve hand-tuned values; don't "clean up" options not
   documented as deprecated.
4. Scope to the intended delivery path(s) — see 3.2.

## Phase 3 — Validate against reality

### 3.1 Static
The domain's static checks (the config mechanism's format/lint/check
commands, and the build or eval of the affected target(s)) are in the domain
reference (e.g. Nix: `references/nix.md`, "Static checks"). Plus, for the
surfaces touched: `systemd-analyze verify`, schema check, the software's own
check/validate mode where it has one.

### 3.2 Other-path integrity
`git diff --stat`: only intended files? If shared code changed, build/eval the
other affected hosts too. Report each other path: intentionally changed /
untouched.

### 3.3 Apply
- Target == agent's host and the request implies deploy/fix → apply
  (the domain's apply command — e.g. Nix: `references/nix.md`, "Apply"),
  after the `validate-command` skill's checks.
- Remote target → don't apply; hand the user the exact command list for that
  host and mark runtime unverified.

### 3.4 Live-test every path the config claims
Every model/endpoint/feature the config claims — not just the one that was
broken. Curl the endpoints, watch the journal, confirm restart counts stop
growing. Where a claim can be expressed as a re-runnable check (`curl` +
expected status, `systemctl is-active`, a unit's exit code), encode it that
way and record the command + output — a check is acceptance evidence; a
reading of the journal is corroboration.

### 3.5 Stale-leftover cleanup
Remove artifacts of the old/broken state that nothing manages anymore (env
files, state dirs, drop-ins). Then re-verify health (3.4) — the cleanup
itself can break things.

### 3.6 Re-verify + audit
Re-run 3.4. Non-trivial → `software-config-auditor` (audit mode) with the
diff, the reality claims, and your ledger — same background rule as 1.4:
wait for its report. On FAIL: present the findings to the user before
proceeding.

### 3.7 Commit + report
Commit message (root cause, not just the diff):
```
fix(<area>): <what changed>

<why it was broken — root cause>
<what the software actually supports>
<what the other delivery paths do — untouched or intentionally changed>
<tradeoff, if any>
```
Final report to the user:
- **reality line:** agent on X (runs …) · target Y (runs …) · served by Z
  (file, lock, unit, or the domain's delivery artifact)
- **ledger:** per option/claim → hypothesis → source (path of the pinned
  source + file + line, or URL + version anchor) → confirmed/adjusted/
  invalidated. Auditor
  verdicts map: `CONFIRMED` → confirmed, the others → adjusted/invalidated,
  `UNVERIFIED` → stays unverified in the reality line.
- live-test results, other-path status, what remains unverified.

## References (domain dispatch)

Read the domain file(s) matching the target **before Phase 0** — the core
phases are domain-neutral; the domain files carry that domain's commands,
tables, worked examples, conventions, and parameter traps.

| Target is | Read |
|---|---|
| Nix / NixOS / home-manager / flakes / nixpkgs (`flake.nix`, `.nix` modules, `nix build/eval/switch`, nixos-rebuild / home-manager commands) | `references/nix.md` (host state, authoritative source, delivery paths, conventions, static/apply mechanics, parameter traps) + `references/nixpkgs-source.md` (pinned-source recipes) + `references/nix-gotchas.md` (Nix mechanics that fail silently) |
| (new domain) | add `references/<domain>.md` + one row here; the core phases stay untouched |
