# LeetCode practice cases

The supplemental pairs in `leetcode-grading-cases.json` come from the
[NeuLab LeetCode benchmark][dataset], released under Apache License 2.0.
The NeuLab team filtered the independently generated test cases from
[LeetCodeDataset][paper]. The benchmark used accepted reference solutions to
calculate expected outputs. The original platform’s judge runs separately.

BIO practice selects three additional cases per exercise. The importer checks
the inputs against the local rules, computes each expected result independently,
and converts the LeetCode function arguments into the text format specified
in the practice exercise. The browser judge uses only the selected cases so a
submission can finish quickly.

Download the four `data/train/python-*.jsonl` files and `data/test/python-000.jsonl`
from the pinned [dataset revision][dataset] into a temporary directory. To
independently recheck the corpus and compare the selection against the repository:

```sh
python3 scripts/import-leetcode-grading-cases.py --check /path/to/shards/*.jsonl
```

Give each downloaded file a distinct local name. Use `--write` to regenerate the
tracked fixture or `--dump-verified` to examine all converted pairs. The importer
parses the assertion format as data and computes its own results.

[Dataset attribution and Apache License 2.0](../../../../static/licenses/leetcode-grading-cases.txt)

[dataset]: https://huggingface.co/datasets/neulab/leetcode/tree/8e23d9834838578f0a5c52ca1bbb6873d0002fad
[paper]: https://arxiv.org/abs/2504.14655
