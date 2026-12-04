# Pinned sources and versions

Everything here was verified against this repo's flake (nodes-format
`flake.lock`) on laptop-p16. Run from the repo root.

## The three channels
- `nixpkgs` = nixos-26.05 (stable base for everything).
- `nixpkgs-unstable` = the AI-tooling overlay
  (`overlays/ai-unstable.nix`, consumed via `users/ai-pkgs.nix`) plus the
  uv2nix/pyproject toolchain and the hermes-agent build
  (`flake.nix:33-41,61`).
- `home-manager` = release-26.05.

Check which channel a package comes from before quoting its version — the
overlay swaps specific packages to unstable.

## Revs from the lock
The repo's `flake.lock` and standalone `~/.config/home-manager/flake.lock` are
both v7 **nodes** format (the classic `locks` layout appears only in older
locks). Follow the root's input indirection — flake.lock numbers colliding
inputs (`nixpkgs_2`, `nixpkgs_3`, …), and in these locks the bare `nixpkgs`
node is **agenix's nested copy, not the root pin** (reading it directly
compares the two locks as if they pinned the same rev — they do not):

```sh
jq -r 'if .nodes then .nodes[.nodes.root.inputs.nixpkgs].locked.rev
        else .locks[.locks.root.inputs.nixpkgs].locked.rev end' flake.lock
```

## Store path of a pinned flake input (the resolver)
Re-fetch the locked rev; the result dedupes to the same store path the flake
eval already materialized (no download if the input is in the store):

```sh
SRC=$(nix eval --raw --impure --expr 'let
  lock = builtins.fromJSON (builtins.readFile ./flake.lock);
  L = (if lock ? nodes then lock.nodes else lock.locks);
  # root.inputs gives the node name the root actually uses (e.g. "nixpkgs_3");
  # getAttr because Nix has no dynamic attribute access on sets
  l = (builtins.getAttr L.root.inputs.<name> L).locked;
in builtins.fetchTarball { url = "https://api.github.com/repos/${l.owner}/${l.repo}/tarball/${l.rev}"; }')
```
- `<name>` = `nixpkgs`, `nixpkgs-unstable`, `"home-manager"`, `namaka`, …
- Returns a plain store path (`fetchTarball` returns a string, no `.outPath`).
- Import form: `(import $SRC { config.allowUnfree = true; })` for package
  evaluation — it matches what `nix build .#…` does in this repo (the repo sets
  `allowUnfree` at `flake.nix:49,58`). `(import $SRC {})` evaluates `lib.*` and
  free packages; an **unfree package throws at eval**
  (`Refusing to evaluate package 'spotify-…' … because it has an unfree license`),
  it does not warn — pass `{ config.allowUnfree = true; }` for those. Both
  trees are bare — plain `import` works, no `callPackage` wrapper needed.
- `HM=` is the same resolver for `"home-manager"` — set it explicitly:
  ```sh
  HM=$(nix eval --raw --impure --expr 'let
    lock = builtins.fromJSON (builtins.readFile ./flake.lock);
    L = (if lock ? nodes then lock.nodes else lock.locks);
    l = (builtins.getAttr L.root.inputs."home-manager" L).locked;
  in builtins.fetchTarball { url = "https://api.github.com/repos/${l.owner}/${l.repo}/tarball/${l.rev}"; }')
  ```
  Its `modules/` (the home modules) sits at the tree root — verified:
  `$HM/modules/default.nix`. The **NixOS-side module is `$HM/nixos/`**
  (`flake.nix`: `nixosModules.home-manager = ./nixos`); `$HM/home-manager/`
  is the `home-manager` CLI package, not the module.
- If the input is not in the store yet, this downloads from api.github.com —
  some hosts restrict that DNS; materialize via any repo flake eval on a
  machine with connectivity, or run the resolver there.

Verified examples:
```sh
SRC=$(nix eval --raw --impure --expr 'let lock = builtins.fromJSON (builtins.readFile ./flake.lock); L = lock.nodes; l = (builtins.getAttr L.root.inputs.nixpkgs L).locked; in builtins.fetchTarball { url = "https://api.github.com/repos/${l.owner}/${l.repo}/tarball/${l.rev}"; }')
nix eval --impure --expr "(import $SRC {}).lib.version"
# → "26.05pre-git" (2026-12-03: root pin f6840765…, dedupes to
# /nix/store/7a1qazqnjxksfsambziwvyjpycngmyw6-source — no download)
```

**Never pick a nixpkgs store path by eye.** The store holds several
`-source` nixpkgs revisions (every `nix flake update` adds one); the version
string alone does not distinguish them. (Verified: one stale 26.05 revision
carries litellm 1.82.3 while the pinned one carries 1.86.0.)

## Package version (once `$SRC` is the nixpkgs source)
```sh
nix eval --impure --expr "(import $SRC { config.allowUnfree = true; }).<attr>.version"
# e.g. ...).litellm.version  →  "1.86.0" on the pinned 26.05
```

## Resolved value of an option on a specific host
```sh
nix eval .#nixosConfigurations.<host>.config.<option.path>
```

## Grep option definitions in the pinned sources
```sh
# nixpkgs option definition (type, default, docstring sit in the same block).
# Use the LEAF option name, never the dotted path: `services.litellm = lib.mkOption`
# matches nothing (modules declare `services.litellm = {`), and plain `mkOption`
# misses enable/package declarations → include mkEnableOption and mkPackageOption:
rg -n -B2 -A20 "^\s*<leafName> = lib\.mk(Option|EnableOption|PackageOption)" $SRC/nixos/modules
# the module file, if it is named after the module — modules live in category
# subdirs, so eyeballing one directory under-concludes. Whole tree + -type f
# (cifs is under tasks/filesystems/, ssh under programs/ — a services/ scope misses them):
find $SRC/nixos/modules -type f -iname '<name>.nix'   # → services/misc/litellm.nix, databases/postgresql.nix
# Module file names do not track option names: services.openssh → services/networking/ssh/sshd.nix,
# programs.ssh → programs/ssh.nix; some services are a directory with a default.nix.
# A name-based find false-negatives, so the leaf-name rg above stays the primary recipe.
# home-manager (HM) option definitions
rg -n -B2 -A20 "^\s*<leafName> = lib\.mk(Option|EnableOption|PackageOption)" $HM/modules   # $HM from the resolver above
```

## Pinned binary `--help`
```sh
B=$(nix build --no-link --print-out-paths --impure \
    --expr "(import $SRC { config.allowUnfree = true; }).<pkg>")
"$B/bin/<name>" --help
```
`--impure` is required: an absolute store path inside `--expr` is refused in
pure mode ("access to absolute path … is forbidden in pure evaluation mode").
An eval'd `outPath` is only a path string — the store path is **not
realized**; `nix build --no-link --print-out-paths` realizes it. For a big
interpreted package (litellm: closure ≈ 1.37 GB) that build is expensive, so
pull the closure from a peer that already has it. Peer caches are configured
by `roles/nix.nix` on the **NixOS** hosts (a CachyOS box has only
`cache.nixos.org`); the substituter names are Tailscale/MagicDNS names
(`laptop-xps:5000`, `laptop-hera:5000`, `laptop-p16:5000`) except
desktop-leto, pinned as a LAN IP (`192.168.178.36:5000`) — to pick *which*
local address reaches that peer, use `ip route get 192.168.178.36` (prints
`src <your-LAN-IP>`) or `ip -4 addr show`. `hostname -I` does **not** work
here: hostname is GNU inetutils, which has no `-I` (exit 64, "invalid option")
and its `-i` returns `127.0.1.1` from `/etc/hosts`, not a LAN address. Peer
caches are **read-only**: nix-serve is
`starman` + `nix-serve.psgi` with read routes only (`/nix-cache-info`,
`/*.narinfo`, `/nar/…`, `/log/…`) and `404` for anything else — no upload
route, so `nix copy --to http://<peer>:5000/ …` can never publish:
- probe: `nix store ping --store http://<peer>:5000/` (also `nix path-info`,
  `nix store ls` — flag note below);
- pull: `nix copy --from http://<peer>:5000/ --to file:///tmp/<name> /nix/store/<path>`
  (a plain `--to /tmp/<name>` is a *chroot* store target — the `file://` prefix
  is the file/binary-cache form; measured here: the `file://` form exits 0 and
  fills the target with `*.narinfo`/`nar`, the plain form builds a
  `/tmp/<name>/nix/store/…` tree and dies with `cannot add path '…' because it
  lacks a signature by a trusted key` on a box without the peers' keys; the
  destination is your choice, so a copy is a write, not a read),
- publish: `nix copy --to ssh://<peer> /nix/store/<path>` (SSH store, not the
  peer's :5000),
- "is it realized there?": local `nix store ls /nix/store/<path>`; remote
  `nix store ls --store http://<peer>:5000/ /nix/store/<path>`
  (`--from` is a `nix copy` flag; `nix store ls` takes `--store`).

## namaka snapshots (`tests/snapshots`)
Layout (verified):
```
tests/snapshots/<name>/expr.nix      # the expression to test
tests/snapshots/<name>/format.nix    # serialization: "json" (default) | "pretty" | "string"
tests/snapshots/_snapshots/<name>    # stored value; first line "#<format>"
tests/snapshots/_snapshots/.pending/ # namaka's staged snapshots (gitignored), read by `review`
```
The flake's `snapshots` check (namaka.lib.load) throws on any mismatch or
missing snapshot.

Regenerate after an intentional change:
- CLI (binary ships in nixpkgs — pinned, cached; `nix shell` needs
  `--extra-experimental-features 'nix-command flakes'` only where `nix-command`
  is not enabled — the repo enables it for NixOS hosts at `roles/nix.nix:91-93`
  and laptop-p16 in `~/.config/nix/nix.conf`, so the plain form works here;
  `pure-eval` is a different setting and does not gate it):
  ```sh
  nix shell nixpkgs#namaka --extra-experimental-features 'nix-command flakes' \
      -c namaka check    # wraps `nix flake check`; writes pending snapshots for failures
  nix shell nixpkgs#namaka --extra-experimental-features 'nix-command flakes' \
      -c namaka review   # reviews pending snapshots; accept/reject
  ```
  `check` is the wrapper around `nix flake check` that prepares snapshots for
  failed tests; `review` reads the pending set
  (`tests/snapshots/_snapshots/.pending/<name>`, which namaka gitignores) and
  does not run the check.
  `nixpkgs#namaka` resolves the **registry/channel** nixpkgs (here
  nixpkgs-unstable), not this flake's pin — fine for running the CLI, never
  for quoting a version (versions come from `$SRC`).
- Manual, for a failed `<name>` with format `"string"`:
  ```sh
  cd tests/snapshots/<name>
  { echo "#string"; nix eval --raw --impure --expr "$(cat expr.nix)"; } > ../_snapshots/<name>
  ```
  `--raw` matters: plain `nix eval` quotes the string and the snapshot then
  fails the `snapshots` check (verified byte-identical with `--raw`).
  (`"json"`: `#json` + the `builtins.toJSON` rendering, raw; `"pretty"`:
  `lib.generators.toPretty` rendering, raw.) `cmp` against the stored snapshot
  before replacing it; then re-run `nix flake check`.
