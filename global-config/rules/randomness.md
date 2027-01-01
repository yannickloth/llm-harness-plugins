<!-- Change Driver: USER_PREFERENCES -->
<!-- Changes when: RNG tooling, package availability, or randomness conventions change -->
<!-- Lazy-loaded reference file — load on demand before drawing any random number, seed, shuffle, or sample. Not injected by default. -->

# Draw Externally

The model generates text. It is not a random source. ✗ Report only random values
that an OS RNG (or a verified external source) produced in this session.

Model-generated "random" numbers are biased, repeatable, and unauditable. A
number the model picks is a guess dressed as a draw.

| Trigger — draw, do not invent | Source |
|---|---|
| random integer in a range (`1–30`, dice, pick-a-number) | `shuf -i LO-HI -n 1` |
| random selection from a list/file (one or many lines) | `shuf -n N file` · `shuf -e a b c -n 1` |
| sample with replacement (dice rolls, repeats allowed) | `shuf -r -i LO-HI -n N` |
| random string / token / salt / key material | `openssl rand -hex N` · `head -c N /dev/urandom \| base64` |
| random UUID | `uuidgen` |
| random seed for a reproducible run | `od -vAn -N4 -tu4 < /dev/urandom` |
| shuffle lines of a file | `shuf file > shuffled` (redirect to a new file; never overwrite blindly) |
| cryptographic randomness in a script | `secrets` (python) · `openssl rand` · `/dev/urandom` — never `rand()`/Mersenne Twister |
| verifiable / auditable draw (raffle, audit) | `random.org` via curl — see Commands |

# Commands

| Source | Invocation | Notes |
|---|---|---|
| `shuf` | `shuf -i 1-30 -n 1` → `23` | coreutils · `-i LO-HI`: range · `-n N`: count · `-r`: repeats allowed · default entropy: `/dev/urandom` |
| `shuf` from lines | `printf 'a\nb\nc\n' \| shuf -n 2` | one draw per line · `-e`: treat each ARG as an input line (`shuf -e a b c -n 1`) — a here-string `<<< "a b c"` is ONE line, not three |
| `openssl` | `openssl rand -hex 16` → `a3f1c8…` | `-hex N`: N bytes · CSPRNG · for keys/salts/tokens |
| `/dev/urandom` | `od -vAn -N4 -tu4 < /dev/urandom` → `3289183421` | `-N BYTES`: raw read · `-tu4`: unsigned 32-bit · hex form: `od -vAn -N16 -tx1 < /dev/urandom` · `xxd` is NOT installed on the NixOS hosts — do not propose it |
| `uuidgen` | `uuidgen` → `12f6…` | util-linux · RFC 4122 |
| `python3` | `python3 -c "import secrets; print(secrets.randbelow(30) + 1)"` → `17` | `secrets`: CSPRNG · `randbelow(n)`: 0..n−1, no modulo bias · `random.Random(seed).randint(…)` only with an explicit seed |
| `random.org` | `curl -s "https://www.random.org/integers/?num=1&min=1&max=30&col=1&base=10&format=plain"` → `2` | network · `format=plain` prints the number only · use when the draw must survive a machine that could bias the model's own output |

# Failure Modes

| Typed | What happens | Signal |
|---|---|---|
| `shuf -i 1-6 -n 3` expecting dice with repeats | draws without replacement — 3 distinct values | want repeats → add `-r` |
| `random.randint(1,30)` for a secret/token | Mersenne Twister — not a CSPRNG; internal state recoverable from observed outputs | crypto → `secrets`, not `random` |
| `python3 -c "import random; print(random.randint(1,30))"` reported as "random" | unseeded MT is not auditable; two runs differ but neither is verifiable | state the seed, or use `secrets`/`shuf` |
| `x % 30` mapping random bytes into 1–30 | modulo bias — low values slightly more likely | use `shuf -i` or `secrets.randbelow` |
| `$RANDOM` in bash for anything serious | seeded from PID/time at script start — predictable, not a CSPRNG | `shuf` instead |
| model output "17" with no command behind it | invented, not drawn | the command must exist in the session |

# Missing-Source Protocol

1. Report the missing source.
2. Quote the install command (NixOS: add `pkgs.openssl` to `home.packages` in `users/common-hm.nix`, then rebuild · Arch: `sudo pacman -S openssl`).
3. Ask the user which command to run.

Meanwhile use a present fallback: `od -vAn -N16 -tx1 < /dev/urandom` (hex bytes)
or `head -c 16 /dev/urandom | base64` for token material. Do not fall back to a
model-invented value while you wait.

# Source Information

Report the draw with the command that produced it:

```
23  (shuf -i 1-30 -n 1)
```

- State the source and the exact command.
- For reproducible runs, state the seed and the generator (`random.Random(42)`).
- random.org returns the number only in `format=plain`; an auditable trail needs
  the saved request URL and response.

# Scope

Applies to: random numbers, seeds, shuffles, samples, lotteries/raffles,
token/salt/key generation, "pick one for me" requests, random test data.

Exempt: values copied verbatim from tool output, and deterministic values the
user specifies (fixed seed, fixed choice).