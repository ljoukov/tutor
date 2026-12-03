import type { PracticeQuestion } from '../types';

export const q3CombineBank: PracticeQuestion[] = [
	{
		id: "bank-rank-label-rolls", unitId: "greedy-ranking", title: "Box labels", difficulty: "Core", marks: 3,
		adaptive: { skillId: "rank", role: "prerequisite", context: "printed-roll-order" },
		skill: "Translate a global position into a position within a block",
		prompt: "A print shop puts consecutive package labels on rolls. Empty rolls keep their places in the delivery. In roll order, label 1 is at the start of the first nonempty roll.\n\nRead N and K on the first line, then N roll sizes on the next line. Here 1 ≤ N ≤ 200, 1 ≤ K ≤ 10¹⁸ and each size is between 0 and 10¹⁵. Print the one-based roll number and the one-based position of label K on that roll, separated by a space. Print NONE if there is no such label.",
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
		prompt: "An archive has H rows of cupboards and W cupboards in each row. A cupboard is open precisely when its one-based row and column numbers have an odd sum. Order the open cupboards by row, then by column within each row. The first open cupboard has position 1.\n\nRead H W R C on one line. The dimensions are between 1 and 10⁹ and (R, C) is inside the archive. Print the position of that cupboard, or 0 if it is closed.",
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
		prompt: "Choose three different drawers from N drawers numbered 1 to N. Write each choice with its numbers in increasing order. File the choices by first number, then by second, then by third.\n\nRead N and K, with 3 ≤ N ≤ 80 and 1 ≤ K ≤ 10⁶. Print the three numbers of choice K, starting the count at 1. Print NONE if fewer than K choices are possible.",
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
		prompt: "A ticket strip has N boxes. Fill each box with a positive integer. The entries cannot decrease from left to right and their sum must be S. Sort all valid strips in dictionary order on the integers, comparing the first differing box.\n\nRead N S K. There are 1 to 25 boxes, 1 ≤ S ≤ 220 and 1 ≤ K ≤ 10¹⁸. Print the entries of strip K separated by spaces, where the first strip has number 1. Print NONE if there is no such strip.",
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
		prompt: "A machine uses tools numbered 1 to M. Tool A may immediately precede tool B only if the table entry in row A, column B is 1. Any tool may come first. The catalogue lists programmes of length N in numeric dictionary order, comparing the first tool number that differs.\n\nRead M N, then M rows of M digits (each 0 or 1), then N tool numbers. Here 1 ≤ M ≤ 8 and 1 ≤ N ≤ 60. The final line gives a candidate programme. Print its one-based place in the catalogue, or 0 if it contains an illegal tool change. Use exact integers.",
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
		prompt: "A loading bay starts empty. Each job list uses N letters P, meaning put a parcel in the bay, and N letters L, meaning lift a parcel out. The bay can hold at most H parcels. A list is valid if none of its actions would be impossible. The depot files all valid lists alphabetically with L before P.\n\nRead N H K, with 1 ≤ N ≤ 48, 1 ≤ H ≤ 10 and 1 ≤ K ≤ 10³⁰. Print the list on file at one-based position K, or NONE if the file has fewer than K entries.",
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
		prompt: "A photographer will reproduce exactly M frames from a strip of N numbered frames. Two neighbouring frames cannot both be reproduced. The public index contains one entry per permitted selection. Each entry writes the numbers in increasing order, and entries are filed by comparing the first number where they differ.\n\nRead N M K, where 1 ≤ N ≤ 250, 1 ≤ M ≤ 40 and 1 ≤ K ≤ 10⁵⁰. Print the frame numbers for entry K, separated by spaces. The first entry has number 1. Print NONE if the entry does not exist.",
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
		prompt: "A stamp can print any of the digits in a given set. It prints exactly three digits per tag, reusing digits as often as it likes. A zero printed first stays on the tag. Tags are compared character by character, from left to right.\n\nRead the upper tag as exactly three decimal digits, followed by a string of 1 to 10 distinct decimal digits the stamp can print. Print the number of possible tags that are at or before the upper tag.",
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
		id: "bank-count-spaced-lamps", unitId: "dynamic-programming", title: "Spaced lamps", difficulty: "Core", marks: 4,
		adaptive: { skillId: "bounded-counts", role: "check", context: "binary-lamp-decimal-bound" },
		skill: "Count bounded binary patterns while remembering the previous bit",
		prompt: "A positive integer describes a lamp pattern using its usual binary representation. A 1 is a lit lamp and a 0 is an unlit one. A pattern is accepted if no two neighbouring lamps are lit.\n\nRead an integer N from 0 to 10¹⁸ in decimal. Print the number of accepted integers from 1 through N inclusive.",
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
		prompt: "Each stock label has N letters chosen from A, B and C, with exactly K occurrences of B. A printer is set to stop at a given upper label. Labels are compared alphabetically from left to right.\n\nRead N K and the upper label on one line. Here 1 ≤ N ≤ 70 and 0 ≤ K ≤ N. The upper label has N letters chosen from A, B and C and can itself contain a different number of Bs. Print the number of valid labels that the printer can reach, including the upper label if valid.",
		hints: ["For a fixed first letter, how many Bs must be placed in the remaining positions?"],
		rubric: ["Count the quota exactly", "Count letters before the bound as whole groups", "Check an inclusive upper label with an incorrect quota"],
		sourceRefs: [],
		examples: [
			{ input: "3 1 BAA", output: "5", explanation: "Four valid labels start with A. BAA itself is valid, and any other label starting with B is later." }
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
		prompt: "A positive stock number is accepted if its decimal digits alternate between odd and even and its remainder on division by M is R. Either parity can occur first. A leading zero is never written.\n\nRead N M R. Here 0 ≤ N ≤ 10¹⁸, 1 ≤ M ≤ 13 and 0 ≤ R < M. Print the number of accepted stock numbers at most N.",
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
		prompt: "Printed serials are strings of N decimal digits. Zeros at the front are part of the serial. The print head can write a 7 at most once in a serial and cannot print the same digit three or more times in a row. It accepts serials alphabetically up to and including a given upper serial.\n\nRead N and the upper serial on one line, where 1 ≤ N ≤ 60. Print the exact number of accepted serials.",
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
		prompt: "A surveyor starts at altitude 0. Each hourly instruction is D (descend one level), R (remain at the same level), or U (ascend one level). The altitude must stay between 0 and H inclusive, and it must finish at 0. A code is the N letters in order. The office rejects every code later in dictionary order than the one on the notice. In that order D comes before R, and R before U.\n\nRead N H and the notice code. There are 1 to 70 instructions, 1 ≤ H ≤ 12 and the notice code has N letters from D, R and U. Print the exact number of accepted codes.",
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
		prompt: "A printer files one invoice under each number L through R inclusive. The numbers are written in decimal without leading zeros. Invoice zero is written 0. An invoice is marked for review if its printed number contains exactly K copies of a chosen digit D. Old water-damaged invoices with a 3 immediately followed by a 5 are excluded, even when the copied digit count is correct.\n\nRead L R D K. Here 0 ≤ L ≤ R ≤ 10¹⁸, 0 ≤ D ≤ 9 and 0 ≤ K ≤ 19. Print the exact number of invoices marked for review.",
		hints: ["How would you count one whole range using two prefix counts?"],
		rubric: ["Keep the printed 0 distinct from leading zeros", "Test both endpoints and forbid 35 anywhere", "Count occurrences of D anywhere in the printed number"],
		sourceRefs: [],
		examples: [
			{ input: "30 40 3 1", output: "8", explanation: "Eight numbers from 30 to 39 qualify. 33 repeats 3 and 35 is damaged." }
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
		prompt: "Two courtyard bells start ringing after time zero. One rings at every positive multiple of A seconds and the other at every positive multiple of B seconds. When both ring together, that instant appears in the log just once.\n\nRead A, B and K on one line, where 1 ≤ A, B ≤ 100 and 1 ≤ K ≤ 200. Print the first K logged times in ascending order on one line, separated by spaces.",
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
		prompt: "A depot gate and a platform lamp follow independent repeating schedules. The gate is open at integer minutes whose remainder on division by A is X. The lamp is lit at integer minutes whose remainder on division by B is Y. A delivery can enter only when the gate is open and the lamp is lit.\n\nRead L A X B Y on one line. Here 0 ≤ L ≤ 10^12, 1 ≤ A, B ≤ 50, 0 ≤ X < A and 0 ≤ Y < B. Print the first permitted minute at or after L. Print NONE if the two schedules never agree.",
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
		prompt: "A reservoir initially contains L litres. For each of N consecutive intervals its net flow is constant. A positive flow adds water and a negative flow drains it. Once empty, the reservoir stays empty for the rest of any draining interval. At the end of the final interval the flow stops.\n\nRead L H N on the first line, with 0 ≤ L ≤ H ≤ 10^9 and 1 ≤ N ≤ 5,000. Each of the next N lines gives the duration in seconds (1 to 10^6), then the signed flow in litres per second (−10,000 to 10,000). Print the first time, measured from the start, when the level reaches H. Use a reduced fraction p/q with q positive, even for an integer time. If it never reaches H, print NEVER.",
		hints: ["What is the level at the end of this interval if the reservoir cannot go below zero?", "If a rising interval reaches the target, how many litres were needed at its start?"],
		rubric: ["Check the starting level and exact interval endpoints", "Keep the reservoir at zero once emptied", "Report an exact fraction reduced by the greatest common divisor"],
		sourceRefs: [],
		examples: [
			{ input: "2 10 2\n3 -1\n5 3", output: "19/3", explanation: "The reservoir reaches zero during the first interval. After 3 seconds the flow changes, and reaching 10 litres then takes another 10/3 seconds." }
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
		prompt: "One inspector handles a list of jobs. Each job has an arrival minute, a deadline minute and a duration. When the inspector is free, they start the available unfinished job with the earliest deadline. Break a tie by choosing the lower job number. A started job runs to completion, even if a more urgent job arrives. If there is no available job, the inspector waits until the next arrival. All jobs that arrive at the instant the inspector becomes free are available for that decision.\n\nRead N (1 to 50,000). For each job numbered 1 to N, read a line containing its arrival, deadline and duration. Arrivals are between 0 and 10^9, deadlines are between the job’s arrival and 10^9, and durations are between 1 and 10^6. A job is late only if its finish is strictly after its deadline. Print three integers on one line. Give the number of late jobs, then the number of the job that waited longest from arrival to start, then its waiting time. Break a waiting-time tie in favour of the lower job number.",
		hints: ["Which times can make the inspector switch from waiting to working?", "What must be added to the available jobs before choosing the next one?"],
		rubric: ["Sort arrivals independently of job number", "Process every arrival at a completion time before choosing again", "Keep in-progress work running and break both ties by job number"],
		sourceRefs: [],
		examples: [
			{ input: "4\n1 7 4\n2 5 2\n5 5 1\n1 7 1", output: "3 4 7", explanation: "Job 1 starts first. At minute 5 jobs 2 and 3 share a deadline, so job 2 starts. Job 4 starts at minute 8, after waiting 7 minutes." }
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
		prompt: "N dials form a circle. Each dial shows an integer from 0 to M−1. Pressing button i raises dial i and its clockwise neighbour by 1, wrapping from M−1 to 0. Each press costs 1 and the same button may be pressed repeatedly.\n\nRead N M on the first line, with 2 ≤ N ≤ 2,000 and 2 ≤ M ≤ 50. Read the N initial dial values in clockwise order on the second line. Print the least number of presses that can make every dial show zero. If that is impossible, print −1.",
		hints: ["What changes if you press the same button M times?", "If you know how often the last button is pressed, what does the first dial force you to do?"],
		rubric: ["Restrict presses of each button to a single cycle", "Use one guessed boundary value to infer all other presses", "Check the wraparound equation and minimise over consistent possibilities"],
		sourceRefs: [],
		examples: [
			{ input: "4 5\n1 2 1 0", output: "8", explanation: "Pressing the first button four times and the second button four times leaves all four dials at zero." }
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
		id: "bank-survey-dispatches", unitId: "enumeration-search", title: "Survey dispatches", difficulty: "Stretch", marks: 5,
		adaptive: { skillId: "event-and-constraints", role: "transfer", context: "survey-receipts" },
		skill: "Identify and count the recurring acceptance pattern",
		prompt: "Three separate stations send short signals to a survey team. The first sends at minutes 0, A, 2A and so on. The second sends at minutes 0, B, 2B and so on. The third sends at minutes P, P+C, P+2C and so on. The team dispatches a vehicle at an integer minute if exactly two stations send then. It dispatches at most one vehicle per minute.\n\nRead A B C P K on one line. The three intervals are between 1 and 30 inclusive, 0 ≤ P < C and 1 ≤ K ≤ 10^12. Minute 0 is eligible. Print the minute when vehicle K is dispatched, numbering the first vehicle 1. Print −1 if no vehicles are dispatched.",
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
		prompt: "A strip of N beads contains pale beads (0) and dark beads (1). At each bead there may be a short tab, a long tab, both or neither. Pulling a tab flips the bead where it starts and the consecutive beads to its right, for a total of P beads with a short tab or Q beads with a long tab. A tab that would extend beyond the strip cannot be used. Different pulls can overlap. Each tab can be used at most once.\n\nRead N P Q on the first line, with 2 ≤ N ≤ 1,500 and 1 ≤ P < Q ≤ 7. The second line contains the N initial digits with no spaces. The next N lines give two prices per bead, short then long, from −1 to 10^6. A price of −1 indicates an absent tab. Print the minimum total cost to make all beads pale, or −1 if that is impossible.",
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
