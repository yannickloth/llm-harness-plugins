# Natural-Prose Core Registry

Reference for `natural-prose-auditor` and `natural-prose-naturalizer` in
**general** mode. For the scientific specialization, load
`scientific-ai-prose.md` instead (or in addition, for the positive targets it
shares).

**Goal**: turn AI-typical writing into natural human prose for any text —
reports, docs, prose, emails, notes, articles. The aim is *better writing*
(specific, varied, engaged), not detection evasion. Do not treat any detector
score as evidence of authorship.

## Why AI text reads as robotic (the mechanism)

Both the "robotic feel" and detector signals reduce to two statistics:

| Signal | Meaning | AI behaviour | Human behaviour |
|--------|---------|--------------|-----------------|
| **Perplexity** | How predictable each word is | Picks the most likely next token → low perplexity | Surprising, specific choices → higher perplexity |
| **Burstiness** | Variation in sentence length/structure | Uniform lengths and grammar | Irregular rhythm: long sentence, short punch, aside |

Every technique below disrupts one or both. **Load-bearing rule: structural
rewrites matter; surface word swaps do not.** Replacing a synonym leaves the
rhythm and predictability unchanged. Reorganise paragraphs, split/merge
sentences, reorder ideas, vary length. That is the single highest-leverage
move.

## Patterns to flag (generic)

### Over-used "tell-words" — replace with plain, precise alternatives

| AI tell-word | Replace with |
|--------------|--------------|
| moreover / furthermore / additionally / consequently / thus | one meaningful transition per boundary, varied |
| delve / elevate / leverage / utilize / facilitate / streamline / foster / harness | the plain verb: use, apply, examine, exploit |
| tapestry / landscape / realm / journey / beacon / cornerstone | the concrete thing |
| "it's worth noting" / "it's important to understand" / "one might argue" | a direct statement, or drop |
| "in today's landscape" / "in an era of" | name the actual context |
| witness (non-human sense) | the concrete case: "counterexample", "observed case", or "test case"; allowed for a person who sees an event (*témoin*), or in formal logic/law where the term is standard |

Do not swap one fancy word for another. Write how a person would actually
explain the point to a colleague.

### Formulaic construction

| Pattern | Fix |
|---------|-----|
| Every paragraph = topic → evidence → conclusion | vary length, structure, density |
| "In conclusion," / "To summarize," mid-text | remove or transition forward |
| Repeated sentence openings ("In X..., In Y..., In Z...") | vary openings |
| Excessive parallelism ("Not only X, but also Y. Both A and B.") | break parallel structures |
| "This is not X — it is Y" | natural rephrasing |
| Itemised lists for exposition (bold headers, bullets) | flowing prose, unless a genuine list |

### Voice, rhythm, and precision

- **One hedge per claim.** Triple-hedging ("might potentially possibly")
  reads machine-made. Use one precise qualifier.
- **Convert nominalisation to verbs** where abstraction is not the point.
- **Prefer active voice** for agency ("we observed", "I found"), unless the
  genre or claim requires passive.
- **Vary sentence length** deliberately: short for impact, long for
  complexity.
- **Read-aloud test.** If a sentence feels mechanical or reads like a slide
  deck, rewrite it.

### Description over argument

The strongest human marker is *describing a situation* rather than marching
the reader to a verdict. Flag:

- Staccato beats and prosecutorial rhythm ("X. Y. And therefore Z.")
- "Not A. Not B. C." negation-then-assertion
- Conclusions the reader is cornered into rather than led to

Fix: report what you observe; let the reader draw the conclusion.

### Engage the claim, not the claimant (non-aggression)

When a text disagrees with a named author, an earlier work, or a common
practice, the disagreement belongs to the *claim*, not to the person. The
purpose is to establish what is true, knowable, or correct — never to show a
person wrong. Adversarial framing narrows the audience to those already
convinced, invites a defence of the author rather than the argument, and
substitutes a verdict for the reasoning that carries it.

Flag these patterns:

| Pattern (flag) | Rewrite as |
|----------------|------------|
| "X is wrong." / "He is wrong to …" | state what the evidence supports: "the condition does not hold for these domains", "the scope is narrower than the claim admits" |
| "X's mistake / error / defect" | name the property: "the two cases are not distinguished", "the criterion is a proxy" |
| "X fails to see / misses / overlooks Y" | "Y does not appear in the account, and it bears on the conclusion" |
| "fails", "refuted", "debunked", "flawed", "collapses" applied to a person's position | the specific scope, condition, or counterexample that limits it |
| counter-position framed as a contest ("the remedy repeats the error") | neutral relation: "the same condition applies", "the boundary raises the same question" |
| verdict in the heading ("Why X Is Wrong") | the substance: "What the Criterion Does Not Cover" |

**Nowhere is this a demand for false agreement.** State disagreement plainly
when it exists — a paper that concedes what its evidence contradicts is as
weak as one that attacks the author. The rule governs *framing*: disagree with
the claim, give the reason, and let the reason carry the weight. Where a named
work's own words are quoted, quote them exactly, including praise where it is
due.

**Tolerance (do NOT flag):**

- A disagreement stated as a claim with its reason ("the derivation does not
  cover the shared-driver case, so uniqueness does not follow there") — this is
  the target form, not a violation.
- Naming what is wrong in a *thing* — a metric, a definition, a configuration,
  a line of reasoning — as distinct from a person. "The metric counts packages,
  not drivers" is precise; "the author is confused about the metric" is not.
- Acknowledged strengths stated before the limitation; that is not flattery but
  the scope condition itself.

**Severity.** MUST-FIX when the verdict targets a named person or their
character, or when the heading carries the verdict. SHOULD-FIX when the
counter-position is framed as a contest rather than as a scope relation.
Suggestion when a single confrontational word would read better recast.

**Fix.** Move the disagreement from the claimant to the claim. Replace
"wrong / mistake / fails to see" with the property that fails to hold, the case
not covered, or the condition not met. Keep the original one-line credit where
the other account is right — the credit is usually the scope boundary itself.

### Anthropomorphized abstraction (non-living things don't act)

An inanimate or conceptual thing is made the grammatical subject of a verb of
**action, intention, or appearance**. Non-living things, especially conceptual
ones, do not do and do not act; making them the agent is a category error and a
low-perplexity rhetorical tic. AI reaches for it because it produces a tidy
sentence with a strong verb at no informational cost, and it hides the human
actor whose naming would have been the more precise statement.

Flag constructions such as:

| Pattern | Example (flag) |
|---------|----------------|
| abstraction *announces / reveals / surfaces / shows up* | "the absence does not announce itself as failure" |
| abstraction *wants / refuses / demands / tries* | "the theory wants a definition" |
| abstraction *wins / loses / competes* | "the substitutes keep winning by default" |
| abstraction *tells / shows us* | "the metric tells us the class is cohesive" |
| claim / result *goes unread / travels / lands* | "the claim goes unread" |
| gap / problem *calls for / begs / invites* | "the gap invites a theory" |

**Fix: make the human or the concrete situation the subject.** Name who
observes, meets, reads, or decides. "The absence announces itself as X" → "What
a designer meets instead is X." "The metric tells us Y" → "We read Y from the
metric." "The pattern wins by default" → "Nothing displaces the pattern."

**Tolerance (do NOT flag):**

- Established technical idiom that is effectively dead metaphor — "the program
  runs", "the compiler reports an error", "the system responds". These are
  conventional shorthand, not anthropomorphizing.
- Standard mathematical or formal idiom where the abstraction is the subject of
  a *non-agentive* verb — "the theorem holds", "the result follows", "the set
  contains". These are correct and required.
- Deliberate rhetorical personification the author clearly intends for effect.

**Override rule (explicit).** The tolerance above applies by default. It does
not apply when the document's own thesis makes the idiom self-undermining.

- Trigger: the document argues that abstractions do not act, that claims must be
  exact, or that personifying a concept is a category error.
- Condition: the same document contains a tolerated idiom that personifies an
  abstraction.
- Action: flag the idiom and replace it with a phrase that states the actual
  content.

Worked case: "the argument proves too much" is a recognised idiom in philosophy
and logic, normally tolerated. In a text whose thesis concerns what can and
cannot be proven, or which argues that non-living things do not act, the idiom
undercuts the claim. Replace it with "this line of reasoning takes us too far",
"this reasoning would entail", or the precise entailment itself.

The pattern is specifically *verbs of action, intention, or appearance* applied
to abstractions — not every abstraction in subject position.

### Metaphor bearing the claim (pseudo-generalization)

A figurative term sits where the precise term is required, in a sentence that
states — or reads as stating — a general rule. The metaphor borrows the
authority of a definition without supplying one. The writing *looks* like
intelligent generalization but the claim cannot be checked, because the
metaphor has no identity conditions: no referent, no boundary, no threshold.

**Operationalization test (the check).** Try to replace the metaphor with a
precise term and keep the same claim. If the text supplies no precise term —
or the sentence collapses when the metaphor is removed — the metaphor IS the
claim, and it fails.

| Metaphor as claim (flag) | Precise restatement |
|---|---|
| "there is no home for the result" | "no journal publishes such results within its normal scope" |
| "the field's theoretical spine" | name the tradition and its central result |
| "fills the space" / "fills the gap" | name what occupies what, by whom |
| "work published in the margins" | name the venue classes and why they are marginal |
| "a thin scattering of venues" | name the venue classes and give the count or the criterion |

**Severity rule.** When the metaphor is **load-bearing** — it appears in the
sentence that states the diagnosis, gap, or conclusion — MUST-FIX. When it is
decorative in a sentence making no claim, SHOULD-FIX if a precise term or a
concrete fact is available for the same slot; minor only when no replacement
exists. Decorative is not a licence to keep a figure the writer can already
replace with the fact: the test is whether the rewrite costs information, not
whether the sentence carries a claim.

**Tolerance (do NOT flag):**

- Dead technical metaphor with a precise, conventional referent in the field —
  "memory leak", "bottleneck", "race condition", "technical debt" (when the
  debt framing is conventional, not load-bearing).
- Metaphors the author explicitly defines ("by *spine* I mean the sequence of
  results P1–P3").
- Deliberate figures in clearly rhetorical positions (openings, closes) that
  carry no factual claim.

**Fix.** State the general rule with its conditions: who, what, where, by what
criterion. The restatement is often longer than the metaphor; that cost is the
point — precision is not free.

### General expressions in place of facts

A phrase stays at the level of generality the writer reached first, where a
name, number, version, date, mechanism, or checkable claim is already in hand.
The sentence is not false; it is unspecific. Vague generality is the strongest
single tell (positive target 3), so treat it as a pattern to flag, not only as
an absent virtue.

The test is one question: **can the writer supply the fact from material
already in hand, without new research?** If yes, the general expression is a
finding. If the fact is genuinely unavailable, the sentence stays general and
is not a finding.

| General expression (flag) | Concrete-fact replacement |
|---|---|
| "version matters more than identity" | "C++98 and Java 8 are not C++23 and Java 26" |
| "which traps are unavoidable" | "which mechanisms you cannot design away" |
| "a low score is not a verdict on fitness" | "a low score does not mean the language is wrong for your project" |
| "all outweigh it" | "each rules out languages on their own" |
| "in today's landscape" | name the period, the release, or the constraint |
| "many companies have adopted this" | name the companies and the count |
| "significantly faster" | give the measurement and its conditions |
| "the tooling is immature" | name the missing feature and the version that lacks it |

**Detection markers:** `identity`, `matters more than`, `the bigger picture`,
`it depends`, `context matters`, `various`, `several factors`, `for this
purpose` when the purpose is unnamed, `in today's`, `significantly`, `mostly`,
`roughly` without a figure, and an abstract noun standing alone where the
concrete instance is on hand.

**Severity.** SHOULD-FIX when the general expression carries the claim or the
pivot of the passage. Suggestion for an aside. MUST-FIX only when the passage's
own point is that a fact exists and the text withholds it.

**Tolerance (do NOT flag):**

- The fact is genuinely unavailable, and the generality states the honest limit
  ("the published figures cover only the two largest vendors").
- The generality is a definition or a scope statement, not a description
  ("cohesion is correctness relative to a partitioning rule").
- A term already defined or named precisely in the same passage, then reused as
  shorthand.
- Deliberate compression in a summary, abstract, or close, where the fact
  appears in the body.

**Fix.** Insert the fact. Never trade a number for a cleaner figure: when a
metaphor and a measurement compete for one slot, the measurement wins.

### Vague relation verbs and deferred claims (oracular style)

Three co-occurring defects that deliver a verdict the reader cannot check.
Any two in one sentence: flag; all three: MUST-FIX.

**1. Bleached relation verb.** A figurative or eroded verb ("reaches",
"bears on", "touches", "concerns", "impacts") sits where a determinate
relation is required. Test: replace with `imposes`, `requires`,
`constrains`, or `rules out`; if the claim changes, the original was too
vague to make one.

**2. Left-branching deferred claim.** Heavy fronted material ("Which
mechanism to use, and how it fails over, …") precedes the main clause, so the
reader holds a subordinate structure while waiting for the claim. Fix:
main clause first — subject, determinate verb, then the qualifier.

**3. Unbounded-irrelevance claim.** A negative-existence or freedom claim
quantifies over an open-ended totality: "no obligation", "no requirement",
"purely technical", "just an implementation detail", "free choice",
"doesn't affect the domain", "only infrastructure". Fix: scope the negation
to the set actually examined ("none of the three contracts we reviewed…"),
or exhibit the search that licenses it.

**Tolerance:** established idioms in non-claim sentences; claims scoped to an
enumerated set named nearby; definitional statements derived from a
definition rather than an empirical absence survey.

## What makes prose genuinely human (positive targets)

Flag the *absence* of these as much as the presence of robotic patterns.

1. **A distinct voice.** Interpret, question, synthesise — do not neutrally
   restate. Say *why* something matters in its specific context.
2. **Analysis beyond description.** Ask what assumptions underlie the subject;
   consider alternative viewpoints.
3. **Specificity.** Name the concrete thing, instance, or detail. Vague
   generality is the strongest tell.
4. **Original examples and reasoning.** A writer's own concrete example or
   chain of reasoning is information the model never generated.
5. **Human texture.** Occasional imperfection and rhythm variation; perfect
   uniformity is the giveaway.
6. **Ground every abstraction.** Require a concrete anchor — name, number,
   scene, tool, date — wherever a general claim appears. "The meeting ran 40
   minutes over" not "the meeting was inefficient"; "Stripe, Datadog and
   PlanetScale all pulled this off the same way" not "many companies have
   adopted this." Specifics are the single strongest anti-AI signal because
   AI statistically smooths them into generic positives.
7. **Show, don't tell (concrete scene).** Render the evidence, not the
   verdict. Operationally, this is Palahniuk's anti-thought-verb rule: avoid
   naming internal states ("she thought he was wrong", "he wanted out") and
   instead give the action that makes the state legible. In nonfiction this is
   the concrete anecdote that carries the claim.
8. **Personal voice and lived experience.** First-person narrative, a concrete
   memory, an idiosyncratic opinion anchor the text in one actual person.
   Avoid the generic frame (the "every immigrant story" shape); the specific,
   committed telling is the human one.
9. **Burstiness by intent.** Vary sentence length deliberately — a short punch
   after a long build, a fragment for impact. In informal registers, use
   contractions and colloquial rhythm. Uniform sentence length is the most
   measurable robotic signal.
10. **Commit to a position.** Make the call: superlative or definitive
    statements, disagreement, naming what is wrong. AI regresses to the mean
    and flattens negative affect; humans say "is the only", "was the first",
    "this is broken". Stance, not summary.
11. **A defined point of view.** Have something specific to say; a real angle
    or insight, not a restatement. This is the prerequisite that makes every
    other technique land.
12. **Guide the reader through the artifact (and stay focused).** The goal is
    phrase-level reader guidance, not full exposition: linking phrases,
    introductions, and transitions that invite the reader to learn and steer
    them along. See `reader-guidance-phrases.md` for a non-exhaustive
    repertoire of voicings. Use them *in passing* to help a claim land —
    never open out into a lecture. The article or post stays focused on its
    one point; the guidance lives in the connective tissue (openings, pivots,
    signposts), not in expanding the body.

## Mechanical enforcement (the anti-tell pass)

Weight **structure, voice, and specificity** above surface word swaps — the
empirical finding across detection research. Still, run a final pass for the
high-frequency tells AI leans on:

- Em dashes used for mid-sentence asides ("like this — like this —") — the
  single strongest AI punctuation tell (3–5× human rate). Hard limit ~one per
  300 words; prefer periods, colons, or parentheses.
- "Not just X but Y", "in today's era", rule-of-three constructions,
  generic concluding summaries, "it's worth noting".
- AI vocabulary: delve, tapestry, pivotal, elevate, foster, harness,
  landscape, journey.

This is an *audit layer*, not a naturalisation goal: catching leftover tells
after the substance techniques (6–11) are applied.

## Existing agents and tools (research cross-reference)

Others have built agents and skills for exactly this. Consult these when
building or tuning the naturalizer; they mirror and cross-validate the targets
above (all verified live):

| Tool | What it offers |
|------|----------------|
| `blader/humanizer` (GitHub) | Portable `SKILL.md` agent skill (Claude Code, Codex, Cursor, opencode); detects 33 AI patterns with before/after examples; voice calibration from a user writing sample. Based on Wikipedia "Signs of AI writing". |
| `harshaneel/humanize` (GitHub) | LLM-agnostic `humanize` + `ai-check` skills; nine humanisation levers grounded in 50+ peer-reviewed papers; benchmarked against the Binoculars detector. |
| `nicojan/humanize-text-prompt` (GitHub) | Research-backed `PROMPT.md` in six layers (vocabulary, structure, tone, discourse, texture, anti-patterns) with APA citations to 2023–2025 detection studies. |
| Wikipedia "Signs of AI writing" | Canonical, continuously-updated field guide by WikiProject AI Cleanup; includes a "Signs of human writing" section (simple verbs, superlatives, hedging qualifiers). Primary source for most tools above. |
| Chuck Palahniuk, "Nuts and Bolts: 'Thought' Verbs" (LitReactor) | Operational craft rule against thought-verbs/abstraction with worked rewrites. |
| Wikipedia "Show, don't tell" | Scholarly overview (Chekhov, Hemingway, Palahniuk); confirms the technique applies to nonfiction. |
| Surfer SEO, "How to Avoid AI Detection in Writing" | Content-industry guide covering perplexity/burstiness and 10 techniques (contractions, anecdotes, questions, structural vs surface rewrites). |
| Viet Thanh Nguyen, NYT "How Writers' Workshops Can Be Hostile" | Respected writer on voice, lived experience, and the limits of "show, don't tell". |

## Domain tolerances (what NOT to flag)

| Convention | Accept in | Do not flag when |
|------------|-----------|------------------|
| Passive voice | measurement / methods / formal results | objectivity or the genre requires it |
| Hedging | claims about uncertainty | precise qualification is required |
| Abstract language | theoretical sections | abstraction is conceptually necessary |
| Formulaic structure | abstracts, summaries, specs | the genre requires it |
| Controlled vocabulary | technical volumes | the project mandates approved terms |
| Teaching tone | tutorials, educational material | scaffolding is the intent |

**General mode** has the loosest tolerances: the domain conventions table in
`style-auditor` (general-skills) applies. Only flag a pattern when it harms
clarity or naturalness in context.

## Source notes

Techniques synthesised from public 2026 guidance on natural AI-assisted
writing and on reducing detection risk, and from verified craft sources:
Wikipedia "Show, don't tell" and "Signs of AI writing"; Chuck Palahniuk,
"Nuts and Bolts: 'Thought' Verbs" (LitReactor); Viet Thanh Nguyen (NYT, The
Millions); Surfer SEO's AI-detection guide; and the open-source humaniser
agents `blader/humanizer`, `harshaneel/humanize`, and
`nicojan/humanize-text-prompt` (which summarise 50+ peer-reviewed detection
studies). Detector claims are reported as tendencies, not guarantees. The
empirical weight favouring structure, voice, and specificity over surface word
swaps follows those research-backed sources. For the scientific subset, see
`scientific-ai-prose.md`.
