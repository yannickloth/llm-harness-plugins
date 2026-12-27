<!-- Change Driver: DESIGN_METHODOLOGY -->
<!-- Changes when: review/audit brief construction practice evolves -->
<!-- Lazy-loaded reference file — load on demand when briefing a review/audit subagent, or when reviewing work this session produced. Not injected by default. -->

# Review Briefs (anti-priming)

Taint is a property of the **brief**, not of who wrote the artifact. A coordinator that delegates all production still frames every review — and the frame decides what gets found. Regulate the brief, not the delegation ratio.

## Independence = 3 conditions

| # | Condition | Mechanism |
|---|-----------|-----------|
| 1 | Information isolation | brief carries no author conclusions, fix list, findings list, measurements |
| 2 | Frame diversity | design attack as a permanent mandate + persona rotation from the template, never chosen in-session |
| 3 | Derive-then-compare | auditor re-derives every citation from pinned sources before seeing the author's |

Any condition missing → checklist mode: the auditor spends its budget confirming the author's frame.

## Brief structure (fixed order)

| Order | Section | Contains |
|---|---|---|
| 1 | Instructions | operational: read-only, claims-taken-as-false, re-derive before comparing |
| 2 | Goal | what must be true of the artifact |
| 3 | Constraints | scope, forbidden actions, live state to preserve |
| 4 | Artifact | pinned: commit/tree, file paths, line anchors as given |
| 5 | Live state | measured state the procedure runs against, with how it was measured |
| 6 | Claims to refute | author's claims phrased as claims — never as evidence |
| 7 | Persona | the next in the template's schedule — never author-selected |
| 8 | Method | all five mandates, in order |
| 9 | Output format | findings, design attack, vacuous checks, unverifiables, anchors, mandate coverage |

**Never in the brief:** fix list · findings list · closed-round list · author measurements stated as fact · author's derived evidence chain · "don't re-open round N" · author-chosen persona · "report PASS if it looks fine" — a report lacking the unverifiables section is incomplete: re-brief.

## The five mandates (work — every audit brief states all five)

| # | Mandate | Catches |
|---|---------|---------|
| M1 | Enumerate states × transitions; run read-only equivalents of every command the procedure tells a human to run | ordering hazards, rollback order, sequence bugs |
| M2 | Re-derive every citation from the pinned sources before comparing with the author's | anchor drift, off-by-N citations, not-found units |
| M3 | Design attack: propose a better layout and defend it; predict this design's failure modes; hunt in files **outside** the diff | design-level error — the frame the author never asks for |
| M4 | Hunt vacuous checks: a check that passes on nothing, passes on missing, passes on the wrong target | vacuous fstab-style check, not-found-unit PASS |
| M5 | Report "what I could not check and why" at word-budget parity with findings | silent PASS, unmeasured coverage |

Mandates are the **work**; personas are the **frame**. Personas (operator, sysadmin-from-six-months, lazy-implementer, security, disk-failure/partial-write) rotate per the template's schedule — one per round, never author-selected. Exception: in a `review-convergence` run the persona is fixed for the run's lifetime (that skill's step 2). M1 is sharpest as operator; M4 as lazy-implementer; M3 is frame-independent and permanent — it runs every round, in round 1, not as a late-round persona.

## Brief-before-fix

Compose the audit brief before the fix list exists. A brief written before its findings exist cannot contain them. This is the mechanical form of reviewer distance: it costs ordering, not architecture.

| Sequence | Verdict |
|----------|---------|
| brief → launch auditor → implement → reconcile | ✓ |
| implement → fix list → brief containing the fix list | ✗ |

**In an iterative loop** (e.g. `review-convergence`), round 2+ exists *because* a fix list exists. The principle then reads: the brief carries the **region** and asks for independent re-derivation of whether it is now correct — never the fix narrative as a checklist to tick. And the persona is **fixed for the lifetime of the run**: "two clean rounds" under two different frames is not clean.

## Rounds

| Round | Brief contains | Author claims revealed |
|-------|----------------|------------------------|
| 1 (blind) | goal, constraints, diff, pins, live state, all five mandates | after the report |
| 2+ | same, new persona, plus **discrepancies only** (never conclusions) | after the report |

Persona schedule and fan-out plan come from the template. The author does not pick the persona — it picks the confirming one.

## Scoped delegation

| Work | Owner |
|------|-------|
| Review, audit, adversarial, design attack, enumeration | subagent, fresh context |
| Mechanical / low-judgment, single-site, verifiable by one read: formatting, renames, one grep of a pinned source | coordinator, locally |
| Briefing a review of work the coordinator produced | template-governed, blind round 1, brief before fix list |

Full delegation of all production is not the fix: it strips the coordinator of the knowledge needed to judge child output (rubber-stamp bias), and leaves the taint layer — the brief — untouched.

## Fan-out constraint

Persona-rotated fan-out collides with `rules/delegation.md`: every local rank (`08-l-warrant-officer`, `11-l-lieutenant`, legacy `04`/`10`) is single-slot, sequential-only. There is no free parallel-safe rank: run a full audit brief (all five mandates — a domain-critical audit) on `proxy/11-l-lieutenant`, serial one at a time. If N>1 concurrency is truly required, select an explicit paid cloud rank (`12-r-captain` or above) and state that fan-out plan in the brief; otherwise even `08-l-warrant-officer` queues on its single slot.

## Pointers

| Thing | Location |
|-------|----------|
| Fill-in brief skeleton, persona schedule, rank seating | `general-skills/references/audit-brief-template.md` (repo-root-relative — resolves only inside this repo) |
| Region/convergence loop mechanics | `general-skills/skills/review-convergence/SKILL.md` |
| Prompt fields, contract format, rank contracts | `rules/delegation.md` |

**Rationale (measured in-session):** rounds 5–9 briefed as "verify F1…Fn, don't re-open closed rounds" produced checklist confirmation and zero design attacks. The two highest-severity findings appeared only after the frames that produce them were added after round 6 — the operator frame → the rollback bug; the vacuous-check hunt (lazy-implementer frame) → the vacuous check and the not-found-unit PASS. M2 (independent derivation) → the anchor drift catch. Eight rounds, zero design attacks — because the design attack was the one frame never asked for. Late frames, late findings: the brief set what was found, not who typed the code.
