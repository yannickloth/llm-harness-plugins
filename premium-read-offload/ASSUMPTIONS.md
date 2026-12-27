# premium-read-offload — Assumptions

OpenCode plugin that keeps bulk file reads and boilerplate generation out of a
premium subscription session (Kimi K3, GLM-5.3, GLM-5.3-Flash). A hard gate in
`tool.execute.before` blocks unbounded `read` and plain `cat/head/tail/less/more`
on premium sessions, redirecting to the `offload-read` tool. `offload-read` and
`code-write` run a persistent cheap `proxy/08-l-warrant-officer` worker via child
`opencode run` (one resumed session per corpus fingerprint, so provider prefix
caching serves follow-ups). Worker answers are mechanically citation-verified
(Java `CitationVerifier`) and returned as a JSON provenance contract.

## OpenCode API (hooks used, v1 vs v2, version sensitivity)

- v2 entry: `id` + `setup(ctx)`; v1 served through `server(input, options)` as a function-form factory (opencode 1.x).
- v2 hooks used: `ctx.session.hook("prompt")` + `ctx.session.hook("context")` (record session model), `ctx.tool.hook("execute.before")` (gate; throw = block), `ctx.tool.transform` (4 tools), `ctx.agent.transform` (register worker agents inline).
- v1 hooks used: `chat.message` (record `input.model.{providerID,modelID}` per session), `tool.execute.before` (`input.tool`, `output.args`; throw = block), `config` (register agents inline on the `agent` map), `tool` map (4 tools).
- ✅ v2 model arming **verified empirically** (live 2.2.5 probe, 2026-11-06): the `context` hook event carries `{ sessionID, model: { id, providerID, variant }, system: [{type, text, …}], messages, options, agent, tools }` — the plugin's read (`model?.providerID`, `model?.modelID ?? model?.id`) matches (the model field is `id`, covered by the fallback). So v2 sessions DO get recorded and the gate arms.
- ⚠ The v2 `prompt` hook does **not** carry a model (probe payload: `{ sessionID, messageID, prompt: {text, files, agents, skills}, metadata, delivery }`) — the prompt-hook model read is inert; all model recording happens in the context hook.
- ⚠ v2 root anchor `ctx.location?.project?.canonical ?? ctx.location?.directory` has no null guard; both undefined → `path.resolve(root, ...)` throws in tools/hooks.
- v1 fail-open contract: any infrastructure error in the gate (java missing, CLI error) is swallowed and the read allowed; only an Error whose message starts with `PREMIUM_READ_OFFLOAD` (the deliberate block) re-throws.
- `read` tool args assumed to be `{ filePath, offset, limit }` (with `file_path` fallback); `bash` args `{ command }` (with `cmd` fallback).
- Worker agents assumed invocable via `opencode run --agent <name>`; an unregistered or `subagent`-mode agent makes opencode warn and fall back to the default agent (citation prompt dropped, all answers tagged unverified).

## Environment (env vars, PATH, OS/process)

- `java` on PATH must be JDK 25 (classes compiled with `--release 25`; committed in `build/classes`, no build step required).
- `opencode` on PATH (worker transport is a child `opencode run`).
- `jq` on PATH for `evals/run.sh` only (not needed at runtime).
- Env vars (defaults): `LLMHP_PREMIUM_OFFLOAD` (kill switch, `"0"` disables), `LLMHP_OFFLOAD_WORKER_MODEL` (`proxy/08-l-warrant-officer`), `LLMHP_OFFLOAD_READER_AGENT` (`bulk-reader`), `LLMHP_OFFLOAD_WRITER_AGENT` (`code-writer`), `LLMHP_OFFLOAD_MIN_LINES` (`1000`), `LLMHP_OFFLOAD_ZAI_MIN_LINES` (`400`), `LLMHP_OFFLOAD_TARGETED_MAX` (`2000`), `LLMHP_OFFLOAD_MIN_WORTH_LINES` (`200`), `LLMHP_OFFLOAD_TIMEOUT_MS` (`180000`), `LLMHP_OFFLOAD_TTL_DAYS` (`14`), `LLMHP_OFFLOAD_DATA_DIR` (else `$XDG_RUNTIME_DIR/premium-read-offload`, else `os.tmpdir()/premium-read-offload`).
- ⚠ `LLMHP_NO_SUBSPAWN`: `safeSpawn` does NOT set it on the worker child (only `spawnDetached` does), so the `code-write` subprocess guard never fires for worker children, and `offload-read` has no such guard at all — a worker session can in principle re-invoke offload tools and spawn nested `opencode run` children (bounded only by the worker model's behavior).
- `XDG_DATA_HOME`/`XDG_RUNTIME_DIR` semantics assumed (XDG-compliant platform, typically Linux).
- ⚠ Worker timeout (180 s default) only races the promise; the child `opencode run` process is not killed on timeout and keeps running (and spending) past the cap.

## Filesystem & layout (paths, anchoring, formats)

- Project state under `<root>/.premium-read-offload/` (root = `worktree ?? directory` in v1, ctx root in v2): `.sessions/<sessionId>.json` (last model per session), `.workers/<corpusHash>.json` (fingerprint → worker session id), `.permits/<session>__<hash>.json` (one-shot direct-read permits), `metrics.jsonl` (append-only telemetry).
- All writes WAL-atomic (tmp → fsync → ATOMIC_MOVE, REPLACE_EXISTING fallback); metrics append is a single non-atomic `FileChannel` append.
- Corpus fingerprint: `path:size:mtimeMillis` per path, joined; key = 64-bit polynomial hash; stored fingerprint is compared on lookup (changed corpus = miss, stale session never resumed).
- Worker session ids are opencode `ses_...` strings extracted from the first JSON event of `opencode run --format json` output (newline-delimited events, top-level `sessionID`; text parts `{"type":"text","part":{"text":...}}`).
- Corpus and worker prompts go on the child's stdin, never argv (E2BIG / `MAX_ARG_STRLEN` guard).
- Worker data home: `XDG_DATA_HOME` is repointed at the isolated worker dir; `auth.json`/`account.json` are symlinked (copy fallback) from the real `~/.local/share/opencode/` into it — without this the built-in provider 401s.
- ⚠ Worker sessions in the isolated data home are pruned by record TTL only; the underlying opencode sessions themselves are never deleted and accumulate until `$XDG_RUNTIME_DIR` is cleared.
- Encodings: UTF-8 (Java I/O explicit; TS reads/writes utf-8).
- `CitationVerifier` reads cited files with `Files.readAllLines(UTF-8)`: ⚠ non-UTF-8 corpus files make every citation of that file `unreadable` (fail-safe, all tagged unverified).

## External services

- LiteLLM rank gateway via the `proxy/08-l-warrant-officer` rank (or `LLMHP_OFFLOAD_WORKER_MODEL`) — authenticated through the linked `auth.json` / `litellm-proxy.key`; no other network calls.
- Assumed: provider prefix cache serves resumed-session follow-ups near-free (design §5; empirically verified 2026-09-13 against the DeepSeek backend: 99.6% cache hit on turn 3). ⚠ The worker now runs on `proxy/08-l-warrant-officer` (local Qwen4-35B-A3B fast lane :8082) — prefix-cache behaviour there is unverified.
- Assumed: premium subscriptions (Kimi Allegretto, ZAI GLM Coding Plan) gate on the provider/model pair as configured; no quota API is consulted (open-loop by design).

## Configuration (opencode.jsonc)

- ⚠ Root `opencode.jsonc` registers neither the plugin nor the agents. `opencode.json.sample` registers `./premium-read-offload/opencode` plus agents `bulk-reader` and `code-writer` (`mode: "all"`, `model: "proxy/08-l-warrant-officer"`, read-only permissions) — the plugin is inert without an equivalent config.
- If the agents are NOT pre-registered in the config, the plugin registers them inline from `agents/*.md` — and the md frontmatter says `mode: subagent`, which re-triggers the `opencode run --agent` fallback (default agent, citation prompt dropped) that design §14g fixed for the sample config only.
- Worker model must be reachable under the linked auth; a 401 surfaces as `worker produced no text output`.
- Gate provider/model list is hardcoded in Java (`kimi`, `kimi-for-coding`, `zai`, `zai-coding-plan` providers; model-id prefix stems `k3`, `kimi-k3`, `kimi-for-coding`, `glm-5.3` with a `-free`-suffix exclusion). Rank-ladder sessions use the `proxy` provider with the rank name as modelID: the gate treats `15-r-lieutenant-colonel`, `15-r-lieutenant-colonel-v`, `14-r-major`, `14-r-major-v` as premium (their deployments draw Z.ai/Kimi subscription quota; stems also match explicit served ids containing them), and `-free` ids never gate. All local ranks are free/ungated (legacy `04-l-sergeant`/`10-l-second-lieutenant`, fast-lane `08-l-warrant-officer*`, deep `11-l-lieutenant*`), as are cash models (`deepseek-*`). ⚠ `proxy` sessions take the lower Z.ai threshold (400) because the rank may mix pools — a Kimi-backed turn is gated earlier than its 1000-line default (conservative: one cheap offload). The Kimi Code subscription models `kimi-for-coding`/`kimi-for-coding-highspeed` DO gate (stems — previously dormant via substring `k3`); the free catalog variant `glm-5.3-flash-free` does NOT gate (previously wrongly gated — it contains `glm-5.3`).

## Concurrency (locks, multi-instance, atomicity)

- Each CLI call is a fresh JVM; state correctness relies on per-file atomic renames.
- One-shot permit consumption is a check-then-delete: safe across processes because `Files.delete` is the atomic consume (second caller gets false).
- The permit is consumed only by a read the gate would otherwise BLOCK (consumption moved behind the block decision, 2026-11): targeted/small/free-tier reads of the permitted path no longer eat the one-shot grant.
- ⚠ No lock on `.premium-read-offload/` across opencode instances: two instances recording the same session or offloading the same corpus race on the same files (atomic renames prevent corruption; worker-set last-writer-wins).
- Worker child processes are not tracked after spawn (no handle kept); a timeout leaves them running.
- v1 spawns one JVM per `chat.message` for `record-model` (no dedup); v2 dedups per session+model but never cleans the dedup map (no session-deleted handling).

## Data & LLM behavior (trusted formats, model assumptions)

- Worker output format trusted: `opencode run --format json` NDJSON events with `sessionID` and `type:"text"` parts; no text → error surfaced to the agent.
- Premium model detection is prefix-stem matching on the lowercased model id (stems `k3`, `kimi-k3`, `kimi-for-coding`, `glm-5.3`; ids ending `-free` excluded) — a future model starting with an unrelated name is treated as non-premium; any future `-free` variant is ungated.
- Gate thresholds are line counts: Kimi 1000, ZAI 400, targeted cap 2000 (`limit`); offset-only reads (no `limit`) count as targeted only when the remaining span `lineCount - (offset-1)` fits the cap — `read(offset: 1)` of a large file now blocks (fixed 2026-11; unknown line counts still fail open as targeted).
- ⚠ Bash gate splits chains on `;`/`&&`/`||` (quote-aware) and evaluates each part; a chain is allowed only when every part passes (`echo hi; cat bigfile` now blocks). ⚠ Multiple file args to `cat` are still not detected as ambiguous (first file only, though the docstring promises empty for multiple files).
- Bash `bounded` detection: numeric `head/tail` counts (`-100`, `-n 100`, `--lines=100`, `-c 10`) and all `less`/`more` invocations count as targeted.
- ⚠ `decide-read` fails closed when the file exists but line counting throws (blocks with `-1 lines`); `decide-bash` fails open on the same condition — inconsistent with the documented fail-open stance.
- Worth-it guard: cache hit → always offload; trivial metadata questions (regex list) → never offload; cold worker + corpus < 200 lines → skip (`{skipped:true}` returned).
- Citation contract trusted from the worker model: `[cite: <path>:<start>[-<end>] "<exact quote>"]`; verification checks the quote exists in the cited range (whitespace-collapsed) — a "verified" citation proves text presence, not claim truth. Answers without citations get `[unverified: no citations found]`.
- `code-write` trusts the reference file's conventions; generated output has markdown fences stripped (regex also strips any inner fence lines) and is written to `target` without further review machinery.
