import type { PracticeQuestion } from '../types';
import { paperReference } from '../papers';

export const q3CombineBank: PracticeQuestion[] = [
	{
		id: "bank-rank-label-rolls", unitId: "greedy-ranking", title: "Box labels", difficulty: "Core", marks: 3,
		adaptive: { skillId: "rank", role: "prerequisite", context: "printed-roll-order" },
		skill: "Translate a global position into a position within a block",
		prompt: "A print shop puts consecutive numbered labels on rolls. The first nonempty roll starts at label `1`, and each later nonempty roll continues from where the previous one ended. Empty rolls keep their positions in the delivery. Find the roll and position of label `K`.",
		input: "- The first line contains two space-separated integers `N K`, the number of rolls and the label to locate.\n- The second line contains `N` space-separated roll sizes in delivery order.",
		output: "Print the roll number and the label's position on it, separated by a space. Both are counted from 1. Print `NONE` if label `K` does not exist.",
		constraints: "- `1 ≤ N ≤ 200`\n- $1 ≤ K ≤ 10^{18}$\n- Each roll has between 0 and $10^{15}$ labels inclusive.",
		hints: ["After ruling out a roll, how many labels have you passed?"],
		rubric: ["Keep empty rolls in the original numbering", "Handle a label at the end of a roll", "Print NONE after the last printed label"],
		sourceRefs: [],
		examples: [
			{ input: "4 5\n3 0 4 2", output: "3 2", explanation: "The third roll starts with label 4. Label 5 is its second entry." }
		],
		tests: [
			{ input: "4 3\n3 0 4 2", output: "1 3" },
			{ input: "4 4\n3 0 4 2", output: "3 1" },
			{ input: "4 10\n3 0 4 2", output: "NONE" },
			{ input: "3 1\n0 0 1", output: "3 1" },
			{ input: "3 1\n0 0 0", output: "NONE" },
			{ input: "4 2000000000000001\n1000000000000000 1000000000000000 1000000000000000 0", output: "3 1" }
		]
	},
	{
		id: "bank-rank-cupboard-position", unitId: "greedy-ranking", title: "Cupboard coordinates", difficulty: "Core", marks: 4,
		adaptive: { skillId: "rank", role: "check", context: "alternating-cupboards" },
		skill: "Count complete groups before a position in an alternating order",
		prompt: "An archive has `H` rows and `W` columns of cupboards. A cupboard is open when its row number plus its column number is odd. List the open cupboards by increasing row, then increasing column within each row. Find the position of a particular cupboard in that list.",
		input: "One line with four space-separated integers `H W R C`. The cupboard is in row `R`, column `C`. Rows and columns both start at 1.",
		output: "Print the cupboard's position, counting the first open cupboard as 1. Print `0` if the chosen cupboard is closed.",
		constraints: "- $1 ≤ H, W ≤ 10^9$\n- `1 ≤ R ≤ H` and `1 ≤ C ≤ W`",
		hints: ["How many cupboards open across one odd row and the next even row together?"],
		rubric: ["Respect the alternation on an odd-width row", "Count preceding rows without visiting each row", "Reject a closed cupboard"],
		sourceRefs: [],
		examples: [
			{ input: "3 5 2 3", output: "4", explanation: "The first row opens columns 2 and 4. In the second row, column 1 comes just before column 3." }
		],
		tests: [
			{ input: "1 1 1 1", output: "0" },
			{ input: "2 1 2 1", output: "1" },
			{ input: "3 5 3 4", output: "7" },
			{ input: "4 6 4 5", output: "12" },
			{ input: "4 6 4 6", output: "0" },
			{ input: "1000000000 999999999 1000000000 999999999", output: "499999999500000000" }
		]
	},
	{
		id: "bank-rank-three-drawers", unitId: "greedy-ranking", title: "Three numbered drawers", difficulty: "Core", marks: 4,
		adaptive: { skillId: "rank", role: "check", context: "ordered-key-sets" },
		skill: "Use a total order and select at a group boundary",
		prompt: "Choose three different drawers numbered from `1` to `N`. Record each choice with its numbers increasing from left to right. Sort the choices by their first number, then their second, then their third. Find the choice at position `K`, counting from 1.",
		input: "One line with two space-separated integers `N K`, the number of drawers and the requested position.",
		output: "Print the three drawer numbers in increasing order, separated by spaces. Print `NONE` if there are fewer than `K` possible choices.",
		constraints: "- `3 ≤ N ≤ 80`\n- $1 ≤ K ≤ 10^6$",
		hints: ["How many choices start with drawer 1, if N is 7?"],
		rubric: ["Consider every unordered choice once", "Use increasing numeric order at each position", "Handle the last available choice"],
		sourceRefs: [],
		examples: [
			{ input: "5 7", output: "2 3 4", explanation: "The first six choices start with 1. The first choice starting with 2 is 2 3 4." }
		],
		tests: [
			{ input: "4 1", output: "1 2 3" },
			{ input: "4 4", output: "2 3 4" },
			{ input: "4 5", output: "NONE" },
			{ input: "8 21", output: "1 7 8" },
			{ input: "8 22", output: "2 3 4" },
			{ input: "80 82160", output: "78 79 80" },
			{ input: "80 82161", output: "NONE" }
		]
	},
	{
		id: "bank-rank-ticket-strips", unitId: "greedy-ranking", title: "Ticket strips", difficulty: "Stretch", marks: 8,
		adaptive: { skillId: "rank", role: "application", context: "nondecreasing-coin-payments" },
		skill: "Count suffix completions by total and minimum next value",
		prompt: "A ticket strip has `N` boxes. Fill every box with a positive integer so that the values add up to `S` and never decrease from left to right. To order two valid strips, compare their entries from left to right. At the first box where they differ, the strip with the smaller number comes first. Find the strip at position `K`, counting from 1.",
		input: "One line with three space-separated integers `N S K`, the number of boxes, the target sum and the requested position.",
		output: "Print the entries of strip `K` from left to right, separated by spaces. Print `NONE` if there are fewer than `K` valid strips.",
		constraints: "- `1 ≤ N ≤ 25`\n- `1 ≤ S ≤ 220`\n- $1 ≤ K ≤ 10^{18}$",
		hints: ["When the next box contains 4, what changes for the boxes that remain?"],
		rubric: ["Respect the lower bound from the previous box", "Count completions without listing the full set", "Handle repeated values and an impossible sum"],
		sourceRefs: [],
		examples: [
			{ input: "3 8 3", output: "1 3 4", explanation: "The first strips are 1 1 6, 1 2 5 and 1 3 4." }
		],
		tests: [
			{ input: "2 8 4", output: "4 4" },
			{ input: "2 8 5", output: "NONE" },
			{ input: "4 3 1", output: "NONE" },
			{ input: "1 220 1", output: "220" },
			{ input: "6 16 10", output: "1 1 1 2 5 6" },
			{ input: "25 220 100000", output: "1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 2 25 38 66 69" },
			{ input: "25 220 1000000000000000000", output: "NONE" }
		]
	},
	{
		id: "bank-rank-tool-sequences", unitId: "greedy-ranking", title: "Tool changes", difficulty: "Stretch", marks: 8,
		adaptive: { skillId: "rank", role: "application", context: "compatibility-programming" },
		skill: "Count continuations conditional on the previous choice",
		prompt: "A machine can run a programme of `N` tools, including repeats. Any tool may go first. Tool `B` can go immediately after tool `A` when row `A`, column `B` of the tool table contains `1`. A `0` forbids that change.\n\nThe catalogue lists only valid programmes. Compare their tool numbers from left to right and place the smaller tool number first at the first difference. Find the given programme's place in the catalogue.",
		input: "- The first line contains two space-separated integers `M N`, the number of tools and the programme length. The tools are numbered from `1` to `M`.\n- The next `M` lines give the tool table in row order. Each row has `M` digits from `0` and `1`, with no spaces.\n- The final line contains `N` space-separated tool numbers giving the programme.",
		output: "Print the exact position in the catalogue, counting from 1. Print `0` if the given programme contains a forbidden change.",
		constraints: "- `1 ≤ M ≤ 8`\n- `1 ≤ N ≤ 60`",
		hints: ["Which tools can follow a given tool? Can you reuse counts for the same remaining length?"],
		rubric: ["Use the directional table, including its diagonal", "Count lexically earlier valid completions", "Return 0 for an invalid programme"],
		sourceRefs: [],
		examples: [
			{ input: "2 3\n01\n10\n2 1 2", output: "2", explanation: "Both programmes alternate tools. The other programme, 1 2 1, is listed first." }
		],
		tests: [
			{ input: "2 3\n01\n10\n2 1 1", output: "0" },
			{ input: "2 1\n00\n00\n2", output: "2" },
			{ input: "3 4\n011\n100\n101\n3 1 3 3", output: "12" },
			{ input: "3 3\n111\n111\n111\n3 3 3", output: "27" },
			{ input: "2 3\n11\n11\n2 1 1", output: "5" },
			{ input: "2 60\n11\n11\n2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2", output: "1152921504606846976" }
		]
	},
	{
		id: "bank-rank-parcel-decks", unitId: "greedy-ranking", title: "Loading a van", difficulty: "Stretch", marks: 8,
		adaptive: { skillId: "rank", role: "transfer", context: "limited-parcel-buffer" },
		skill: "Select from an ordered set of capacity-constrained action lists",
		prompt: "A loading bay starts empty and holds at most `H` parcels. A valid job list contains exactly `N` of each action.\n\n- `L` lifts a parcel out. This requires at least one parcel in the bay.\n- `P` puts a parcel in. This requires an empty space in the bay.\n\nThe depot files all valid lists in alphabetical order, with `L` before `P`. Find the list at position `K`, counting from 1.",
		input: "One line with three space-separated integers `N H K`, the number of parcels, the bay capacity and the requested position.",
		output: "Print the action string without spaces, or `NONE` if there are fewer than `K` valid lists.",
		constraints: "- `1 ≤ N ≤ 48`\n- `1 ≤ H ≤ 10`\n- $1 ≤ K ≤ 10^{30}$",
		hints: ["What must you know about the bay after processing the first few letters?"],
		rubric: ["Never lift from an empty bay or overfill it", "Respect L before P at the first differing position", "Handle ranks beyond the end of the file"],
		sourceRefs: [],
		examples: [
			{ input: "3 2 3", output: "PPLLPL", explanation: "The first three valid lists are PLPLPL, PLPPLL and PPLLPL." }
		],
		tests: [
			{ input: "2 1 1", output: "PLPL" },
			{ input: "2 1 2", output: "NONE" },
			{ input: "3 2 4", output: "PPLPLL" },
			{ input: "3 3 5", output: "PPPLLL" },
			{ input: "4 3 7", output: "PPLLPPLL" },
			{ input: "48 10 1000000000000", output: "PLPLPLPLPLPLPLPLPLPLPLPLPLPLPLPLPLPLPLPLPLPLPLPLPPPPLPPLLLPLPPPPPLPLLLPLPLPPLPLLLLPPLPLLPLLPLLPL" },
			{ input: "48 10 1000000000000000000000000000000", output: "NONE" }
		]
	},
	{
		id: "bank-rank-microfilm-index", unitId: "greedy-ranking", title: "Microfilm index", difficulty: "Stretch", marks: 8,
		adaptive: { skillId: "rank", role: "transfer", context: "nonadjacent-film-frames" },
		skill: "Locate an indexed selection with exclusion between neighbours",
		prompt: "A photographer needs exactly `M` frames from a strip numbered `1` to `N`. No two chosen frame numbers may differ by 1. Write each selection in increasing order. Between selections, the one with the smaller number at the first point of difference comes earlier. Find the selection at position `K`, counting from 1.",
		input: "One line with three space-separated integers `N M K`, the number of available frames, the number to choose and the requested position.",
		output: "Print the chosen frame numbers in increasing order, separated by spaces. Print `NONE` if there are fewer than `K` legal selections.",
		constraints: "- `1 ≤ N ≤ 250`\n- `1 ≤ M ≤ 40`\n- $1 ≤ K ≤ 10^{50}$",
		hints: ["After writing the first frame, which numbers can still appear?"],
		rubric: ["Count selections with exactly M frames", "Leave a gap even in a suffix near the end", "Use one-based index and detect missing entries"],
		sourceRefs: [],
		examples: [
			{ input: "6 2 5", output: "2 4", explanation: "The first four entries begin with frame 1. The fifth begins with 2 and uses the smallest legal second frame, 4." }
		],
		tests: [
			{ input: "5 3 1", output: "1 3 5" },
			{ input: "5 3 2", output: "NONE" },
			{ input: "4 2 3", output: "2 4" },
			{ input: "1 1 1", output: "1" },
			{ input: "6 2 10", output: "4 6" },
			{ input: "250 40 125123456789012345678", output: "1 3 5 7 9 11 13 15 17 19 21 23 25 27 29 31 33 35 37 39 41 43 45 47 49 51 58 60 62 67 100 114 120 175 188 196 201 207 214 223" },
			{ input: "250 40 100000000000000000000000000000000000000000000000000", output: "NONE" }
		]
	},
	{
		id: "bank-count-first-mark", unitId: "dynamic-programming", title: "Three stamped marks", difficulty: "Core", marks: 3,
		adaptive: { skillId: "bounded-counts", role: "prerequisite", context: "fixed-width-stamps" },
		skill: "Count fixed-width codes under an inclusive bound",
		prompt: "A stamp makes tags of exactly three digits using a given set of printable digits. It can reuse any digit. A zero at the start is part of the tag. Compare tags from left to right, with the lower digit at the first difference coming earlier. Count the tags that come at or before a given upper tag.",
		input: "One line with two strings separated by a space. The first is the upper tag, exactly three decimal digits. The second lists the printable digits without spaces and contains between 1 and 10 distinct digits in any order.",
		output: "Print the number of qualifying tags.",
		hints: ["Try an upper tag beginning with 0. What can the first character of an eligible tag be?"],
		rubric: ["Reuse stamp digits independently", "Keep all three digit positions", "Count a tag equal to the bound"],
		sourceRefs: [],
		examples: [
			{ input: "102 01", output: "6", explanation: "The eligible tags are 000, 001, 010, 011, 100 and 101." }
		],
		tests: [
			{ input: "000 0", output: "1" },
			{ input: "000 1", output: "0" },
			{ input: "111 01", output: "8" },
			{ input: "109 09", output: "4" },
			{ input: "999 0123456789", output: "1000" },
			{ input: "098 9876543210", output: "99" }
		]
	},
	{
		id: "bank-count-badge-drops", unitId: "dynamic-programming", title: "Badge letter drops", difficulty: "Core", marks: 3,
		skill: "Count badges in an inclusive alphabetical range",
		prompt: "A badge code uses the letters `A`, `B`, `C` and `D`. Letters can repeat. A drop occurs whenever a letter comes earlier in the alphabet than the letter immediately before it. Two equal neighbours do not make a drop. For example, `CBA` has two drops and `CCA` has one.\n\nConsider all codes of the same length as the supplied bounds. Compare codes from left to right using the first position where they differ. Count the codes from `L` to `R`, including both bounds if they qualify, that have exactly one drop.",
		input: "One line containing the lower code `L` and the upper code `R`, separated by a space.",
		output: "Print the number of qualifying codes.",
		constraints: "- Both bounds have the same length, from 1 to 6 letters inclusive.\n- Every letter is `A`, `B`, `C` or `D`.\n- `L` comes before or is equal to `R`.",
		hints: ["How many badge codes of length six can be made using these four letters?", "For one candidate code, compare each letter with the one immediately before it."],
		rubric: ["Use the same length as the bounds", "Count both bounds when they qualify", "Count a drop only when the next letter is strictly earlier", "Require exactly one drop across the whole code"],
		sourceRefs: [],
		examples: [
			{ input: "ABB ADA", output: "3", explanation: "The qualifying codes are `ACA`, `ACB` and `ADA`. Each has a drop only between its last two letters. The upper bound `ADA` counts, while `ABB` has no drop." }
		],
		tests: [
			{ input: "A D", output: "0" },
			{ input: "AAA AAA", output: "0" },
			{ input: "ACA ACA", output: "1" },
			{ input: "DCA DCA", output: "0" },
			{ input: "ABA ACA", output: "2" },
			{ input: "BBA BDD", output: "6" },
			{ input: "AAD BAA", output: "7" },
			{ input: "ABCCDA CDABBC", output: "711" },
			{ input: "AAAAAA DDDDDD", output: "1128" }
		]
	},
	{
		id: "bank-count-spaced-lamps", unitId: "dynamic-programming", title: "Spaced lamps", difficulty: "Core", marks: 4,
		adaptive: { skillId: "bounded-counts", role: "check", context: "binary-lamp-decimal-bound" },
		skill: "Count bounded binary patterns while remembering the previous bit",
		prompt: "Write a positive integer in binary without leading zeros. Each `1` marks a lit lamp, and each `0` marks an unlit lamp. A pattern is accepted when no two adjacent lamps are lit. Count accepted integers from `1` through `N`, inclusive.",
		input: "One line containing the upper bound `N` in decimal.",
		output: "Print the exact number of accepted integers. Print `0` when `N = 0`.",
		constraints: "$0 ≤ N ≤ 10^{18}$",
		hints: ["As you scan the bound, when can a lower prefix be completed without looking at the rest of the bound?"],
		rubric: ["Exclude zero", "Include the upper value when permitted", "Use a method that handles very large decimal bounds"],
		sourceRefs: [],
		examples: [
			{ input: "10", output: "7", explanation: "The accepted integers are 1, 2, 4, 5, 8, 9 and 10." }
		],
		tests: [
			{ input: "0", output: "0" },
			{ input: "1", output: "1" },
			{ input: "3", output: "2" },
			{ input: "8", output: "5" },
			{ input: "21", output: "12" },
			{ input: "123456789012345678", output: "956722026040" },
			{ input: "1000000000000000000", output: "4052739537880" }
		]
	},
	{
		id: "bank-count-stock-labels", unitId: "dynamic-programming", title: "Stock labels", difficulty: "Core", marks: 4,
		adaptive: { skillId: "bounded-counts", role: "check", context: "multicharacter-stock-codes" },
		skill: "Count bounded strings with an exact quota",
		prompt: "A stock label contains `N` letters chosen from `A`, `B` and `C` and must contain exactly `K` copies of `B`. The printer accepts valid labels that come at or before a given upper label in alphabetical order. The upper label may itself contain a different number of Bs. Count the labels the printer accepts.",
		input: "One line with `N K` and the upper label, separated by spaces. The upper label is a string of exactly `N` letters, each `A`, `B` or `C`.",
		output: "Print the exact number of accepted labels.",
		constraints: "- `1 ≤ N ≤ 70`\n- `0 ≤ K ≤ N`",
		hints: ["For a fixed first letter, how many Bs must be placed in the remaining positions?"],
		rubric: ["Count the quota exactly", "Count letters before the bound as whole groups", "Check an inclusive upper label with an incorrect quota"],
		sourceRefs: [],
		examples: [
			{ input: "3 1 BAA", output: "5", explanation: "`AAB`, `ABA`, `ABC` and `ACB` start with `A` and each contain one `B`. `BAA` itself also qualifies, giving five labels." }
		],
		tests: [
			{ input: "1 0 B", output: "1" },
			{ input: "3 2 AAA", output: "0" },
			{ input: "4 4 BBBB", output: "1" },
			{ input: "5 0 AAAAA", output: "1" },
			{ input: "4 0 CCCC", output: "16" },
			{ input: "70 35 CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC", output: "3854691154260297639909943934976" },
			{ input: "70 35 ABBCABBCABBCABBCABBCABBCABBCABBCABBCABBCABBCABBCABBCABBCABBCABBCABBCAA", output: "550889775264021720551739806142" }
		]
	},
	{
		id: "bank-count-terminal-parity", unitId: "dynamic-programming", title: "Alternating stock numbers", difficulty: "Stretch", marks: 8,
		adaptive: { skillId: "bounded-counts", role: "application", context: "alternating-parity-inventory" },
		skill: "Combine an upper-bound condition with remainder and previous parity",
		prompt: "A stock number is a positive integer written in decimal without leading zeros. It is accepted when its digits alternate between odd and even, starting with either parity, and dividing it by `M` leaves remainder `R`. Count the accepted stock numbers from `1` through `N`, inclusive.",
		input: "One line with three space-separated integers `N M R`, the upper bound, divisor and required remainder.",
		output: "Print the exact number of accepted stock numbers.",
		constraints: "- $0 ≤ N ≤ 10^{18}$\n- `1 ≤ M ≤ 13` and `0 ≤ R < M`",
		hints: ["If you append a digit, how does the remainder of the stock number change?"],
		rubric: ["Skip leading zeros before recording a parity", "Compute the remainder of the number, not the sum of its digits", "Count singleton positives and handle an invalid upper endpoint"],
		sourceRefs: [],
		examples: [
			{ input: "20 2 0", output: "9", explanation: "The eligible numbers are 2, 4, 6, 8, 10, 12, 14, 16 and 18." }
		],
		tests: [
			{ input: "0 1 0", output: "0" },
			{ input: "9 3 0", output: "3" },
			{ input: "25 2 1", output: "8" },
			{ input: "29 5 4", output: "4" },
			{ input: "2468 13 10", output: "36" },
			{ input: "123456789012345678 11 7", output: "174248929738" },
			{ input: "1000000000000000000 13 0", output: "660236065902" }
		]
	},
	{
		id: "bank-count-printed-rolls", unitId: "dynamic-programming", title: "Printed serials", difficulty: "Stretch", marks: 8,
		adaptive: { skillId: "bounded-counts", role: "application", context: "daily-printed-serials" },
		skill: "Combine a bounded prefix with repetition and quota rules",
		prompt: "A printer produces serials of exactly `N` digits. Leading zeros are part of a serial. A serial may contain the digit `7` at most once. It may contain repeated digits, but the same digit can never appear three or more times in a row. Count the valid serials that come at or before a given upper serial when compared digit by digit from left to right.",
		input: "One line with the integer `N` and the upper serial, separated by a space. The upper serial has exactly `N` decimal digits.",
		output: "Print the exact number of accepted serials.",
		constraints: "`1 ≤ N ≤ 60`",
		hints: ["What must you remember about the latest run, and about the digit 7?"],
		rubric: ["Treat initial zeros like any other digits", "Reject triples even if they occur before the last digit", "Check the upper serial without overflow"],
		sourceRefs: [],
		examples: [
			{ input: "3 008", output: "8", explanation: "The otherwise eligible serials are 000 through 008. Only 000 violates a rule." }
		],
		tests: [
			{ input: "1 7", output: "8" },
			{ input: "3 000", output: "0" },
			{ input: "3 077", output: "76" },
			{ input: "4 0778", output: "740" },
			{ input: "4 1111", output: "1062" },
			{ input: "10 9999999999", output: "6814144512" },
			{ input: "60 999999999999999999999999999999999999999999999999999999999999", output: "7352161859480202117384728732400835762609216206491162247168" }
		]
	},
	{
		id: "bank-count-ridge-watches", unitId: "dynamic-programming", title: "Ridge watches", difficulty: "Stretch", marks: 8,
		adaptive: { skillId: "bounded-counts", role: "transfer", context: "altitude-watch-orders" },
		skill: "Count accepted event sequences under both a state constraint and an ordering",
		prompt: "A surveyor starts at altitude `0` and follows one instruction per hour for `N` hours.\n\n- `D` descends by one level.\n- `R` remains at the current level.\n- `U` ascends by one level.\n\nA route is valid if its altitude always stays between `0` and `H`, inclusive, and finishes back at `0`. Compare the strings of instructions in alphabetical order, with `D < R < U`. Count the valid routes at or before the code on a notice.",
		input: "One line with the integers `N H` and the notice code, separated by spaces. The code contains exactly `N` letters from `D`, `R` and `U`. It need not describe a valid route.",
		output: "Print the exact number of valid routes at or before the notice code.",
		constraints: "- `1 ≤ N ≤ 70`\n- `1 ≤ H ≤ 12`",
		hints: ["At the next hour, which choices are still legal at the current altitude?"],
		rubric: ["Check both the bottom and top altitude limits", "Require the final altitude to be zero", "Include the notice code when it satisfies the rules"],
		sourceRefs: [],
		examples: [
			{ input: "3 2 UDR", output: "3", explanation: "The accepted codes are RRR, RUD and UDR. The valid code URD is later than the notice." }
		],
		tests: [
			{ input: "1 1 D", output: "0" },
			{ input: "1 1 R", output: "1" },
			{ input: "2 1 UD", output: "2" },
			{ input: "4 1 UUUU", output: "8" },
			{ input: "4 2 UUUU", output: "9" },
			{ input: "70 12 UUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUU", output: "6008172943444680284646764809674" },
			{ input: "70 6 URDRURDRURDRURDRURDRURDRURDRURDRURDRURDRURDRURDRURDRURDRURDRURDRURDRRR", output: "1152708772309007777385861623743" }
		]
	},
	{
		id: "bank-count-front-desk-ledger", unitId: "dynamic-programming", title: "Front desk ledger", difficulty: "Stretch", marks: 8,
		adaptive: { skillId: "bounded-counts", role: "transfer", context: "invoice-audit-ranges" },
		skill: "Count a range with digit occurrences and a forbidden adjacent pair",
		prompt: "A ledger contains one invoice for every integer from `L` through `R`, inclusive. The invoice numbers are written in decimal without leading zeros, and zero is written as `0`. An invoice is marked for review when its number contains exactly `K` copies of digit `D`. A number containing the consecutive digits `35` is always excluded.",
		input: "One line with four space-separated integers `L R D K`, the range endpoints, the digit and the required number of copies.",
		output: "Print the exact number of invoices marked for review.",
		constraints: "- $0 ≤ L ≤ R ≤ 10^{18}$\n- `0 ≤ D ≤ 9` and `0 ≤ K ≤ 19`",
		hints: ["How would you count one whole range using two prefix counts?"],
		rubric: ["Keep the printed 0 distinct from leading zeros", "Test both endpoints and forbid 35 anywhere", "Count occurrences of D anywhere in the printed number"],
		sourceRefs: [],
		examples: [
			{ input: "30 40 3 1", output: "8", explanation: "Of the numbers from 30 to 39, `33` contains two copies of the digit and `35` is excluded. The other eight qualify. `40` does not contain a `3`." }
		],
		tests: [
			{ input: "0 0 0 1", output: "1" },
			{ input: "0 0 0 0", output: "0" },
			{ input: "8 12 0 1", output: "1" },
			{ input: "345 365 5 1", output: "2" },
			{ input: "35350 35359 3 2", output: "0" },
			{ input: "1220 1550 2 2", output: "19" },
			{ input: "0 1000000000000000000 0 2", output: "236939032872300674" },
			{ input: "387600123456987654 938761235698761312 5 3", output: "74667152614192750" }
		]
	},
	{
		id: "bank-courtyard-bells", unitId: "enumeration-search", title: "Courtyard bells", difficulty: "Core", marks: 3,
		adaptive: { skillId: "event-and-constraints", role: "prerequisite", context: "bell-calendar" },
		skill: "Count simultaneous events once",
		prompt: "One bell rings at times `A, 2A, 3A, …` seconds. A second bell rings at times `B, 2B, 3B, …` seconds. The log has one entry for each time when at least one bell rings. If both ring at once, write that time in the log once. Find the first `K` entries.",
		input: "One line with three space-separated integers `A B K`, the two intervals in seconds and the number of entries to print.",
		output: "Print the first `K` logged times in increasing order on one line, separated by spaces.",
		constraints: "- `1 ≤ A, B ≤ 100`\n- `1 ≤ K ≤ 200`",
		hints: ["What are the next times on each bell’s schedule?", "When the next instants agree, which schedules have moved forward?"],
		rubric: ["Begin at each bell’s first positive multiple", "Emit a tie once and advance both bells", "Stop after K distinct instants"],
		sourceRefs: [],
		examples: [
			{ input: "4 6 6", output: "4 6 8 12 16 18", explanation: "The first two entries are 4 and 6. At 12 both bells ring, so the log includes 12 only once." }
		],
		tests: [
			{ input: "1 1 8", output: "1 2 3 4 5 6 7 8" },
			{ input: "3 9 12", output: "3 6 9 12 15 18 21 24 27 30 33 36" },
			{ input: "9 3 12", output: "3 6 9 12 15 18 21 24 27 30 33 36" },
			{ input: "7 11 20", output: "7 11 14 21 22 28 33 35 42 44 49 55 56 63 66 70 77 84 88 91" },
			{ input: "100 99 200", output: "99 100 198 200 297 300 396 400 495 500 594 600 693 700 792 800 891 900 990 1000 1089 1100 1188 1200 1287 1300 1386 1400 1485 1500 1584 1600 1683 1700 1782 1800 1881 1900 1980 2000 2079 2100 2178 2200 2277 2300 2376 2400 2475 2500 2574 2600 2673 2700 2772 2800 2871 2900 2970 3000 3069 3100 3168 3200 3267 3300 3366 3400 3465 3500 3564 3600 3663 3700 3762 3800 3861 3900 3960 4000 4059 4100 4158 4200 4257 4300 4356 4400 4455 4500 4554 4600 4653 4700 4752 4800 4851 4900 4950 5000 5049 5100 5148 5200 5247 5300 5346 5400 5445 5500 5544 5600 5643 5700 5742 5800 5841 5900 5940 6000 6039 6100 6138 6200 6237 6300 6336 6400 6435 6500 6534 6600 6633 6700 6732 6800 6831 6900 6930 7000 7029 7100 7128 7200 7227 7300 7326 7400 7425 7500 7524 7600 7623 7700 7722 7800 7821 7900 7920 8000 8019 8100 8118 8200 8217 8300 8316 8400 8415 8500 8514 8600 8613 8700 8712 8800 8811 8900 8910 9000 9009 9100 9108 9200 9207 9300 9306 9400 9405 9500 9504 9600 9603 9700 9702 9800 9801 9900 9999 10000" },
			{ input: "11 23 1", output: "11" }
		]
	},
	{
		id: "bank-depot-openings", unitId: "enumeration-search", title: "Depot openings", difficulty: "Core", marks: 3,
		adaptive: { skillId: "event-and-constraints", role: "check", context: "delivery-windows" },
		skill: "Find the first event satisfying two repeating rules",
		prompt: "A depot gate and a lamp follow separate repeating schedules. At integer minute `t`, the gate is open when the remainder of `t` divided by `A` is `X`. The lamp is lit when the remainder of `t` divided by `B` is `Y`. A delivery can enter when both conditions hold. Find its first possible entry minute at or after arrival.",
		input: "One line with five space-separated integers `L A X B Y`, the delivery's arrival minute, the gate period and remainder, and the lamp period and remainder.",
		output: "Print the earliest permitted minute at or after `L`, or `NONE` if the schedules never agree.",
		constraints: "- $0 ≤ L ≤ 10^{12}$\n- `1 ≤ A, B ≤ 50`\n- `0 ≤ X < A` and `0 ≤ Y < B`",
		hints: ["Can you jump straight to a minute that satisfies the first schedule?", "After what interval have both schedule positions repeated?"],
		rubric: ["Handle an agreement at L itself", "Check at most one joint cycle", "Distinguish compatible and incompatible schedules with a common factor"],
		sourceRefs: [],
		examples: [
			{ input: "10 4 1 6 3", output: "21", explanation: "The gate is open at 13 and 17, but the lamp is dark at both times. At minute 21 both conditions hold." }
		],
		tests: [
			{ input: "0 4 1 6 2", output: "NONE" },
			{ input: "12 4 0 6 0", output: "12" },
			{ input: "10 6 4 6 4", output: "10" },
			{ input: "10 6 4 6 0", output: "NONE" },
			{ input: "1000000000000 49 48 50 49", output: "1000000001699" },
			{ input: "0 1 0 1 0", output: "0" },
			{ input: "0 10 9 12 11", output: "59" }
		]
	},
	{
		id: "bank-reservoir-readings", unitId: "enumeration-search", title: "Reservoir readings", difficulty: "Core", marks: 3,
		adaptive: { skillId: "event-and-constraints", role: "check", context: "reservoir-flow" },
		skill: "Find an exact instant inside a time interval",
		prompt: "A reservoir starts with `L` litres of water. Over each of `N` consecutive intervals, the net flow is constant. Positive flow adds water, and negative flow drains it. If the reservoir empties during a draining interval, it stays empty for the rest of that interval. After the last interval the flow stops. Find the first time, measured from the start, when the reservoir reaches `H` litres.",
		input: "- The first line contains three space-separated integers `L H N`, the initial level, target level and number of intervals.\n- The next `N` lines are in time order. Each contains two space-separated integers giving the duration in seconds and the signed flow in litres per second.",
		output: "Print the first time as a reduced fraction `p/q` with a positive denominator, even if the time is an integer. If the reservoir starts at the target, print `0/1`. If it never reaches the target, print `NEVER`.",
		constraints: "- $0 ≤ L ≤ H ≤ 10^9$\n- `1 ≤ N ≤ 5,000`\n- Each duration is between 1 and $10^6$ seconds inclusive. Each flow is between `-10,000` and `10,000` litres per second inclusive.",
		hints: ["What is the level at the end of this interval if the reservoir cannot go below zero?", "If a rising interval reaches the target, how many litres were needed at its start?"],
		rubric: ["Check the starting level and exact interval endpoints", "Keep the reservoir at zero once emptied", "Report an exact fraction reduced by the greatest common divisor"],
		sourceRefs: [],
		examples: [
			{ input: "2 10 2\n3 -1\n5 3", output: "19/3", explanation: "The reservoir empties after 2 seconds and stays empty through second 3. Then it gains 3 litres per second, so it takes another $10/3$ seconds to reach 10 litres. The total time is $3 + 10/3 = 19/3$ seconds." }
		],
		tests: [
			{ input: "9 9 1\n1 0", output: "0/1" },
			{ input: "2 8 3\n2 3\n1 -8\n2 2", output: "2/1" },
			{ input: "4 9 3\n1 1\n2 0\n4 0", output: "NEVER" },
			{ input: "0 15 2\n1000000 0\n2 10", output: "2000003/2" },
			{ input: "10 14 3\n2 -9\n7 -1\n3 2", output: "NEVER" },
			{ input: "9 11 3\n3 0\n1 -1\n1 4", output: "19/4" },
			{ input: "1 1000000000 2\n1000000 10000\n1000000 10000", output: "999999999/10000" }
		]
	},
	{
		id: "bank-inspection-desk", unitId: "enumeration-search", title: "Inspection desk", difficulty: "Stretch", marks: 5,
		adaptive: { skillId: "event-and-constraints", role: "application", context: "museum-inspections" },
		skill: "Jump to the next arrival and apply deadline ties",
		prompt: "One inspector processes jobs, one at a time. Each job has an arrival minute, a deadline and a duration.\n\n- When the inspector becomes free, they choose the available job with the earliest deadline. Break a deadline tie in favour of the smaller job number.\n- Jobs that arrive in the minute the inspector becomes free are already available for that decision. If no job is available, wait until the next arrival.\n- A started job runs to completion. It is late only when it finishes strictly after its deadline.\n\nFind how many jobs finish late and which job spends longest waiting between arrival and start.",
		input: "- The first line contains the number of jobs `N`.\n- Each of the next `N` lines contains three integers, giving arrival, deadline and duration in minutes. Jobs are numbered from 1 in input order.",
		output: "Print the number of late jobs, the job number with the longest wait and that wait in minutes, in that order and separated by spaces. If several jobs wait equally long, print the smallest of their job numbers.",
		constraints: "- `1 ≤ N ≤ 50,000`\n- Each arrival is between 0 and $10^9$ inclusive. Each deadline is between its job's arrival and $10^9$ inclusive.\n- Each duration is between 1 and $10^6$ minutes inclusive.",
		hints: ["Which times can make the inspector switch from waiting to working?", "What must be added to the available jobs before choosing the next one?"],
		rubric: ["Sort arrivals independently of job number", "Process every arrival at a completion time before choosing again", "Keep in-progress work running and break both ties by job number"],
		sourceRefs: [],
		examples: [
			{ input: "4\n1 7 4\n2 5 2\n5 5 1\n1 7 1", output: "3 4 7", explanation: "Jobs 1, 2, 3 and 4 run from minutes 1–5, 5–7, 7–8 and 8–9. Jobs 2 and 3 share a deadline, so job 2 goes first. Jobs 2, 3 and 4 are late, and job 4 waits longest, for 7 minutes." }
		],
		tests: [
			{ input: "1\n1000000000 1000000000 1", output: "1 1 0" },
			{ input: "3\n20 22 2\n0 3 3\n3 4 1", output: "0 1 0" },
			{ input: "4\n0 0 7\n1 10 1\n7 7 1\n7 10 1", output: "2 2 7" },
			{ input: "4\n10 11 1\n10 11 1\n1000000000 1000000000 7\n0 10 1", output: "2 2 1" },
			{ input: "6\n8 9 1\n4 9 3\n1 6 2\n1 7 8\n5 6 2\n3 3 2", output: "5 2 12" },
			{ input: "5\n0 1 1\n0 1 1\n9 10 1\n9 10 1\n0 3 1", output: "2 5 2" },
			{ input: "20000\n" + "0 0 1\n".repeat(19_999) + "0 0 1", output: "20000 20000 19999" }
		]
	},
	{
		id: "bank-circular-dial-repair", unitId: "enumeration-search", title: "Circular dial repair", difficulty: "Stretch", marks: 5,
		adaptive: { skillId: "event-and-constraints", role: "application", context: "coupled-dials" },
		skill: "Propagate coupled changes around a closed loop",
		prompt: "`N` dials sit in a circle. Each can show any value from `0` to `M − 1`. Pressing a button advances its dial and the next dial clockwise by 1. Each dial wraps from `M − 1` to `0`, and the last dial's clockwise neighbour is the first. Buttons may be pressed repeatedly. Find the fewest presses that make every dial show zero.",
		input: "- The first line contains two space-separated integers `N M`, the number of dials and the number of values per dial.\n- The second line contains the `N` space-separated starting values in clockwise order.",
		output: "Print the minimum number of presses, or `-1` if the all-zero display is impossible.",
		constraints: "- `2 ≤ N ≤ 2,000`\n- `2 ≤ M ≤ 50`\n- The starting values lie between `0` and `M − 1` inclusive.",
		hints: ["What changes if you press the same button M times?", "If you know how often the last button is pressed, what does the first dial force you to do?"],
		rubric: ["Restrict presses of each button to a single cycle", "Use one guessed boundary value to infer all other presses", "Check the wraparound equation and minimise over consistent possibilities"],
		sourceRefs: [],
		examples: [
			{ input: "4 5\n1 2 1 0", output: "8", explanation: "Pressing buttons 1 and 2 four times each adds `4 8 4 0` to the starting values, leaving all four dials at zero after wrapping. Dials 1 and 3 each need at least four advances, and no press advances both, so at least eight presses are needed." }
		],
		tests: [
			{ input: "2 7\n1 1", output: "6" },
			{ input: "2 7\n1 2", output: "-1" },
			{ input: "3 4\n1 2 3", output: "3" },
			{ input: "3 4\n1 0 0", output: "-1" },
			{ input: "4 5\n2 2 2 2", output: "6" },
			{ input: "5 3\n0 2 0 2 0", output: "4" },
			{ input: "6 6\n5 1 4 2 3 5", output: "-1" },
			{ input: "18 50\n2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2", output: "432" },
			{ input: "2000 50\n" + "49 ".repeat(1_999) + "49", output: "1000" }
		]
	},
	{
		id: "bank-three-state-strip", unitId: "enumeration-search", title: "Two-column light panel", difficulty: "Core", marks: 3,
		adaptive: { skillId: "event-and-constraints", role: "application", context: "two-column-light-panel" },
		skill: "Carry the effects of presses from one row to the next",
		prompt: "A panel has two columns of lights. Each light is in state `0`, `1` or `2`. Pressing a light advances its state and the state of each light sharing a side with it. Each affected light goes from `0` to `1`, `1` to `2` or `2` to `0`. The edges of the panel do not wrap around.\n\nChoose to press each light zero, one or two times. Count the choices that leave every light in state `0`. The order of presses does not matter. Two choices differ only if some light is pressed a different number of times.",
		input: "- The first line contains the number of rows `H`.\n- The next `H` lines give the starting states from the top row to the bottom row. Each line contains two digits from `0` to `2`, with no space, for the left and right lights.",
		output: "Print one integer, the number of valid choices. Print `0` if the panel cannot be cleared.",
		constraints: "`1 ≤ H ≤ 5,000`",
		hints: [
			"If you decide the press counts for the first row, which presses on the second row can still change the lights in the first row?",
			"After deciding the counts in the last row, can any further presses make its lights zero?"
		],
		rubric: [
			"Use the presses in each light's row and the two neighbouring rows",
			"Try every possible pair of first-row counts and infer the remaining counts",
			"Check consistency at the bottom boundary without wrapping"
		],
		sourceRefs: [paperReference(2013, "Q3(a)")],
		examples: [
			{ input: "2\n10\n02", output: "3", explanation: "The top-right and bottom-left lights both start at zero. Pressing either of the other two lights advances them both, so their own press counts must match. For each common count of zero, one or two, the top-left and bottom-right lights each require a particular count to reach zero. The three press grids are `20 / 01`, `01 / 12` and `12 / 20`, with the slash separating the two rows." },
			{ input: "2\n10\n01", output: "0" }
		],
		tests: [
			{ input: "1\n12", output: "0" },
			{ input: "1\n22", output: "3" },
			{ input: "3\n20\n11\n02", output: "0" },
			{ input: "4\n11\n01\n10\n20", output: "1" },
			{ input: "5\n00\n00\n00\n00\n00", output: "9" },
			{ input: "5000\n" + "00\n".repeat(4_999) + "00", output: "3" },
			{ input: "5000\n" + "00\n".repeat(4_999) + "01", output: "0" }
		]
	},
	{
		id: "bank-survey-dispatches", unitId: "enumeration-search", title: "Survey dispatches", difficulty: "Stretch", marks: 5,
		adaptive: { skillId: "event-and-constraints", role: "transfer", context: "survey-receipts" },
		skill: "Identify and count the recurring acceptance pattern",
		prompt: "Three stations send signals at integer times measured in minutes.\n\n- Station 1 sends at `0, A, 2A, …`.\n- Station 2 sends at `0, B, 2B, …`.\n- Station 3 sends at `P, P + C, P + 2C, …`.\n\nAt every minute when exactly two of the stations send, the survey team dispatches one vehicle. Minute 0 is eligible. Find when vehicle `K` leaves, counting vehicles from 1.",
		input: "One line with five space-separated integers `A B C P K`, the three signal intervals, station 3's first signal time and the requested vehicle number.",
		output: "Print the minute when vehicle `K` leaves, or `-1` if there are no dispatches.",
		constraints: "- `1 ≤ A, B, C ≤ 30`\n- `0 ≤ P < C`\n- $1 ≤ K ≤ 10^{12}$",
		hints: ["What is special about any minute at which all three stations send?", "If you write down which stations send at a few consecutive minutes, when will that pattern return?"],
		rubric: ["Treat minute zero and the third station’s starting phase correctly", "Distinguish exactly two signals from three", "Find a distant dispatch without stepping through every preceding minute"],
		sourceRefs: [],
		examples: [
			{ input: "2 3 4 1 4", output: "12", explanation: "Vehicles leave at minutes 0, 6, 9 and 12. At minute 9 only the second and third stations send." }
		],
		tests: [
			{ input: "2 2 2 0 1", output: "-1" },
			{ input: "1 1 1 0 100", output: "-1" },
			{ input: "1 1 2 1 1", output: "0" },
			{ input: "1 1 2 1 5", output: "8" },
			{ input: "3 3 5 0 10", output: "36" },
			{ input: "4 6 2 1 101", output: "1200" },
			{ input: "29 27 23 22 1000000000000", output: "236960526315182" }
		]
	},
	{
		id: "bank-embroidery-repair", unitId: "enumeration-search", title: "Embroidery repair", difficulty: "Stretch", marks: 5,
		adaptive: { skillId: "event-and-constraints", role: "transfer", context: "bead-strip" },
		skill: "Choose overlapping actions subject to local costs",
		prompt: "A strip contains pale and dark beads. At any bead there may be a short pull tab, a long pull tab, both or neither. Each pull swaps pale and dark on the beads it covers.\n\n- A short tab flips `P` consecutive beads, starting at its bead and moving to the right.\n- A long tab flips `Q` consecutive beads in the same way.\n- A tab can be pulled at most once and only if all the beads it covers are inside the strip. Pulls may overlap, so two pulls that cover the same bead leave its colour unchanged.\n\nFind the least total cost of making every bead pale.",
		input: "- The first line contains three space-separated integers `N P Q`, the number of beads and the two lengths.\n- The second line contains a string of `N` digits with no spaces. `0` means pale and `1` means dark.\n- The next `N` lines are in left-to-right bead order. Each contains the prices of the short and long tabs, in that order and separated by a space. A price of `-1` means that tab is absent.",
		output: "Print the minimum total cost, or `-1` if it is impossible to make every bead pale.",
		constraints: "- `2 ≤ N ≤ 1,500`\n- `1 ≤ P < Q ≤ 7`\n- Each available tab costs between 0 and $10^6$ inclusive.",
		hints: ["After moving beyond a bead, can any tab starting later ever change it?", "How far beyond the current bead can earlier tab pulls still matter?"],
		rubric: ["Allow two tabs at the same start and overlapping effects", "Exclude unavailable tabs and tabs that would extend past the end", "Keep the minimum cost for equivalent remaining effects"],
		sourceRefs: [],
		examples: [
			{ input: "4 1 3\n1110\n2 5\n2 5\n2 5\n2 5", output: "5", explanation: "Pull the long tab starting at bead 1 for a cost of 5. It flips the three dark beads. Three short tabs would cost 6." }
		],
		tests: [
			{ input: "5 2 4\n00000\n0 1\n0 1\n0 1\n0 1\n0 1", output: "0" },
			{ input: "3 2 3\n001\n-1 -1\n-1 -1\n-1 -1", output: "-1" },
			{ input: "3 2 3\n001\n1 1\n1 -1\n0 0", output: "2" },
			{ input: "4 1 3\n0110\n1 1\n9 9\n9 9\n9 9", output: "2" },
			{ input: "4 2 3\n0001\n1 2\n1 2\n1 -1\n0 0", output: "3" },
			{ input: "6 2 4\n011101\n3 4\n2 1\n1 -1\n7 4\n0 0\n9 0", output: "1" },
			{ input: "54 3 6\n010001100011011001111101000011000011101100010000000000\n7 4\n30 17\n22 30\n14 14\n37 27\n29 11\n21 24\n13 8\n36 21\n28 5\n20 18\n12 31\n35 15\n27 28\n19 12\n11 25\n34 9\n26 22\n18 6\n10 19\n33 32\n25 16\n17 29\n9 13\n32 26\n24 10\n16 23\n8 7\n31 20\n23 4\n15 17\n7 30\n30 14\n22 27\n14 11\n37 24\n29 8\n21 21\n13 5\n36 18\n28 31\n20 15\n12 28\n35 12\n27 25\n19 9\n11 22\n34 6\n26 19\n18 32\n10 16\n33 29\n25 13\n17 26", output: "199" },
			{ input: "1500 1 7\n" + "1".repeat(1_500) + "\n" + "3 8\n".repeat(1_499) + "3 8", output: "1718" }
		]
	},
];
