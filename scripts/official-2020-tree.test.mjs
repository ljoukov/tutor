import assert from 'node:assert/strict';
import { test } from 'node:test';
import { middle } from '../src/lib/curriculum/official-written/middle.server.ts';

// https://www.olympiad.org.uk/papers/2020/bio/bio20-exam.pdf#page=3
// https://www.olympiad.org.uk/papers/2020/bio/bio20-marks.pdf#page=3
const rooms = 'ABCDEFGH';
const target = ['AE', 'BF', 'CG', 'DH'];

function firstFourLinks(plan) {
	const remaining = new Set(rooms.slice(0, plan.length + 2));
	const links = [];
	for (let i = 0; i < 4; i++) {
		const leaf = [...remaining].find(room => !plan.includes(room, i));
		remaining.delete(leaf);
		links.push([leaf, plan[i]].sort().join(''));
	}
	return links;
}

test('2020 Q2 follows the worked example when a repeated room becomes a leaf', () => {
	assert.deepEqual(firstFourLinks('EAED'), ['BE', 'AC', 'AE', 'DE']);
});

test('removing the smallest leaves from candidate trees gives the same count', () => {
	// Each pair leaves exactly one survivor. The other three edges connect
	// these four survivors. Enumerate the edges directly, without decoding plans.
	let candidates = 0, matches = 0;
	for (let mask = 0; mask < 16; mask++) {
		const vertices = target.map((pair, i) => pair[(mask >> i) & 1]);
		const edges = vertices.flatMap((v, i) => vertices.slice(i + 1).map(w => v + w));
		for (let i = 0; i < edges.length; i++) for (let j = i + 1; j < edges.length; j++) {
			for (let k = j + 1; k < edges.length; k++) {
				const tree = [edges[i], edges[j], edges[k]];
				// Three distinct edges touching all four vertices necessarily form a tree.
				if (new Set(tree.join('')).size !== 4) continue;
				candidates++;
				const links = [...tree, ...target];
				for (let step = 0; step < 4; step++) {
					const leaf = [...rooms].find(v => links.filter(edge => edge.includes(v)).length === 1);
					const index = links.findIndex(edge => edge.includes(leaf));
					if (!target.includes(links[index])) break;
					links.splice(index, 1);
				}
				if (links.length === 3) matches++;
			}
		}
	}
	assert.equal(candidates, 256);
	assert.equal(matches, 54);
});

test('2020 Q2(d) accepts both the exhaustive count and the printed mark scheme', () => {
	const prefixes = new Map();
	function visit(plan) {
		if (plan.length < 6) {
			for (const room of rooms) visit(plan + room);
			return;
		}
		const links = firstFourLinks(plan);
		if (!target.every(link => links.includes(link))) return;
		const prefix = plan.slice(0, 4);
		prefixes.set(prefix, (prefixes.get(prefix) ?? 0) + 1);
	}
	visit('');

	assert.deepEqual(Object.fromEntries(prefixes), {
		EFGH: 16, EFHC: 2, EGHB: 7, EHBC: 2, FGHA: 16, FHAC: 2, GHAB: 7, HABC: 2
	});
	const total = [...prefixes.values()].reduce((sum, count) => sum + count, 0);
	assert.equal(total, 54);
	const [, key] = middle['2020-q2d'];
	assert.match(key, /4 marks for either 54 or 96/);
	assert.match(key, /published scheme gives 96/);
});
