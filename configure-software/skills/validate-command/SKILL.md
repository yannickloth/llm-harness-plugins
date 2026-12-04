---
name: Validate Command
description: Use before running any state-changing or high-blast-radius command in this environment — nixos-rebuild or home-manager switch, systemctl stop/restart, rm/mv on state or env files, nix flake update, nix-collect-garbage or nix store gc, git push, database writes, secrets operations.
---

# Validate Command

Before running a state-changing or high-blast-radius command, validate two
things: **the parameters** (is it the command I intend, aimed where I intend?)
and **the consequences** (what will the world look like after?). If you cannot
explain a parameter or predict a consequence, stop.

## 1. Parameter check
- **Target.** Which machine/user/host does it act on? The command runs on the
  *agent's* machine — is that the intended target? (`sudo`? `--user` vs
  `--system`? which `--flake`? which generation number?)
- **Every flag and argument.** What does it do, and is the value right? If you
  can't say, look it up (`--help`, man) — never carry an unexplained flag.
- **Preview mode.** Does the tool have a dry-run/verify mode? Use it first:
  `nixos-rebuild dry-activate`, `systemd-analyze verify`,
  `git log origin/<branch>..HEAD` before a push, `--dry-run` where offered.
- **Idempotency.** What happens if it runs twice?

## 2. Consequence check
- **Side effects:** files written/removed, units restarted (which user's
  session?), generations created, data touched, secrets exposed.
- **Blast radius:** one unit vs the whole system vs the whole fleet (a
  lockfile change is a fleet-wide version change, not a local edit).
- **Reversibility:** rollback generation? git revert? — or irreversible
  (data, pushes, secret creation)?
- **Disruption:** does it interrupt the user's live session, an active SSH, or
  a running agent (the agent may be running on the very machine it acts on)?
- **Cost:** disk (nix builds), network, time.

## 3. Gate
| Class | Rule |
|---|---|
| read-only (status, journalctl, cat, grep, ls, nix eval) | just run |
| local, reversible, contained (restarting one user unit, `home-manager switch` on the agent's own host when a fix was requested) | run, then verify |
| irreversible, session-disrupting, shared state (git push), or secrets/data | state the predicted consequences, ask first |
| unexplained parameter or unpredictable consequence | stop |

## Fleet cheat-sheet (parameter traps)
- `sudo nixos-rebuild switch --flake ./` — acts on **the machine you're on**,
  whole system. Prefer `dry-activate` first; rollback: `--rollback`. It is not
  a tool for configuring *other* hosts — those are
  `nix build .#nixosConfigurations.<host>.config.system.build.toplevel --no-link --print-out-paths`
  (static; the plain form drops a `result` symlink in your cwd) plus the
  user's rebuild over there.
- `home-manager switch --flake <flake>` — acts on the current user of the
  agent's machine. Note *which flake*: on CachyOS boxes it is the standalone
  `~/.config/home-manager`, not this repo.
- `systemctl --user stop/restart <unit>` — session scope. Check dependents
  (`systemctl --user list-dependencies <unit>`) — restarting a unit the
  agent's own session depends on kills the session.
- `rm`/`mv` on state or env files — check what references it (unit
  `EnvironmentFile=`, mtime-based reloads such as strata-server's config
  pick-up) and whether a restart is needed. When unsure, move to a backup
  instead of deleting.
- `nix flake update` — bumps **all** inputs of **this flake** → version drift
  for every host in the fleet. Scope it: `nix flake update <input>`.
- `git push` — shared state. Show `git log origin/<branch>..HEAD` and the
  diff scope first.
- `nix-store --gc` / `nix-collect-garbage` / `nix store gc` — destroys
  generations, including rollback targets. Never run unless the user
  explicitly asked.
- `nix profile install/remove/upgrade` — mutates the **user** profile
  (`~/.nix-profile`), not the system; a `home-manager switch` does not undo
  it. Look first: `nix profile list`.
- `agenix` / age operations — secrets; irreversible. The age keys live on the
  key-store machine:
  `~/code/llm-harness-plugins/configure-software/skills/configure-software/references/nix-gotchas.md` item 5.
- anything with `psql` / migrations — data. Preview the statement, name the
  database, prefer `BEGIN` with rollback.
