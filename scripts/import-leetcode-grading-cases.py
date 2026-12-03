#!/usr/bin/env python3
"""Recheck and select BIO stdin/stdout cases from NeuLab's public LeetCode dataset."""

import argparse
import ast
from collections import Counter, deque
from functools import lru_cache
from itertools import accumulate, combinations, product
import json
from math import comb
from pathlib import Path
import re
import sys

DATASET = "https://huggingface.co/datasets/neulab/leetcode"
REVISION = "8e23d9834838578f0a5c52ca1bbb6873d0002fad"
DESTINATION = Path(__file__).resolve().parents[1] / "src/lib/curriculum/coverage/leetcode-grading-cases.json"
MAX_BROWSER_CASE_BYTES = 512


class OutsideProblem(ValueError):
    """The case uses a rule or value outside the local problem's contract."""


def require(condition):
    if not condition:
        raise OutsideProblem()


def integer(value, low, high):
    return type(value) is int and low <= value <= high


def integers(values, lengths, bounds):
    return (
        isinstance(values, list) and integer(len(values), *lengths)
        and all(integer(value, *bounds) for value in values)
    )


def line(values):
    return " ".join(map(str, values))


def grid(rows):
    return line((len(rows), len(rows[0]))) + "\n" + "\n".join(map(line, rows))


def valid_grid(rows, dimension_limit, bounds):
    return (
        isinstance(rows, list) and integer(len(rows), 1, dimension_limit)
        and isinstance(rows[0], list)
        and all(integers(row, (len(rows[0]), len(rows[0])), bounds) for row in rows)
        and integer(len(rows[0]), 1, dimension_limit)
    )


def yes_no(value):
    return "YES" if value else "NO"


def adjacent(row, col, height, width):
    for r, c in ((row - 1, col), (row + 1, col), (row, col - 1), (row, col + 1)):
        if 0 <= r < height and 0 <= c < width:
            yield r, c


def plus_one(args, provided):
    digits, = args
    require(integers(digits, (1, 100), (0, 9)) and (digits[0] != 0 or len(digits) == 1))
    return f"{len(digits)}\n{line(digits)}", line(provided), line(str(int("".join(map(str, digits))) + 1))


def climbing_stairs(args, provided):
    steps, = args
    require(integer(steps, 1, 45))
    ways = sum(comb(steps - twos, twos) for twos in range(steps // 2 + 1))
    return str(steps), str(provided), str(ways)


def subsets(args, provided):
    numbers, = args
    require(integers(numbers, (1, 10), (-10, 10)))
    lengths = range(len(numbers) + 1)
    canonical = [
        subset for length in lengths
        for subset in sorted(set(combinations(sorted(numbers), length)))
    ]
    published = sorted((tuple(sorted(subset)) for subset in provided), key=lambda subset: (len(subset), subset))
    def format_subsets(items):
        return "\n".join(line(item) or "EMPTY" for item in items)

    return line(numbers), format_subsets(published), format_subsets(canonical)


def decode_string(args, provided):
    code, = args
    require(isinstance(code, str) and re.fullmatch(r"[a-z0-9\[\]]{1,30}", code))

    def expand(match):
        times = int(match[1])
        require(integer(times, 1, 300))
        return match[2] * times

    decoded = code
    while "[" in decoded:
        decoded, updates = re.subn(r"([0-9]+)\[([a-z]+)\]", expand, decoded)
        require(updates and len(decoded) <= 10_040)
    require(re.fullmatch(r"[a-z]{1,10000}", decoded))
    return code, provided, decoded


def target_sum(args, provided):
    numbers, target = args
    require(integers(numbers, (1, 20), (0, 1000)) and sum(numbers) <= 1000 and integer(target, -1000, 1000))
    totals = {0: 1}
    for number in numbers:
        counts = Counter()
        for total, ways in totals.items():
            counts[total + number] += ways
            counts[total - number] += ways
        totals = counts
    return f"{len(numbers)} {target}\n{line(numbers)}", str(provided), str(totals.get(target, 0))


def courier_returns(args, provided):
    route, = args
    require(isinstance(route, str) and re.fullmatch(r"[UDLR]{1,20000}", route))
    require(type(provided) is bool)
    return route, yes_no(provided), yes_no(route.count("U") == route.count("D") and route.count("L") == route.count("R"))


def flood_fill(args, provided):
    image, row, col, colour = args
    require(valid_grid(image, 50, (0, 65_535)))
    height, width = len(image), len(image[0])
    require(integer(row, 0, height - 1) and integer(col, 0, width - 1) and integer(colour, 0, 65_535))
    original = image[row][col]
    reached = {(row, col)}
    queue = deque(reached)
    while queue:
        for r, c in adjacent(*queue.popleft(), height, width):
            if (r, c) not in reached and image[r][c] == original:
                reached.add((r, c))
                queue.append((r, c))
    result = [" ".join(str(colour if (r, c) in reached else v) for c, v in enumerate(values)) for r, values in enumerate(image)]
    return grid(image) + "\n" + line((row, col, colour)), "\n".join(map(line, provided)), "\n".join(result)


def keys_and_rooms(args, provided):
    rooms, = args
    n = len(rooms)
    require(integer(n, 2, 1000) and all(integers(keys, (0, n), (0, n - 1)) for keys in rooms))
    require(integer(sum(map(len, rooms)), 1, 3000) and all(len(keys) == len(set(keys)) for keys in rooms))
    require(type(provided) is bool)
    opened = {0}
    frontier = [0]
    while frontier:
        for key in rooms[frontier.pop()]:
            if key not in opened:
                opened.add(key)
                frontier.append(key)
    return str(n) + "\n" + "\n".join(line((len(keys), *keys)) for keys in rooms), yes_no(provided), yes_no(len(opened) == n)


def digit_set(args, provided):
    symbols, bound = args
    numbers = "".join(symbols)
    require(re.fullmatch(r"[1-9]{1,9}", numbers) and "".join(sorted(set(numbers))) == numbers and integer(bound, 1, 10**9))
    target = str(bound)
    count = sum(len(numbers) ** digits for digits in range(1, len(target)))
    for offset, digit in enumerate(target):
        count += sum(candidate < digit for candidate in numbers) * len(numbers) ** (len(target) - offset - 1)
        if digit not in numbers:
            break
    else:
        count += 1
    return numbers + "\n" + target, str(provided), str(count)


def repeating_route(args, provided):
    tape, = args
    require(isinstance(tape, str) and re.fullmatch(r"[GLR]{1,100}", tape))
    require(type(provided) is bool)
    location, heading = 0j, 1j
    for instruction in tape * 4:
        if instruction == "G":
            location += heading
        else:
            heading *= 1j if instruction == "L" else -1j
    return tape, yes_no(provided), yes_no(location == 0)


def tic_tac_toe(args, provided):
    moves, = args
    require(integer(len(moves), 1, 9) and all(integers(move, (2, 2), (0, 2)) for move in moves))
    cells = list(map(tuple, moves))
    require(len(set(cells)) == len(cells))
    lines = (
        [{(r, c) for r in range(3)} for c in range(3)]
        + [{(r, c) for c in range(3)} for r in range(3)]
        + [{(i, i) for i in range(3)}, {(i, 2 - i) for i in range(3)}]
    )
    players = [set(), set()]
    answer = "Draw" if len(cells) == 9 else "Pending"
    for turn, move in enumerate(cells):
        own = players[turn % 2]
        own.add(move)
        if any(triple <= own for triple in lines):
            require(turn == len(cells) - 1)
            answer = "AB"[turn % 2]
            break
    return str(len(cells)) + "\n" + "\n".join(map(line, cells)), provided, answer


@lru_cache(maxsize=None)
def flip_distances(height, width):
    flips = [
        sum(1 << (r * width + c) for r, c in [(row, col), *adjacent(row, col, height, width)])
        for row in range(height) for col in range(width)
    ]
    distances = {0: 0}
    queue = deque([0])
    while queue:
        state = queue.popleft()
        for flip in flips:
            neighbour = state ^ flip
            if neighbour not in distances:
                distances[neighbour] = distances[state] + 1
                queue.append(neighbour)
    return distances


def minimum_flips(args, provided):
    board, = args
    require(valid_grid(board, 3, (0, 1)))
    state = sum(cell << i for i, cell in enumerate(cell for row in board for cell in row))
    expected = flip_distances(len(board), len(board[0])).get(state, -1)
    return grid(board), str(provided), str(expected)


def happy_strings(args, provided):
    length, rank = args
    require(integer(length, 1, 10) and integer(rank, 1, 100))
    candidates = (values for values in product("abc", repeat=length) if all(a != b for a, b in zip(values, values[1:])))
    expected = next(("".join(values) for i, values in enumerate(candidates, 1) if i == rank), "")
    return line(args), provided, expected


def running_sum(args, provided):
    changes, = args
    require(integers(changes, (1, 1000), (-1_000_000, 1_000_000)))
    return f"{len(changes)}\n{line(changes)}", line(provided), line(accumulate(changes))


def bracket_depth(args, provided):
    formula, = args
    require(isinstance(formula, str) and re.fullmatch(r"[0-9+*/()\-]{1,100}", formula))
    levels = list(accumulate(1 if char == "(" else -1 if char == ")" else 0 for char in formula))
    require(levels[-1] == 0 and min(levels) >= 0)
    return formula, str(provided), str(max(levels))


def last_two_digits(args, provided):
    value, = args
    require(isinstance(value, str) and re.fullmatch(r"[0-9]{3,100}", value))
    require(type(provided) is bool)
    digits = list(map(int, value))
    rounds = len(digits) - 2
    difference = sum(comb(rounds, i) * (digits[i] - digits[i + 1]) for i in range(rounds + 1))
    return value, yes_no(provided), yes_no(difference % 10 == 0)


ADAPTERS = {
    "plus-one": ("counter-wheels", plus_one),
    "climbing-stairs": ("lc-70-climbing-stairs", climbing_stairs),
    "subsets-ii": ("lc-90-subsets-ii", subsets),
    "decode-string": ("lc-394-decode-string", decode_string),
    "target-sum": ("lc-494-target-sum", target_sum),
    "robot-return-to-origin": ("courier-returns", courier_returns),
    "flood-fill": ("lc-733-flood-fill", flood_fill),
    "keys-and-rooms": ("lc-841-keys-and-rooms", keys_and_rooms),
    "numbers-at-most-n-given-digit-set": ("lc-902-digit-set", digit_set),
    "robot-bounded-in-circle": ("repeating-route", repeating_route),
    "find-winner-on-a-tic-tac-toe-game": ("lc-1275-tic-tac-toe", tic_tac_toe),
    "minimum-number-of-flips-to-convert-binary-matrix-to-zero-matrix": ("lc-1284-minimum-flips", minimum_flips),
    "the-k-th-lexicographical-string-of-all-happy-strings-of-length-n": ("lc-1415-happy-strings", happy_strings),
    "running-sum-of-1d-array": ("score-after-each-round", running_sum),
    "maximum-nesting-depth-of-the-parentheses": ("deepest-brackets", bracket_depth),
    "check-if-digits-are-equal-in-string-after-operations-i": ("last-two-digits", last_two_digits),
}

# Explicit inputs selected for the browser judge. The remainder is audited offline.
SELECTED = {
    'counter-wheels': [
        '76\n1 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9',
        '5\n2 0 0 0 0',
        '5\n5 6 7 8 9',
    ],
    'courier-returns': [
        'UDLR',
        'LDRRLU',
        'LUDD',
    ],
    'deepest-brackets': [
        '(1+(((2+((3+((4+((5+((6+((7+((8+((9+(10)))))))))))))))))))',
        '((1+((2+3)*4))+(((5-6)+7)+((8+9)*10)))+(((11+(12*13))+14)+15)',
        '()()()',
    ],
    'last-two-digits': [
        '123321',
        '100100',
        '98765432101234567890',
    ],
    'lc-70-climbing-stairs': [
        '5',
        '20',
        '40',
    ],
    'lc-90-subsets-ii': [
        '-1 -2 -3 -2 -1',
        '3 1 2 2 1',
        '0 0 0 0 0 0 0 0 0 0',
    ],
    'lc-394-decode-string': [
        '1[a1[b1[c]]]',
        '3[2[a]1[b]]2[3[c]4[d]]',
        '2[x2[y3[z]]]1[a]',
    ],
    'lc-494-target-sum': [
        '20 1\n0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1',
        '10 -5\n1 2 3 4 5 6 7 8 9 10',
        '20 250\n25 25 25 25 25 25 25 25 25 25 25 25 25 25 25 25 25 25 25 25',
    ],
    'lc-733-flood-fill': [
        '2 3\n0 0 0\n0 0 0\n0 0 0',
        '5 5\n1 1 1 1 1\n1 0 0 0 1\n1 0 1 0 1\n1 0 0 0 1\n1 1 1 1 1\n1 1 2',
        '3 3\n1 2 3\n4 5 6\n7 8 9\n1 1 10',
    ],
    'lc-841-keys-and-rooms': [
        '4\n1 1\n1 2\n0\n1 3',
        '4\n1 2\n1 3\n2 0 1\n0',
        '4\n1 1\n2 2 3\n1 3\n0',
    ],
    'lc-902-digit-set': [
        '456\n456',
        '5\n1000000000',
        '123456789\n1000000000',
    ],
    'lc-1275-tic-tac-toe': [
        '9\n0 0\n0 2\n2 2\n1 0\n1 2\n2 0\n2 1\n0 1\n1 1',
        '6\n0 0\n1 1\n0 1\n0 2\n1 0\n2 0',
        '7\n0 0\n1 1\n2 2\n1 0\n1 2\n2 0\n2 1',
    ],
    'lc-1284-minimum-flips': [
        '2 2\n1 1\n1 1',
        '3 3\n0 0 0\n0 1 0\n0 0 0',
        '3 3\n1 1 1\n1 0 1\n1 1 1',
    ],
    'lc-1415-happy-strings': [
        '10 1',
        '6 70',
        '4 25',
    ],
    'repeating-route': [
        'GGRRGG',
        'GRRG',
        'GRGL',
    ],
    'score-after-each-round': [
        '6\n1 -1 2 -2 3 -3',
        '10\n1000000 1000000 1000000 1000000 1000000 1000000 1000000 1000000 1000000 1000000',
        '4\n-1 -2 -3 -4',
    ],
}


def published_cases(problem):
    """Extract literals from the dataset's assertion format without executing it."""
    params = problem["metadata"]["canonical_parameter_names"]
    for assertion in ast.walk(ast.parse(problem["canonical_tests"]["source"])):
        if not isinstance(assertion, ast.Assert):
            continue
        test = assertion.test
        if isinstance(test, ast.Compare) and len(test.ops) == 1 and isinstance(test.ops[0], ast.Eq):
            call = test.left
            expected, = test.comparators
        elif isinstance(test, ast.Call) and isinstance(test.func, ast.Name) and test.func.id == "answers_match":
            call, expected = test.args
        else:
            raise ValueError("Unsupported dataset assertion")
        if not isinstance(call, ast.Call) or not isinstance(call.func, ast.Name) or call.func.id != "candidate":
            raise ValueError("Unsupported dataset call")
        if call.keywords:
            if call.args:
                raise ValueError("Mixed dataset arguments")
            args = {arg.arg: ast.literal_eval(arg.value) for arg in call.keywords}
            values = [args[param] for param in params]
        else:
            values = list(map(ast.literal_eval, call.args))
        yield values, ast.literal_eval(expected)


def load_inputs(paths):
    for path in paths:
        with path.open(encoding="utf-8") as rows:
            for row in rows:
                yield json.loads(row)


def recheck(problems):
    audit = Counter()
    matched = {}
    for problem in problems:
        if problem.get("language") != "python" or problem["task_id"] not in ADAPTERS:
            continue
        identifier, adapter = ADAPTERS[problem["task_id"]]
        if identifier in matched:
            raise ValueError(f"Duplicate source problem: {identifier}")
        verified = {}
        for arguments, expected in published_cases(problem):
            try:
                input_text, published, local = adapter(arguments, expected)
            except OutsideProblem:
                audit["outside local problem"] += 1
                continue
            if published != local:
                raise ValueError(f"{identifier}: independent answer disagrees for {input_text!r}")
            label = "duplicate source input" if input_text in verified else "verified"
            audit[label] += 1
            verified[input_text] = local
        matched[identifier] = verified
    missing = {identifier for identifier, _ in ADAPTERS.values()} - matched.keys()
    if missing:
        raise ValueError("Missing source problems: " + ", ".join(sorted(missing)))
    return matched, audit


def main():
    arguments = argparse.ArgumentParser(description=f"Recheck Python shards from {DATASET}/tree/{REVISION}/data")
    arguments.add_argument("shards", nargs="+", type=Path, help="Downloaded Python JSONL shards")
    mode = arguments.add_mutually_exclusive_group()
    mode.add_argument("--write", action="store_true", help="Regenerate the browser fixture file")
    mode.add_argument("--check", action="store_true", help="Compare against the current browser fixture file")
    mode.add_argument("--dump-verified", action="store_true", help="Print all checked unique pairs as JSON")
    args = arguments.parse_args()
    matched, audit = recheck(load_inputs(args.shards))
    total = sum(audit.values())
    print(f"Rechecked {total} published pairs across {len(matched)} problems: {dict(audit)}.", file=sys.stderr)
    if args.dump_verified:
        print(json.dumps(matched, indent=2, sort_keys=True))
        return
    if SELECTED.keys() != matched.keys() or any(not 1 <= len(inputs) <= 4 for inputs in SELECTED.values()):
        raise ValueError("Each adapted problem needs one to four selected cases")
    fixtures = {
        identifier: [{"input": text, "output": matched[identifier][text]} for text in inputs]
        for identifier, inputs in sorted(SELECTED.items())
    }
    if any(len((case["input"] + case["output"]).encode()) > MAX_BROWSER_CASE_BYTES
           for cases in fixtures.values() for case in cases):
        raise ValueError("Selected browser case exceeds the grading fixture budget")
    expected = json.dumps(fixtures, indent=2, ensure_ascii=False) + "\n"
    if args.write:
        DESTINATION.write_text(expected, encoding="utf-8")
    elif args.check:
        if DESTINATION.read_text(encoding="utf-8") != expected:
            raise SystemExit(f"{DESTINATION.name} differs from the independently verified case selection")
    else:
        print(expected, end="")


if __name__ == "__main__":
    main()
