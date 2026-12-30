import assert from 'node:assert/strict';
import test from 'node:test';
import { pilots } from '../src/lib/curriculum/round-one/pilots.ts';

const numbers = line => line.split(' ').map(Number);
const list = values => values.join(' ') || 'NONE';

function verify(id, solve, mistakes) {
	const { examples, tests } = pilots.find(task => task.id === id);
	for (const { input, output } of [...examples, ...tests]) {
		assert.equal(solve(input), output, id + ' on ' + input);
	}
	for (const mistake of mistakes) {
		assert.ok(tests.some(({ input, output }) => solve(input, mistake) !== output),
			id + ' would accept ' + mistake);
	}
}

test('each interior reading matters, even with valid end balances', () => {
	verify('till-readings', (input, mistake) => {
		const [header, changes] = input.split('\n');
		const [size, position, known] = numbers(header);
		// Offset all balances from a provisional starting amount of zero.
		const offsets = [0];
		for (const change of numbers(changes)) offsets.push(offsets.at(-1) + change);
		assert.equal(size, offsets.length);
		const values = offsets.map(x => known + x + (mistake === 'reverse sign' ? 1 : -1) * offsets[position - 1]);
		const check = mistake === 'ends only' ? [values[0], values.at(-1)] : values;
		return check.every(value => value >= 0 && value <= 9999) ? list(values) : 'IMPOSSIBLE';
	}, ['ends only', 'reverse sign']);
});

test('digit strips match brute force on small inputs and reconstruction from the right throughout', () => {
	const digits = Array.from({ length: 10 }, (_, i) => String(i));
	verify('strip-scanner', (input, mistake) => {
		const [scan, mask] = input.split('\n');
		assert.equal(scan.length + 1, mask.length);
		// Grow every candidate backwards. Retain no row unless it rescans correctly.
		let candidates = digits;
		for (const digit of [...scan].reverse()) {
			candidates = candidates.flatMap(row => digits
				.filter(left => (Number(left) + Number(row[0])) % 10 === Number(digit))
				.map(left => left + row));
		}
		const matching = row => [...mask].every((d, i) => d === '?' || d === row[i] ||
			(mistake === 'ignore last visible digit' && i === mask.length - 1));
		const answers = candidates.filter(matching).sort();
		if (!mistake && mask.length <= 4) {
			const brute = [];
			for (let i = 0; i < 10 ** mask.length; i++) {
				const row = String(i).padStart(mask.length, '0');
				if (matching(row) && [...scan].every((d, j) =>
					(Number(row[j]) + Number(row[j + 1])) % 10 === Number(d))) brute.push(row);
			}
			assert.deepEqual(answers, brute);
		}
		return (mistake === 'first strip only' ? answers.slice(0, 1) : answers).join('\n') || 'NONE';
	}, ['ignore last visible digit', 'first strip only']);
});

test('a placement may score in several places, even with unrelated flags at the centres', () => {
	verify('corner-flags', (input, mistake) => {
		const [header, ...board] = input.split('\n');
		const [h, w, colour] = header.split(' ');
		const score = rows => {
			let total = 0;
			for (let r = 1; r < h - 1; r++) {
				for (let c = 1; c < w - 1; c++) {
					if (mistake === 'occupied centre' && rows[r][c] !== '.') continue;
					const flags = [rows[r - 1][c], rows[r + 1][c], rows[r][c - 1], rows[r][c + 1]];
					if (flags.every(flag => flag === colour)) total++;
				}
			}
			return total;
		};
		const after = score(board.map(row => row.replace('?', colour)));
		const gain = after - score(board);
		return String(mistake === 'existing diamonds' ? after : mistake === 'single score' ? Math.min(1, gain) : gain);
	}, ['occupied centre', 'existing diamonds', 'single score']);
});

// Label every component of both materials. A separate padded frame is unnecessary.
function harbour(input, mistake) {
	const [header, ...rows] = input.split('\n');
	const [h, w, k] = numbers(header);
	const grid = rows.splice(0, h).map(row => [...row]);
	assert.equal(rows.length, k);
	const sides = [[1, 0], [0, 1], [-1, 0], [0, -1]];
	return rows.map(repair => {
		const [r, c] = numbers(repair).map(v => v - 1);
		grid[r][c] = grid[r][c] === '.' ? '#' : '.';
		const labels = grid.map(row => row.map(() => undefined));
		let groups = 0;
		let trapped = 0;
		for (let y = 0; y < h; y++) {
			for (let x = 0; x < w; x++) {
				if (labels[y][x]) continue;
				const kind = grid[y][x];
				const label = { sea: false };
				const cells = [[y, x]];
				labels[y][x] = label;
				const moves = mistake === 'diagonal water' && kind === '.'
					? sides.concat([[1, 1], [-1, 1], [-1, -1], [1, -1]]) : sides;
				for (const [i, j] of cells) {
					if (!i || !j || i === h - 1 || j === w - 1) label.sea = true;
					for (const [di, dj] of moves) {
						const a = i + di, b = j + dj;
						if (grid[a]?.[b] !== kind || labels[a][b]) continue;
						labels[a][b] = label;
						cells.push([a, b]);
					}
				}
				if (kind === '#') groups++;
				else if (!label.sea) trapped += cells.length;
			}
		}
		let exposed = 0;
		for (let y = 0; y < h; y++) {
			for (let x = 0; x < w; x++) {
				if (grid[y][x] !== '#') continue;
				for (const [dy, dx] of sides) {
					const a = y + dy, b = x + dx;
					if (grid[a]?.[b] === '#') continue;
					if (mistake === 'all water' || (labels[a]?.[b]?.sea ?? true)) exposed++;
				}
			}
		}
		return [mistake === 'no splits' ? Math.min(1, groups) : groups, trapped, exposed].join(' ');
	}).join('\n');
}

test('repairs distinguish splits, diagonal contact and enclosed edges', () => {
	verify('jetty-repairs', harbour, ['all water', 'diagonal water', 'no splits']);
});

test('delivery days respect direction, simultaneous starts, delayed arrivals and numerical order', () => {
	verify('festival-passes', (input, mistake) => {
		const [header, starts, ...links] = input.split('\n');
		const [n, m, s, d] = numbers(header);
		const edges = links.map(numbers);
		assert.equal(edges.length, m);
		assert.equal(new Set(links).size, m);
		assert.equal(new Set(numbers(starts)).size, s);
		const day = Array(n + 1).fill(Infinity);
		for (const venue of numbers(starts)) day[venue] = 0;
		// Repeatedly relax all links until the first arrival times are fixed.
		for (let i = 0; i < n; i++) {
			for (const [a, b] of edges) {
				day[b] = Math.min(day[b], day[a] + 1);
				if (mistake === 'two-way links') day[a] = Math.min(day[a], day[b] + 1);
			}
		}
		return list(day.flatMap((time, venue) => (mistake === 'all arrivals' ? time <= d : time === d) ? [venue] : []));
	}, ['two-way links', 'all arrivals']);
});

test('a repeated display, a first arrival and a shortest sequence give different answers', () => {
	verify('orbital-console', (input, mistake) => {
		const [n, start, k, target] = numbers(input);
		// Count all walks of each length. First nonzero count gives shortest walks.
		let counts = new Map([[start, 1n]]);
		const seen = new Set();
		let exact, first, ways;
		for (let i = 0; i <= Math.max(k, n - 1); i++) {
			if (i === k) {
				const values = [...counts.keys()].sort((a, b) => a - b);
				exact = list(values.filter(x => mistake !== 'global visited' || !seen.has(x)));
				first = list(values.filter(x => mistake === 'count returns' || !seen.has(x)));
			}
			ways ??= counts.get(target);
			if (ways && i >= k) break;
			const next = new Map();
			for (const [x, count] of counts) {
				seen.add(x);
				const moves = [(x + 1) % n, (x + n - 1) % n, (x * 2) % n];
				for (const y of mistake === 'merge buttons' ? new Set(moves) : moves) {
					next.set(y, (next.get(y) ?? 0n) + count);
				}
			}
			counts = next;
		}
		return [exact, first, ways].join('\n');
	}, ['global visited', 'count returns', 'merge buttons']);
});
