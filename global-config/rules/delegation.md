<!-- Change Driver: AGENT_INVENTORY -->
<!-- Changes when: delegation practices or agent structure change -->
<!-- Lazy-loaded reference file — load on demand when writing an agent prompt or delegating a task. Not injected by default. -->

# Delegation & Agent Structure

## Prompt / Delegation: required fields

Before writing any agent prompt or delegating a task, verify all four fields are present. If any is missing, ask — do not invent or assume.

| Field | Question it answers |
|-------|---------------------|
| **Task** | What must be done? |
| **Audience** | Who will use or read the output? |
| **Output goal** | What should the result look like / achieve? |
| **Constraints** | What must NOT happen? (scope limits, forbidden actions, format restrictions) |

**System prompt structure (contract format):**
- Role — 1 line
- Success criteria — bullets
- Constraints — bullets (lead with these)
- Uncertainty handling rule
- Output format specification

**User prompt structure:**
- `INSTRUCTIONS` — what to do
- `CONTEXT` — background the agent needs
- `TASK` — the specific ask
- `OUTPUT FORMAT` — shape of the expected result

**Quality gates before sending:**
1. Does the prompt tell the agent what NOT to do?
2. Is the output format unambiguous?
3. Would a wrong-but-plausible answer satisfy the prompt as written? (If yes, tighten constraints.)
4. Is uncertainty handling specified?

## When Creating or Editing Agents / Skills

| Rule | Detail |
|------|--------|
| ✗ before ✓ | List prohibitions first; capabilities second |
| Explicit scope limits | State what is out of scope, not just what is in scope |
| No implicit defaults | If behavior is undesired, forbid it explicitly — do not assume the agent will infer |
| One constraint per line | Do not bundle multiple prohibitions into a single sentence |

## Agent Model Selection

Models are rank names (`proxy/<rank>`) on the LiteLLM rank gateway — pure abstractions over the model holding the slot; the model behind a rank can change without touching agent config. **Seat each agent on the lowest sufficient rank that can consistently and faithfully do its job — else escalate until one can.** Never silently escalate to a higher rank — state the trade-off and ask.

| Task type | Rank |
|-----------|------|
| Mechanical / fast work: formatting, syntax/xref/citation checks, simple classification, drafting, prose/style/naturalization, fix loops, long-form generation, research scanning | `proxy/08-l-warrant-officer` (Qwen4 fast lane) |
| Deep reasoning / formal proofs / math / adversarial or domain-critical audits / language-accuracy and translation fidelity / model building / synthesis | `proxy/11-l-lieutenant` (NemoChonk) |
| Reads rendered figures / images / PDFs | the rank's `-v` sibling (fast checker → `proxy/08-l-warrant-officer-v`, deep visual judgment → `proxy/11-l-lieutenant-v`) |
| Parallel fan-out (N > 1 at once) | explicit paid cloud rank (`12-r-captain` and above) selected per task; do not create an agent default above `11-l-lieutenant` |

**Hard contracts:**

- **Every local rank is sequential-only.** `08-l-warrant-officer` (Qwen4 llama.cpp :8082) and `11-l-lieutenant` (NemoChonk Strata :8080), plus legacy utility ranks `04-l-sergeant`/`10-l-second-lieutenant`, sit on single-slot local backends: parallel fan-out queues and queued requests time out. There is no free parallel-safe rank any more; run local agents one at a time, and use an explicitly selected paid cloud rank when N > 1 truly requires concurrency.
- **Fast lane vs deep lane.** `08-l-warrant-officer` is the fast Qwen4-35B-A3B model: strong enough for mechanical transforms, formatting, generation and prose work, but weaker on hard reasoning, science/knowledge, agentic coding and multilingual nuance. Seat anything correctness-critical or judgment-heavy on `proxy/11-l-lieutenant` (NemoChonk-Nano-95B-A7B), which is slower (local Strata decode ~9 tok/s) but much stronger on reasoning, formal/math/science and adversarial audits.
- **Plain ranks are text-only by contract.** Vision is exposed only through the `-v` sibling ranks; no caller may expect images from a plain rank (that is what lets a rank's model be swapped freely).
- **Nothing defaults above `11-l-lieutenant`.** `12-r-captain`, `14-r-major`, `15-r-lieutenant-colonel*`, and unranked paid ids are explicit per-task escalation only, never an agent default.

**Rationale:** silent escalation wastes single-slot local time and can block all work when queued passes time out. Route before continuing.
