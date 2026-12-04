# Nix domain reference

Read **only** when the target is Nix-related: NixOS, home-manager, flakes,
nixpkgs, `flake.nix` / `.nix` modules, or any `nix build/eval/switch`,
nixos-rebuild / home-manager command. Sibling files: `nixpkgs-source.md`
(pinned-source recipes) and `nix-gotchas.md` (Nix module mechanics that fail
silently). This file carries the Nix-specific commands, tables, and worked
examples of the `configure-software` core phases, and the Nix parameter
traps of the `validate-command` skill.

## Host state (core 0.2)

In this fleet the hostname IS the flake host name:
```sh
hostname
test -d /etc/nixos && echo NIXOS || echo NOT-NIXOS
head -3 /etc/os-release
nixos-rebuild list-generations | head -3  # current generation (NixOS only; nixos-rebuild-ng has no plain "list")
ls ~/.config/home-manager     # standalone home-manager? Its flake.lock has its OWN pins
```

| Target state | Consequences |
|---|---|
| NixOS, managed by **this** flake, current generation | Standard chain, full local validation |
| NixOS, but another/older flake or stale generation | Flag the divergence before editing |
| Non-NixOS + standalone home-manager (e.g. laptop-p16 = CachyOS) | The repo's NixOS modules don't apply here. The same files may be served by the standalone flake — `~/.config/home-manager/home.nix` is a **symlink into this repo**: same file, **independent lock**. Compare the pins per path (worked example: "Delivery paths" below). Determine what actually serves the software there |
| Off-system dev box | Static verification only |

## Authoritative source for Nix options (core 0.6)

The authoritative source for a NixOS/home-manager option is the **pinned
nixpkgs/home-manager source on disk** (option definition + docstring) — not
nixos.org (tracks another revision). Presence and absence checks go through
`find`/`rg` against the pinned source — never a directory eyeball (modules
hide in category subdirs: litellm's upstream module is
`nixos/modules/services/misc/litellm.nix`, defining
`services.litellm.{enable,package,stateDir,host,port,settings,environment,
environmentFile,openFirewall}`). The repo's `services.litellm-proxy`
(system) and `litellm-proxy` (home-manager) are separate in-tree surfaces
layered on the package — check the upstream module's option set and yaml
schema before inventing raw-config options (grep recipes + rationale:
`nixpkgs-source.md`, "Grep option definitions in the pinned sources").

## Delivery paths (core 0.4)

Worked example — litellm: `services/litellm-proxy.nix` is a NixOS module
imported by server-nike (active) and laptop-p16 (inert while it runs
CachyOS); `packages/litellm-proxy/home.nix` is a user-service module
imported by `users/nicky/nicky-hm.nix`, enabled only `isP16 && isCachyOS`,
and served on p16 by the standalone flake in `~/.config/home-manager/`
(own lock). Three paths, one software — the locks are independent, so
compare the pins per path (2026-12-03: all three differ — nixpkgs,
home-manager, nixpkgs-unstable; the nixpkgs inputs float on a branch in both
flake.nix files, so pins move on every lock update — re-check, don't
remember).

## Version pinning (core 0.5)

Per-path pins from the locks: `nixpkgs-source.md` ("The three channels",
"Revs from the lock"). Record the pinned version for *each* path that
matters; paths can pin different versions — say so.

## Conventions (core 2.A)

- Nix: generated JSON per `nix-gotchas.md` item 4 (`jsonFile`, not
  `builtins.toJSON`); secrets per item 5 (agenix only); placement:
  `services/` / `apps/` / `hosts/<host>/` following neighbours.

## Static checks (core 3.1)

- changed Nix files: `nix fmt -- --check <files>` (then `nix fmt <files>`) —
  pass files to `nix fmt`, never `.`; `statix check` (exit 1 on warnings —
  compare against the pre-change baseline), `deadnix .` (a directory is fine
  there, but it exits 0 even when it reports dead code — gate on `statix`;
  direnv activates the repo devShell, otherwise run under `nix develop -c`).
  Canonical formatting rule: `nix-gotchas.md` item 6;
- repo: `nix flake check`; static-only pass with `--no-build` (it skips
  building `checks.*` — namaka, nix-unit, shellcheck …; the host
  configurations are *evaluated* in both modes, never built by that check);
- affected host(s): `nix build
  .#nixosConfigurations.<host>.config.system.build.toplevel --no-link
  --print-out-paths`;

## Apply (core 3.3)

`home-manager switch --flake …` / `sudo nixos-rebuild switch --flake ./`
(after the `validate-command` skill's checks).

## validate-command parameter traps (Nix)

- `sudo nixos-rebuild switch --flake ./` — acts on **the machine you're on**,
  whole system. Prefer `dry-activate` first; rollback: `--rollback`. It is not
  a tool for configuring *other* hosts — those are
  `nix build .#nixosConfigurations.<host>.config.system.build.toplevel --no-link --print-out-paths`
  (static; the plain form drops a `result` symlink in your cwd) plus the
  user's rebuild over there.
- `home-manager switch --flake <flake>` — acts on the current user of the
  agent's machine. Note *which flake*: on CachyOS boxes it is the standalone
  `~/.config/home-manager`, not this repo.
- `nix flake update` — bumps **all** inputs of **this flake** → version drift
  for every host in the fleet. Scope it: `nix flake update <input>`.
- `nix-store --gc` / `nix-collect-garbage` / `nix store gc` — destroys
  generations, including rollback targets. Never run unless the user
  explicitly asked.
- `nix profile install/remove/upgrade` — mutates the **user** profile
  (`~/.nix-profile`), not the system; a `home-manager switch` does not undo
  it. Look first: `nix profile list`.
- `agenix` / age operations — secrets; irreversible. The age keys live on the
  key-store machine:
  `~/code/llm-harness-plugins/configure-software/skills/configure-software/references/nix-gotchas.md` item 5.
