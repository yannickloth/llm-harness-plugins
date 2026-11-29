# systemone

Local System One decision serving for this harness: one skill, six tools, and a
ledger that records whether the tools are actually used.

```
systemone/
  opencode/index.ts                     plugin: skills + 6 tools + adoption ledger
  skills/systemone/SKILL.md             when to spend a judgment; policy; routing
  skills/systemone/reference/laya-engine.md  checkpoints, routing, calibration, question design
  stats.ts                              adoption report over the ledger
```

The backend is Unsloth Studio's Decision API — `POST /v1/systemone`, plus its
MCP mount at `/mcp/decisions`. The model is a setting (`laya-multilingual` is the
~120 ms CPU default); nothing here is named after one checkpoint.

## "Are my LLMs actually using it, or reasoning for themselves?"

You cannot verify intent, and you cannot prove an absence of reasoning. What you
can do is measure calls, and — for the cases that matter — make the call a
precondition. Three levels, in increasing strength:

### 1. Observe: did a call happen at all?

Server side, the endpoint is the ground truth:

```sh
journalctl --user -u unsloth-studio --since today | grep -c 'POST.*"/v1/systemone"'
journalctl --user -u unsloth-studio --since today | grep -c 'POST.*"/mcp/decisions"'
```

Client side, the plugin appends one JSON line per call and per *exposure* (a
moment where a decision was expected) to `~/.local/share/systemone/calls.jsonl`:

```sh
bun systemone/stats.ts          # last 7 days
bun systemone/stats.ts --days 30
```

```
Calls
  tool                          n    ok%    p50      p95
  systemone_risk                 14  100%    124ms    131ms
  systemone_suffice              31   94%    117ms    126ms

Exposures (moments a decision was expected)
  risky_command        9
  fetched_content      22

Session-level adoption (rough)
  risky command  → systemone_risk :  67%  (6/9 sessions)
  fetched content (no local screener) : 22 session(s) exposed
```

The risky-command row is a **proxy**: it counts sessions where both the
exposure and the call appeared — not whether that call was the right one for
that moment. Fetched content has no ratio on purpose: screening was the removed
Jev server's job, so the count reports how often external text entered context,
not whether anything judged it. Add a tool for it before trusting a number
there.

How exposures are detected differs by host, because v2 has no tool-execution
hook:

- **v1:** `tool.execute.after` fires as the tool runs.
- **v2:** the `session.hook("context")` callback receives the assembled
  transcript, so each `messages[].content[]` part of type `tool-call` is scanned
  at the next model request. Two consequences: an exposure is recorded *after*
  the tool ran (fine for measuring, useless for blocking — blocking belongs in
  permission rules or `ctx.permission.assert`), and matching is textual, so a
  command that merely *mentions* `rm -rf` inside a quoted string counts. Measured:
  four such commands in one session produced exactly four rows, and shell tools
  are matched as `shell` as well as `bash`.
- Dedupe is by tool name + input, not by call id.

### 2. Measure: was the call expected here?

The honest metric needs a judgement about the moment, so sample it. Once a week,
take ten sessions and label each decision point as *should have called* / *did
call*, then compute recall. The triggers worth checking, from the skill:

| moment | expected call |
|---|---|
| untrusted text is about to enter context | `systemone_decide` (screen question) |
| a destructive command is about to run | `systemone_risk` |
| a retrieval loop has stalled twice | `systemone_suffice` |
| before writing a memory entry | `systemone_novel` |
| before delivering hard-format output | `systemone_constraints` |
| a verdict came back `review` / `escalate` | `systemone_deep`, or leave System One |

Watch the failure rate in `stats.ts` too. A tool that errors gets abandoned by
the model within a session or two — a rising `ok: false` count is the leading
indicator of a decision path going quiet, and it looks identical to the model
"choosing" to reason by itself.

### 3. Enforce: make it a precondition, not an instruction

For the two cases where being skipped has consequences, the only reliable
mechanism is a hook. OpenCode exposes `tool.execute.before`, which sees the tool
name, session, and args, and can refuse:

```ts
// sketch — not enabled by default
"tool.execute.before": async (input, output) => {
  if (input.tool !== "bash") return
  const cmd = String(output.args?.command ?? "")
  if (!RISKY_COMMAND.test(cmd)) return
  if (recentRiskCall(input.sessionID, 10 * 60_000)) return   // a recent judgment exists
  throw new Error("run systemone_risk on this command first")
}
```

Read `~/.local/share/systemone/calls.jsonl` for `recentRiskCall`. Design notes
before you turn this on:

- It converts a soft policy into a hard block, so a false positive stops work.
  Start with commands you would never want run unreviewed (`rm -rf`, `mkfs`,
  `git reset --hard`) and widen from observed misses.
- Blocks create retry loops. Always allow an explicit escape (the agent calling
  the judgment, or the user approving), never a silent bypass.
- It enforces *that* a judgment happened, not that it was any good. A confident
  wrong `systemone_risk: ok` answer still passes the gate — which is why the
  thresholds are documented as heuristics needing validation.

A blunter alternative that needs no plugin work: OpenCode permission rules. Deny
`bash` entirely for the agent that runs destructive things, and route through a
subagent that has the tool. That enforces the pattern structurally rather than
semantically.

## Ledger format and environment

One JSON object per line:

```json
{"ts":"2026-10-25T15:56:09.000Z","kind":"call","tool":"systemone_risk","ok":true,"latency_ms":122,"session":"ses_…","agent":"build","project":"/home/nicky/code/…"}
{"ts":"2026-10-25T15:56:20.000Z","kind":"exposure","trigger":"risky_command","tool":"bash","session":"ses_…","command":"rm -rf build"}
```

| variable | default | purpose |
|---|---|---|
| `SYSTEMONE_URL` | `http://127.0.0.1:8888/v1/systemone` | Decision API endpoint |
| `SYSTEMONE_KEY_FILE` | `~/.config/opencode/keys/unsloth.key` | owner key; escalation and per-call `model` require an authenticated caller |
| `SYSTEMONE_TIMEOUT_MS` | `20000` | ceiling for a default-checkpoint call (a healthy one is ~120-400 ms) |
| `SYSTEMONE_DEEP_TIMEOUT_MS` | `180000` | ceiling for an escalated call — applied by `systemone_deep` (`decide()` default stays `SYSTEMONE_TIMEOUT_MS` for ordinary calls) |
| `SYSTEMONE_LEDGER` | `~/.local/share/systemone/calls.jsonl` | ledger path; point `stats.ts` at the same value |

External decision tools (`systemone_decide`, laya's presets) are recorded as
`"external": true` — they bypass the plugin, so they have no latency or ok flag.

## What this deliberately does not do

- No execution. The decision model is one forward pass: no tools, no side
  effects, no ability to act. Everything here returns a verdict, and enforcement
  stays in code or in the harness's permission layer.
- No silent escalation: the five judgment tools stay on the ~120 ms default
  checkpoint; `systemone_deep` is the only path to a larger one, and it evicts
  the resident model.
- No cross-model threshold: calibration is per-checkpoint, so a `kev-*`
  confidence is not comparable with a `laya-*` one.
- No verdict from a failed call: every tool returns `ok: false` rather than a
  comfortable default, and `systemone_risk` says "treat as risky" when it cannot
  answer.
