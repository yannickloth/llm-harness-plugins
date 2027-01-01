# Scientific AI-Prose Registry

Reference for `natural-prose-auditor` and `natural-prose-naturalizer`.

**Scope**: prose in formal scientific articles, papers, and book volumes. The
goal is *better scholarship* — specificity, depth, voice, reasoned engagement —
not detection evasion. Writing that is genuinely specific, analytical, and
grounded naturally reads as human. Do not treat any detector score as evidence
of authorship; detectors have high false-positive rates on non-native English
and formal academic prose.

## Why AI text reads as robotic (the mechanism)

Detectors and the "robotic feel" both reduce to two statistical signals:

| Signal | Meaning | AI behaviour | Human behaviour |
|--------|---------|--------------|-----------------|
| **Perplexity** | How predictable each word is | Trained to pick the most likely next token → low perplexity | Surprising, specific word choices → higher perplexity |
| **Burstiness** | Variation in sentence length/structure | Uniform lengths and grammar | Irregular rhythm: long sentence, short punch, parenthetical aside |

Every technique below disrupts one or both signals. **The load-bearing rule:
structural rewrites matter; surface word swaps do not.** Replacing a synonym
("delve" → "explore") leaves the sentence rhythm and predictability unchanged.
Reorganising paragraphs, splitting/merging sentences, reordering ideas, and
varying length change how the text flows. That is the single highest-leverage
move.

## Patterns to flag (scientific specific)

### Over-used "tell-words" — replace with precise, plain alternatives

| AI tell-word | Replace with |
|--------------|--------------|
| moreover / furthermore / additionally / consequently / thus | one meaningful transition per boundary, varied |
| delve / elevate / leverage / utilize / facilitate / streamline / foster / harness | the plain verb: use, apply, examine, exploit |
| tapestry / landscape / realm / journey / beacon / cornerstone | the concrete thing |
| "it's worth noting" / "it's important to understand" / "one might argue" | a direct statement, or drop entirely |
| "in today's landscape" / "in an era of" | name the actual context |
| witness (non-human sense) | the concrete case: "counterexample", "observed case", or "test case"; allowed for a person who sees an event (*témoin*), or in formal logic/law where the term is standard |

Do not swap one fancy word for another. Write how a researcher would actually
explain the point to a colleague.

### Formulaic scientific construction

| Pattern | Fix |
|---------|-----|
| Every paragraph = topic sentence → evidence → conclusion | vary length, structure, density |
| "In conclusion," / "To summarize," mid-text | remove or transition forward |
| Repeated sentence openings ("In X..., In Y..., In Z...") | vary openings |
| Excessive parallelism ("Not only X, but also Y. Both A and B.") | break parallel structures |
| "This is not X — it is Y" | natural rephrasing |

### Hedging, voice, and modal discipline

- **One hedge per claim.** Triple-hedging ("might potentially possibly")
  reads machine-made. Use one precise qualifier.
- **Convert nominalisation to verbs** where the abstraction is not the point:
  "the implementation of the utilisation of" → "we use".
- **Active voice for agency** — "we observe", "I argue" — unless the field or
  the claim requires passive (measurement objectivity). In scientific prose,
  passive is *conventional and allowed*; flag only when active is clearly
  clearer and the convention does not require it.
- **Modal discipline (IVP-critical):** do not collapse "can cause change" into
  "does cause change", or "could vary" into "has varied". Hedging precision is
  a *virtue* in science, not an AI marker. Only flag hedging that is either
  stacked or that weakens a claim the text actually proves.

### Description over argument

The strongest human marker in scientific writing is *describing a situation*
rather than *marching the reader to a verdict*. Flag:

- Staccato beats and prosecutorial rhythm ("X. Y. And therefore Z.")
- "Not A. Not B. C." negation-then-assertion
- Conclusions the reader is cornered into, rather than led to

Fix: report what you observe; let the reader draw the conclusion. This is the
IVP voice principle ("Describe, don't argue").

### Engage the claim, not the claimant (non-aggression)

Scholarship disagrees with prior work constantly; the disagreement belongs to
the *claim*, not to the person who made it. The aim is to establish what is
true, knowable, or correct — never to show an author wrong. Adversarial framing
narrows the audience to those already convinced, provokes a defence of the
author rather than an engagement with the argument, and substitutes a verdict
for the reasoning that has to carry it. Reviews reject it; readers discount it.

Flag these patterns:

| Pattern (flag) | Rewrite as |
|----------------|------------|
| "X is wrong." / "He is wrong to …" | the supported claim: "the condition does not hold for these domains", "the scope is narrower than the claim admits" |
| "X's mistake / error / defect" | the property: "the two cases are not distinguished", "the criterion is a proxy" |
| "X fails to see / misses / overlooks Y" | "Y does not appear in the account, and it bears on the conclusion" |
| "fails", "refuted", "debunked", "flawed", "collapses" applied to a person's position | the specific scope, condition, or counterexample that limits it |
| counter-position framed as a contest ("the remedy repeats the error") | neutral relation: "the same condition applies", "the boundary raises the same question" |
| verdict in a heading ("Why X Is Wrong") | the substance: "What the Criterion Does Not Cover" |

**Nowhere is this a demand for false agreement.** State disagreement plainly
when the evidence supports it — a paper that concedes what its own results
contradict is as weak as one that attacks the author. The rule governs
*framing*: disagree with the claim, give the reason, and let the reason carry
the weight. Quote a named work exactly, including its correct parts; the
one-line credit is usually the scope boundary itself.

**Tolerance (do NOT flag):**

- A disagreement stated as a claim with its reason ("the derivation does not
  cover the shared-driver case, so uniqueness does not follow there").
- Naming what is wrong in a *thing* — a metric, a definition, a configuration,
  a line of reasoning — as distinct from a person.
- Acknowledged strengths stated before the limitation; that is the scope
  condition, not flattery.
- The field's conventional critical vocabulary in a comparative-results or
  related-work section, where the subject is a method or a result, not a person.

**Severity.** MUST-FIX when the verdict targets a named person or their
character, or when a heading carries the verdict. SHOULD-FIX when the
counter-position is framed as a contest rather than as a scope relation.
Suggestion when a single confrontational word would read better recast.

**Fix.** Move the disagreement from the claimant to the claim. Replace
"wrong / mistake / fails to see" with the property that fails to hold, the case
not covered, or the condition not met.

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
  runs", "the compiler reports a type error", "the system responds", "the
  function returns". These are conventional shorthand, not anthropomorphizing.
- Standard mathematical idiom where the abstraction is the subject of a
  *non-agentive* verb — "the theorem holds", "the result follows", "the
  inequality fails", "the set contains". These are correct and required.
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
and logic, normally tolerated. In a paper whose thesis concerns what can and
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
lemma, dimension, threshold, version, count, or checkable claim is already in
hand. The sentence is not false; it is unspecific. Vague generality is the
strongest tell of generated scholarship, because a model smooths the specific
into the general — so treat it as a pattern to flag, not only as an absent
virtue.

The test is one question: **can the writer supply the fact from the paper's own
results, definitions, or named artifacts, without new research?** If yes, the
general expression is a finding. If the fact is genuinely outside the paper's
reach, the generality is the honest limit and is not a finding.

| General expression (flag) | Concrete-fact replacement |
|---|---|
| "this reduces coupling" | name the dimension and the mechanism removed |
| "the approach performs better" | give the measurement, the baseline, and the conditions |
| "several factors influence the result" | name the factors and which the analysis holds fixed |
| "the theory is more general" | name the covered case and the case the other account omits |
| "significantly more cohesive" | name the purity–completeness pair and the module set measured |
| "empirical evidence suggests" | name the study, the population, and the effect |

**Detection markers:** `identity`, `matters more than`, `the bigger picture`,
`it depends`, `context matters`, `various`, `several factors`, `for this
purpose` when the purpose is unnamed, `in today's`, `significantly`, `mostly`,
`roughly` without a figure, and an abstract noun standing alone where the
concrete instance is on hand.

**Severity.** SHOULD-FIX when the general expression carries the claim or the
pivot of the passage. Suggestion for an aside. MUST-FIX only when the passage's
own point is that a fact exists and the text withholds it.

**Tolerance (do NOT flag):**

- The fact is genuinely outside the paper's scope, and the generality states
  the honest limit ("the published figures cover only the two largest vendors").
- A definition, theorem statement, or scope statement, where generality is the
  precision ("cohesion is correctness relative to a partitioning rule").
- A term already defined or named precisely in the same passage, then reused as
  shorthand.
- Notation, symbols, and formal environments — always precise, never findings.
- Deliberate compression in an abstract, contribution list, or close, where the
  fact appears in the body.

**Fix.** Insert the fact, or scope the claim to the artifact the paper
examined. Never trade a measurement for a cleaner figure.

### Vague relation verbs and deferred claims (oracular style)

Three co-occurring defects that deliver a verdict the reader cannot check.
Any two of the three in one sentence should trigger a finding; all three is a
MUST-FIX.

**1. Bleached relation verb.** A figurative or eroded verb sits where a
determinate relation predicate is required. The sentence asserts something no
reader can confirm or refute, because the verb names no specific relation.

| Bleached verb (flag) | Determinate replacement |
|---|---|
| X *reaches* / *touches* / *bears on* Y | X *imposes / requires / constrains / rules out* Y — or state the actual content |
| X *relates to* / *concerns* / *impacts* Y | name the relation: *determines*, *is required by*, *is an input to* |
| X *plays a role* / *matters* | state what X determines or is required by |

**Operationalization test.** Replace the verb with `imposes`, `requires`,
`constrains`, or `rules out`. If the replacement changes the claim, the
original was too vague to make one.

**Tolerance:** standard mathematical idiom ("the theorem bears on the case"
where a specific logical relation is conventional), and dead metaphors in
non-claim sentences.

**2. Left-branching deferred claim.** Heavy material — a fronted object
clause, a list of unknowns — precedes the main clause, so the reader holds a
subordinate structure in memory while waiting for the sentence's actual claim.

| Deferred claim (flag) | Claim-first rewrite |
|---|---|
| "Which mechanism to use, and how it fails over, the SLA does not constrain" | "The SLA constrains neither the failover mechanism nor the cache strategy" |
| "Whether to retry, and how often, no contract addresses" | "No contract addresses retry policy" |

**Fix.** State the main clause first: subject, determinate verb, then the
scoped qualifier.

**3. Unbounded-irrelevance claim.** A negative-existence or freedom claim
quantifies over an open-ended totality ("no obligation", "no requirement",
"nothing in the domain") that no derivation can survey, instead of the
enumerated set the text can actually check.

| Unbounded (flag) | Scoped rewrite |
|---|---|
| "no obligation reaches the cache" | "none of the artifacts in force (the contract, the statute) imposes a requirement on the cache" |
| "purely technical / just an implementation detail" | name the artifacts examined, or state what knowledge would bear on the choice |
| "the domain doesn't care" | state the domain facts actually consulted |

**Detection markers:** `no obligation`, `no requirement`, `nothing forces`,
`purely technical`, `merely technical`, `just an implementation detail`,
`implementation detail`, `free choice`, `arbitrary`, `doesn't affect the
domain`, `only infrastructure`.

**Legitimate-use test (do NOT flag):** the claim is (a) **scoped** to an
enumerated set named in the sentence or its paragraph; (b) **warranted** by
the criterion procedure with artifacts named; or (c) **definitional** —
derived from a definition rather than an empirical absence survey.

**Fix.** Scope the negation to the enumerated set, or exhibit the search. The
scoped form is often shorter than the sweeping one; that is not a loss.

## What makes scientific writing genuinely human (positive targets)

These are the *additive* goals. Flag their absence as much as the presence of
robotic patterns.

1. **Develop a distinct authorial voice.** Interpret, question, synthesise —
   do not neutrally restate. Say *why* a result matters in its specific
   context. Voice emerges in revision, not generation.
2. **Deepen analysis beyond description.** Ask what assumptions a theory rests
   on; consider alternative viewpoints; move from *what X is* to *why X
   matters*.
3. **Ground in specificity.** Name the particular study, framework, lemma,
   historical context. Vague generality is the strongest tell. Prefer precise
   and meaningful language over broad statements.
4. **Use original examples and reasoning.** A researcher's own worked example,
   counterexample, or chain of reasoning is information the model never
   generated — the most durable marker of human authorship.
5. **Handle sources actively, not decoratively.** Each citation should carry
   the argument forward and be interpreted, not cited and abandoned.
6. **Guide the reader, don't just report — and don't write a textbook.** The
   goal is *reader guidance at the phrase level*, not full exposition. Invite
   the reader to learn something and steer them through the artifact via the
   linking phrases, introductions, and transitions that orient. See
   `reader-guidance-phrases.md` for a non-exhaustive repertoire of voicings
   ("to see why, note that…", "with that in place, …", "here's the catch").
   In a *focused* paper or post you do **not** open out into a lecture — the
   conditional/causal/mechanism framing ("what happens when X", "how KLM
   influences RST") is used *in passing* to help a claim land, never as a
   textbook walk-through. The artifact stays focused; the guidance is light
   touch, in the connective tissue, not the body.
7. **Mark the interpretive stance, don't hide behind the passive.** Prefer
   first-person epistemic verbs — "we find", "this suggests", "we suspect",
   "the data indicate" — over pure neutral restatement. These signal a
   reasoning author actively separating data from inference, the closest
   sibling to reader-guidance. (Active-voice *agency* stays
   governed by the passive-voice tolerances below: objectivity sections keep
   the passive when the genre demands it; the epistemic marker is about
   *stance*, not voice.)
8. **Stage the gap.** Name what is known, what is not known, and what the
   paper does about it — the "And / But / Therefore" engine. The *BUT* (the
   missing piece, the surprise, what prior work overlooked) is what a human
   narrator adds that a data-dump omits. A gap statement sets the reader's
   expectation for what the paper delivers.
9. **Open results paragraphs with the question they answer.** "To verify that
   there are no artifacts…", "We next tested whether…", "What is the
   test-retest reliability…". Let the reader follow the author's chain of
   logic rather than handing over conclusions. This is the paragraph-level
   form of "to see why, note that…".
10. **Acknowledge limitations, anomalies, and negative results.** Name what the
    method does *not* handle, deviations from expectation, and results that
    do not support the story (or park them in supplementary material). Honest
    uncertainty — "your readers will doubt your authority if you overlook a
    key piece of data that doesn't square with your perspective" — signals a
    careful human anticipating doubt, not an omniscient machine. Qualify
    conclusions where the data cannot support them ("supported/indicated/
    suggested" over "proves").

## Reach limits (what NOT to over-do)

Two candidate techniques are tempting but should be held back, per the
sourced guidance and the registry's own discipline:

| Technique | Hold back because |
|-----------|-------------------|
| Chronological false-starts / dead-ends in the narrative | Readers "do not care about the chronological path by which you reached a result; they just care about the ultimate claim and the logic supporting it" (Mensh & Kording, Rule 3). Keep its mild, defensible form — acknowledging what did *not* work or anomalous results (#10) — not a tour of failed attempts. |
| Counterfactual / degenerate-case reasoning as a named *prose* move | It is real, and lives naturally inside the reader-guidance phrasing (#6: "the degenerate case, the parameter sweep"), but no writing-guide authority treats it as a standalone prose technique. Frame it as part of guiding the reader through a claim, not as its own citable category. |

## Didactic parallelism vs. rote parallelism

A deliberate phrase-level contrast (a "what happens when X… what changes if
ABC…" pair) invites the reader to hold two cases together — good guidance.
Keep it from decaying into the formulaic repetition the registry already
flags:

| Didactic (positive) | Rote (flag) |
|---------------------|-------------|
| "What happens when X: the invariant collapses. What changes if ABC is instead required: the proof goes through." | "What happens when X, what happens when Y, what happens when Z." — unvarying skeleton, filler items |
| Vary the *grammar* of the contrast (conditional / question / clause / modal) even when the *concept* is parallel | Identical opening phrase repeated in lockstep; only the subject noun changes |
| Each branch adds a distinct causal claim or mechanism | Branches restate the same claim with swapped labels |
| Parallelism is the point of the sentence (a deliberate either/or, a case split) | Parallelism is accidental rhythm from list-shaped filler |

A phrase-level contrast is a scaffold for *reasoning*; it earns its place when
each arm carries new content. When the arms only re-skin one idea, the variation
is cosmetic and reads mechanical — treat it as the formulaic-parallelism pattern
above.

## Domain tolerances (what NOT to flag)

Scientific writing legitimately resembles "AI style" in specific places.
Respect these exceptions — flagging them is a false positive.

| Convention | Accept in | Do not flag when |
|------------|-----------|------------------|
| Passive voice | measurement / methods / results | objectivity is the point |
| Hedging / modality | claims about uncertainty | the field requires precise qualification |
| Abstract / nominalised language | theoretical sections | abstraction is conceptually necessary |
| Formulaic structure | abstracts, summaries, statements of results | the genre requires it |
| Controlled vocabulary | entire volume | a project mandates approved terms (see project terminology) |

## Formal-environment boundary (IVP-critical)

Naturalisation applies to **expository prose only**. It **never touches**
formal environments: `#definition`, `#theorem`, `#proposition`,
`#corollary`, `#lemma`, `#proof`, `#example`, `#remark`, `#observation`,
`#key-insight`, and all display mathematics. Those stay terse, exact, and
complete. Preserve all notation, symbols, and formulas exactly. No
rhetorical questions, no narrative flourish, no "where does this lead" inside
a box. If a motivating question is needed, it belongs in the surrounding
prose — never inside the claim or proof body.

## Detector-awareness (context, not an audit target)

The shared `ProsePatternAnalyzer.java` emits a **statistical layer** that
mirrors professional detector metrics: burstiness (sentence-length coefficient
of variation and buckets), structure-type diversity, word/char entropy, and
unigram/bigram perplexity approximations. Use it strictly as a cross-reference.

- **Directionality**: human prose is "burstier" (higher sentence-length CoV,
  spread across short/medium/long buckets) and higher-entropy (more varied
  vocabulary). Uniform AI-style prose clusters lengths, repeats sentence
  shapes, and lowers vocabulary entropy.
- **Reliable discriminators** (validated to separate AI-typical from
  human-typical cleanly): Sentence-Length CoV (burstiness), Structure-Type
  Diversity, Word Entropy, Unigram Perplexity. Treat these four as the signals.
- **Informational, NOT discriminators**: Bigram Conditional Entropy and Bigram
  Perplexity track vocabulary richness and text length, not robotic uniformity;
  real formal prose often scores *higher* than synthetic AI text here. Do not
  use them to infer AI style.
- **Scientific caveat**: formal/scientific prose legitimately runs *lower*
  burstiness (measured, uniform rhythm) and lower apparent variety. A low
  burstiness score on its own is NOT an AI marker in this domain.
- **Perplexity here is an approximation** (corpus-free word unigram/bigram).
  True LLM perplexity needs a trained language model with prompt-token
  logprobs, which standard chat APIs (including DeepSeek) do not expose. Do not
  treat any number here as detector-grade.
- **Never a verdict.** A low burstiness + low structure diversity + low entropy
  + pattern findings together warrant a closer human read. They never establish
  authorship. Never ask the author to chase a score.
- **No humanizer/paraphrase tooling.** Turnitin's August 2025 update flags text
  modified by such tools, and paraphrasing alone does not change underlying
  statistical patterns. Rewrite by hand with the techniques in this registry —
  structural rewriting plus original content is the only durable fix.
- Detector scores are unreliable (2026 studies: ~61% false-positive rate on
  non-native English essays). Never cite a score as evidence of authorship;
  never ask the author to chase a percentage.
- The honest goal is better scholarship, aligned with academic integrity: the
  author's own thinking, interpretation, and specificity must be present.

## Source notes

Techniques synthesised from public 2026 guidance on natural AI-assisted
writing and on reducing detection risk in academic work (Surfer; UChicago
ePortfolio essay on AI detection in academic writing). The positive targets
for *human scientific voice* (#7–#10, and the reach limits) follow verified
writing-guide sources: UNC Writing Center ("Scientific Reports", "Scientific
Writing"); Mensh & Kording, *Ten simple rules for structuring papers* (PLOS
Comput Biol 2017); MIT CEE Communication Lab, "Scientific Storytelling: The
ABT Method"; Montagnes, Montagnes & Yang, *Finding your scientific story by
writing backwards* (2022). Counterfactual/degenerate-case reasoning is held
as part of the teaching tone (#6) because no writing-guide authority treats it
as a standalone prose category. Claims about detector behaviour are reported
as tendencies, not as a guarantee. The positive targets follow standard
academic-writing guidance and the project's own voice conventions.
