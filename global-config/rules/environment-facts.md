<!-- Change Driver: USER_PREFERENCES -->
<!-- Changes when: environment-probing tooling or session injection conventions change -->
<!-- Lazy-loaded reference file — load on demand before stating a current time, a file's existence, or a file's content. Not injected by default. -->

# Check, Don't Recall

The model has no clock and no filesystem view. ✗ State a current time, a file's
existence, a file's change state, or a file's content that a command did not
observe in this session.

| Trigger | Command |
|---|---|
| current date/time | `date -u +"%Y-%m-%d %H:%M:%S UTC"` · local: `date` |
| file exists? | `test -f path && echo yes` · `ls path` |
| file changed? | `git status --short path` · `git diff path` |
| file mtime | `stat -c '%y' path` |
| last change to a file | `git log -1 --oneline -- path` |
| file content | read it; never quote from memory |

# Time Source

- The harness may inject the current date into the session context. An injected
  date is a source — quote it. No injection → run `date`.
- The `datetime-inject` plugin (this repo) injects session time automatically;
  it is currently disabled in `opencode.jsonc`.
- ✗ Never answer "what time is it?" or "what day is today?" from the training
  cutoff or from the feel of the conversation. The model's sense of "now" ends
  at training.

# File State

- ✗ "File X exists / was modified / contains Y" without checking in this
  session. Check first: `test`, `stat`, `git status`, or read.
- A file read earlier in a long session may be stale after edits — re-read
  before quoting.