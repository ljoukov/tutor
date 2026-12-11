# BIO problem formulation

A student should be able to open any practice problem directly, understand the task, and write a solution from a blank editor. Every coding exercise here uses text input and output. Grid Notation shows how to explain coordinates with a diagram, and Running Sum shows how to define an operation with a short worked example. [BIO Round One](https://www.olympiad.org.uk/papers/2026/bio/bio26-exam.pdf) · [LeetCode 1480](https://leetcode.com/problems/running-sum-of-1d-array/)

## Coding problems

- **Task (`prompt`)**. Introduce the objects, give the objective, and state the rules needed to determine the answer. Define any special term before using it. Include initial state, order of operations, edge handling, and tie-breaks when they affect the result. Start directly with the problem. Keep solution strategies in hints.
- **Input (`input`)**. Describe each line in the order the student reads it. Name each value, distinguish counts from data, and specify separators or character sets when relevant. If there are several cases, give the per-case layout and how cases are separated.
- **Output (`output`)**. Give the value or values, line count, order, separators, exact spellings, and any sentinel, rounding rule, modulus, or tie-break. Say how to represent an empty result if it can occur.
- **Constraints (`constraints`)**. Give inclusive or exclusive bounds and guarantees that affect a correct or efficient solution. Define indexing and coordinate origins, whether values may repeat, and guarantees such as connectivity when the problem depends on them. Put a bound next to its input field when that is the clearest place. Keep every advertised boundary consistent with the grading cases.
- **Examples (`examples`)**. Supply literal stdin and stdout with the same line breaks a student sees when running the program. Work through the first example in `explanation`. Explain how the stated rules give the exact output, especially where a zero, tie, wrap, or simultaneous update could be misread. Add a second example if it demonstrates different behaviour. Keep a general algorithm out of the worked example so blind checks can show the sample without its explanation.

For a running sum, define each output as the sum from the first value through the current value. The input specification then identifies the count on line one and the signed values on line two. For changes `5 -7 0 9`, the running totals are `5 -2 -2 7`. The zero still produces an output because it occupies a position.

## Topic guides

- Explain the decision the learner needs to make and show what goes wrong when they make a plausible different choice. Name each step for what it accomplishes so learners can recognise the same step in another problem.
- Trace a small teaching example with a different rule or objective from every runnable problem in that topic. Show the state and explain why it changes. Use short code fragments when the syntax itself clarifies the idea. Leave the practice problem's implementation to the learner.
- End with one prediction or explanation question and a revealable answer with reasoning. Keep several separate practice tasks available on the topic page so a learner can apply the idea in a new setting. [Subgoal labels in introductory programming](https://link.springer.com/article/10.1186/s40594-020-00222-7) · [Self-explanation and fading worked steps](https://doi.org/10.1037/0022-0663.95.4.774)

## Formatting

- Separate paragraphs with a blank line. Use Markdown bullets for distinct rules and numbered lists when the order matters. Use inline code for literal tokens, symbols, and tiny examples. Use a fenced `text` block for a board or aligned diagram, or the question's `figure` table when columns have meaning.
- Use `$...$` for inline LaTeX and `$$...$$` on their own lines for a displayed expression. Prefer a plain bound such as `1 ≤ n ≤ 100` when it reads as well. In TypeScript template literals, use `String.raw` or escape LaTeX backslashes. Escape literal dollar signs in prose.
- Keep labels such as Input, Output, Constraints and Example out of authored headings where the interface already supplies them. Use `sourceRefs` or the text problem's source field for links. Raw HTML is treated as text.
- In `src/lib/curriculum/difficulty-ratings/`, give every problem a score in 100-point increments and a short sentence describing its demands. Copy a published Codeforces rating only for an equivalent task with comparable limits. Use the simplest reliable full solution to estimate other coding tasks. As reference points, 800 covers basic implementation, 1100 covers standard techniques with a modest modelling choice, 1400 covers a substantive algorithm or interaction of rules, and 1700 covers more demanding combinations or constraints. Rate written practice and original paper parts against the reasoning and justification each version requires. Keep the solution technique and private grading material out of the sentence, which students see on independent checks as well.

## Text problems and official papers

- State the setup and rules in the question itself. Introduce the concrete instance, define the ordering or coordinates, and say exactly what the student should give and whether they must justify it. If it follows a coding problem, keep the link and include enough context to answer it with the scratchpad alone.
- Use a small worked analogue for a complex rule where it helps. Use an instance different from the one being asked. Keep reference answers and grading criteria in the existing server-side content files.
- Check official questions against the paper and mark scheme, including diagrams, part-specific changes to the rules and any valid alternative answer. Preserve official data and timings. Keep practice variants separate and cite the original part that inspired them.

## Grading cases and sources

- Separate runnable public examples from the extra grading cases in `tests`. Include ordinary cases and the boundaries that matter to this problem. Check empty or minimal cases, zeros, duplicates, ties, ordering, wrap-around, and sentinel values where they are valid. Include an adversarial or upper-limit case when naive enumeration or simulation is impractical. Every test must satisfy the published input contract.
- Check each expected output against a reference solution, an independently verifiable trace, or a published result whose input and output represent the same task. Cross-check the reference with exhaustive tiny cases when practical. Exercise timeout-sensitive cases through the browser runner when changing their size. Use one expected output per input when the judge compares exact output. If more than one result is valid, specify a deterministic choice or implement a checker that accepts each valid result.
- Add a direct source link. For a BIO adaptation, cite the year and question part. For an external adaptation, identify the original problem and any separately sourced test data. Preserve credits, licences and pinned dataset revisions. A new original exercise can leave the source list empty.
- Run `npm run check` and `node --test scripts/problem-bank-content.test.mjs scripts/exercise-library.test.mjs scripts/course-flow.test.mjs`. Review several rendered statements from different parts of the bank together, including a narrow viewport and a complex multi-line example.
