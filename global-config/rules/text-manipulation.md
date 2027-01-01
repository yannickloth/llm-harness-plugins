<!-- Change Driver: USER_PREFERENCES -->
<!-- Changes when: text-processing tooling or counting conventions change -->
<!-- Lazy-loaded reference file — load on demand before counting, reversing, sorting, or filtering text or data. Not injected by default. -->

# Run It, Don't Eyeball

The model receives text as tokens. It does not see characters, words, or lines
individually. ✗ Report a count, reversal, sorted order, or filtered set that a
command did not produce in this session.

| Trigger | Command | Notes |
|---|---|---|
| count characters in a string | `printf '%s' 'str' \| wc -c` | `printf '%s'`: no trailing newline |
| count letter occurrences | `printf '%s' 'strawberry' \| tr -cd 'r' \| wc -c` → `3` | verified on host |
| count words / lines in a file | `wc -w -l file` | |
| count substring occurrences | `grep -o 'a' file \| wc -l` → `3` for `banana` | verified on host |
| reverse a string | `rev` · `python3 -c "print('abc'[::-1])"` | `rev`: byte-level — breaks multi-byte codepoints; use python for those |
| sort lines / numbers | `sort` · `sort -n` | plain `sort` is lexicographic: `10` before `9` |
| unique lines | `sort -u` | |
| filter lines | `grep pattern` · `awk` | |

Rules:

- Counting is a command. "How many r's in strawberry?" → run
  `printf '%s' 'strawberry' | tr -cd 'r' | wc -c`, report the output.
- Reading a file into context does not make counting safe. Token boundaries cut
  across characters; the count in your head is a guess.
- Sorting and filtering arbitrary data: run `sort`/`grep`/`awk`. Do not reorder
  by hand.
- Report the command with the result, same as `calculations.md`.

# Failure Modes

| Typed | What happens | Fix |
|---|---|---|
| counting letters by eye | the classic failure — "strawberry has 2 r's" | `tr -cd` + `wc -c` |
| `wc -c <<< 'str'` or `echo 'str' \| wc -c` | the trailing newline inflates the count by 1 | `printf '%s'` |
| `rev` on emoji / accented text | byte reversal breaks multi-byte codepoints | python `str[::-1]` |
| `sort` on numbers | lexicographic order — `10 < 9` | `sort -n` |
| counting after a context edit | the text in context may be truncated or stale | re-read the file, then count |