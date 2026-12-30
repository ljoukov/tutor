"""Check the Q1 transfer exercises against reference counts and small direct models.

Run with python3 scripts/check-practice1.py. Node loads the actual authored cases.
"""

from collections import Counter
from functools import cache
from itertools import combinations_with_replacement, permutations, product

from practice_data import practice


def tile_frontier(base, depth):
    assert 2 <= base <= 4 and 1 <= depth <= 6
    side = base**depth

    def letters(row, column):
        seen = set()
        for _ in range(depth):
            row, r = divmod(row, base)
            column, c = divmod(column, base)
            seen.add((r, c))
        return seen

    # Tiles in the same first block always share their first letter.
    degree = Counter()
    block = side // base
    for edge in range(block, side, block):
        for t in range(side):
            for a, b in [((edge - 1, t), (edge, t)), ((t, edge - 1), (t, edge))]:
                if letters(*a).isdisjoint(letters(*b)):
                    degree[a] += 1
                    degree[b] += 1
    return len(degree), sum(value >= 2 for value in degree.values())


@cache
def parades(n, front, back):
    assert 1 <= n <= 50 and 0 <= front <= n and 0 <= back <= n
    # A zero allows any value at that end. Each reversed group of length
    # at least two starts above its last number, so no second cut is possible.
    if n == 1:
        return 1
    return sum(
        parades(cut, 0, front) * parades(n - cut, back - cut if back else 0, 0)
        for cut in range(1, n)
        if front <= cut and (not back or back > cut)
    )


def first_stream_match(target):
    assert 1 <= len(target) <= 18 and target.isdecimal() and target[0] != '0'
    size = len(target)
    before = 0
    best = None
    for width in range(1, size + 1):
        start = 10 ** (width - 1)
        for length in range(1, width + 1):
            tail = int(target[:length])
            # Try a change of width separately. Otherwise the visible prefix
            # of the next integer gives a lower bound for the first integer.
            candidates = [10 * start - 1]
            prefix = target[length:length + width]
            if not prefix:
                candidates.append(tail)
            elif prefix[0] != '0':
                low = max(start, int(prefix.ljust(width, '0')) - 1)
                candidates.append(low + (tail - low) % 10**length)
            for number in candidates:
                if number >= 10 * start:
                    continue
                text = str(number)[-length:]
                touched = 1
                while len(text) < size:
                    text += str(number + touched)
                    touched += 1
                if text.startswith(target):
                    pos = before + (number - start) * width + width - length + 1
                    if best is None or pos < best[0]:
                        best = pos, touched
        before += 9 * start * width
    return best


def fibonacci_budgets(low, high, k, forbidden):
    assert 0 <= low <= high <= 10**18 and 0 <= k <= 40 and 1 <= forbidden <= 80
    values = [0, 1, 2]
    while len(values) <= 81:
        values.append(values[-1] + values[-2])

    @cache
    def count(n, picks, budget):
        if budget < 0:
            return 0
        if picks == 0:
            return 1
        if n < 2 * picks - 1:
            return 0
        # Without term n, even the largest legal sum is below values[n].
        ways = count(n - 1, picks, min(budget, values[n] - 1))
        if n != forbidden:
            ways += count(n - 2, picks - 1, budget - values[n])
        return ways

    def through(limit):
        return count(80, k, min(limit, values[81] - 1))

    return (through(high) - through(low - 1),)


def apex_switches(n):
    assert 1 <= n <= 10**18
    # Coefficients of (-1 - x) ** (n - 1) modulo 3. For a ternary
    # digit of 2, the three coefficients before the sign are 1, 2, 1.
    rounds = n - 1
    green, blue = (0, 1) if rounds % 2 else (1, 0)
    while rounds:
        rounds, digit = divmod(rounds, 3)
        if digit == 1:
            green, blue = 2 * green, 2 * blue
        elif digit == 2:
            green, blue = 2 * green + blue, green + 2 * blue
    return n - green - blue, green, blue


def check_small_instances():
    for base in range(2, 5):
        board = {(0, 0): set()}
        for depth in range(1, 4):
            board = {
                (r * base + i, c * base + j): letters | {base * i + j}
                for (r, c), letters in board.items()
                for i, j in product(range(base), repeat=2)
            }
            degrees = [
                sum(p in board and not letters & board[p] for p in
                    [(r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)])
                for (r, c), letters in board.items()
            ]
            assert tile_frontier(base, depth) == tuple(sum(d >= k for d in degrees) for k in (1, 2))

    def valid(row):
        return len(row) == 1 or any(
            max(row[:i]) < min(row[i:]) and valid(row[:i][::-1]) and valid(row[i:][::-1])
            for i in range(1, len(row))
        )

    for n in range(1, 9):
        counts = Counter()
        for row in permutations(range(1, n + 1)):
            if valid(row):
                counts[row[0], 0] += 1
                counts[row[0], row[-1]] += 1
        for a, b in product(range(1, n + 1), range(n + 1)):
            assert parades(n, a, b) == counts[a, b]

    words = list(map(str, range(1, 10001)))
    stream = ''.join(words)
    owners = [i for i, word in enumerate(words) for _ in word]
    for word in words:
        pos = stream.index(word)
        touched = owners[pos + len(word) - 1] - owners[pos] + 1
        assert first_stream_match(word) == (pos + 1, touched)

    # Through 21 only the first seven vouchers can contribute.
    for forbidden in range(1, 9):
        options = [
            (sum(bits), sum(b * v for b, v in zip(bits, (1, 2, 3, 5, 8, 13, 21))))
            for bits in product((0, 1), repeat=7)
            if not (bits + (0,))[forbidden - 1] and not any(a and b for a, b in zip(bits, bits[1:]))
        ]
        for low, high in combinations_with_replacement(range(22), 2):
            totals = Counter(k for k, value in options if low <= value <= high)
            for k in range(5):
                assert fibonacci_budgets(low, high, k, forbidden) == (totals[k],)

    for n in range(1, 41):
        colours = Counter()
        for i in range(n):
            row = 'R' * i + 'G' + 'R' * (n - 1 - i)
            while len(row) > 1:
                row = ''.join(a if a == b else next(c for c in 'RGB' if c not in (a, b))
                              for a, b in zip(row, row[1:]))
            colours[row] += 1
        assert apex_switches(n) == tuple(colours[c] for c in 'RGB')


def check_bank():
    solvers = {
        'tile-frontier': tile_frontier,
        'prefix-parades': lambda *args: (parades(*args),),
        'first-stream-match': first_stream_match,
        'fibonacci-budgets': fibonacci_budgets,
        'apex-switches': apex_switches,
    }
    for question in practice(1):
        name = question['id']
        solve = solvers.pop(name)
        cases = question['examples'] + question['tests']
        for case in cases:
            raw = case['input']
            if name == 'prefix-parades':
                assert int(raw.split()[1]) > 0
            result = solve(raw) if name == 'first-stream-match' else solve(*map(int, raw.split()))
            actual = ' '.join(map(str, result))
            assert actual == case['output'], (name, raw, actual, case['output'])
        print(f'{name}: {len(cases)} cases passed')
    assert not solvers


if __name__ == '__main__':
    check_small_instances()
    check_bank()
