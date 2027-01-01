import assert from 'node:assert/strict';
import { test } from 'node:test';
import { treePractice } from '../src/lib/curriculum/bank/tree-practice.ts';

function checkCases(id, limit, solve) {
	const problem = treePractice.find(item => item.id === id);
	const cases = [...problem.examples, ...problem.tests];
	const sizes = new Set();
	for (const { input, output } of cases) {
		const [first, ...lines] = input.split('\n');
		const [n, ...extra] = first.split(' ').map(Number);
		assert.ok(n >= 1 && n <= limit);
		assert.equal(lines.length, n);
		sizes.add(n);
		assert.equal(solve(lines, ...extra), output, input);
	}
	assert.ok(sizes.has(1) && sizes.has(limit));
}

// List all trees with each parent before its children. Permuting the labels
// afterwards gives every possible numbering of an unordered rooted tree.
function* trees(n, parent = [-1]) {
	if (parent.length === n) yield parent;
	else for (let p = 0; p < parent.length; p++) yield* trees(n, [...parent, p]);
}

function* permutations(values) {
	if (!values.length) yield [];
	for (const head of values) {
		for (const tail of permutations(values.filter(value => value !== head))) yield [head, ...tail];
	}
}

function teamCounts([marks, ...pairs], director) {
	assert.match(marks, /^[01]+$/);
	assert.equal(marks.length, pairs.length + 1);
	const links = Array.from(marks, () => []);
	for (const pair of pairs) {
		const [a, b] = pair.split(' ').map(x => Number(x) - 1);
		links[a].push(b);
		links[b].push(a);
	}
	const total = Array.from(marks, Number);
	const seen = new Set();
	function visit(staff, manager) {
		assert.ok(!seen.has(staff));
		seen.add(staff);
		for (const report of links[staff]) {
			if (report === manager) continue;
			visit(report, staff);
			total[staff] += total[report];
		}
	}
	visit(director - 1, -1);
	assert.equal(seen.size, marks.length);
	return total.join(' ');
}

test('Reporting lines agrees with tracing every applicant up to the director', () => {
	checkCases('reporting-lines', 120, teamCounts);
	for (const parent of trees(4)) {
		for (const numbers of permutations([1, 2, 3, 4])) {
			const pairs = parent.slice(1).map((p, j) => {
				const [a, b] = [numbers[p], numbers[j + 1]];
				return j % 2 ? a + ' ' + b : b + ' ' + a;
			}).reverse();
			for (let mask = 0; mask < 16; mask++) {
				const marks = mask.toString(2).padStart(4, '0');
				const totals = [0, 0, 0, 0];
				for (let i = 0; i < 4; i++) {
					if (marks[numbers[i] - 1] === '0') continue;
					for (let j = i; j >= 0; j = parent[j]) totals[numbers[j] - 1]++;
				}
				assert.equal(teamCounts([marks, ...pairs], numbers[0]), totals.join(' '));
			}
		}
	}
});

function* lists(items, length) {
	if (length === 0) yield [];
	else for (const rest of lists(items, length - 1)) {
		for (const item of items) yield [...rest, item];
	}
}

// Enumerate individual signs or patterns, including every copy of each kind.
function enumerate(choices, allowed, visit, chosen = []) {
	const i = chosen.length;
	if (i === choices.length) return visit(chosen);
	choices[i].forEach((copies, type) => {
		if (!allowed(chosen, type)) return;
		for (let j = 0; j < copies; j++) enumerate(choices, allowed, visit, [...chosen, type]);
	});
}

function stalls(choices) {
	let plain = 1n, lit = 0n;
	for (const [p, l] of choices) [plain, lit] = [(plain + lit) * BigInt(p), plain * BigInt(l)];
	return [plain, lit].join(' ');
}

test('Festival stalls counts physical signs and preserves impossible prefixes', () => {
	checkCases('festival-stalls', 40, lines => stalls(lines.map(line => {
		assert.match(line, /^[0-3] [0-3]$/);
		assert.notEqual(line, '0 0');
		return line.split(' ').map(Number);
	})));
	const options = [...lists([0, 1, 2], 2)].filter(row => row.some(Boolean));
	for (const signs of lists(options, 4)) {
		const ends = [0, 0];
		enumerate(signs, (chosen, type) => !(type && chosen.at(-1)), row => ends[row.at(-1)]++);
		assert.equal(stalls(signs), ends.join(' '));
	}
});

function signals(parent, choices) {
	const ways = choices.map(row => row.map(BigInt));
	for (let i = parent.length - 1; i > 0; i--) {
		const [r, g, b] = ways[i];
		const p = ways[parent[i]];
		p[0] *= g + b;
		p[1] *= r + b;
		p[2] *= r + g;
	}
	return ways[0].reduce((a, b) => a + b).toString();
}

test('Signal forks checks every sibling combination against explicit displays', () => {
	checkCases('signal-forks', 50, lines => {
		const parent = [];
		const choices = lines.map((line, i) => {
			assert.match(line, /^\d+ [0-3] [0-3] [0-3]$/);
			const [p, ...row] = line.split(' ').map(Number);
			assert.ok(i === 0 ? p === 0 : 1 <= p && p <= i);
			assert.ok(row.some(Boolean));
			parent.push(p - 1);
			return row;
		});
		return signals(parent, choices);
	});
	const options = [...lists([0, 1], 3)].filter(row => row.some(Boolean));
	options.push([0, 2, 1]);
	for (const parent of trees(4)) {
		for (const patterns of lists(options, 4)) {
			let count = 0;
			enumerate(patterns, (chosen, colour) => chosen[parent[chosen.length]] !== colour, () => count++);
			assert.equal(signals(parent, patterns), String(count));
		}
	}
});
