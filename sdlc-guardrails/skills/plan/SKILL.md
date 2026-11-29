---
name: sdlc-plan
description: Write an implementation plan (plan.md) from an approved spec.md — the third artifact of the SDLC loop. Use after spec.md is approved, before writing code. Produces a plan naming the files that change and the order of work, pointing risks and proof at the spec, and commits it as plan.md. This plan enables plan/diff sync enforcement (R1).
argument-hint: <spec-path>
---

# SDLC — Implementation Plan (plan.md)

Turns an approved `spec.md` into a written plan the agent and engineer agree on
before code is written. The committed `plan.md` is what the enforcement layer
checks diffs against (R1) and what review agents verify.

## Flow

1. **Read the approved `spec.md`.** Understand the design and flagged concerns.
2. **Produce an implementation plan** that names: the files that change and the
   order of work — the machine-read parts the plan parser indexes. Risks and
   proof are one-line pointers into the spec: the spec owns the acceptance
   criteria and the risk areas; the plan does not restate them.
3. **Interrogate the plan**: what could it break? which step is most risky? what
   alternatives were rejected? Iterate until an engineer who never saw the
   conversation could implement from the plan alone.
4. **Write `plan.md`** using the template below. Put file paths on `-` bullets so
   the plan parser can index them for diff-sync checking.
5. **Commit** the approved plan. Mark fix-only steps with `[fix]` — marker is
   advisory; automated test-protection R3 is not currently wired (see
   ASSUMPTIONS).

## Template

```markdown
# Plan: <title> (from intent.md <date>)

## Files that change
- src/App.java
- src/test/AppTest.java

## Order of work
1. Add the endpoint behind existing auth.
2. Wire the UI to it.
3. Add the integration test.

## Risks
See spec §Flagged concerns — the spec owns the risk register.

## Proof
See spec §Requirements (acceptance criteria) — which tests must pass and what a correct result looks like.
```

## Guard

- Every file you intend to edit must appear in "Files that change". The plan
  parser indexes these to warn when an edit lands outside the declared scope.
- If implementation later departs from the plan, update `plan.md` in the same
  commit — keep the plan and the diff synchronized.
- A fix change (bug fix, no new behavior) is marked for humans and review
  agents: put `[fix]` in the step or a `## Fix` section heading. (Marker is
  advisory; automated test-protection R3 is not currently wired — see
  ASSUMPTIONS.)

## Output

A committed `plan.md`. With one present and discoverable (default search
locations or config), the plugin's `tool.execute.before` hook reports edits
outside the declared file set as `warn` (R1). That is the only automated
enforcement today: no rule reads the `[fix]` marker, and the R3 fix-scope
toggle is unreachable in the live harness — see ASSUMPTIONS.
