"""Check the four technique prerequisites and their input bounds.

Run with python3 scripts/check-practice-steps.py.
"""

from itertools import combinations, combinations_with_replacement, product

from practice_data import practice


def mirror(ticket):
    n = len(ticket)
    assert 1 <= n <= 300 and ticket.isascii() and ticket.isdigit()
    return "".join(ticket[min(i, n - 1 - i)] for i in range(n))


def coins(data):
    buttons, target = data.split("\n")
    assert set(buttons) <= set("123456789") and "1" in buttons
    assert len(set(buttons)) == len(buttons) and 0 <= int(target) <= 5000
    values = list(map(int, buttons))
    best = [0]
    for total in range(1, int(target) + 1):
        best.append(1 + min(best[total - value] for value in values if value <= total))
    return str(best[-1])


def cube(rolls):
    assert 1 <= len(rolls) <= 100 and set(rolls) <= set("NESW")
    top, bottom, north, east, south, west = 1, 6, 2, 4, 5, 3
    trail = ""
    for direction in rolls:
        if direction == "N":
            top, north, bottom, south = south, top, north, bottom
        elif direction == "E":
            top, east, bottom, west = west, top, east, bottom
        elif direction == "S":
            top, south, bottom, north = north, top, south, bottom
        else:
            top, west, bottom, east = east, top, west, bottom
        trail += str(top)
    return trail


def booked(data):
    first, *rows = data.split("\n")
    n, k = map(int, first.split())
    assert 1 <= k <= n <= 100 and len(rows) == n
    counts = [0] * 49
    for row in rows:
        left, right = map(int, row.split())
        assert 1 <= left <= right <= 48
        for slot in range(left, right + 1):
            counts[slot] += 1
    return str(sum(count >= k for count in counts[1:]))


SOLVERS = {"mirror-prefix": mirror, "fewest-coins": coins, "cube-trail": cube, "booked-slots": booked}


def check_small():
    for n in range(1, 7):
        for digits in product("018", repeat=n):
            ticket = "".join(digits)
            assert mirror(ticket) == ticket[:(n + 1) // 2] + ticket[:n // 2][::-1]

        for steps in product("NESW", repeat=n):
            # The three opposite faces are determined by the sum of seven.
            top, north, east = 1, 2, 4
            trail = ""
            for step in steps:
                if step == "N":
                    top, north = 7 - north, top
                elif step == "E":
                    top, east = 7 - east, top
                elif step == "S":
                    top, north = north, 7 - top
                else:
                    top, east = east, 7 - top
                trail += str(top)
            assert cube("".join(steps)) == trail

    for extra in range(6):
        for others in combinations(range(2, 7), extra):
            values = (1, *others)
            buttons = "".join(map(str, values))
            # Enumerate actual collections in increasing order of their size.
            shortest = {}
            for count in range(13):
                for collection in combinations_with_replacement(values, count):
                    shortest.setdefault(sum(collection), count)
            for target in range(13):
                assert coins(f"{buttons}\n{target}") == str(shortest[target])

    intervals = list(combinations_with_replacement(range(1, 4), 2))
    for n in range(1, 4):
        for bookings in product(intervals, repeat=n):
            body = "".join(f"\n{left} {right}" for left, right in bookings)
            coverage = [sum(left <= i <= right for left, right in bookings) for i in range(1, 4)]
            for k in range(1, n + 1):
                assert booked(f"{n} {k}{body}") == str(sum(count >= k for count in coverage))


if __name__ == "__main__":
    check_small()
    questions = practice("steps")
    assert {q["id"] for q in questions} == SOLVERS.keys()
    for question in questions:
        solve = SOLVERS[question["id"]]
        cases = question["examples"] + question["tests"]
        for case in cases:
            answer = solve(case["input"])
            assert answer == case["output"], (question["id"], case, answer)
        print(f'{question["id"]} passed {len(cases)} examples and grading cases')
