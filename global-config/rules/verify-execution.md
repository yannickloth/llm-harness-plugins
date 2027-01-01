<!-- Change Driver: USER_PREFERENCES -->
<!-- Changes when: verification tooling or cost conventions change -->
<!-- Lazy-loaded reference file — load on demand before claiming code behavior, or when the user asks to test or verify. Not injected by default. -->

# Run Before You Claim

"Do the tests pass?" "Does it compile?" "Will this run?" are execution claims.
Prediction is not proof. ✗ Claim a behavior you did not observe running.

# Tiers — Control the Cost

| Tier | When | Action |
|---|---|---|
| 0 | trivial edit mid-iteration | no run; continue |
| 1 | cheap static check | instant syntax/parse check only: `python3 -m py_compile`, `node --check` |
| 2 | claim point | before saying "works / done / fixed", run the smallest command that exercises the claim |
| 3 | explicit request | user asks to test or verify → full run; report the real output |

# Rules

- Report the command and its real output. ✗ "should work", "this will pass".
- A failed run is a finding: report it; do not paper over it.
- Expensive runs (full build suites): say so and ask. Do not silently skip the
  claim-point run.
- The claim point is when the statement is made — not every edit.