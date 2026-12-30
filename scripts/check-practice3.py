"""Check the Q3 technique exercises with reference solutions and tiny exhaustive lists."""

from collections import Counter
from functools import cache
from itertools import combinations, permutations, product

from practice_data import practice


def trails(data):
    header, *table = data.splitlines()
    n, start, finish = map(int, header.split())
    assert 2 <= n <= 10 and 1 <= start <= n and 1 <= finish <= n and start != finish
    assert len(table) == n and all(len(row) == n and set(row) <= {"0", "1"} for row in table)
    assert all(row[i] == "0" and row == "".join(col[i] for col in table) for i, row in enumerate(table))
    neighbours = [{j for j, bit in enumerate(row) if bit == "1"} for row in table]

    def visit(stop, stamped):
        if stop == finish - 1:
            return 1
        return sum(visit(j, stamped | {j}) for j in neighbours[stop] - stamped)

    return str(visit(start - 1, {start - 1}))


def shunting(data):
    tracks, rounds = data.splitlines()
    assert len(tracks.split()) == 4 and 0 <= int(rounds) <= 40
    start = tuple("" if word == "-" else word for word in tracks.split())
    wagons = sorted("".join(start))
    assert wagons and wagons == list("ABCDEFGH"[:len(wagons)]) and max(map(len, start)) <= 2
    states = {start}
    for _ in range(int(rounds)):
        reached = set()
        for state in states:
            for i, stack in enumerate(state):
                if stack:
                    for j in (i - 1, i + 1):
                        if 0 <= j < 4 and len(state[j]) < 2:
                            new = list(state)
                            new[j] += stack[-1]
                            new[i] = stack[:-1]
                            reached.add(tuple(new))
        states = reached
    return str(len(states))


def bookings(data):
    header, order = data.splitlines()
    n, k = map(int, header.split())
    slots = list(map(int, order.split()))
    assert 1 <= n <= 60 and 0 <= k <= n and sorted(slots) == list(range(1, n + 1))
    counts = [1] + [0] * k
    for start, crew in enumerate(slots):
        end = start + 1
        while end < n and slots[end] < crew:
            end += 1
        # The crew may request its own slot or any slot strictly before end
        # that the earlier crews have already filled to its right.
        alternatives = end - start - 1
        counts = [c * alternatives + (counts[i - 1] if i else 0) for i, c in enumerate(counts)]
    return str(counts[k])


def signal(data):
    length, prefix = data.split()
    length = int(length)
    assert 1 <= length <= 160 and 1 <= len(prefix) <= 40
    if prefix == "-":
        prefix = ""
    flags = {"A": (2, "red"), "B": (3, "red"), "C": (5, "yellow"), "D": (7, "blue")}

    @cache
    def ends(remaining, last):
        if not remaining:
            return "", ""
        children = []
        for flag, (width, colour) in flags.items():
            if width <= remaining and colour != last:
                pair = ends(remaining - width, colour)
                if pair:
                    children.append((flag + pair[0], flag + pair[1]))
        if children:
            return children[0][0], children[-1][1]

    previous = None
    for letter in prefix:
        weight, colour = flags[letter]
        if previous == colour:
            return "NONE"
        previous = colour
        length -= weight
    boundaries = ends(length, previous)
    return "\n".join(prefix + word for word in boundaries) if boundaries else "NONE"


def fanfares(data):
    header, values = data.splitlines()
    m, total = map(int, header.split())
    beats = list(map(int, values.split()))
    assert 1 <= m <= 8 and len(beats) == m and 1 <= total <= 120 and all(1 <= x <= 20 for x in beats)

    @cache
    def stats(remaining, last):
        if not remaining:
            return 0, 0, 0, 0
        parts = []
        for i, value in enumerate(beats):
            if i != last and value <= remaining:
                child = stats(remaining - value, i)
                if child:
                    parts.append(child)
        if not parts:
            return None
        candidates = [(gap, count) for _, _, gap, count in parts]
        candidates.extend((abs(a[1] - b[0]), 1) for a, b in zip(parts, parts[1:]))
        best = max(gap for gap, _ in candidates)
        ties = sum(count for gap, count in candidates if gap == best)
        return parts[0][0] + 1, parts[-1][1] + 1, best, ties

    result = stats(total, -1)
    return f"{result[2]} {result[3]}" if result else "0 0"


def beacons(data):
    base, n, k = map(int, data.split())
    assert 2 <= base <= 10 and 1 <= n <= 100 and 0 <= k <= n

    @cache
    def block(left, last, rises):
        if not left:
            return ("", "", 0) if rises == 1 else None
        first = previous = None
        pairs = 0
        for digit in range(base):
            new = rises + (digit > last)
            if new > 1:
                continue
            child = block(left - 1, digit, new)
            if child:
                low, high, count = child
                low = str(digit) + low
                if first is None:
                    first = low
                else:
                    pairs += sum(a != b for a, b in zip(previous, low)) == k
                previous = str(digit) + high
                pairs += count
        if first is not None:
            return first, previous, pairs

    answer = block(n, base, 0)
    return str(answer[2] if answer else 0)


SOLVERS = {
    "one-use-trails": trails,
    "shunting-rounds": shunting,
    "studio-bookings": bookings,
    "signal-book-ends": signal,
    "neighbouring-fanfares": fanfares,
    "beacon-differences": beacons,
}


def check_small():
    # For every five-stop graph, test every ordering of intermediate stops.
    paths = [(0, *middle, 4) for length in range(4) for middle in permutations(range(1, 4), length)]
    for bits in product("01", repeat=10):
        table = [["0"] * 5 for _ in range(5)]
        for (i, j), bit in zip(combinations(range(5), 2), bits):
            table[i][j] = table[j][i] = bit
        total = sum(all(table[a][b] == "1" for a, b in zip(path, path[1:])) for path in paths)
        assert int(trails("5 1 5\n" + "\n".join(map("".join, table)))) == total

    # Trace individual move sequences in place, including immediate reversals.
    def walk(lines, steps):
        if steps == 0:
            yield tuple(map(tuple, lines))
            return
        for a in range(3):
            for src, dst in [(a, a + 1), (a + 1, a)]:
                if lines[src] and len(lines[dst]) < 2:
                    lines[dst].append(lines[src].pop())
                    yield from walk(lines, steps - 1)
                    lines[src].append(lines[dst].pop())

    for sizes in product(range(3), repeat=4):
        if 1 <= sum(sizes) <= 3:
            labels = iter("ABC")
            lines = [[next(labels) for _ in range(size)] for size in sizes]
            tracks = " ".join("".join(row) or "-" for row in lines)
            for k in range(5):
                assert int(shunting(f"{tracks}\n{k}")) == len(set(walk(lines, k)))

    # Simulate every possible list of requests before grouping by final order.
    for n in range(1, 6):
        ways = Counter()
        for requests in product(range(n), repeat=n):
            slots = [0] * n
            matched = 0
            for crew, request in enumerate(requests, 1):
                free = [i for i in range(request + 1) if not slots[i]]
                if not free:
                    break
                slots[max(free)] = crew
                matched += max(free) == request
            else:
                ways[tuple(slots), matched] += 1
        for final in permutations(range(1, n + 1)):
            for k in range(n + 1):
                data = f"{n} {k}\n" + " ".join(map(str, final))
                assert int(bookings(data)) == ways[final, k]

    # List every short word before filtering. Six flags need at least 21 units.
    signals = []
    for size in range(1, 6):
        for letters in product("ABCD", repeat=size):
            colours = "".join(letters).replace("B", "A")
            if all(a != b for a, b in zip(colours, colours[1:])):
                signals.append(("".join(letters), sum([2, 3, 5, 7]["ABCD".index(c)] for c in letters)))
    for length in range(1, 21):
        for prefix in ["", "A", "D", "BC", "AB", "CAD"]:
            words = sorted(w for w, value in signals if value == length and w.startswith(prefix))
            expected = words[0] + "\n" + words[-1] if words else "NONE"
            assert signal(f"{length} {prefix or '-'}") == expected

    for beats in product(range(1, 4), repeat=3):
        words = [[] for _ in range(7)]
        for size in range(1, 7):
            for seq in product(range(3), repeat=size):
                value = sum(beats[i] for i in seq)
                if value <= 6 and all(a != b for a, b in zip(seq, seq[1:])):
                    words[value].append(seq)
        for total in range(1, 7):
            seqs = sorted(words[total])
            gaps = [abs(len(a) - len(b)) for a, b in zip(seqs, seqs[1:])]
            largest = max(gaps, default=0)
            data = f"3 {total}\n" + " ".join(map(str, beats))
            assert fanfares(data) == f"{largest} {gaps.count(largest)}"

    for base in range(2, 5):
        for size in range(1, 8):
            words = [w for w in product(range(base), repeat=size)
                     if sum(a < b for a, b in zip(w, w[1:])) == 1]
            gaps = Counter(sum(a != b for a, b in zip(x, y)) for x, y in zip(words, words[1:]))
            for k in range(size + 1):
                assert int(beacons(f"{base} {size} {k}")) == gaps[k]


if __name__ == "__main__":
    check_small()
    questions = practice(3)
    assert {q["id"] for q in questions} == SOLVERS.keys()
    for question in questions:
        solve = SOLVERS[question["id"]]
        cases = question["examples"] + question["tests"]
        for case in cases:
            answer = solve(case["input"])
            assert answer == case["output"], (question["id"], case, answer)
        print(f'{question["id"]} passed {len(cases)} examples and grading cases')
