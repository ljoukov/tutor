# Codeforces supplemental grading cases

The cases in `codeforces-grading-cases.json` come from [Hugging Face Open R1’s Codeforces dataset](https://huggingface.co/datasets/open-r1/codeforces#downloading-generated-tests), revision `fbe3f6e903ee854eec2e69e9d96d0306cde59baf`. The dataset card metadata identifies its license as [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Its generated-test files contain newly generated inputs and outputs checked against human solutions. This file uses those generated tests.

- [71A, Way Too Long Words](https://codeforces.com/problemset/problem/71/A) uses Open R1 cases 1, 2, 4 and 14. They exercise length 10 versus 11, varied lengths and a full set of 100 words at the length limit.
- [231A, Team](https://codeforces.com/problemset/problem/231/A) uses Open R1 cases 1, 15 and 19. They exercise all vote totals, near-threshold rows and 1,000 unanimous rows.

The importer trims outer whitespace, checks the input constraints and independently checks the expected outputs. With `pyarrow` installed, run `python scripts/import-codeforces-grading-cases.py` to reproduce the checked-in selection, or add `--all` to write all 38 generated cases to standard output for local validation.
