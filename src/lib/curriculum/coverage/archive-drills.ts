import type { PracticeDrill, Track } from '../types';

const specialistDrills: [id: number, title: string, slug: string, difficulty: PracticeDrill['difficulty'], track: Track, unitId: string, topic: string, check: string][] = [
	[2761, 'Prime Pairs With Target Sum', 'prime-pairs-with-target-sum', 'Medium', 1, 'integer-arithmetic', 'Prime sieves', 'Test an equal pair and check that each unordered pair appears once.'],
	[204, 'Count Primes', 'count-primes', 'Medium', 1, 'integer-arithmetic', 'Prime sieves', 'Exclude the upper bound itself and make sure zero and one cannot enter the count.'],
	[392, 'Is Subsequence', 'is-subsequence', 'Easy', 1, 'strings-digits', 'Ordered subsequences', 'Find a case with every required letter present in the wrong order.'],
	[567, 'Permutation in String', 'permutation-in-string', 'Medium', 1, 'strings-digits', 'Frequency signatures', 'Use a frequency signature. Find a case where matching length and distinct letters are insufficient.'],
	[592, 'Fraction Addition and Subtraction', 'fraction-addition-and-subtraction', 'Medium', 1, 'integer-arithmetic', 'Exact fractions', 'Track numerator and denominator separately and use integer arithmetic to simplify the result.'],
	[1015, 'Smallest Integer Divisible by K', 'smallest-integer-divisible-by-k', 'Medium', 1, 'integer-arithmetic', 'Remainder cycles', 'Keep the remainder instead of computing the large number. Decide what a repeated remainder means.'],
	[866, 'Prime Palindrome', 'prime-palindrome', 'Medium', 1, 'strings-digits', 'Palindrome generation', 'Generate candidates by mirroring a prefix before applying the prime test. Check where the number of digits changes.'],
	[1147, 'Longest Chunked Palindrome Decomposition', 'longest-chunked-palindrome-decomposition', 'Hard', 1, 'strings-digits', 'Matching prefixes and suffixes', 'Trace the first matching outer pair, then check an unmatched middle.'],
	[773, 'Sliding Puzzle', 'sliding-puzzle', 'Hard', 3, 'grid-graphs', 'Arrangement search', 'Store each arrangement as an immutable key. Check the goal and an unreachable board.'],
	[365, 'Water and Jug Problem', 'water-and-jug-problem', 'Medium', 3, 'grid-graphs', 'Pour-state search', 'Trace fill, empty and maximal pours as state transitions on two small jugs.'],
	[1284, 'Minimum Number of Flips to Convert Binary Matrix to Zero Matrix', 'minimum-number-of-flips-to-convert-binary-matrix-to-zero-matrix', 'Hard', 3, 'grid-graphs', 'Local grid transitions', 'Check how one move affects a boundary cell and which transitions commute.'],
	[60, 'Permutation Sequence', 'permutation-sequence', 'Hard', 3, 'greedy-ranking', 'Permutation unranking', 'Find the first and last ranks for a three-item alphabet before generalising.'],
	[779, 'K-th Symbol in Grammar', 'k-th-symbol-in-grammar', 'Medium', 3, 'dynamic-programming', 'Implicit string expansion', 'Compute the length of a block, then step down through the one child containing the requested position.'],
	[115, 'Distinct Subsequences', 'distinct-subsequences', 'Hard', 3, 'dynamic-programming', 'Count ordered matches', 'Use a repeated letter to check that separate source indices contribute separate matches.']
];

export const archiveLeetcodeDrills: PracticeDrill[] = specialistDrills.map(([id, title, slug, difficulty, track, unitId, topic, check]) => ({
	id, title, url: `https://leetcode.com/problems/${slug}/`, difficulty, track, unitId, topic, check
}));

type DrillKey = `lc:${number}` | `cf:${string}`;

// One or two drills per programming question where the transferable technique is identifiable.
const programmingDrillIds: Record<number, [DrillKey[], DrillKey[], DrillKey[]]> = {
	2007: [['lc:1128', 'cf:550B'], ['lc:1275'], ['lc:1545']],
	2008: [['lc:2761'], ['lc:1528', 'lc:622'], ['lc:773', 'cf:520B']],
	2009: [['lc:392'], ['lc:1861', 'cf:377A'], ['lc:2466', 'lc:1415']],
	2010: [['lc:567'], ['lc:874', 'lc:832'], ['lc:365']],
	2011: [['lc:848'], ['lc:950', 'cf:1179A'], ['lc:967', 'lc:1415']],
	2012: [['cf:1360D'], ['lc:1706'], ['lc:433', 'lc:567']],
	2013: [['lc:1015'], ['lc:874', 'lc:1275'], ['lc:1284']],
	2014: [['lc:1823'], ['lc:1971', 'cf:601A'], ['lc:1641', 'lc:60']],
	2015: [['lc:1147'], ['lc:1992', 'lc:1905'], ['lc:47', 'lc:60']],
	2016: [['lc:592'], ['lc:289', 'lc:994'], ['lc:2761', 'lc:752']],
	2017: [['lc:2221'], ['lc:1275'], ['lc:216', 'lc:2787']],
	2018: [['lc:2288', 'lc:2806'], ['lc:1823', 'cf:1179A'], ['lc:773', 'lc:2059']],
	2019: [['lc:66', 'lc:9'], ['lc:874'], ['lc:46', 'lc:1534']],
	2020: [['lc:38', 'lc:12'], ['lc:1129'], ['lc:1415']],
	2021: [['lc:131', 'lc:541'], ['lc:892'], ['lc:773']],
	2022: [['lc:848', 'lc:1309'], ['lc:1275'], ['lc:47', 'lc:60']],
	2023: [['lc:1414'], ['lc:733', 'lc:1992'], ['lc:773', 'lc:433']],
	2024: [['lc:400'], ['lc:394', 'cf:5C'], ['lc:1415', 'lc:91']],
	2025: [['lc:9', 'lc:866'], ['lc:200', 'cf:377A'], ['lc:494', 'cf:550B']],
	2026: [['lc:504', 'lc:171'], ['lc:1768', 'lc:950'], ['cf:628D', 'lc:788']]
};

export function examDrillIds(year: number, track: Track): DrillKey[] {
	return programmingDrillIds[year]?.[track - 1] ?? [];
}
