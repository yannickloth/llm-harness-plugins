<!-- global-config/includes/harness-rules.md — ALWAYS-IMPORTED harness rules.
     Single source of truth for these rules; do not duplicate them elsewhere.
     Import per project (one line in opencode.json):
       "instructions": { "harness-rules": "{file:../llm-harness-plugins/global-config/includes/harness-rules.md}" }
     Evidence, numbers, method cautions: global-config/rules/harness-design.md (lazy).
     Audit a component against these rules: /harness-design <component> (general-skills). -->

# Harness Rules

1. **Spec first.** Drive work from written decisions; the spec is the plan.
2. **No duplicate work.** No plan/analysis/recap files unless the report is the deliverable.
3. **Enforce mechanically.** Proven tools (linter, mutation tester, compiler, calculator); prose rules are advisory only.
4. **Tests deterministic at proportionate cost.** Fixed inputs; no sleeps/timing assertions, ordering, network, or randomness dependence. Where determinism is expensive (slow fixtures, hermetic env, heavy mocks), weigh it against the flakiness it prevents — explicit tolerance, capped retry, or documented skip beats both a flaky gate and over-engineering.
5. **Scope gates to the change under review** — never whole files/docs.
6. **Keep tool output out of context** — filter, quiet, paginate, offload; never dump raw logs.
7. **Sub-agents per task**, never per command/tool call.
8. **Default sequential.** No batching/parallel mandates without a measured reason.
9. **Lowest sufficient rank/model** once a gate enforces quality.
10. **Instructions concise for clarity only** — length is not the efficiency lever; tool output is.
11. **One opinion per concern.** Audit stale/contradictory text across plugins and skills.

## Anti-patterns (reject on sight)

Sub-agent per command/tool call · home-made verification hooks (use the proven tool) · recap files beyond the deliverable · unscoped gates · prose rules for what a machine can check · new instruction text as a "fix" · flaky tests as gates
