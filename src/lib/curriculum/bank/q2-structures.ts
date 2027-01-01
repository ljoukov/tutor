import { paperReference } from '../papers';
import type { PracticeQuestion } from '../types';

const largeBeaconCount = 15_000;
const largeBeaconEvents = Array.from({ length: largeBeaconCount }, (_, index) => `1 ${index + 1}`).join('\n');

const stripGroups = 3_000;
const stripGroupLength = 2_000_000_005;
const stripQueries = Array.from({ length: stripGroups }, (_, index) => {
	const end = (stripGroups - index) * stripGroupLength;
	return [end - 5, end - 4, end - 1, end].join('\n');
}).join('\n');
const parsingLists = paperReference(2024, 'Q2(a)');
const alternatingLookups = Array.from({ length: 16 }, () => "OE 2\nEO 2\nEE 2\nOO 2").join('\n');

const nestedExhibits = Array.from({ length: 1_200 }, (_, i) =>
	'OPEN ' + String.fromCharCode(97 + Math.floor(i / 676), 97 + Math.floor(i / 26) % 26, 97 + i % 26));
const galleryItems = 'ITEM 1000000\n'.repeat(1_200);

export const q2StructuresBank: PracticeQuestion[] = [
	{
		id: "reel-invoice",
		unitId: "parsing",
		adaptive: { skillId: "nested-input", role: "prerequisite", context: "piecework-invoice" },
		title: "Reel invoice",
		skill: "Read mixed letter and number fields",
		prompt: "A print shop charges a price per label. Each reel contains labels of just one kind, `A`, `B` or `C`. The same kind can appear on several reels. Find the total cost of all the labels on the listed reels.",
		input: `The first line gives three space-separated integers, the per-label prices for \`A\`, \`B\` and \`C\`, in that order.

The second line is a comma-separated list of reel records. Each record contains a label kind, a colon, and the number of labels on that reel. For example, \`B:007\` is a reel with seven labels of kind \`B\`. The line contains no spaces.`,
		output: "Print the total cost as one integer.",
		constraints: `- Each price is from 0 to 100.
- There are 1 to 1,000 records. Each count is written with 1 to 3 decimal digits. Zero and leading zeroes are allowed.`,
		marks: 2,
		difficulty: "Core",
		hints: ["Choose the reel records first. Then look for the separator within each record."],
		rubric: ["Read each complete count, including leading zeroes.", "Charge separately for each reel before adding the prices."],
		sourceRefs: [],
		examples: [
			{ input: "5 10 2\nA:12,C:2,A:003", output: "79", explanation: "The three reels cost 60, 4 and 15." },
		],
		tests: [
			{ input: "1 2 3\nC:009", output: "27" },
			{ input: "12 0 33\nB:999,B:000,A:0", output: "0" },
			{ input: "0 0 0\nA:999,B:999,C:999", output: "0" },
			{ input: "10 15 20\nA:9,A:0,A:10,A:999", output: "10180" },
			{ input: "3 7 13\nC:1,A:1,B:1,C:1", output: "36" },
			{ input: "100 3 1\nA:999,C:500,B:123,A:002", output: "100969" },
		],
	},
	{
		id: "quoted-delimiters",
		unitId: "parsing",
		adaptive: { skillId: "nested-input", role: "check", context: "quoted-document" },
		title: "Quoted delimiters",
		skill: "Ignore punctuation inside a quoted field",
		prompt: `Check the nesting of the bracket pairs \`()\`, \`[]\` and \`{}\` in a document. A closing bracket matches only if the most recent still-open bracket is of the same type.

A double quote starts a quoted passage. Inside a passage, a backslash makes the next character ordinary, and a double quote ends the passage only if it has not been escaped. Ignore everything in each passage for bracket matching, including its quotes. Outside a passage, a backslash has no special meaning.`,
		input: "One line of printable ASCII characters. Every quoted passage has a closing quote.",
		output: `Print one integer.

- If a closing bracket fails to match, give the position of the first such bracket. Count all characters from 1, including spaces and quotes.
- If all closing brackets match but some opening bracket remains unclosed, give one more than the line length.
- If every bracket is matched, print \`0\`.`,
		constraints: "The line contains 1 to 100,000 characters.",
		marks: 4,
		difficulty: "Core",
		hints: ["Trace whether each character is inside quotes before deciding what it does."],
		rubric: ["Keep the actual position even while skipping quoted characters.", "Distinguish an unexpected closer from an unfinished opening bracket."],
		sourceRefs: [],
		examples: [
			{ input: "{[\"a)\"]}", output: "0", explanation: "The right parenthesis is inside the quotes and is ignored. The square and curly brackets outside the quotes both match." },
		],
		tests: [
			{ input: "([)]", output: "3" },
			{ input: "{[x]", output: "5" },
			{ input: "  ]", output: "3" },
			{ input: "\"say \\\"[\"", output: "0" },
			{ input: "[a\"\\\\\"]", output: "0" },
			{ input: "[(\"{)\")]}", output: "9" },
			{ input: "abc\\)", output: "5" },
			{ input: '('.repeat(49_999) + ')'.repeat(49_998) + ']', output: '99998' },
		],
	},
	{
		id: "repeated-sales",
		unitId: "parsing",
		adaptive: { skillId: "nested-input", role: "check", context: "sales-log" },
		title: "Repeated sales",
		skill: "Apply every surrounding repeat to a record",
		prompt: `A sales log contains individual sales and blocks of repeated activity.

- \`S v\` records a sale of value \`v\`.
- \`B k\` starts a block whose contents are carried out \`k\` times.
- \`E\` ends the innermost open block.

A block can contain other blocks. Each repetition of an outer block includes all repetitions of its inner blocks. A block repeated zero times contributes zero.`,
		input: "The first line contains the number of log lines `L`. Each of the next `L` lines contains `S v`, `B k` or `E`. Blocks are properly nested and may be empty.",
		output: "Print the remainder when the total sales value is divided by `1,000,000,007`.",
		constraints: `- \`1 ≤ L ≤ 100,000\`
- Values \`v\` and repeat counts \`k\` are integers from 0 to $10^9$.`,
		marks: 4,
		difficulty: "Core",
		hints: ["For a sale inside two blocks, how many times does each outer run execute it?"],
		rubric: ["Apply all enclosing repeats, including a zero repeat.", "Restore the outer repeat when a block ends."],
		sourceRefs: [],
		examples: [
			{ input: "6\nB 2\nS 4\nB 3\nS 5\nE\nE", output: "38", explanation: "One run of the outer block contributes 4 + 3 × 5. Its two runs contribute 38." },
		],
		tests: [
			{ input: "1\nS 8", output: "8" },
			{ input: "12\nS 7\nB 3\nS 5\nB 0\nB 2\nS 8\nE\nE\nS 0\nS 4\nE\nS 1", output: "35" },
			{ input: "6\nB 9\nB 9\nE\nE\nS 2\nS 3", output: "5" },
			{ input: "7\nB 2\nB 3\nS 1000000000\nE\nS 4\nE\nS 1", output: "999999974" },
			{ input: "6\nB 1000000000\nB 1000000000\nS 1000000000\nE\nE\nS 9", output: "999999673" },
			{ input: "7\nB 2\nS 3\nE\nB 3\nS 4\nE\nS 5", output: "23" },
			{ input: '12001\n' + 'B 2\n'.repeat(6000) + 'S 3\n' + 'E\n'.repeat(6000).trimEnd(), output: '663290134' },
		],
	},
	{
		id: "bank-lazy-flat-blocks",
		unitId: "parsing",
		adaptive: { skillId: "nested-input", role: "application", context: "repeated-message-strip" },
		title: "Message strip positions",
		skill: "Locate positions across repeated literal blocks",
		prompt: `A printer takes a list of blocks in order. A block consists of a word and a repeat count. The printer writes that many copies of the word, joined end to end. A block with repeat count zero contributes no letters. The blocks are joined without spaces or separators.

For each requested position, find the letter there. Position 1 is the first letter of the whole message.`,
		input: `- The first line contains two space-separated integers, the number of blocks \`N\` and the number of positions \`Q\`.
- Each of the next \`N\` lines contains a repeat count followed by a space and a word.
- Each of the final \`Q\` lines contains one requested position. Positions may be in any order and can repeat.`,
		output: "For each requested position, print the letter at that position on its own line. Print `OUT` if the position is beyond the end of the whole message.",
		constraints: `- \`1 ≤ N, Q ≤ 12,000\`.
- Each repeat count is an integer from \`0\` to $10^9$.
- Each word contains 1 to 20 uppercase letters from \`A\` to \`Z\`.
- Each requested position is an integer from \`1\` to $10^{18}$.`,
		marks: 5,
		difficulty: "Core",
		hints: ["How long is each block after it is printed? Keep track of where the blocks end so you can locate many positions.", "After finding the block containing a position, what is that position counted from the start of the block?"],
		rubric: ["Treat block boundaries and repeats as one-based positions in a single message.", "Skip zero-length blocks and handle positions beyond the final block.", "Answer many queries for large repeats without producing the expanded text."],
		sourceRefs: [{ ...parsingLists, label: "Related BIO topic · 2024 Q2(a) · Parsing Lists" }],
		examples: [
			{ input: "3 8\n2 AB\n0 X\n3 CD\n1\n4\n5\n6\n9\n10\n11\n5", output: "A\nB\nC\nD\nC\nD\nOUT\nC", explanation: "The message is `ABABCDCDCD`. The zero copies of `X` add nothing. Position 4 is the last `B` and position 5 is the first `C`. Position 11 is beyond the final `D`." },
		],
		tests: [
			{ input: "3 2\n0 AB\n0 C\n0 D\n1\n1000000000000000000", output: "OUT\nOUT" },
			{ input: "1 6\n3 XYZ\n9\n1\n4\n6\n8\n10", output: "Z\nX\nX\nZ\nY\nOUT" },
			{ input: "5 7\n0 ABC\n2 AX\n0 Z\n1 T\n0 Y\n1\n4\n5\n6\n2\n3\n6", output: "A\nX\nT\nOUT\nX\nA\nOUT" },
			{ input: "2 5\n1000000000 ABC\n1 Z\n2999999999\n3000000000\n3000000001\n3000000002\n1000000000000000000", output: "B\nC\nZ\nOUT\nOUT" },
			{ input: "3 6\n1 XY\n2 ABC\n2 DG\n2\n3\n5\n8\n9\n12", output: "Y\nA\nC\nC\nD\nG" },
			{ input: "2 2\n1 ABCDEFGHIJKLMNOPQRST\n1 X\n20\n21", output: "T\nX" },
			{ input: `${4 * stripGroups} ${4 * stripGroups}\n` + "0 Z\n1000000000 AB\n1 CDE\n2 F\n".repeat(stripGroups) + stripQueries, output: "B\nC\nF\nF\n".repeat(stripGroups).trimEnd() },
		],
	},
	{
		id: "bank-list-composition",
		unitId: "parsing",
		adaptive: { skillId: "nested-input", role: "prerequisite", context: "one-ordered-list-combination", repairFor: ["bank-list-expression"] },
		title: "Left and right lists",
		skill: "Use the value at one position as the next position",
		prompt: `There are two endless lists. \`E\` contains the positive even numbers in order, starting at 2. \`O\` contains the positive odd numbers in order, starting at 1. Positions in both lists start at 1.

Each request gives a left list and a right list. To find the value requested at position \`i\`:

1. Read position \`i\` of the right list.
2. Use that value as a position in the left list, and read its value.
3. Use the value you just read as a position in the right list, and report its value.`,
		input: "The first line contains the number of requests `Q`. Each of the next `Q` lines gives two letters with no space between them, followed by a space and the position `i`. The first letter names the left list and the second names the right list. Both letters are `E` or `O` and they may be the same.",
		output: "Print one integer per request on its own line, in input order.",
		constraints: "- `1 ≤ Q ≤ 64`.\n- `1 ≤ i ≤` $10^{12}$.",
		marks: 3,
		difficulty: "Core",
		hints: ["Which list is read first in OE? If the first reading gives 4, what is read at position 4?"],
		rubric: ["Use one-based positions for every lookup.", "Read the right, left and right lists in that order.", "Find values at large positions without writing out the lists."],
		sourceRefs: [parsingLists],
		examples: [
			{ input: "4\nOE 2\nEO 2\nOO 1\nEE 3", output: "14\n11\n1\n24", explanation: "For `OE 2`, read `E[2] = 4`, `O[4] = 7` and `E[7] = 14`. Reversing the letters gives `O[2] = 3`, `E[3] = 6` and `O[6] = 11`. The first odd stays 1 through three `O` lookups. Three even lookups from 3 give 6, 12 and 24." },
		],
		tests: [
			{ input: "1\nOE 1", output: "6" },
			{ input: "1\nEO 1", output: "3" },
			{ input: "2\nEE 123456789012\nOO 123456789012", output: "987654312096\n987654312089" },
			{ input: "3\nOE 1000000000000\nEO 1000000000000\nOE 1000000000000", output: "7999999999998\n7999999999995\n7999999999998" },
			{ input: "3\nOO 4\nEE 2\nOE 5", output: "25\n16\n38" },
			{ input: "64\n" + alternatingLookups, output: "14\n11\n16\n9\n".repeat(16).trimEnd() },
		]
	},
	{
		id: "bank-list-expression",
		unitId: "parsing",
		adaptive: { skillId: "nested-input", role: "application", context: "nested-ordered-list-combinations" },
		title: "Bracketed lists",
		skill: "Evaluate nested list definitions with ordered position lookups",
		prompt: `Start with three endless lists. Positions start at 1.

- \`E\` lists the positive evens, starting 2, 4, 6, 8.
- \`O\` lists the positive odds, starting 1, 3, 5, 7.
- \`T\` lists each positive integer as many times as its value, starting 1, 2, 2, 3, 3, 3, 4, 4, 4, 4.

Combining a left list \`L\` with a right list \`R\` defines a new list. For its entry at position \`i\`, read \`R\` at position \`i\`, then read \`L\` at the position given by that value. Use the second value as a position in \`R\` to get the final entry.

Every pair of parentheses encloses a description that becomes one list. Within a description or a parenthesised group, count each letter and each complete group as one list. Combine the first two, then combine that result on the left with the next list on the right, and continue until one list remains. A description with just one list stays as it is.

Find the entry at the requested position in the resulting list.`,
		input: "One line contains a description using only `E`, `O`, `T`, `(` and `)`, followed by a space and the position `i`. The parentheses are balanced and every group contains at least one list.",
		output: "Print the integer at position `i` in the resulting list.",
		constraints: "- The description has at most 16 characters and contains 1 to 5 letters.\n- `1 ≤ i ≤` $10^8$.",
		marks: 5,
		difficulty: "Stretch",
		hints: ["Trace how EOT and E(OT) are grouped before computing an entry.", "How could you request a single position from a combined list without preparing the rest of it?"],
		rubric: ["Preserve grouping and combine adjacent lists from the left.", "Evaluate a composition in right, left, right order at one-based positions.", "Locate entries in all three base lists exactly, including the boundaries between runs of T."],
		sourceRefs: [parsingLists],
		examples: [
			{ input: "EOT 31", output: "11", explanation: "`EOT` combines `EO` with `T`. First `T[31] = 8`. The entry `(EO)[8]` is `O[E[O[8]]] = O[E[15]] = O[30] = 59`. Finally `T[59] = 11`." },
			{ input: "E(OT) 31", output: "4", explanation: "Here the right list is `OT`. It starts this request by giving `(OT)[31] = T[O[T[31]]] = 5`. Read `E[5] = 10`, then `(OT)[10] = T[O[T[10]]] = 4`." }
		],
		tests: [
			{ input: "T 49995000", output: "9999" },
			{ input: "T 49995001", output: "10000" },
			{ input: "(EO)T 31", output: "11" },
			{ input: "(T)(O)(E) 97", output: "110" },
			{ input: "TT 22", output: "3" },
			{ input: "(((((((TE))))))) 3", output: "6" },
			{ input: "(TE)(OO)E 11", output: "818" },
			{ input: "O(E(O(EO))) 100000000", output: "214748363233567395" }
		]
	},
	{
		id: "gallery-labels",
		unitId: "parsing",
		adaptive: { skillId: "nested-input", role: "application", context: "nested-exhibits" },
		title: "Gallery labels",
		skill: "Separate directly assigned items from descendants",
		prompt: `A museum catalogue contains exhibits, which may themselves contain exhibits.

- \`OPEN name\` opens an exhibit.
- \`ITEM value\` attributes an item to the most recently opened exhibit that has yet to close.
- \`CLOSE\` closes that same innermost exhibit.

An exhibit scores the sum of the values attributed directly to it. The scores of exhibits inside it are counted separately. An exhibit with no direct items scores zero.`,
		input: "The first line contains the number of catalogue lines `L`. Each of the next `L` lines is in one of the three forms above. Every `OPEN` has a matching `CLOSE`, and every `ITEM` occurs inside an exhibit.",
		output: "Print the name and score of the highest-scoring exhibit, separated by a space. If several exhibits have that score, choose the one opened first.",
		constraints: `- \`2 ≤ L ≤ 20,000\`
- Each exhibit name is a distinct lowercase English word of 1 to 15 letters.
- Each item value is an integer from −1,000,000 to 1,000,000.`,
		marks: 6,
		difficulty: "Stretch",
		hints: [
			"After CLOSE, which exhibit gets the next item?",
			"Two exhibits have equal scores. Does the one that closes first also open first if they are nested?"
		],
		rubric: ["Exclude child items from a parent’s own score.", "Keep tie order based on opening, even when exhibits close in the opposite order."],
		sourceRefs: [],
		examples: [
			{ input: "7\nOPEN main\nITEM 15\nOPEN shell\nITEM 20\nCLOSE\nITEM 3\nCLOSE", output: "shell 20", explanation: "Main scores 18 and shell scores 20." },
		],
		tests: [
			{ input: "2\nOPEN empty\nCLOSE", output: "empty 0" },
			{ input: "5\nOPEN old\nOPEN young\nITEM 0\nCLOSE\nCLOSE", output: "old 0" },
			{ input: "7\nOPEN top\nITEM -2\nOPEN lower\nITEM -1\nCLOSE\nITEM -3\nCLOSE", output: "lower -1" },
			{ input: "6\nOPEN zed\nITEM 4\nCLOSE\nOPEN alpha\nITEM 4\nCLOSE", output: "zed 4" },
			{ input: "11\nOPEN a\nITEM 7\nOPEN b\nOPEN c\nITEM 18\nCLOSE\nITEM -3\nCLOSE\nITEM 9\nITEM 10\nCLOSE", output: "a 26" },
			{
				input: '4803\nOPEN first\n' + galleryItems + nestedExhibits.join('\n') +
					'\nITEM -1000000\n' + 'CLOSE\n'.repeat(nestedExhibits.length) + galleryItems + 'CLOSE',
				output: 'first 2400000000'
			},
		],
	},
	{
		id: "swatch-checksum",
		unitId: "parsing",
		adaptive: { skillId: "nested-input", role: "application", context: "compressed-colour-swatches" },
		title: "Swatch checksum",
		skill: "Summarise repeated digit groups without expanding them",
		prompt: `A swatch encodes a string of digits. Each digit stands for itself. A group \`(W){K}\` stands for \`K\` consecutive copies of the decoded contents \`W\`. Groups can contain other groups. For example, \`8(03){2}\` decodes to \`80303\`.

Find the alternating sum of the decoded digits. Add the first digit, subtract the second, add the third and continue alternating across the whole string.`,
		input: "One valid swatch with no spaces. Each group’s contents and the whole swatch contain at least one element.",
		output: "Print the alternating sum modulo `1,000,000,007` as an integer from `0` to `1,000,000,006`, including when the sum is negative.",
		constraints: `- The encoded swatch has at most 10,000 characters.
- Repeat counts are integers from 1 to $10^9$.
- Groups nest to depth at most 100. The decoded string can be much longer than the input.`,
		marks: 6,
		difficulty: "Stretch",
		hints: ["After a group with an odd number of digits, which sign will the next digit receive?"],
		rubric: ["Preserve sign changes across adjacent chunks.", "Evaluate huge repeats with exact integers and the required modulus."],
		sourceRefs: [],
		examples: [
			{ input: "1(23){2}4", output: "1000000006", explanation: "The six digits give 1 − 2 + 3 − 2 + 3 − 4." },
		],
		tests: [
			{ input: "0", output: "0" },
			{ input: "9(7){2}2", output: "7" },
			{ input: "(12){1000000000}", output: "7" },
			{ input: "((1){3}2){2}3", output: "1" },
			{ input: "((3){999999999}){1000000000}7", output: "7" },
			{ input: "(30){1000000000}(4){1000000000}5", output: "999999991" },
			{ input: "2(1(24){3}0){7}7", output: "999999953" },
		],
	},
	{
		id: "stage-cue-values",
		unitId: "parsing",
		adaptive: { skillId: "nested-input", role: "transfer", context: "theatre-cues" },
		title: "Stage cues",
		skill: "Follow temporary cue changes across scenes",
		prompt: `A theatre console has named cues, all initially zero. It runs a script from the first line to the last.

- \`ENTER\` begins a scene with the current cue values.
- \`LEAVE\` ends the innermost open scene and restores every cue’s value from just before that scene’s \`ENTER\`.
- \`SET name value\` changes the value of one cue. A change outside any scene stays in effect until the cue changes again.
- \`PLAY name\` contributes the cue’s current value to the total and leaves it unchanged.`,
		input: "The first line contains the number of script lines `L`. Each of the next `L` lines has one of the four forms above. Scenes are properly nested and every `ENTER` has a matching `LEAVE`.",
		output: "Print the sum of the contributions from all `PLAY` commands. If there are none, print `0`.",
		constraints: `- \`1 ≤ L ≤ 30,000\`
- Cue names are lowercase English words of 1 to 15 letters.
- Values are integers from −1,000,000 to 1,000,000.`,
		marks: 8,
		difficulty: "Stretch",
		hints: ["Trace one cue from before ENTER to just after the next LEAVE."],
		rubric: ["Restore each changed setting to its previous value on scene exit.", "Handle an unset cue and multiple changes to the same cue."],
		sourceRefs: [],
		examples: [
			{ input: "8\nSET boom 3\nENTER\nSET boom 9\nPLAY boom\nLEAVE\nPLAY boom\nPLAY light\nPLAY boom", output: "15", explanation: "The contributions are 9, 3, 0 and 3." },
		],
		tests: [
			{ input: "1\nPLAY absent", output: "0" },
			{ input: "6\nENTER\nSET bell -4\nSET bell 7\nLEAVE\nPLAY bell\nPLAY light", output: "0" },
			{ input: "8\nENTER\nSET lamp 5\nENTER\nSET lamp 0\nLEAVE\nPLAY lamp\nLEAVE\nPLAY lamp", output: "5" },
			{ input: "10\nSET drop 2\nENTER\nSET drop 7\nSET bell 4\nPLAY bell\nLEAVE\nPLAY drop\nPLAY bell\nSET bell 15\nPLAY bell", output: "21" },
			{ input: "9\nSET a 4\nENTER\nPLAY a\nENTER\nPLAY a\nLEAVE\nPLAY a\nLEAVE\nPLAY a", output: "16" },
			{ input: "7\nENTER\nSET a 9\nPLAY a\nSET a -2\nPLAY a\nLEAVE\nPLAY a", output: "7" },
			{ input: '24004\nSET beam 8\n' + 'ENTER\n'.repeat(12_000) + 'SET beam 7\nPLAY beam\n' + 'LEAVE\n'.repeat(12_000) + 'PLAY beam', output: '15' },
		],
	},
	{
		id: "service-loads",
		unitId: "parsing",
		adaptive: { skillId: "nested-input", role: "transfer", context: "municipal-service-file" },
		title: "Service loads",
		skill: "Recover dependency boundaries from a file",
		prompt: `Departments are arranged in a hierarchy. Each department has its own weight and may have departments reporting directly to it. Count both direct reports and all departments below those reports when finding the total weight beneath a department. The department’s own weight is excluded from that total.

A department is overloaded if the total weight beneath it is strictly greater than its own weight. Its excess is the total beneath it minus its own weight.`,
		input: `The first line contains the number of records \`L\`. Each of the next \`L\` lines gives one department’s weight and number of direct reports, separated by a space.

The first record is for the top department. After each department’s line come the full records for each of its direct reports in turn. A report’s entire hierarchy is listed before the next report starts. The records describe exactly one hierarchy.`,
		output: "Print two integers on one line, separated by a space. Give the number of overloaded departments, then the greatest excess. If there are none, print `0 0`.",
		constraints: "`1 ≤ L ≤ 20,000`. Each weight is an integer from 1 to 1,000,000.",
		marks: 8,
		difficulty: "Stretch",
		hints: ["In the sample, the first direct report has a report of its own. Which line starts the second direct report of the top department?"],
		rubric: ["Include every department beneath a record exactly once.", "Separate neighbouring reports and allow the total to exceed a 32-bit integer."],
		sourceRefs: [],
		examples: [
			{ input: "4\n5 2\n2 1\n7 0\n1 0", output: "2 5", explanation: "The top department has 10 below it, and its first report has 7 below it. Both have excess 5." },
		],
		tests: [
			{ input: "1\n1000000 0", output: "0 0" },
			{ input: "3\n2 2\n1 0\n1 0", output: "0 0" },
			{ input: "4\n3 1\n4 1\n5 1\n6 0", output: "3 12" },
			{ input: "5\n9 2\n3 0\n3 2\n1 0\n5 0", output: "2 3" },
			{ input: "6\n999 2\n2 2\n7 0\n8 0\n4 1\n3 0", output: "1 13" },
			{ input: "5\n1 4\n1000000 0\n1000000 0\n1000000 0\n1000000 0", output: "1 3999999" },
			{ input: '20000\n' + '1000000 1\n'.repeat(19_999) + '1000000 0', output: '19998 19998000000' },
		],
	},
	{
		id: "shuttle-stations",
		unitId: "state-simulation",
		adaptive: { skillId: "repeat-state", role: "prerequisite", context: "timetable-route" },
		title: "Shuttle stations",
		skill: "Trace a route and count distinct visits",
		prompt: "A shuttle moves between numbered stations. Each station has a sign giving the next station. The shuttle follows the sign at its current station on each move. A sign may point back to the same station, which still uses up one move.",
		input: `The first line contains \`N S K\`, the number of stations, the starting station and the number of moves.

The second line contains \`N\` space-separated destination numbers. The \`i\`th number is the destination on the sign at station \`i\`. Stations are numbered from \`1\` to \`N\`.`,
		output: "Print two space-separated integers. Give the station after `K` moves, then the number of distinct stations visited, including the starting station.",
		constraints: `- \`1 ≤ N ≤ 1,000\`, \`0 ≤ K ≤ 1,000\`
- \`S\` and all destinations are from 1 to \`N\`.`,
		marks: 2,
		difficulty: "Core",
		hints: ["Write down the station number after each move. Which collection would let you count each station once?"],
		rubric: ["Use the sign at the current station on each move.", "Count the starting station and count no station twice."],
		sourceRefs: [],
		examples: [
			{ input: "5 2 5\n4 3 5 4 2", output: "5 3", explanation: "The route is 2, 3, 5, 2, 3, 5. It visits three distinct stations." },
		],
		tests: [
			{ input: "1 1 0\n1", output: "1 1" },
			{ input: "1 1 1000\n1", output: "1 1" },
			{ input: "4 4 2\n1 1 2 3", output: "2 3" },
			{ input: "4 1 5\n2 3 2 4", output: "2 3" },
			{ input: "6 1 6\n2 3 4 4 6 5", output: "4 4" },
			{ input: "5 3 1000\n2 3 4 5 1", output: "3 5" },
		],
	},
	{
		id: "paired-dials",
		unitId: "state-simulation",
		adaptive: { skillId: "repeat-state", role: "check", context: "rotating-dial-pairs" },
		title: "Paired dials",
		skill: "Recognise a repeated pair rather than a repeated value",
		prompt: `Two dials display a pair of numbers. If the current pair is $(a,b)$, one tick changes it to

$$(b,\\ (p a + q b + 1) \\bmod M).$$

Both new values are computed from the old display. Find the first tick when the display matches a target pair.`,
		input: `1. Three integers \`M p q\`, giving the modulus and the two coefficients.
2. The initial pair \`a b\`.
3. The target pair \`u v\`.`,
		output: "Print the first tick number with the target pair. The initial display is tick `0`. If the target never appears, print `-1`.",
		constraints: `- \`2 ≤ M ≤ 120\`
- Each of \`p\`, \`q\`, \`a\`, \`b\`, \`u\` and \`v\` is from \`0\` to \`M − 1\`.`,
		marks: 4,
		difficulty: "Core",
		hints: ["Does seeing the same left dial twice mean the next full display will be the same?"],
		rubric: ["Check time zero.", "Use both readings to determine whether the next state has occurred before."],
		sourceRefs: [],
		examples: [
			{ input: "5 1 1\n0 0\n1 2", output: "2", explanation: "The first displays are (0,0), (0,1) and (1,2), so the answer is 2." },
		],
		tests: [
			{ input: "7 2 4\n3 2\n3 2", output: "0" },
			{ input: "6 0 0\n0 0\n0 1", output: "1" },
			{ input: "6 0 0\n0 0\n1 0", output: "-1" },
			{ input: "5 0 1\n0 0\n3 4", output: "4" },
			{ input: "5 1 1\n0 0\n0 4", output: "18" },
			{ input: "120 13 17\n7 107\n45 90", output: "-1" },
		],
	},
	{
		id: "seal-press-timings",
		unitId: "state-simulation",
		adaptive: { skillId: "repeat-state", role: "check", context: "parallel-printing-presses" },
		title: "Seal press timings",
		skill: "Combine two periodic schedules",
		prompt: "Two presses are connected to the same bell. The first rings at times `A`, `A + P`, `A + 2P` and so on. The second rings at `B`, `B + Q`, `B + 2Q` and so on. If both presses ring at the same time, the bell sounds once and that time counts as a double ring.",
		input: "One line contains `A P B Q T`, five space-separated integers. `A` and `B` are the first ring times, `P` and `Q` the respective periods, and `T` the final time to count.",
		output: "Print two space-separated integers on one line. Give the number of times the bell sounds, then the number of double rings, counting times from 1 through `T` inclusive.",
		constraints: `- \`A\`, \`B\` and \`T\` are from 1 to $10^{12}$.
- \`P\` and \`Q\` are from 1 to 25.`,
		marks: 4,
		difficulty: "Core",
		hints: ["First work out when each press begins. A matching remainder alone may place a ring before a press starts."],
		rubric: ["Count a ring at exactly T.", "Count simultaneous rings once in the total and separately in the second result."],
		sourceRefs: [],
		examples: [
			{ input: "2 4 4 6 16", output: "6 1", explanation: "The first press rings at 2, 6, 10 and 14. The second rings at 4, 10 and 16. Time 10 counts as one double ring." },
		],
		tests: [
			{ input: "1 2 2 2 100", output: "100 0" },
			{ input: "1 2 5 2 5", output: "3 1" },
			{ input: "5 1 10 1 4", output: "0 0" },
			{ input: "3 7 999999999999 19 1000000000000", output: "142857142858 0" },
			{ input: "1000000000000 1 1000000000000 25 1000000000000", output: "1 1" },
			{ input: "4 6 12 8 27", output: "6 0" },
			{ input: "1 25 1 24 1000000000000", output: "80000000000 1666666667" },
			{ input: "17 23 999999000000 2 1000000000000", output: "43478739131 21739" },
			{ input: "999999000101 4 5 22 1000000000000", output: "45454772705 22725" },
			{ input: "999999999999 1 4 4 999999999999", output: "250000000000 0" },
			{ input: "999999999999 1 4 4 1000000000000", output: "250000000001 1" },
		],
	},
	{
		id: "sweeper-endpoint",
		unitId: "state-simulation",
		adaptive: { skillId: "repeat-state", role: "application", context: "locked-workshop-grid" },
		title: "Sweeper endpoint",
		skill: "Keep the command position in the returning state",
		prompt: "A sweeper follows a repeating command string on a rectangular floor. Each command attempts to move it one square north (`N`), east (`E`), south (`S`) or west (`W`). If the destination is outside the floor or blocked, the sweeper stays put and consumes the command anyway. After the last character of the string, the next command comes from the first.",
		input: `1. Three integers \`H W K\` give the floor height, width and number of commands to apply.
2. Two integers give the starting row and column. Rows count down from the top and columns count from the left, starting at zero.
3. The next \`H\` lines each contain \`W\` characters. \`.\` marks an open square and \`#\` a blocked one.
4. The final line contains the command string.`,
		output: "Print the row and column of the sweeper after `K` commands, in that order, separated by a space. Use the same coordinate numbering as in the input.",
		constraints: `- \`1 ≤ H, W ≤ 30\` and $0 \\le K \\le 10^{18}$
- The start is open and inside the floor.
- The command string contains 1 to 40 characters from \`N\`, \`E\`, \`S\` and \`W\`.`,
		marks: 6,
		difficulty: "Stretch",
		hints: ["If the sweeper comes back to a square, what else must match before the future repeats?"],
		rubric: ["Advance the command index even on a blocked move.", "Keep the exact final position through a partial repeat."],
		sourceRefs: [],
		examples: [
			{ input: "2 3 5\n0 0\n..#\n...\nESWN", output: "0 1", explanation: "The first four requests follow a square path and return to the start. The fifth moves east." },
		],
		tests: [
			{ input: "1 1 1000000000000000000\n0 0\n.\nNW", output: "0 0" },
			{ input: "2 2 0\n1 1\n..\n..\nESWN", output: "1 1" },
			{ input: "1 3 3\n0 0\n...\nWEE", output: "0 2" },
			{ input: "3 3 7\n0 0\n.#.\n...\n...\nESEN", output: "2 2" },
			{ input: "2 3 1000000000000000000\n0 0\n...\n...\nESWNE", output: "0 2" },
			{ input: "2 2 999999999999999999\n0 0\n..\n#.\nESWN", output: "1 1" },
		],
	},
	{
		id: "maintenance-beacons",
		unitId: "state-simulation",
		adaptive: { skillId: "repeat-state", role: "application", context: "expiring-maintenance-beacons" },
		title: "Maintenance beacons",
		skill: "Keep expiry and recharge events consistent",
		prompt: `All beacons are charged at time zero. A beacon charged at time \`t\` remains lit up to but excluding \`t\` plus its duration. A recharge immediately replaces its previous expiry time, whether the beacon was lit or out.

For each recharge, count the lit beacons just before applying that recharge. A beacon expiring at that event’s time is already out. Process events with the same time in input order, so each can see earlier recharges from that same time.`,
		input: `1. Two integers \`N M\` give the numbers of beacons and recharge events.
2. \`N\` space-separated durations, in beacon-number order from \`1\` to \`N\`.
3. The next \`M\` lines each give an event time and a beacon number. Event times are non-decreasing.`,
		output: "Print the sum of the lit-beacon counts across all `M` events.",
		constraints: `- \`1 ≤ N, M ≤ 30,000\`
- Durations are integers from 1 to $10^{12}$. Event times are integers from 0 to $10^{12}$.`,
		marks: 6,
		difficulty: "Stretch",
		hints: ["If you recharge a beacon that is still lit, what should happen to its earlier expected expiry?"],
		rubric: ["Use strict expiry at each timestamp.", "Preserve order for events with the same timestamp and ignore obsolete expiries."],
		sourceRefs: [],
		examples: [
			{ input: "2 3\n4 6\n3 1\n6 2\n6 1", output: "5", explanation: "At time 3 both are lit. At the first event at 6 only beacon 1 is lit. At the next event both are lit again." },
		],
		tests: [
			{ input: "1 1\n5\n5 1", output: "0" },
			{ input: "1 6\n2\n0 1\n1 1\n2 1\n3 1\n5 1\n9 1", output: "4" },
			{ input: "4 4\n1 1 1 1\n1 1\n1 2\n1 3\n1 4", output: "6" },
			{ input: "3 4\n2 4 5\n0 1\n1000000000000 2\n1000000000000 3\n1000000000000 1", output: "6" },
			{ input: "3 5\n4 1 4\n1 1\n2 1\n4 1\n4 2\n5 1", output: "7" },
			{ input: "3 3\n1000000000000 1000000000000 1\n0 3\n1 2\n1000000000000 1", output: "6" },
			{ input: `${largeBeaconCount} ${largeBeaconCount}\n${'1 '.repeat(largeBeaconCount - 1)}1\n${largeBeaconEvents}`, output: '112492500' },
		],
	},
	{
		id: "tidal-ferry-boarding",
		unitId: "state-simulation",
		adaptive: { skillId: "repeat-state", role: "transfer", context: "ferry-groups-and-tides" },
		title: "Tidal ferry boarding",
		skill: "Predict boarding across changing departures",
		prompt: `Groups queue for a ferry. At each departure, take whole groups from the front while they fit within that departure’s passenger limit. Stop at the first group that would exceed the limit, even if a later group is smaller. Each group boards at most once per departure. If the first group cannot fit, the ferry leaves empty.

After every departure, the groups that boarded join the back of the queue in boarding order. The ferry uses the passenger limits in the given order, returning to the first limit after the last one.`,
		input: `1. Three integers \`N P K\` give the number of groups, number of passenger limits and number of departures.
2. \`N\` space-separated group sizes, starting from the front of the queue.
3. \`P\` space-separated passenger limits, starting with the limit for departure 1.`,
		output: "Print the total number of passengers boarded across the first `K` departures. Count each boarding, even when the same passengers travel again.",
		constraints: `- \`1 ≤ N ≤ 100\`, \`1 ≤ P ≤ 8\`, and $0 \\le K \\le 10^{18}$
- Each group size and passenger limit is from 1 to 100,000.`,
		marks: 8,
		difficulty: "Stretch",
		hints: ["Record what the line and passenger limit look like just before each departure."],
		rubric: ["Stop at the first group that will not fit.", "Use the correct limit even when no one boards or every group fits."],
		sourceRefs: [],
		examples: [
			{ input: "3 2 4\n2 3 4\n4 8", output: "18", explanation: "The departures carry 2, then 7, then 2, then 7 passengers." },
		],
		tests: [
			{ input: "1 1 0\n4\n3", output: "0" },
			{ input: "2 1 123456789\n9 2\n7", output: "0" },
			{ input: "3 1 4\n2 3 4\n100", output: "36" },
			{ input: "1 2 1000000000000000000\n3\n1 100", output: "1500000000000000000" },
			{ input: "4 3 999999999999999999\n4 1 2 3\n4 5 3", output: "3333333333333333330" },
			{ input: "4 2 9\n2 2 2 2\n6 3", output: "38" },
			{ input: "3 3 7\n5 1 3\n4 8 2", output: "18" },
		],
	},
	{
		id: "reservoir-lamps",
		unitId: "state-simulation",
		adaptive: { skillId: "repeat-state", role: "transfer", context: "circular-reservoir-lamps" },
		title: "Reservoir lamps",
		skill: "Predict final lamps and a cumulative total",
		prompt: `Lamps form a ring, so the first lamp’s left neighbour is the last lamp, and the last lamp’s right neighbour is the first. For each new day, take the previous day’s states of a lamp’s left neighbour, the lamp itself, and its right neighbour. Read them as three bits from most to least significant. The resulting number from 0 to 7 selects the new state from the given rule.

For example, the bits \`101\` select entry 5, the sixth character of the rule. Compute every lamp’s new state using the previous day’s states before changing any lamp. State \`1\` means a lamp flashes that day.`,
		input: `1. Two integers \`N K\` give the number of lamps and the number of days to simulate.
2. A string of \`N\` zeros or ones gives the states on day zero, in ring order.
3. A string of eight zeros or ones gives the rule entries in order from 0 to 7.`,
		output: "On one line, print the state string after day `K`, then the total number of flashes on days 1 through `K`, separated by a space. For `K = 0`, print the starting state and `0`.",
		constraints: "`1 ≤ N ≤ 12` and $0 \\le K \\le 10^{18}$.",
		marks: 8,
		difficulty: "Stretch",
		hints: ["List a few whole daily readings alongside the total flashes so far."],
		rubric: ["Read every new lamp from the previous complete reading.", "Count days 1 through K and use exact arithmetic for very large totals."],
		sourceRefs: [],
		examples: [
			{ input: "3 4\n100\n01010101", output: "001 4", explanation: "Each lamp copies the old lamp to its right. The single 1 moves each day, so the total is four." },
		],
		tests: [
			{ input: "1 0\n1\n00000000", output: "1 0" },
			{ input: "1 6\n0\n11111110", output: "0 3" },
			{ input: "2 1\n10\n01101001", output: "10 1" },
			{ input: "4 5\n1000\n11101000", output: "1111 12" },
			{ input: "4 1000000000000000000\n0000\n11111111", output: "1111 4000000000000000000" },
			{ input: "12 1000000000000000000\n001011010101\n01110110", output: "010111000011 6333333333333333325" },
			{ input: "9 999999999999999999\n100100101\n01010101", output: "100100101 3999999999999999996" },
		],
	},
];
