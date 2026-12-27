# Audit Brief Template (anti-priming)

Fill-in skeleton for briefing a review/audit subagent. Copy → fill → launch. The author of an artifact does not improvise its review brief, and writes it **before** the fix list exists.

Governing rule: `global-config/rules/review-briefs.md`. Loop mechanics: `general-skills/skills/review-convergence/SKILL.md`.

## Banned from the brief

| ✗ | Why it costs findings |
|---|----------------------|
| Author conclusions / verdicts | priming: the auditor confirms the chain instead of deriving it |
| Fix list / findings list / closed-round list | turns the audit into a checklist of the author's frame |
| Author measurements stated as fact ("measured by the author: APPLIED") | invites agreement; independent re-verification becomes a formality |
| "Do not re-open round N" | closes exactly the regions a design attack lands in |
| Author-chosen persona | the author selects the confirming persona |
| "Report PASS if it looks fine" | PASS is a reward; the unverifiables section never gets written |

## Brief skeleton

```text
[INSTRUCTIONS]
- You are auditing <ARTIFACT ID> against the live state below. You did not write it and have no history with it.
- Treat every author claim in [CLAIMS TO REFUTE] as false until your own reading supports it.
- Read-only. Modify nothing. Run no state-changing command; use read-only equivalents.
- Derive your own citations from the pinned sources. Do not open the author's evidence chain until yours are written.
- Work all five mandates in order. Report each one, including the ones that yield nothing.

[CONTEXT]
- Goal: <what must be true of the artifact>
- Constraints: <scope, forbidden actions, state to preserve>
- Pins: <commit/tree hash, file paths, line anchors as given>
- Diff: <path | commit range>
- Live state: <measured state> — measured by: <command, read-only>   (document artifact: the pinned tree state)
- Out of scope: <...>

[CLAIMS TO REFUTE]
- "<claim 1>" — confirm or refute from the pinned sources
- "<claim 2>" — confirm or refute from the pinned sources
(no measurements, no evidence chains, no fix list)

[PERSONA]
This round's persona: <next in the schedule — one per round, never author-selected>. Inhabit it across all five mandates.

[MANDATES — all five, in order]
M1 Enumerate states × transitions. Run read-only equivalents of every command the procedure tells a human to run, in the given state.
M2 Re-derive every citation from the pinned sources before comparing with the author's anchors.
M3 Design attack: propose a better layout and defend it. Predict this design's failure modes. Hunt in files outside the diff.
M4 Vacuous-check hunt: find checks that PASS on nothing, on missing units, on the wrong target. List the ones present in the artifact.
M5 State what you could not check and why — same word budget as your findings.

[OUTPUT FORMAT]
1. Findings: severity | file:line you derived | statement that is false | minimal fix
2. Design attack: better layout + defense · predicted failure modes · findings in non-diff files
3. Vacuous checks found (check → what it passes on)
4. Unverifiables: what I could not check and why
5. Anchors: mine vs author's, side by side, marked which I derived first
6. Mandate coverage: which of M1-M5 yielded nothing and why — §4 is uncheckable; this is checked-and-empty
```

## Persona schedule (rotate per round; never author-selected)

| Round | Persona | Frame to inhabit |
|---|---|---|
| 1 | Operator | Executing the procedure by hand, on a machine you must not break, in this exact live state. Every command you are told to run: what happens in *this* state? |
| 2 | Sysadmin from six months later | Inheriting this unmodified, no docs, after a disk failure. Find the path that ends unrecoverable. |
| 3 | Lazy implementer | Write the checks that satisfy the letter and verify nothing — then find the ones already in the artifact. |
| 4 | Security | What becomes true for an attacker once this ships? Privilege, trust, secrets, boot order. |
| 5 | Disk-failure / partial-write | Every step interrupted at its worst moment: power loss, half-written table, missing unit, stale cache. |

Round 6+ wraps the cycle (operator, sysadmin, …). The design attack is **not** a persona — it is mandate M3 and runs every round, in round 1. Cross-check: findings two personas agree on across rounds get fixed first.

## Rank seating (state the fan-out plan in the brief)

| Round type | Seat |
|---|---|
| Full audit brief (all five mandates, incl. design attack) | `proxy/11-l-lieutenant` (NemoChonk), serial — one at a time (domain-critical audit per `rules/delegation.md`) |
| Fixed-checklist mechanical verification, bounded, short-input, delegated | `proxy/08-l-warrant-officer` (Qwen4 fast lane) — serial only |
| Multi-file scans, long-context counting, volume, formatting/drafting | `proxy/08-l-warrant-officer` (Qwen4 fast lane) — serial only |
| N>1 concurrent auditors | needs an explicitly selected paid cloud rank (`12-r-captain`+); every free local rank (`08-l-warrant-officer`, `11-l-lieutenant`, legacy `04`/`10`) is single-slot sequential — state the paid choice in the brief or serialize |

## Rounds

| Round | Brief | Author claims revealed |
|---|---|---|
| 1 (blind) | skeleton with goal + constraints + diff + pins + live state + all five mandates | after report |
| 2+ | same skeleton, next persona, + discrepancies only | after report |

Each round launches a **fresh auditor** (fresh context); continuity is the discrepancies in the brief, not a continued session. In a `review-convergence` run the persona is instead **fixed for the run** (see that skill's step 2). If the audit can outlive the session, persist the round state as an ephemeral out-of-repo checkpoint per `review-convergence`'s Checkpoint section — its field list is the only list.

## Reconciliation (after the report, never before)

| Step | Action |
|---|---|
| 1 | Compare auditor-derived anchors with mine. Record the direction of every miss. |
| 2 | Fix findings. Ambiguous → flag for human review. No third state. |
| 3 | Next brief carries **discrepancies only**: "author anchor 229-243, auditor derived 227-240" — never the conclusion |
| 4 | Log which persona produced each finding. A finding class no persona produced = missing frame → add it to the schedule, not to the brief |

## Anti-patterns

| ✗ | Symptom |
|---|---------|
| Checklist brief | "verify F1…F12, don't re-open closed rounds" → budget spent on the author's frame |
| Design attack gated on a late round or persona | highest-severity design findings appear only in late rounds — M3 runs in round 1 |
| Report of PASS with no unverifiables | coverage unmeasured — treat as an incomplete report, re-brief |
| Same persona twice running | the frame is the author's twice |
| Fix list in the brief | auditor ranks the author's list instead of finding the missing item |
