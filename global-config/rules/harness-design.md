<!-- Change Driver: DESIGN_METHODOLOGY -->
<!-- Changes when: harness cost/quality evidence or best practices evolve -->
<!-- Lazy-loaded reference file — load on demand when designing/modifying skills, agents, hooks, or gates, or when deciding instruction text vs mechanical checks. Not injected by default. -->

# Harness Design — Evidence-Based Rules

| Field | Value |
|-------|-------|
| Source | Geoffrey Vandiest, "What actually makes a coding-agent harness cheaper and better", 2026-11-25 |
| URL | https://vandiest.biz/post/2026/11/25/what-makes-a-coding-agent-harness-cheaper-and-better/ |
| Method | 19 controlled one-change experiments; fixed task (build one feature slice from an approved spec); two blind judge agents; cost + quality measured |
| Result | $5.57 → $1.81 per slice (−67%); quality held (mutation score 100%, real page-level integration test) |
| Corroboration | Matches Anthropic guidance: Claude Code best practices; "Harness design for long-running application development" (2026-03-24); "Harnessing Claude's intelligence" (2026-04-02) |

## What worked (measured, adopted)

| # | Rule | Evidence |
|---|------|----------|
| 1 | **Spec first — the spec is the plan** | 5/11 acceptance criteria without spec → 10–11/11 with it; largest single factor |
| 2 | Remove duplicate work: plan files, separate analysis passes | −14% cost, no quality loss |
| 3 | Keep tool output out of context (quiet build/test output) | −14% cost, −27% context |
| 4 | Mechanical gate > prose rules; use a proven tool (e.g. mutation testing) | Gate changed test behavior; 7 written rules had zero effect; home-made hooks failed |
| 5 | Scope gates to changed lines, not whole files | Whole-file scope → off-scope tests (11 of 12 in one run), +44% cost; changed-lines scope → 100% mutation score, 0 off-scope tests |
| 6 | Route to the lowest sufficient rank/model once a mechanical gate exists | Same quality floor at 56% of the cost (legacy measurement) |

## What had no effect

| Change | Evidence |
|--------|----------|
| Instruction length (−86% of a skill) | No cost or quality change; context is dominated by tool output, not instructions |
| Adding written rules (7 test-efficiency rules) | Model broke the very rules it was given |
| Paperwork (recap file, spec edits) | −2% = noise |
| Regrouping work | Batching tests→code +12%; parallel tool calls +37%; many small targeted commands +33% — all worse |

## What made things worse

| Anti-pattern | Evidence |
|--------------|----------|
| Sub-agent per command/tool call | +54% cost, >2× time |
| Home-made verification hooks | 2 versions, 2 defects, both blocked correct work; proven tool worked first try |
| Stale/contradictory instructions | 37% cost spread between identical runs |

## Implementation rules

The rules are **always imported where enabled**:
`global-config/includes/harness-rules.md` — projects add one
`opencode.json` `instructions` entry (see that file's header). Audit
workflow for a component: the `harness-design` skill
(`general-skills/skills/harness-design/`). This file is the evidence
record only — one opinion per concern, no duplication.

## Known tensions in this repo

| File | Tension |
|------|---------|
| `rules/operations.md` (Execution Efficiency) | "Batch operations" / "Parallel execution" contradict the measurements (+12% / +37%) — see note there |

## Method cautions (before citing the numbers)

| Caution | Detail |
|---------|--------|
| Noise floor | Differences <10% ≈ noise (baseline spread ±1.5%; contaminated instructions caused a 37% spread) |
| Scope | One task, one codebase (.NET/Blazor), mostly single runs — treat as strong indication, not proven mean |
| Session hygiene | Always-loaded text loads at session start — sessions must start on the commit under test, else measurements are void |
| Judges are models | Blind to builds and consistent, not ground truth |
| Evaluation is not free | Two judge agents ≈ $4.5 per experiment |
