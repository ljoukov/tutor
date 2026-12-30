# BIO Round One · Question 1, 2007–2026

The [official archive](https://www.olympiad.org.uk/papers/) has a paper and mark scheme for every year in this review. The links below go to Q1 on page 2 of each. Marks and required outputs come from the schemes. The methods are ways to reach them. Each sequence of marks follows the paper’s part order. Part (a) is the program. The remaining parts are written, even when a short program helps obtain the answer.

| Years | Programs | Written parts | Program marks | Written marks | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| 2017–2026 | 10 | 23 | 243 | 73 | 316 |
| 2007–2016 | 10 | 21 | 242 | 62 | 304 |
| All | 20 | 44 | 485 | 135 | 620 |

The [part inventory](../src/lib/curriculum/coverage/index.ts) already linked all 20 programs to related runnable exercises and all 44 written parts to smaller practice questions. The [technique guides](../src/lib/curriculum/techniques/q1.ts) explain how to adapt the methods. Five [new exercises](../src/lib/curriculum/techniques/practice1.ts) target recent follow-ups where the scale or objective changes.

| Written demand | What a smaller exercise misses | What to check in the new exercise |
| --- | --- | --- |
| 2026 (c) | Translating one address leaves a whole board to search. | **Tile frontier** counts degrees across internal block boundaries, including cells with two or more qualifying neighbours. |
| 2024 (c) | A scan of a short stream cannot reach a late first occurrence. | **First stream match** recovers a candidate start from partial integers, verifies the match and counts the integers it touches. |
| 2023 (c,d) | Counting spaced choices by length alone does not impose a numerical bound. | **Fibonacci budgets** combines an inclusive interval, an exact number of picks and a forbidden index. |
| 2021 (b,c) | Validating one fixed word does not count a whole alphabet of possible orders. | **Parade leaders** puts smaller ranks on the left and can constrain both ends. Check how reversal moves each condition. |
| 2017 (d) | A successful trace for a few rows says little about all possible interiors. | **Apex switches** measures the effect of each possible single change on a row too long to construct. |

**Keep a paper unseen for a timed attempt.** Score the program and written parts separately using its scheme. In particular, test whether the student can restore the second percentage in 2018, change the update order in 2022 and classify a million targets in 2025. The linked practice tasks isolate only some of these demands.

Read the written questions even if a program stalls. They account for 73 marks across the recent decade. In 2017, the scheme assigns six marks in (a) to input, output and termination. Each subsequent scheme assigns three, with year-specific conditions. The 2019 termination check covers the first seven tests. [2017 scheme](https://www.olympiad.org.uk/papers/2017/bio/bio17-marks.pdf#page=2) · [2019 scheme](https://www.olympiad.org.uk/papers/2019/bio/bio19-marks.pdf#page=2) · [2026 scheme](https://www.olympiad.org.uk/papers/2026/bio/bio26-marks.pdf#page=2)

## 2017–2026

### 2026 · Grid Notation · 22 / 3 / 5

[Paper](https://www.olympiad.org.uk/papers/2026/bio/bio26-exam.pdf#page=2) · [Scheme](https://www.olympiad.org.uk/papers/2026/bio/bio26-marks.pdf#page=2)

- **(a)** Split each zero-based letter index into row and column. Append column and reflected row as base-five digits to separate accumulators. Add one to each coordinate at the end. The scheme requires both coordinates in order, including a ten-level case.
- **(b)** Remove the origin and recover exactly one digit pair per level, retaining leading zeroes. Complete both conversions. The deeper address carries two of the three marks.
- **(c)** A shared first letter disqualifies every pair within one largest block. Only four vertical and four horizontal internal lines remain, giving 8 × 3,125 candidate edges. Compare whole letter sets, including matches at different depths. Count distinct endpoints, since a cell near a crossing may qualify twice.
- **Practice** starts with **Tile address** using base three and origin zero. **Tile frontier** adds the boundary search. Restore the paper’s base and origin when switching back.

### 2025 · Palindromic Sums · 25 / 2 / 5

[Paper](https://www.olympiad.org.uk/papers/2025/bio/bio25-exam.pdf#page=2) · [Scheme](https://www.olympiad.org.uk/papers/2025/bio/bio25-marks.pdf#page=2)

- **(a)** Reflect digit prefixes to produce the 1,998 positive palindromes up to one million. Check membership, then pairs, then triples by choosing the first two terms and looking up the remainder. Allow repeats. For sorted triples with equal first terms, minimising the middle term maximises the last. The paper accepts the chosen values in any order.
- **(b)** Retain every shortest decomposition, dropping rearrangements. The program’s tie-break would discard required answers. Partial credit requires avoiding incorrect extras.
- **(c)** Mark all singletons and all attainable pair sums once. The paper guarantees a three-term upper bound, so count positive unmarked targets. This takes about two million unordered pair checks instead of a separate optimisation per target.
- **Practice** combines **Next mirror number** and **Mirror change**. Its 5,000 limit admits a small dynamic program. The paper needs a plan for the entire million-value range.

### 2024 · Integer Strings · 25 / 2 / 5

[Paper](https://www.olympiad.org.uk/papers/2024/bio/bio24-exam.pdf#page=2) · [Scheme](https://www.olympiad.org.uk/papers/2024/bio/bio24-marks.pdf#page=2)

- **(a)** Both inputs can reach 2⁵⁹. Use an integer offset of position minus one. From the current number $n$ of width $w$, skip a block of $(10^w - n) \times w$ digits when the offset reaches its length. Divide the final offset by w to identify the number and the digit within it. Test the exact end and the first digit after a width change.
- **(b)** Count only the requested prefix, truncating the final integer if necessary.
- **(c)** Report both inclusive position ranges. For either nonzero-leading target, the target itself bounds the earliest possible starting integer. Try each starting width up to the pattern length and every offset. At a crossing, a visible suffix of length s fixes the first number modulo $10^s$. The visible beginning of its successor fixes a range. Test the first compatible number and handle the transition to a new width separately. Compare the entire pattern against consecutive integers before taking the earliest position.
- **Practice** progresses from **Sequence digit** and **Stream fragment** to **First stream match**. The short scan is useful as an independent check on small targets.

### 2023 · Zeckendorf Representation · 24 / 2 / 2 / 4

[Paper](https://www.olympiad.org.uk/papers/2023/bio/bio23-exam.pdf#page=2) · [Scheme](https://www.olympiad.org.uk/papers/2023/bio/bio23-marks.pdf#page=2)

- **(a,b)** Start with 1 and 2. Take the largest term that fits. Subtracting it leaves less than its predecessor, explaining the forced gap. All selected values must be correct. The order is flexible. In (b) check the strict upper bound.
- **(c)** The bound is itself the next Fibonacci term. The maximum nonadjacent sum below any term is that term minus one, by induction on taking or skipping the largest available term. Thus every spaced triple of eligible indices fits. Subtract 0, 1 and 2 from successive positions to reduce the count to ordinary combinations.
- **(d)** Use unique representations ordered by their highest differing bit. Count prefixes through each inclusive limit, tracking the previous bit, equality with the limit and the forced zero at the forbidden weight. Subtract the count through the lower endpoint minus one.
- **Practice** connects **Fibonacci sum**, **Separated picks** and **Fibonacci budgets**. The last exercise also fixes the number of picks. Drop that constraint in (d).

### 2022 · Decrypt · 24 / 2 / 2 / 4

[Paper](https://www.olympiad.org.uk/papers/2022/bio/bio22-exam.pdf#page=2) · [Scheme](https://www.olympiad.org.uk/papers/2022/bio/bio22-marks.pdf#page=2)

- **(a)** The programming distinction is between running totals and simultaneous neighbour sums. Label the columns of a trace with which version of the preceding entry each step reads. Check a singleton and the wrap between the highest and lowest labels. The paper numbers letters from one.
- **(b,c,d)** Distinguish a single fixed-point example, the first positive return of one complete state and a count over all states at a specified time. On a finite-state exercise, a cycle contributes all its members exactly when its length divides that time. Track the whole state and count each cycle once.
- **Practice** uses **Gaps between readings**, **Letter recurrence** and **Repeating pairs**. The letter exercise uses zero-based labels and the original neighbour. Its updates have different dependencies from the paper.

### 2021 · Down Pat · 24 / 3 / 5

[Paper](https://www.olympiad.org.uk/papers/2021/bio/bio21-exam.pdf#page=2) · [Scheme](https://www.olympiad.org.uk/papers/2021/bio/bio21-marks.pdf#page=2)

- **(a,b)** Check a single-letter base case, all internal cuts, strict separation of the two alphabets and both reversals. Test the two inputs and their concatenation independently. Each marked case needs all three decisions. For (b) reuse the test on every small permutation. One invalid extra spoils the list.
- **(c)** A right block of size j must contain the j smallest ranks. A required first rank r must exceed j, becoming the last rank r − j in the reversed left block. A last-rank requirement similarly moves to the front of the reversed right block. Cache counts by size and constrained end, multiply independent halves and sum over cuts. There is no double counting. If two cuts separated higher ranks from lower, reversing the suffix after the earlier cut would put a low block before a high one, making its own required split impossible.
- **Practice** goes from **Mirror split counts** to **Parade leaders**. The latter reverses which side has the smaller ranks. Re-derive the local rank before using a recurrence.

### 2020 · Roman Look-and-Say · 25 / 2 / 4

[Paper](https://www.olympiad.org.uk/papers/2020/bio/bio20-exam.pdf#page=2) · [Scheme](https://www.olympiad.org.uk/papers/2020/bio/bio20-marks.pdf#page=2)

- **(a)** Convert a complete run length into canonical Roman notation, including subtractive pairs, and append the symbol. Combine the pieces before finding runs again. A rewritten string need not be a valid numeral. Check the last run and 50 rounds. Output both requested symbol counts in order.
- **(b,c)** Generate the 3,999 canonical spellings once. Test each one-step description for membership, retaining the number of qualifying inputs and the requested description list. Separately count distinct descriptions over all inputs. Joining run outputs can hide their original boundaries, so different inputs may coincide.
- **Practice** combines **Roman shelf labels**, **Longest run** and **Roman run counts**. The last drill asks for length and one count, so the output contract changes on the paper.

### 2019 · Palindromic Numbers · 25 / 2 / 4

[Paper](https://www.olympiad.org.uk/papers/2019/bio/bio19-exam.pdf#page=2) · [Scheme](https://www.olympiad.org.uk/papers/2019/bio/bio19-marks.pdf#page=2)

- **(a)** Reflect the leading half, including an odd centre only once. If the result is no larger than the input, carry through the prefix before reflecting again. Handle all nines separately and preserve zeroes. Twenty digits can exceed a 64-bit integer.
- **(b)** Compare consecutive prefixes. For width $2k$ the ordinary increment adds $10^k$ plus at most $10^{k-1}$ from the reflection, attained without carry. At width $2k+1$ a centre-only increment leaves the suffix fixed, while a centre carry can add at most the same reflected increment. Include one-digit inputs and the small jump to a new width. The scheme requests the maximum value.
- **(c)** Enumerate palindrome pair sums once and count missing positive targets. Zero is a permissible palindrome here, so a single palindrome is reachable too.
- **Practice** combines **Plus One**, **Next mirror number** and **Mirror change**. The latter restricts its coins to positive amounts. Check the zero convention independently.

### 2018 · Debt Repayment · 26 / 2 / 3

[Paper](https://www.olympiad.org.uk/papers/2018/bio/bio18-exam.pdf#page=2) · [Scheme](https://www.olympiad.org.uk/papers/2018/bio/bio18-marks.pdf#page=2)

- **(a,b)** Work in cents. Round interest up before adding it. Round the percentage payment up using the increased balance, apply the minimum, then cap at the debt. Keep a total and a payment count. Test zero rates, a payment of the full balance, and many small reductions.
- **(c)** Sweep all 101 × 101 rate pairs. For a fixed pair, the next balance is nondecreasing in the starting balance. As gross balance rises by one cent, a percentage up to 100% can raise the payment by at most one cent, even with the minimum and cap. Once a positive balance fails to decrease, it can never fall below that value. Exclude such runs and compare total payments among the rest. Supply both rates.
- **Practice** uses **Service charge** and **Repayment rounding** for exact arithmetic. The latter uses fixed repayments. Practise the second percentage and minimum separately with the written variant for (b).

### 2017 · Coloured Triangles · 23 / 3 / 4 / 3

[Paper](https://www.olympiad.org.uk/papers/2017/bio/bio17-exam.pdf#page=2) · [Scheme](https://www.olympiad.org.uk/papers/2017/bio/bio17-marks.pdf#page=2)

- **(a)** Use all overlapping pairs from a single snapshot. A row of one is complete already.
- **(b,c)** Any two entries of a local triangle force the third. Try every possible first colour for (b), reporting the count and full list. For (c) begin at the known apex. Use the one known entry of the next longer row and propagate both ways. Explain why this works at every extension and why no alternative remains.
- **(d)** Encode colours as residues modulo three. The merge is the negative of the pair sum, so the weights on the original row are signed binomial coefficients. Look for a row with every interior weight zero. A qualifying larger length suffices. The identity (1 + x)³ ≡ 1 + x³ modulo three explains repeated cancellation.
- **Practice** combines **Adjacent colours** and **Apex switches**. For the latter, factor the coefficient calculation by ternary digits of the number of rounds. The written paper only needs one qualifying length.

## 2007–2016

### 2016 · Promenade Fractions · 23 / 2 / 3 / 3

[Paper](https://www.olympiad.org.uk/papers/2016/bio/bio16-exam.pdf#page=2) · [Scheme](https://www.olympiad.org.uk/papers/2016/bio/bio16-marks.pdf#page=2)

- **(a,b)** Maintain the two integer pairs 0/1 and 1/0. Replace one bound with the mediant on each turn. For (b), decode both paths, add the fractions by ordinary addition and choose turns by cross multiplication until equality.
- **(c,d)** A run of identical moves adds the unchanged pair repeatedly. Report both direction counts, including any zero. For the sign question, give the conclusion and prove it by checking the initial components and closure under addition.
- **Practice** uses **Fraction walk**. Reverse the direction of the exercise by using its output as a target for a new walk.

### 2015 · Block Palindromes · 23 / 2 / 6

[Paper](https://www.olympiad.org.uk/papers/2015/bio/bio15-exam.pdf#page=2) · [Scheme](https://www.olympiad.org.uk/papers/2015/bio/bio15-marks.pdf#page=2)

- **(a,b)** At most nine gaps give 511 nonempty sets of cuts. Compare whole blocks in reverse order, preserving the text inside each block. Keep the cuts when a complete list is requested.
- **(c)** Give separate arguments for length parity and uniqueness. Paired blocks contribute an even length. Any longer even split would admit a three-block split by joining all interior blocks. A two-block split has its cut forced at the midpoint.
- **Practice** uses **Symmetric fragments**, which asks for separate parity counts on much longer words. Match outer blocks and cache counts for the interior.

### 2014 · Lucky Numbers · 25 / 2 / 3

[Paper](https://www.olympiad.org.uk/papers/2014/bio/bio14-exam.pdf#page=2) · [Scheme](https://www.olympiad.org.uk/papers/2014/bio/bio14-marks.pdf#page=2)

- **(a,b)** Start from odd values. Choose the next step from the current survivors and remove positions that are multiples of that step in one pass. A finite prefix stabilises when the increasing step exceeds its length. Extend the prefix if no strictly higher survivor remains. Count only survivors below the stated threshold in (b).
- **(c)** Every pair of consecutive odd survivors has a nonempty gap. Queries inside one gap share an answer. Queries equal to a survivor skip it and form a second class of pairs. Include the final survivor query, which needs a neighbour beyond the range.
- **Practice** uses **Position sieve**. Its instructions can fix the step explicitly as well as selecting it from the surviving list. The linked 2014 scheme has a stale 2013 page header. Its Q1 tests match the 2014 paper.

### 2013 · Watching the Clock · 25 / 3 / 4

[Paper](https://www.olympiad.org.uk/papers/2013/bio/bio13-exam.pdf#page=2) · [Scheme](https://www.olympiad.org.uk/papers/2013/bio/bio13-marks.pdf#page=2)

- **(a)** The first positive meeting tick is the dial size divided by its greatest common divisor with the speed difference. Restore the common 60 minutes per hour when computing the displayed time. Pad both fields to two digits. Omitting padding can cost credit on each test.
- **(b,c)** Try every permitted gain including zero and inspect the first meeting only. Bound the wait using the number of dial positions, then exhibit a difference coprime to that size.
- **Practice** connects **Ribbon cuts** to **Dial reunion**, which uses step sizes directly and asks for both time and position.

### 2012 · Distinct Prime Factorisation · 24 / 2 / 4

[Paper](https://www.olympiad.org.uk/papers/2012/bio/bio12-exam.pdf#page=2) · [Scheme](https://www.olympiad.org.uk/papers/2012/bio/bio12-marks.pdf#page=2)

- **(a)** Divide out every power of each divisor through the square root of the shrinking remainder. Multiply each prime once, including a final remainder greater than one.
- **(b,c)** Use every required prime with positive exponent and no others. Sort to obtain the first ten. For a whole range, initialise each product to one and multiply each prime into all its multiples once. Take the most frequent product.
- **Practice** combines **Primes in a range** and **Distinct factor summary**. The latter reports a count and maximum. Change the aggregation for the paper.

### 2011 · Fibonacci Letters · 24 / 3 / 3

[Paper](https://www.olympiad.org.uk/papers/2011/bio/bio2011-Round1-Exam.pdf#page=2) · [Scheme](https://www.olympiad.org.uk/papers/2011/bio/bio2011-Round1-Marks.pdf#page=2)

- **(a,b)** Treat positions one and two as the seeds. Add modulo 26, interpreting a zero residue as the final letter. Subtract on the same dial to recover a missing addend.
- **(c)** The ordered pair determines the future. Record its index and skip complete periods once the pair repeats. One recurring letter gives insufficient information.
- **Practice** uses **Repeating pairs**. Restore the alphabet convention when moving from numerical residues to the paper.

### 2010 · Anagram Numbers · 25 / 2 / 3

[Paper](https://www.olympiad.org.uk/papers/2010/bio/bio-10-exam.pdf#page=2) · [Scheme](https://www.olympiad.org.uk/papers/2010/bio/bio-10-marks.pdf#page=2)

- **(a,b)** Compare full digit counts for each allowed multiplier. Preserve zeroes. For the inverse question, divide the known product only when the division is exact, then recheck its digits.
- **(c)** Generate six distinct digits without a leading zero or scan the range with a distinctness filter. Count each qualifying original once, regardless of how many multipliers work.
- **Practice** progresses from **Reordered labels** to **Base multiplier catalogue**. The decimal paper uses a different no-match token.

### 2009 · Digit Words · 24 / 2 / 4

[Paper](https://www.olympiad.org.uk/papers/2009/bio/bio09-exam.pdf#page=2) · [Scheme](https://www.olympiad.org.uk/papers/2009/bio/bio09-marks.pdf#page=2)

- **(a,b)** For each possible spelling, take the earliest available position matching its next letter. For counts, update target-prefix counts from longest to shortest so a source position cannot be used twice.
- **(c)** For each of the two vocabularies, search states of remaining suffixes by increasing length. Append a required first letter and advance every suffix starting with it. Merge duplicate suffixes. The first all-empty state gives the minimum. The larger vocabulary carries three marks.
- **Practice** uses **Pattern in a trail** for counts. The written variant covers shared positions and a lower bound. The full vocabulary also calls for combining several progress indicators in one search state.

### 2008 · Goldbach Conjecture · 25 / 3 / 2

[Paper](https://www.olympiad.org.uk/papers/2008/bio/bio08-exam.pdf#page=2) · [Scheme](https://www.olympiad.org.uk/papers/2008/bio/bio08-marks.pdf#page=2)

- **(a,b)** Sieve primes through the target. Try each first prime up to and including half the target and look up its complement. The scheme gives separate credit for the equal pair in the list.
- **(c)** An odd sum requires the sole even prime. Check only its complement and count the failures in the requested range.
- **Practice** uses **Primes in a range** and **Prime pairs within a gap**. The paper imposes no extra maximum gap.

### 2007 · Cards · 24 / 2 / 4

[Paper](https://www.olympiad.org.uk/papers/2007/bio/bio07exam.pdf#page=2) · [Scheme](https://www.olympiad.org.uk/papers/2007/bio/bio07marks.pdf#page=2)

- **(a,b)** Count equal pairs by frequency and inspect every nonempty subset of five positions for the target sum. Equal ranks remain distinguishable. To obtain a zero-score witness, check both scoring rules. One valid hand suffices.
- **(c)** Switch to unordered value collections. Generate nondecreasing ranks with the required total, applying the four-copy limit even when all five values could otherwise agree.
- **Practice** combines **Tagged chip score**, which fixes the group size, and **Subsets II**, which removes duplicate value collections. The paper allows every nonempty group size in (a).
