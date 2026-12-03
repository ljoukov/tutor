"""Validate and select independently generated Open R1 input/output cases.

Install pyarrow in a local virtual environment, then run this script. It emits
the supplement as JSON. Pass --all to inspect the complete generated sets for
the two problems offline. Original Codeforces judge cases are outside this
import.
"""

import argparse
from io import BytesIO
import json
from urllib.request import urlopen

import pyarrow.parquet as parquet


REVISION = "fbe3f6e903ee854eec2e69e9d96d0306cde59baf"
DATASET = "https://huggingface.co/datasets/open-r1/codeforces"
EXERCISES = {
    "shortened-labels": ("71/A", (1, 2, 4, 14)),
    "vote-cards": ("231/A", (1, 15, 19)),
}


def expected_output(problem_id, given_input):
    count, *rows = given_input.splitlines()
    if len(rows) != int(count):
        raise ValueError("Input row count does not match.")
    if problem_id == "71/A":
        if not 1 <= len(rows) <= 100:
            raise ValueError("Word count outside BIO exercise bounds.")
        if any(not 1 <= len(word) <= 100 or not word.isascii() or not word.isalpha()
               or not word.islower() for word in rows):
            raise ValueError("Expected lowercase ASCII words of 1 to 100 letters.")
        return "\n".join(
            word if len(word) <= 10 else f"{word[0]}{len(word) - 2}{word[-1]}" for word in rows
        )
    if not 1 <= len(rows) <= 1000:
        raise ValueError("Team problem count outside BIO exercise bounds.")
    votes = [row.split() for row in rows]
    if any(len(row) != 3 or any(vote not in ("0", "1") for vote in row) for row in votes):
        raise ValueError("Expected three binary votes per problem.")
    return str(sum(row.count("1") >= 2 for row in votes))


def load_cases(problem_id):
    contest_id, _ = problem_id.split("/")
    path = f"generated_tests/test_cases_{int(contest_id):04}.parquet"
    with urlopen(f"{DATASET}/resolve/{REVISION}/{path}", timeout=60) as response:
        data = parquet.read_table(BytesIO(response.read()), columns=["problem_id", "test_i", "input", "output"])
    cases = {}
    checked_inputs = set()
    for row in data.to_pylist():
        if row["problem_id"] != problem_id:
            continue
        index = row["test_i"]
        given_input = row["input"].strip()
        answer = expected_output(problem_id, given_input)
        if row["output"].split() != answer.split():
            raise ValueError(f"Independent answer disagrees with {problem_id} case {index}.")
        if index in cases or given_input in checked_inputs:
            raise ValueError(f"Duplicate case for {problem_id} case {index}.")
        checked_inputs.add(given_input)
        cases[index] = {"input": given_input, "output": answer}
    if len(cases) != 19:
        raise ValueError(f"Expected 19 generated cases for {problem_id}.")
    return cases


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--all", action="store_true", help="Output all 38 generated cases for local verification.")
    args = cli.parse_args()
    supplement = {}
    for exercise_id, (problem_id, selected) in EXERCISES.items():
        cases = load_cases(problem_id)
        supplement[exercise_id] = [cases[index] for index in sorted(cases) if args.all or index in selected]
    print(json.dumps(supplement, indent=2))


if __name__ == "__main__":
    main()
