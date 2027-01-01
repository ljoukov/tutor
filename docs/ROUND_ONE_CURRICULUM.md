# Round One curriculum audit

## Current coverage

The [Round One map](../src/lib/curriculum/round-one/index.ts) groups techniques under the question where students are most likely to use them. It covers all 215 marked parts from 2007–2026. The recent-paper count uses 2017–2026. The original 15 groups still guide practice sequencing. The account stores attempts, and the competition-specific map determines what they demonstrate.

| Question | Topics | Techniques | Coding exercises |
| --- | ---: | ---: | ---: |
| Q1 | 12 | 73 | 79 |
| Q2 | 13 | 92 | 99 |
| Q3 | 12 | 77 | 115 |
| All | 37 | 242 | 293 |

Coding exercises are counted once using the same primary question as the problem bank. A problem can support techniques in several questions. Each technique has a direct exercise outside a sitting. The bank includes 203 standalone written tasks, including 17 new ones. The [written map](../src/lib/curriculum/round-one/written-practice.ts) credits what a variant actually asks. Releasing a reserved paper also makes its close variants available. With 2021 and 2018 reserved for a new learner, 228 techniques have immediately available practice.

Of the 242 techniques, 158 have direct programming practice, 128 have an independent coding check and 47 have checks in at least two distinct problem families. The others rely on narrower evidence. A written answer can earn practice credit. Independent credit requires a fresh check, the complete case count and an unaided session. Demonstrating transfer requires a different family at least 24 hours later. Timed papers with official mark schemes remain the way to estimate competition scores.

The [stepping stones](../scripts/stepping-stones.test.mjs) include 436 links for 196 Medium and Hard problems and 79 Easy ones. Reporting lines practises orienting a tree. Festival stalls separates counts on a path. Signal forks combines child counts for a fixed parent. These are preparation for Branch sensors and do not confer independent credit for it. The tests check that reserving any pair of papers preserves a lower-rated step for every available Medium or Hard target. In-app Codeforces adaptations use local checks. Use the official judge for its complete tests. Materially changed exercises carry BIO estimates.

## 3.2 coverage (historical)

The [Q1](bio-round-one-q1.md), [Q2](bio-round-one-q2.md) and [Q3](bio-round-one-q3.md) reviews link each year to its paper and marking scheme. They distinguish the submitted program from the changes of scale, counting questions, traces and proofs needed for the written marks.

| Years | Programs | Written parts | Program marks | Written marks |
| --- | ---: | ---: | ---: | ---: |
| 2017–2026 | 30 | 76 | 734 | 266 |
| 2007–2016 | 30 | 79 | 731 | 269 |
| All | 60 | 155 | 1,465 | 535 |

**Explore → Techniques** opens 136 guides across the 15 core topics, with recent appearances first. Each guide has a recognition cue, a method, a worked example and a self-check. The [coverage test](../scripts/techniques.test.mjs) checks every marked part and all 284 coding exercises. A link identifies a useful technique or a smaller step. To measure performance under exam conditions, keep a paper unseen and mark a timed sitting against the scheme.

The 20 new exercises include 16 adaptations of paper demands and four smaller steps. The [prerequisite graph](../src/lib/curriculum/stepping-stones.ts) links 400 pairs of exercises. It covers all 144 Medium and 45 Hard exercises, plus 77 Easy ones. Directed links leave 18 starting points. A small step can be useful across topics. A learner who solves it can return to the unfinished draft. Independent assessments use a new check when one is available.

The [additional Codeforces problems](../src/lib/curriculum/techniques/codeforces.ts) use published ratings and open the official judge for submission. BIO adaptations have their own ratings and grading cases. The [Codeforces materials licence](https://codeforces.com/blog/entry/967?locale=en) restricts placing their tests on public judging sites.

Two details affected grading. The 2023 Q2 practice now keeps the given tile orientations. For [2020 Q2(d)](bio-round-one-q2.md), the published scheme gives 96 while two independent counts using the stated rule give 54. The grader accepts either answer. The [regression test](../scripts/official-2020-tree.test.mjs) checks all 262,144 plans and verifies the result by constructing trees in reverse.

## Earlier audit

The Round One paper asks for three programs and written answers in a single three-hour sitting. In 2026 the programs accounted for 71 of 100 marks. Some written parts can be attempted separately, and the mark scheme credits particular cases, including cases that distinguish a working small-input program from one that meets the full limits. [2027 rules](https://www.olympiad.org.uk/2027/rules.html) · [2026 paper](https://www.olympiad.org.uk/papers/2026/bio/bio26-exam.pdf) · [2026 marks](https://www.olympiad.org.uk/papers/2026/bio/bio26-marks.pdf)

The December 2026 review used the public catalogue at v1.3.0, with 243 coding exercises, 170 written exercises, 15 guided topics and parts from 20 past papers. The mapped written parts account for 535 of 2,000 marks. Gemini 4 Neon examined the complete catalogue inventory and representative statement excerpts, then proposed stronger links from drills to past-paper demands. Codex verified the prioritised links against the full local statements and the official papers. The audit used public curriculum material.

## Changes to practice

| Need | Change | What to look for |
| --- | --- | --- |
| First independent evidence for Q3 shortest routes | **Nearest marked station** provides a small, directed route problem with distance, ties and unreachable destinations. It leads into implicit-state work in **Bracket swaps** and shortest-route counting in **Power-of-two corridors**. | Decide what is reachable and defend which equally near answer wins, then identify states and legal moves in a different setting. |
| First independent evidence for Q3 bounded counts | **Badge letter drops** puts the descent rule into a small, inclusive range. Later practice can raise the range until listing candidates is impractical. | Compare results for a single badge, repeated letters and an inclusive endpoint, then demonstrate a way to count a larger range. |
| A bridge from expansion to random access in Q2 | **Message strip positions** and **The next printed block** combine repeated blocks and position lookups before nested indexing. | Explain which block covers a boundary, produce the requested character and account for positions outside the sequence. |
| Practise tree reconstruction before simulation in Q2 | **Build the signal tree** isolates leaf-code decoding. **Tree rotors** then asks students to simulate a walk on a decoded tree. The 2020 mark scheme credits the reconstruction separately. [2020 mark scheme](https://www.olympiad.org.uk/papers/2020/bio/bio20-marks.pdf#page=2) | Reconstruct the exact edge list for a minimal tree and a code with repeats, then keep the rotor state consistent on an unfamiliar tree. |
| Guided routes match the skill advertised | The Roman and hex-grid drills now open the corresponding adaptations. The first mixed set starts with **Sequence digit** as its Q1 task. Both sets include independent written reasoning and ask students to distinguish small cases from full limits. | Use a shared clock, separate coding and written evidence, and keep a full unseen official paper for a no-help check. |

## Follow-up audit and exercises

Gemini 4 Neon audited the v1.4.0 inventory of 247 coding and 171 written exercises, then reviewed drafted statements, examples and stepping-stone routes in a separate pass. The follow-up used public catalogue material and exam papers. The table records the verified gaps and the exercises added to address them.

| Round One demand | Practice now available |
| --- | --- |
| Store one edge through either of its two names | **Shared hex edges** covers opposite side labels and borders. **Hex gate latches** tests updates and reads through both names and counts each physical gate once. **Two names, one edge** is a written repainting trace. **Hex edge rounds** combines the representation with a full game. [2022 Q2](https://www.olympiad.org.uk/papers/2022/bio/bio22-exam.pdf#page=3) |
| Carry interacting presses between rows | **Two-column light panel** limits the width and retains cases with multiple solutions and no solution before **Three-state panel**. **A panel that cannot be cleared** asks for an impossibility argument and a one-cell repair. [2013 Q3](https://www.olympiad.org.uk/papers/2013/bio/bio13-exam.pdf#page=5) |
| Convert before rewriting and recognise a prime before factoring | **Roman shelf labels** practises canonical Roman numerals before **Roman run counts**. **Primes in a range** isolates primality before prime pairs and distinct prime factors. [2020 Q1](https://www.olympiad.org.uk/papers/2020/bio/bio20-exam.pdf#page=2) · [2008 Q1](https://www.olympiad.org.uk/papers/2008/bio/bio08-exam.pdf#page=2) · [2012 Q1](https://www.olympiad.org.uk/papers/2012/bio/bio12-exam.pdf#page=2) |
| Keep the evaluation order and check a large index | **Left and right lists** isolates one ordered composition. **Bracketed lists** adds grouped expressions and a third base list. **A letter and the next marker** reinforces large-index reasoning in the separate repeated-message exercises. [2024 Q2](https://www.olympiad.org.uk/papers/2024/bio/bio24-exam.pdf#page=3) |
| Count tied shortest routes before modelling an implicit graph | **How many shortest routes?** gives the corridors explicitly and checks ties that join before the destination, unreachable rooms and the empty route. **Power-of-two corridors** then asks students to derive the possible moves. [2016 Q3](https://www.olympiad.org.uk/papers/2016/bio/bio16-exam.pdf#page=5) |
| Reason about exact times and rate changes | **Two jobs finish together** uses simultaneous finishes, a rate change, and a duration spanning two earlier marks before **Duet scheduler**. [2025 Q3](https://www.olympiad.org.uk/papers/2025/bio/bio25-exam.pdf#page=5) |

Each Medium and Hard coding exercise has a **Stepping stones** disclosure in ordinary practice. Its links identify the precise skill an earlier exercise rehearses. The same optional links connect several Easy exercises with a meaningful prerequisite. Independent checks omit these cues.

For a coached learner, build one related topic from cited work and choose a first milestone in an area without a coding submission. Confirm progress on an unfamiliar task after a delay. Mark a timed paper with its published scheme and review Q1, Q2 and Q3 coding and written marks separately. A missing mark leaves that part unmeasured.
