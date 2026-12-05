---
name: harness-design
description: Evidence-based checklist for designing and modifying harness components — agents, skills, hooks, gates, process instructions. Use when creating or editing an agent or skill, deciding prose rules vs mechanical checks, scoping a gate, structuring sub-agent delegation, or trimming harness cost. Check a component against measured findings (19 controlled experiments); NOT for the domain content of the component being built, NOT for general config auditing (use config).
compatibility: Standalone reference; no tools required. Mechanical probes use grep/wc/ls in a shell.
---

# Harness Design

Rule: **keep what carries decisions (the spec) and what a machine can check (the
gate); remove what only tells the model how to work.** Evidence: 19 controlled
experiments, cost $5.57 → $1.81 per build slice (−67%) at equal or better
quality. Full numbers and method cautions:
`global-config/rules/harness-design.md` (repo root).

Scope of this file: decision content for design work. It enforces nothing —
enforcement belongs in mechanical checks (see Probes).

Usage: `/harness-design [component]`
- No scope → the checklist below applies to the component being designed.
- Scope → check that agent/skill/hook/gate file against the checklist and report
  violations.

## Design checklist (measured effects)

| When… | Do | Evidence |
|-------|----|----------|
| Structuring work | Drive from spec/decisions; no plan/analysis/recap paperwork unless the report **is** the deliverable | plan file + analysis pass removal: −14% |
| Enforcing behavior | Proven mechanical tool (linter, mutation tester, compiler, calculator) — prose rules are advisory only | mutation gate worked; 7 written rules: zero effect |
| Writing tests for a gate | Deterministic when possible **at proportionate cost**: fixed inputs, no sleeps/timing assertions, no ordering/network/randomness dependence. When determinism is expensive (slow fixtures, hermetic env, heavy mocks), weigh it against the flakiness it prevents — explicit tolerance, capped retry, or documented skip beats both a flaky gate and over-engineering | flaky gate = home-made hook: fires wrongly, gets worked around (study hooks failed twice; this repo skipped looptime tests over tight timing assertions) |
| Building a gate | Scope it to the change/diff/slice under review | whole-file scope → off-scope work, +44% vs changed-lines scope |
| Output is verbose | Filter/quiet/paginate/offload — never dump raw logs into context | quiet output: −14% cost, −27% context |
| Considering sub-agents | One per task ✓; per command/tool call ✗ | per-command: +54%, >2× time |
| Considering batching/parallelism | Default sequential — regrouping measured worse in all 3 directions | batch tests→code +12%; parallel calls +37%; many small commands +33% |
| Cost too high | Cut tool output first | context is dominated by tool output, not instructions |
| Choosing a model | Cheapest sufficient once a gate enforces quality (see `rules/delegation.md` Agent Model Selection) | same quality floor at 56% of the cost |
| Writing instructions | Keep short for clarity only — length is not a cost lever | −86% of a skill: no measured change |
| Maintaining | Audit stale/contradictory text; one opinion per concern | stale instructions: 37% cost spread between identical runs |

## Anti-patterns (reject on sight)

| Anti-pattern | Why |
|--------------|-----|
| Sub-agent per command/tool call | +54% cost, >2× time |
| Home-made verification hooks | study's 2 versions both defective; proven tool worked first try |
| Recap/summary files beyond the deliverable | −2% = noise; paperwork |
| Unscoped gates (whole files/docs) | creates off-scope tests and padding |
| Prose rules for what a machine can check | no effect; model breaks them anyway |
| Flaky/nondeterministic tests as gates | a gate must reliably return pass/fail — flakiness teaches the model to retry and work around instead of fixing |
| New instruction text as a fix | instructions are advisory; enforcement belongs in a gate |

## Probes (mechanical, run before judging)

Run on the target file(s); a hit is a candidate finding, not a verdict.

| Check | Command | Finding if… |
|-------|---------|-------------|
| Paperwork mandates | `grep -nEi "(plan\|analysis\|recap\|summary\|report) (file\|document\|pass)" <target>` | artifact mandated that is not the deliverable |
| Prose MUSTs | `grep -nEi "\b(must\|always\|never\|required)\b" <target>` | MUST with no mechanical check behind it |
| Unscoped gates | `grep -nEi "(whole\|entire\|full) (file\|document\|project\|doc)" <target>` | gate/audit covers more than the change under review |
| Raw output dumps | `grep -nEi "(dump\|paste\|full (log\|output)\|cat )" <target>` | verbose output pushed into context |
| Sub-agent spawns | `grep -nEi "spawn\|sub-?agent\|delegate" <target>` | spawn per command/tool call |
| Batch/parallel mandates | `grep -nEi "\b(batch\|parallel\|concurrent)\b" <target>` | regroup mandate without measured reason |
| Stale references | `grep -noE "[a-z0-9/_.-]+\.(md\|json\|ts\|java)" <target>` then `ls` each | target missing |
| Size | `wc -c <target>` | >12 KB = low note only (length is not a cost lever) |

## Compliance check (for an existing component)

Read the component with targeted reads — quote only finding lines; do not paste
whole files into context. Then, per finding: name the rule, quote the evidence,
propose the fix. Judgment steps after the probes:

1. Every mandated artifact → is it the deliverable? If not, flag.
2. Every MUST → is a mechanical check attached? If prose-only, flag.
3. Every gate → scoped to the change under review? If whole-file, flag.
4. Every probe hit → real violation or false positive? Decide, keep evidence.
5. Cross-check references and sibling components → contradictions or stale paths, flag.

Report format: one line per finding — `file:line · rule · evidence quote · fix`.
