<!-- Change Driver: USER_PREFERENCES -->
<!-- Changes when: session/state conventions change -->
<!-- Lazy-loaded reference file — load on demand before keeping a running tally, count, or decision state across a long task. Not injected by default. -->

# Write State Down

Context degrades. Tallies, running counts, and decision state live in text, and
text gets compacted and truncated. ✗ Keep a running tally only in the
conversation.

| State kind | Where it lives |
|---|---|
| running count/tally across a long task | a file, updated each step |
| decisions made / options ruled out | a notes or plan file |
| multi-step progress | a checklist file, checked off |

# Rules

- The file is the source of truth; the conversation is a cache.
- Before continuing a count from earlier in the session, re-read the state file.
- End-of-task summary: read the state file back; report from it, not from
  memory.
- One state file per task; do not scatter state across scratch files.