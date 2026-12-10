export interface Walkthrough {
  title: string;
  idea: string;
  rule: string;
  frames: readonly (readonly [label: string, state: string, explanation: string])[];
  check: readonly [prompt: string, explanation: string];
  code?: string;
}

export const walkthroughs: Record<string, Walkthrough> = {
  "scan-input": {
    title: "Keep the current state and the best answer",
    idea: "In a one-pass scan, keep just what you need to process the next item and the best answer you have found so far. If the order matters, compare each item with the state from earlier items before updating that state.",
    rule: "Scan `6, 3, 7, 2` left to right. Find the largest rise `later − earlier`, or `0` if no reading exceeds an earlier one.",
    frames: [
      ["Seed from first item", "6 → low 6 · best 0", "Set the lowest earlier reading from the data. With only one reading there is no rise yet."],
      ["Lower the baseline", "3 → low 3 · best 0", "`3 − 6 = −3` does not beat `0`, but `3` replaces `low` for later items."],
      ["Update best", "7 → low 3 · best 4", "`7 − 3 = 4` beats `best`; `low` stays `3`."],
      ["Protect earlier best", "2 → low 2 · best 4", "The smaller reading becomes the new baseline. The best rise already found stays at `4`."]
    ],
    check: [
      "If `5` arrives next (`6, 3, 7, 2, 5`), what are `low` and `best`, and why is `7 − 2 = 5` wrong?",
      "`low = 2`, `best = 4` (`5 − 2 = 3` does not beat `4`). `7 − 2` breaks time order because `2` comes after `7`."
    ]
  },
  "integer-rules": {
    title: "Round each end of an integer range",
    idea: "Use `//` to round a division down. To get the ceiling of `n / d` for a positive divisor `d`, use `(n + d - 1) // d`. Adding one to the floor instead would round an exact multiple too far.",
    rule: "Count the multiples of `4` in the inclusive range `9..20` (both endpoints allowed), without listing them.",
    frames: [
      ["Round start up", "first = (9 + 3) // 4 = 3", "The second multiple is `8`, which is below `9`. The third multiple, `12`, is the first one in range."],
      ["Round end down", "last = 20 // 4 = 5", "The fifth multiple is exactly `20`, so it still counts."],
      ["Count inclusively", "5 − 3 + 1 = 3", "Add `1` because both ends count (`12, 16, 20`); `first > last` means `0` multiples."]
    ],
    check: [
      "Change the inclusive range to `8..20`. Why does `lo // 4 + 1` fail, and what does `(lo + 3) // 4` give?",
      "`8 // 4 + 1 = 3` starts at the third multiple and skips `8`. The ceiling `(8 + 3) // 4 = 2` starts at the second, so four multiples count."
    ]
  },
  "digits-and-symbols": {
    title: "Switch cleanly between text and integers",
    idea: "Keep a code as text when its character positions or leading zeros matter. Convert the parts you need to calculate with, then reconstruct the text in the required format.",
    rule: "Advance the 24-hour clock string `\"09:58\"` by five minutes. Write the result as two digits for the hour, a colon and two digits for the minutes.",
    frames: [
      ["Slice by position", "\"09\" (0–1) · \"58\" (3–4)", "Read fields from text so leading zeros stay intact; index `2` is `\":\"`. Convert to integers `9` and `58`."],
      ["Compute as one integer", "9 × 60 + 58 + 5 = 603", "Represent the time as minutes since midnight. Dividing `603` by `60` gives ten whole hours and a remainder of three minutes."],
      ["Format fixed width", "10, 3 → \"10:03\"", "Pad single-digit fields back to width two with a leading `0`; without padding, `\"10:3\"` has the wrong length."]
    ],
    check: [
      "What string do you get five minutes after `\"23:58\"`? What does the arithmetic need to do at midnight?",
      "`\"00:03\"`. There are `1440` minutes in a day. Take the remainder when `1443` is divided by `1440`, then convert the remaining three minutes into hours and minutes."
    ],
    code: "hours, minutes = divmod(603, 60)\nclock = f\"{hours:02d}:{minutes:02d}\""
  },
  "simultaneous-updates": {
    title: "Read old neighbours before writing",
    idea: "When neighbouring positions depend on each other in the same round, read only from the old snapshot and write results into a new copy. Updating in place lets an already changed value contaminate the overlapping pair next to it.",
    rule: "A straight row (no wrap-around) holds switches `[1, 0, 1]`. In one tick, each switch simultaneously flips (`0 ↔ 1`) if any immediate neighbour is `1`; end switches have only one neighbour. Find the next row.",
    frames: [
      ["Keep old snapshot", "old [1, 0, 1] · new [?, ?, ?]", "Leave `old` untouched until the tick finishes so overlapping pairs `(0, 1)` and `(1, 2)` share the original centre `0`."],
      ["Evaluate from old", "new [1, 1, 1]", "The end switches see the old centre `0` and stay on. The centre sees two old neighbours set to `1` and flips on."],
      ["Commit new row", "[1, 0, 1] → [1, 1, 1]", "Swap to `new` only after every position is computed. Overwriting index `1` early would wrongly flip index `2` to `0`."]
    ],
    check: [
      "Apply one tick to `[1, 1, 1]`. What is the true simultaneous result, and what wrong row does left-to-right in-place updating produce?",
      "True: `[0, 0, 0]` (every switch starts beside a `1`). In-place: `[0, 0, 1]`, because flipping indices `0` and `1` to `0` leaves index `2` seeing `0` instead of old `1`."
    ],
    code: "old = row[:]\nnew = old[:]\nnew[1] = 1 - old[1]"
  },
  "ordered-state": {
    title: "Keep track of the next item",
    idea: "In a circular list, store the order of the items and an index `p` marking the next one to process. When you delete an item, its successor slides into that index. Advancing the index as well would skip the successor.",
    rule: "Start with `[3, 4, 5]`, with `p = 0` at the first item. On each turn, delete an odd item or halve an even item and advance. Wrap to the front when the index reaches the end. Stop if the list empties.",
    frames: [
      ["Delete and keep the index", "[4, 5] · p = 0", "Delete the odd `3`. Its successor `4` now occupies index zero."],
      ["Change the item and advance", "[2, 5] · p = 1", "Halve `4` and advance to `5`."],
      ["Wrap after deleting the last item", "[2] · p = 0", "Delete `5`. Index one no longer exists, so the next turn starts at the front."]
    ],
    check: [
      "Trace two more turns starting with `[2]`. Why must you check for an empty list before wrapping?",
      "Halving `2` leaves `[1]` and wraps to index zero. Deleting `1` empties the list. There is no next index, and taking a remainder modulo zero raises `ZeroDivisionError`."
    ],
    code: "items.pop(p)\nif items:\n    p %= len(items)"
  },
  "rules-and-ties": {
    title: "Choose a legal move before updating",
    idea: "Choose a move from the start-of-turn state. Filter for legal options first, then rank them and resolve ties. If no move is legal, the simulation stops.",
    rule: "Start with slots `A = 2, B = 2, C = 3` in that order. Choose the smallest value of at least two, breaking ties towards the earlier letter. Subtract two from the chosen slot and one from its right-hand neighbour, if any. Values cannot go below zero.",
    frames: [
      ["Find the minimum and break the tie", "(2, 2, 3) → (0, 1, 3)", "All slots are legal. A and B tie on value, so choose A and subtract one from B as well."],
      ["Recompute legal moves", "(0, 1, 3) → (0, 1, 1)", "Only C is legal on this turn. It has no right-hand neighbour."],
      ["Stop when no move is legal", "(0, 1, 1)", "Every slot is now below two."]
    ],
    check: [
      "Start again with `(2, 2, 3)` and favour the later letter on ties. What is the state after the first turn, and how many turns will it take to stop?",
      "Choose B first, leaving `(2, 0, 2)`. Next choose C, then A. There are three turns."
    ]
  },
  "grid-rules": {
    title: "Separate grid geometry from effects",
    idea: "Write down how coordinates and neighbours work before applying the update rule. Check bounds before indexing. In Python, row `-1` refers to the last row, which could accidentally connect two edges of the board.",
    rule: "A tile (`#`) has a bond with each tile sharing one of its sides. Use the board below. Remove all tiles with fewer than two bonds at the same time. How many shared edges are left? Rows and columns start at zero.",
    frames: [
      ["Read the edges of the old grid", "##.\n.##\n.#.", "The top-left tile touches only its neighbour to the right. That neighbour touches both it and the centre. Diagonals do not count."],
      ["Count the remaining bonds", "(1, 1) has 3 · (1, 2) and (2, 1) have 1", "The centre joins the tiles above, right and below it. The last two have no other bonds."],
      ["Remove together and count", ".#.\n.#.\n...   →   1 shared edge", "The three tiles with one bond disappear. The two survivors share one edge."]
    ],
    check: [
      "Suppose you scan rows top to bottom and columns left to right, deleting immediately. Which extra tile disappears, and how many shared edges remain?",
      "The tile at `(0, 1)` would see only one bond after losing its left neighbour and be deleted. The centre would end up alone, with no shared edges."
    ]
  },
  "nested-input": {
    title: "Track open groups on a stack",
    idea: "Use a **stack**, a list you add to and remove from at the same end. Keep one count for each open group. Closing a child group contributes one item to its parent, regardless of the number of items inside that child.",
    rule: "Read `[[[a]],[b,c]]`. An item is a letter or a whole immediate child group. Record each group’s number of direct items when its closing bracket arrives.",
    frames: [
      ["Open a count for each group", "[[[a → stack [0, 0, 1]", "Each opening bracket puts a zero on the stack. The letter adds one to the innermost count."],
      ["Close a child and update its parent", "]] → stack [1] · recorded [1, 1]", "Both `[a]` and the group containing it have one direct item. Each closing bracket records a count and adds one to the parent."],
      ["Treat the next child as one item", ",[b,c] → stack [2] · recorded [1, 1, 2]", "The two letters give the new child a count of two. The outer group still gains just one item when the child closes."],
      ["Finish the last open group", "] → stack [] · recorded [1, 1, 2, 2]", "The outer group has two child groups. When it closes there is no parent to update."]
    ],
    check: [
      "What would you record for `[[],[a,b]]`?",
      "`[0, 2, 2]`. The empty group has no items of its own and adds one item to the outer group."
    ]
  },
  "repeat-state": {
    title: "Check whether the whole state repeats",
    idea: "A repeated value proves a cycle only if everything that determines the next move also repeats. Include time until each pending event in the state.",
    rule: "A counter starts at zero. It ticks every two seconds, adding one. A tick that reaches one schedules a reset to zero three seconds later. Find the value after 48 seconds. Record each state as (value, seconds until next tick, seconds until reset).",
    frames: [
      ["Record the first scheduled reset", "t = 2 · (1, 2, 3)", "The first tick brings the value to one, so a reset is set for time five."],
      ["Reject a value-only match", "t = 5 · (0, 1, –)", "The counter reached two at time four. It resets at time five. The value is zero as at the start, but the next tick is only one second away."],
      ["Match the whole state", "t = 6 · (1, 2, 3)", "This matches the state at time two, so the cycle lasts four seconds. Time 48 is two seconds into the cycle, like time four. The value is two."]
    ],
    check: [
      "Suppose the reset is scheduled two seconds later and a tied tick is applied before a reset. When does the starting state first return?",
      "At time four. Starting at time zero, the first tick sets up a reset for time four. At time four, the tick raises the value to two and the reset returns it to zero, with the next tick two seconds away and no reset scheduled."
    ]
  },
  "shortest-routes": {
    title: "Search states by layers",
    idea: "If every move costs one step, explore all states one step away before exploring states two steps away. A first-in, first-out queue gives that order. Mark each state as seen when you add it to avoid adding it through two different routes.",
    rule: "Three lamps start off, written `000`. A move can flip lamps 1 and 2 or lamps 2 and 3. You can also flip lamp 2 alone if both outer lamps are on. What is the fewest moves needed to turn all three on?",
    frames: [
      ["Put the start in the queue", "000 → 110 or 011 (1 move)", "Only the pair flips are legal from `000`. Both results are new, so queue them."],
      ["Skip an already queued state", "110 → 101 · 011 → 101 (seen)", "The first route to `101` takes two moves. The second route reaches the same state, so it does not need another queue entry."],
      ["Reach the target in the next layer", "101 → 111 (3 moves)", "Now both outer lamps are on, so you can flip the middle one alone. The earlier layers have no `111`, so three moves are needed."]
    ],
    check: [
      "How many times would you put `101` in the queue if you only marked states as seen when taking them out?",
      "Twice. Both one-move states leave the queue before `101`, so each would still see `101` as new."
    ]
  },
  "enumerate": {
    title: "Give each answer one representative",
    idea: "When rearranged objects represent the same answer, make a rule that keeps one representative of each. For number groups, sorting is often enough. You can then stop early if even the smallest ordered completion is too large.",
    rule: "How many unordered triples of positive integers multiply to 12? The triples `(1, 2, 6)` and `(6, 1, 2)` count as the same answer.",
    frames: [
      ["Use sorted triples", "(1, 1, 12) · (1, 2, 6) · (1, 3, 4)", "Require `a ≤ b ≤ c`. If `a = 1`, the factor pairs of 12 give the three possibilities."],
      ["Check the next smallest factor", "(2, 2, 3)", "If `a = 2`, the remaining product is six. Only `2 × 3` keeps both remaining factors at least two."],
      ["Stop when the minimum is too large", "3 × 3 × 3 = 27 > 12", "A smallest factor of three or more cannot work. There are four triples."]
    ],
    check: [
      "How many ordered triples give `12`, and why does dividing by `6` fail?",
      "There are 18 orderings. The two triples with a repeated factor have three orderings each, and the other two have six each. Dividing by six would undercount."
    ]
  },
  "count": {
    title: "Reuse counts when futures are identical",
    idea: "If two partial paths have the same possible continuations, count those continuations once. Keep every detail that changes the future. For a path with a timed checkpoint, its current height and how many moves it has taken are both important.",
    rule: "A lift starts at height zero. Each move changes the height by one up or down, and it cannot go below zero. Count six-move paths that finish at zero and are at height two after move four.",
    frames: [
      ["Merge equivalent paths", "up, up, down · up, down, up", "Both reach height one after three moves. Both need to go up at the checkpoint and then down twice. Count that remaining path once and reuse it."],
      ["Check another possible height", "After move 3 · height 3 → 2 → 1 → 0", "Three ups also work because one down reaches the checkpoint at height two. Its continuation differs from the one starting at height one."],
      ["Combine the counts", "2 × 1 + 1 × 1 = 3", "Two different prefixes reach height one after move three and one reaches height three. Each has one way to finish, so there are three full paths."]
    ],
    check: [
      "The lift must now stay at height two or below throughout. How many paths work?",
      "Two. The prefix of three ups now violates the height limit. The two prefixes reaching height one still share the same valid finish."
    ]
  },
  "rank": {
    title: "Unrank by skipping prefix blocks",
    idea: "Group answers by their beginning, called a prefix. Number answers from one. If the requested rank exceeds the size of the first block, skip the whole block and subtract its size. At equality the answer is still in that block.",
    rule: "Order three-letter codes over A, B and C alphabetically. The first and last letters must match, neighbours must differ, and B and C cannot sit next to each other. Find code number three.",
    frames: [
      ["Count the first block", "A__ → ABA, ACA", "Only the centre letter is free. Either B or C can sit next to A, so this block has two codes."],
      ["Skip the block", "3 − 2 = 1", "The third code lies after both A codes. It is the first code in the next block."],
      ["Find a valid completion", "B__ → BAB", "A is the only possible centre letter next to B. The third code is BAB."]
    ],
    check: [
      "At rank two, why is skipping on `rank >= block_size` wrong?",
      "Rank two is the last member of the A block, ACA. Skipping this block would leave rank zero. The skip condition is strictly greater than."
    ]
  },
  "bounded-counts": {
    title: "Track which prefixes still meet the bound",
    idea: "A prefix equal to the bound still restricts the next digit. A smaller prefix frees the rest. Track whether the number has started as well, so padding zeros do not count as actual digits.",
    rule: "Count the integers from `1` through `213` whose usual decimal spelling contains a zero. Think of each candidate as three positions wide, with leading zeros used only for padding.",
    frames: [
      ["Ignore zeros before the number starts", "0__ → 9", "Below 100, the valid numbers are `10, 20, …, 90`. A one-digit number has no actual zero."],
      ["Free the suffix of a smaller prefix", "1__ → 100 − 9 × 9 = 19", "A first digit of one is below the bound’s two. Of the 100 suffix pairs, 81 have two nonzero digits."],
      ["Keep the bound when the prefix matches", "20_ or 210 → 10 + 1", "Every number from `200` to `209` qualifies. With prefix `21`, the last digit can only be zero through three. Only `210` adds a zero. The total is `9 + 19 + 11 = 39`."]
    ],
    check: [
      "Change the inclusive bound to 200. How many three-digit numbers that start with 2 qualify?",
      "Only `200`. The prefix `20` now matches the bound, so the units digit must be zero as well."
    ]
  },
  "event-and-constraints": {
    title: "Apply simultaneous events before checking",
    idea: "Jump straight to times when something changes. Apply all changes at one timestamp before inspecting the state. If the state wraps, use remainders to work backwards from a required final value.",
    rule: "A counter cycles through `0, 1, 2, 3`. A adds one at times `2, 4, 6` and B adds one at `3, 6`. Choose the starting value so it shows one after the updates at time six. Does it show zero at any event time after the updates?",
    frames: [
      ["Work backwards from the target", "5 additions → remainder 1", "Five additions have the same effect as adding one modulo four. To finish at one, start at zero."],
      ["Jump to each change", "t = 2 → 1 · t = 3 → 2 · t = 4 → 3", "The counter only changes when A or B adds to it."],
      ["Combine the tied updates", "t = 6 · (3 + 2) % 4 = 1", "The two additions happen together. Zero would appear if you checked after applying only one addition. No event ends at zero."]
    ],
    check: [
      "Keep the start at zero. A still adds one each time, while B adds the same whole number `b` each time. Can the final value be two?",
      "No. The total `3 + 2b` is odd. Its remainder modulo four stays odd, so the counter cannot finish at two."
    ]
  },
  "mixed-one": {
    title: "Prove a minimum with both bounds",
    idea: "A minimum needs two arguments. Give a valid construction to show what is possible, then rule out every smaller count.",
    rule: "A counter starts at zero. Each button press adds either `3` or `5`. Find the fewest presses that reach exactly `14`.",
    frames: [
      ["Bound the total", "Two presses add at most 10", "One or two presses cannot reach `14`."],
      ["Rule out the next count", "Odd + odd + odd = odd", "Three presses always add an odd number. The target `14` is even, so three cannot reach it."],
      ["Give a construction", "5 + 3 + 3 + 3 = 14", "Four presses reach the target, and every smaller count fails. The minimum is four."]
    ],
    check: [
      "A third button adds `7`. What is the new minimum? Give both parts of the argument.",
      "Two presses of the new button give `7 + 7 = 14`. One press adds at most `7`, so two is the new minimum."
    ]
  },
  "mixed-two": {
    title: "Store counts that have the same next choices",
    idea: "Group partial sequences by the information that decides what can come next. Keep each group’s old count until you have computed the new counts. Check them against a tiny case you can list by hand.",
    rule: "A signal uses `A`, `B` and `C`. The pairs `AA` and `BB` are forbidden, while `CC` is allowed. Count signals of length three and find how many updates length 25 would need.",
    frames: [
      ["Set the base case", "n=1: (1,1,1) → 3", "Store `(a, b, c)` as counts ending in `A`, `B`, `C`; length 1 allows one each."],
      ["Step states together", "n=2: (2,2,3) → 7", "A signal can end in `A` by extending one ending in `B` or `C`. Work out the other two counts from the same old triple."],
      ["Check full-limit cost", "n=3: (5,5,7) → 17", "The same update adds one letter. Getting from length one to length 25 takes 24 updates, while listing all 25-letter signals would mean checking up to `3^25` strings."]
    ],
    check: [
      "If `CC` is also forbidden, how does `c` update, and how many length-3 signals exist?",
      "Only signals ending in `A` or `B` can gain a `C`, so the new count for `C` is `a + b`. There are `3 × 2 × 2 = 12` length-three signals."
    ],
    code: "next_a = b + c\nnext_b = a + c\nnext_c = a + b + c"
  },
  "written-reasoning": {
    title: "Rule out targets with an invariant",
    idea: "An **invariant** is a property that every legal move preserves. If it is true at the start and false at the target, the target is unreachable. If it is true at both, try to construct a route.",
    rule: "Two piles start at `(5, 1)`. One move adds `1` to both, or removes `3` from a pile with at least `3`. Can you reach `(0, 0)`?",
    frames: [
      ["Check the start", "L − R = 4", "Track signed `L − R` (multiples of `3` include `0` and `−3`). Start `5 − 1 = 4` is not one."],
      ["Verify one move", "Shift: 0 or ±3", "Adding `1` to both changes `L − R` by `0`; removing `3` shifts it by `±3`, so non-multiples stay non-multiples."],
      ["Compare the target", "0 − 0 = 0", "At `(0, 0)`, difference `0` is a multiple of `3`, contradicting the invariant, so `(0, 0)` is impossible."]
    ],
    check: [
      "From `(5, 2)`, can you reach `(0, 0)`? Why is the invariant alone insufficient?",
      "Yes: `(5,2) → (2,2) → (3,3) → (0,3) → (0,0)`. Because `5 − 2 = 3` is a multiple of `3`, the invariant simply cannot rule `(0, 0)` out; a legal route is still needed."
    ]
  }
};
