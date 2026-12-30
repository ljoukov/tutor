"""Check the Question 2 technique exercises against reference walks and tiny enumerations."""

from itertools import product
from math import isqrt
from string import ascii_uppercase

from practice_data import practice


def parity_switches(text):
    first, *panels = text.splitlines()
    n, station, steps = first.split()
    names = ascii_uppercase[:int(n)]
    assert 2 <= int(n) == len(panels) <= 26 and len(station) == 1 and station in names
    assert 0 <= int(steps) <= 100000
    switches = {}
    for name, line in zip(names, panels):
        exits, bits = line.split()
        assert len(bits) == len(exits) and set(bits) <= set("01")
        assert set(exits) <= set(names) - {name} and exits == "".join(sorted(set(exits)))
        switches[name] = dict(zip(exits, map(int, bits)))

    for move in range(int(steps) + 1):
        panel = switches[station]
        exits = list(panel)
        index = 0
        if sum(panel.values()) % 2:
            first_odd = next(i for i, dest in enumerate(exits) if panel[dest] % 2)
            index = min(first_odd + 1, len(exits) - 1)
        dest = exits[index]
        if move == int(steps):
            lights = ["".join(str(v % 2) for v in row.values()) for row in switches.values()]
            return "\n".join([station + " " + dest] + lights)
        panel[dest] += 1
        station = dest


def drifting_trail(text):
    lifetime, tape = text.split()
    lifetime = int(lifetime)
    assert 1 <= lifetime <= 64 and 1 <= len(tape) <= 12 and set(tape) <= set("FLR")
    position, heading = 0j, 1j
    marks, seen = [], {}
    for count in range(2001):
        phase = count % len(tape)
        state = (phase, heading, tuple(p - position for p in marks))
        if state in seen:
            earlier, old = seen[state]
            delta = position - old
            return f"REPEAT {earlier} {count} {int(delta.real)} {int(delta.imag)}"
        seen[state] = count, position
        heading *= {"F": 1, "L": 1j, "R": -1j}[tape[phase]]
        for _ in range(4):
            if position + heading not in marks:
                marks.append(position)
                position += heading
                if len(marks) == lifetime:
                    marks.pop(0)
                break
            heading *= -1j
        else:
            return f"STOP {count}"
    raise ValueError("Trail exceeds the promised time to stop or repeat")


def triangle_patrol(text):
    n, distances = text.splitlines()
    moves = list(map(int, distances.split()))
    assert 1 <= len(moves) == int(n) <= 64 and all(0 <= d <= 10**9 for d in moves)
    rim = [((0, 0), (0, 1)), ((0, 1), (1, 0)), ((1, 0), (0, 0))]
    flags = [rim[0], rim[0]]
    for turn, distance in enumerate(moves):
        i = rim.index(flags[turn % 2])
        a, b = rim[i]
        flags[turn % 2] = rim[(i + distance) % len(rim)]
        # Rotate a -> b left by 60 degrees in the oblique coordinate system.
        dx, dy = b[0] - a[0], b[1] - a[1]
        tip = a[0] - dy, a[1] + dx + dy
        # Starting at the new tip, the old rim runs from b back to a.
        rim = [(tip, b)] + rim[i + 1:] + rim[:i] + [(a, tip)]
        for j in range(1, len(rim)):
            if rim[j][0] == tip:
                # Two circuits meet here. Keep the clockwise one (negative
                # signed area), discarding a sealed hole or a doubled edge.
                area = sum(x * v - y * u for (x, y), (u, v) in rim[:j])
                rim = rim[:j] if area < 0 else rim[j:]
                break
        reset = min(rim, key=lambda edge: (-edge[0][1], edge[0][0]))
        flags = [edge if edge in rim else reset for edge in flags]
    return "\n".join([str(len(rim))] + [" ".join(map(str, a + b)) for a, b in flags])


def three_stamps(text):
    lines = iter(text.splitlines())
    sides = (1, -1, 1j, -1j)

    def read_stamp():
        h, w = map(int, next(lines).split())
        assert 1 <= h <= 5 and 1 <= w <= 5
        rows = [next(lines) for _ in range(h)]
        assert all(len(row) == w and set(row) <= set("#.") for row in rows)
        cells = {x + y * 1j for y, row in enumerate(rows) for x, ch in enumerate(row) if ch == "#"}
        assert 1 <= len(cells) <= 5
        connected = {next(iter(cells))}
        for _ in range(len(cells) - 1):
            connected |= {p + d for p in connected for d in sides} & cells
        assert connected == cells
        return cells

    def join(first, second):
        results = set()
        offsets = {p + d - q for p in first for d in sides for q in second}
        for delta in offsets:
            moved = {p + delta for p in second}
            if first.isdisjoint(moved):
                union = first | moved
                origin = min(z.real for z in union) + min(z.imag for z in union) * 1j
                results.add(frozenset(z - origin for z in union))
        return results

    a, b, c = read_stamp(), read_stamp(), read_stamp()
    assert next(lines, None) is None
    # A connected print must have either A-B or A-C contact, possibly both.
    ab = {shape for pair in join(a, b) for shape in join(pair, c)}
    ac = {shape for pair in join(a, c) for shape in join(pair, b)}
    return f"{len(ab | ac)} {len(ac - ab)}"


def prefix_families(text):
    n, length, target = map(int, text.split())
    assert 1 <= n <= 4 and 1 <= length <= 64 and 1 <= target <= 3000000
    # Each word records the primitive lookups in evaluation order. Different
    # trees can give identical words, so keep duplicates until counting prefixes.
    words = {1: list("EOT")}
    for size in range(2, n + 1):
        words[size] = [r + l + r for k in range(1, size) for l in words[k] for r in words[size - k]]

    def value(word, index):
        for op in word:
            if op == "T":
                index = (isqrt(8 * index - 7) + 1) // 2
            else:
                index = 2 * index - (op == "O")
        return index

    matches = []
    for group in words.values():
        for word in group:
            prefix = tuple(value(word, i) for i in range(1, length + 1))
            if target in prefix:
                matches.append(prefix)
    return f"{len(matches)} {len(set(matches))}"


def check_small():
    # All eight possible panels at the centre of a star, in binary order.
    for bits, dest in enumerate("BDDBCBBC"):
        panel = f"{bits:03b}"
        assert parity_switches(f"4 A 0\nBCD {panel}\nA 0\nA 0\nA 0") == f"A {dest}\n{panel}\n0\n0\n0"

    # With no surviving marks, whole laps of the tape rotate the displacement.
    # A quarter-turn needs four laps and a half-turn needs two to face north.
    for length in range(1, 5):
        for tape in product("LFR", repeat=length):
            direction, x, y = 0, 0, 0
            for letter in tape:
                direction = (direction + "LFR".index(letter) - 1) % 4
                x += (0, 1, 0, -1)[direction]
                y += (1, 0, -1, 0)[direction]
            if direction:
                x = y = 0
            laps = (1, 4, 2, 4)[direction]
            assert drifting_trail("1 " + "".join(tape)) == f"REPEAT 0 {length * laps} {x} {y}"

    # Blue always starts the second turn on the top edge of the first rhombus.
    # Both fills are fixed, leaving just the flags' positions to compare.
    edges = ["-1 2 0 1", "0 1 1 0", "1 0 0 0", "0 0 -1 1"]
    for red, blue in product(range(3), range(4)):
        assert triangle_patrol(f"2\n{red} {blue}") == f"5\n{edges[red]}\n{edges[blue]}"

    # Two single cells and a horizontal pair occupy at most four rows/columns.
    # Pin the pair at the origin and try all positions of the two single cells.
    def touches(p, q):
        return abs(p[0] - q[0]) + abs(p[1] - q[1]) == 1

    pair = {(0, 0), (1, 0)}
    cells = set(product(range(-3, 4), repeat=2)) - pair
    prints, adjacent = set(), set()
    for a, b in product(cells, repeat=2):
        contacts = [touches(a, b), any(touches(a, p) for p in pair), any(touches(b, p) for p in pair)]
        if a == b or sum(contacts) < 2:
            continue
        stamp = pair | {a, b}
        left, top = min(stamp)
        shape = frozenset((x - left, y - top) for x, y in stamp)
        prints.add(shape)
        if contacts[0]:
            adjacent.add(shape)
    assert three_stamps("1 1\n#\n1 1\n#\n1 2\n##") == f"{len(prints)} {len(prints - adjacent)}"

    # All expressions up to three letters using actual functions. Explicitly
    # include both possible bracketings and a list of repeated integers for T.
    repeated = [v for v in range(33) for _ in range(v)]
    base = [lambda i: i * 2, lambda i: i * 2 - 1, lambda i: repeated[i - 1]]

    def combine(left, right):
        return lambda i: right(left(right(i)))

    pairs = [combine(a, b) for a, b in product(base, repeat=2)]
    triples = [combine(a, b) for a, b in product(base, pairs)] + [combine(a, b) for a, b in product(pairs, base)]
    for length, target in product(range(1, 5), range(1, 10)):
        prefixes = [tuple(f(i + 1) for i in range(length)) for f in base + pairs + triples]
        matches = [p for p in prefixes if target in p]
        assert prefix_families(f"3 {length} {target}") == f"{len(matches)} {len(set(matches))}"


def check_bank():

    references = {
        "parity-switches": parity_switches, "drifting-trail": drifting_trail,
        "triangle-patrol": triangle_patrol, "three-stamps": three_stamps,
        "prefix-families": prefix_families,
    }
    for question in practice(2):
        name = question["id"]
        solve = references.pop(name)
        cases = question["examples"] + question["tests"]
        for case in cases:
            result = solve(case["input"])
            assert result == case["output"], (name, case, result)
        print(f"{name}: {len(cases)} cases passed")
    assert not references, f"Missing exercises: {list(references)}"


if __name__ == "__main__":
    check_small()
    check_bank()
