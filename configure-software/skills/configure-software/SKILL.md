---
name: Configure Software
description: Use when adding, enabling, changing, or debugging configuration for third-party software in this repo — NixOS/home-manager modules, config files (e.g. litellm), systemd units, env files, containers — on any host, new or existing config.
---

# Configure Software

Configuring third-party software in this fleet: NixOS/home-manager modules,
config files, systemd units, env files, containers. Hosts (flake.nix):
laptop-hera, laptop-p16, laptop-xps, desktop-leto, server-nike.

**Core principle — verify hypotheses upfront, not trial-and-error.** Before any
edit, every option, flag, or capability you intend to use is a *hypothesis*
(name, type, meaning, version applicability) that must be checked against the
authoritative source of the **pinned** version. Eval/build errors and service
crashes are backstops, not the discovery loop: if one surfaces a wrong option,
the process failed.

## Errors this skill prevents

| Error | Prevention step |
|---|---|
| Trusting a stale in-repo comment about software behaviour | Phase 1: capability claims → vendor docs + installed store path |
| Assuming runtime state from the config (service up/down, env file present) | Phase 0.3: unit status, journal, ports, cat the on-disk artifacts |
| Configuring the wrong path (NixOS module vs standalone HM vs container) | Phase 0.4: delivery-path map + serving chain |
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
hostname                      # in this fleet the hostname IS the flake host name
test -d /etc/nixos && echo NIXOS || echo NOT-NIXOS
head -3 /etc/os-release
nixos-rebuild list-generations | head -3  # current generation (NixOS only; nixos-rebuild-ng has no plain "list")
ls ~/.config/home-manager     # standalone home-manager? Its flake.lock has its OWN pins
```
| Target state | Consequences |
|---|---|
| NixOS, managed by **this** flake, current generation | Standard chain, full local validation |
| NixOS, but another/older flake or stale generation | Flag the divergence before editing |
| Non-NixOS + standalone home-manager (e.g. laptop-p16 = CachyOS) | The repo's NixOS modules don't apply here. The same files may be served by the standalone flake — `~/.config/home-manager/home.nix` is a **symlink into this repo**: same file, **independent lock**. Compare the pins per path (worked example: 0.4). Determine what actually serves the software there |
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
- which hosts import its module (grep the repo),
- which machines run a standalone-home-manager variant (check symlinks/copies
  in `~/.config/home-manager/`),
- containers.

Then state the **serving chain** of the *target* instance: exactly which file,
flake, lock, profile, and unit feed it. One file can be delivered by different
flakes with different pins. Worked example — litellm: `services/litellm-proxy.nix`
is a NixOS module imported by server-nike (active) and laptop-p16 (inert while
it runs CachyOS); `packages/litellm-proxy/home.nix` is a user-service module
imported by `users/nicky/nicky-hm.nix`, enabled only `isP16 && isCachyOS`, and
served on p16 by the standalone flake in `~/.config/home-manager/` (own lock).
Three paths, one software — the locks are independent, so compare the pins per
path (2026-12-03: all three differ — nixpkgs, home-manager,
nixpkgs-unstable; the nixpkgs inputs float on a branch in both flake.nix
files, so pins move on every lock update — re-check, don't remember).

### 0.5 Version pinning — per path
See `references/nixpkgs-source.md`. Record the pinned version for *each* path
that matters; paths can pin different versions — say so.

### 0.6 Authoritative source per surface

| Config surface | Authoritative source |
|---|---|
| NixOS/home-manager option | the **pinned nixpkgs/home-manager source on disk** (option definition + docstring) — not nixos.org (tracks another revision) |
| Config file (yaml/json/toml) | vendor docs **at the pinned version**; published schema if any |
| CLI flags | `--help`/man **of the pinned store binary** |
| systemd unit | `systemd.unit(5)` |
| env vars / .env | vendor docs at the pinned version |
| container | image docs; `podman inspect` of the running container |

What the repo *ships* is never the spec: for every surface above, verify
against the pinned-version source, not against a shipped yaml, env file, or
unit (rule: 1.2).

Presence and absence checks go through `find`/`rg` against the pinned
source — never a directory eyeball (modules hide in category subdirs:
litellm's upstream module is `nixos/modules/services/misc/litellm.nix`,
defining `services.litellm.{enable,package,stateDir,host,port,settings,
environment,environmentFile,openFirewall}`). The repo's
`services.litellm-proxy` (system) and `litellm-proxy` (home-manager) are
separate in-tree surfaces layered on the package — check the upstream
module's option set and yaml schema before inventing raw-config options
(recipes + rationale: `references/nixpkgs-source.md`, "Grep option
definitions in the pinned sources").

## Phase 1 — Verify hypotheses

### 1.1 Claim classes
- **Option claims** (Nix options, config-file keys, CLI flags): name, type,
  meaning, version applicability → sources per 0.6.
- **Capability claims** (what the software supports: backends, fallbacks,
  bundled binaries): vendor docs **and the installed store path** — grep the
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
chain, and the intended option/claim set with your stated meanings.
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
Minimal config; only verified options. Environment conventions:
- Nix: generated JSON per `references/nix-gotchas.md` item 4 (`jsonFile`, not
  `builtins.toJSON`); secrets per item 5 (agenix only); placement:
  `services/` / `apps/` / `hosts/<host>/` following neighbours.
- systemd: user vs system unit; `EnvironmentFile=` targets must exist (or be
  created by a preceding unit).
- config files: the vendor's canonical example for the feature, adapted — not
  remembered.

### Case B — existing config
1. Read the whole block first; note which hosts/users it applies to.
2. Check whether the software's version moved since it was written
   (`git log` on the file, `nix flake update` history). If it did, re-verify the
   **entire** block, not just the touched options.
3. Minimal diff; preserve hand-tuned values; don't "clean up" options not
   documented as deprecated.
4. Scope to the intended delivery path(s) — see 3.2.

## Phase 3 — Validate against reality

### 3.1 Static
- changed Nix files: `nix fmt -- --check <files>` (then `nix fmt <files>`) —
  pass files to `nix fmt`, never `.`; `statix check` (exit 1 on warnings —
  compare against the pre-change baseline), `deadnix .` (a directory is fine
  there, but it exits 0 even when it reports dead code — gate on `statix`;
  direnv activates the repo devShell, otherwise run under `nix develop -c`).
  Canonical formatting rule: `references/nix-gotchas.md`
  item 6;
- repo: `nix flake check`; static-only pass with `--no-build` (it skips
  building `checks.*` — namaka, nix-unit, shellcheck …; the host
  configurations are *evaluated* in both modes, never built by that check);
- affected host(s): `nix build .#nixosConfigurations.<host>.config.system.build.toplevel --no-link --print-out-paths`;
- other surfaces: `systemd-analyze verify`, schema check, the software's own
  check/validate mode where it has one.

### 3.2 Other-path integrity
`git diff --stat`: only intended files? If shared code changed, build/eval the
other affected hosts too. Report each other path: intentionally changed /
untouched.

### 3.3 Apply
- Target == agent's host and the request implies deploy/fix → apply
  (`home-manager switch --flake ...` / `sudo nixos-rebuild switch --flake ./`),
  after the `validate-command` skill's checks.
- Remote target → don't apply; hand the user the exact command list for that
  host and mark runtime unverified.

### 3.4 Live-test every path the config claims
Every model/endpoint/feature the config claims — not just the one that was
broken. Curl the endpoints, watch the journal, confirm restart counts stop
growing.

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
  (file/flake/lock/unit)
- **ledger:** per option/claim → hypothesis → source (store path + file +
  line, or URL + version anchor) → confirmed/adjusted/invalidated. Auditor
  verdicts map: `CONFIRMED` → confirmed, the others → adjusted/invalidated,
  `UNVERIFIED` → stays unverified in the reality line.
- live-test results, other-path status, what remains unverified.

## References
- `references/nixpkgs-source.md` — pinned source paths, versions, option greps,
  snapshot updates.
- `references/nix-gotchas.md` — Nix module mechanics that fail silently.
