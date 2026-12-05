---
name: harness-design
description: Audit a harness component (agent, skill, hook, gate, process instruction) against the measured harness-design rules. Use when asked to review, check, or fix an agent or skill for harness compliance, or when deciding prose rules vs mechanical checks, gate scoping, or sub-agent delegation. Runs mechanical probes and reports violations with evidence. The rules live in global-config/includes/harness-rules.md (always imported where enabled); study evidence in global-config/rules/harness-design.md. NOT for the domain content of the component being built, NOT for general config auditing (use config).
compatibility: Standalone reference; no tools required. Mechanical probes use grep/wc/ls in a shell.
---

# Harness Design

Audit workflow for harness components against the harness rules.

| Artifact | Role |
|----------|------|
| `global-config/includes/harness-rules.md` | **The rules** — always imported where enabled; re-read if not in context. Do not duplicate them here. |
| `global-config/rules/harness-design.md` | Study evidence, numbers, method cautions (lazy) |
| This skill | The audit workflow: probes → judgment → report |

Usage: `/harness-design [component]`
- No scope → the rules apply to the component being designed.
- Scope → check that agent/skill/hook/gate file against the rules and report
  violations.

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
