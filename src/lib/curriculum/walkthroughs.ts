export interface Walkthrough {
  title: string;
  rule: string;
  frames: [string, string, string][];
}

export const walkthroughs: Record<string, Walkthrough> = {
  'scan-input': {
    title: 'Carry two numbers through a row',
    rule: 'Read BBAC one character at a time. Keep the current run length and the longest run seen.',
    frames: [
      ['First B', 'current 1 · best 1', 'The first character starts a new run.'],
      ['Second B', 'current 2 · best 2', 'The matching character extends the run and sets a new best.'],
      ['A, then C', 'current 1 · best 2', 'Each change starts a fresh run. The earlier best survives.']
    ]
  },
  'integer-rules': {
    title: 'Count the partly filled box',
    rule: 'Each box holds four counters. Compare two exact loads and one with a remainder.',
    frames: [
      ['Eight counters', '8 = 2 × 4', 'Two full boxes hold everything.'],
      ['Nine counters', '9 = 2 × 4 + 1', 'The last counter needs a third box.'],
      ['Twelve counters', '12 = 3 × 4', 'The remainder is zero again. Three boxes are enough.']
    ]
  },
  'digits-and-symbols': {
    title: 'Find a digit across a boundary',
    rule: 'Write 8, 9, 10, 11 side by side. Number the characters from one.',
    frames: [
      ['One digit each', '8  9', 'Positions 1 and 2 each hold a complete number.'],
      ['Two digits each', '1 0  1 1', 'Positions 3 and 4 belong to 10. Positions 5 and 6 belong to 11.'],
      ['Position 4', '10 → 0', 'The character is the second digit of 10.']
    ]
  },
  'simultaneous-updates': {
    title: 'Keep the old row until the round ends',
    rule: 'Three counters sit in a ring. At each tick, every counter takes the value immediately to its left.',
    frames: [
      ['Old row', '2  5  8', 'The left neighbour of the first counter is the last counter, 8.'],
      ['Read the three neighbours', 'neighbours [8, 2, 5]', 'The middle counter still reads the original 2, even after you know the first result.'],
      ['New row', '8  2  5', 'Replace the row only after all three new values are known.']
    ]
  },
  'ordered-state': {
    title: 'Trace the front of a queue',
    rule: 'The first person moves to the back. Then the new first person leaves.',
    frames: [
      ['Start', 'A B C D', 'Read the queue from front to back.'],
      ['Rotate', 'B C D A', 'A moves behind D. B becomes the first person.'],
      ['Remove', 'C D A', 'B leaves. The next turn starts with C at the front.']
    ]
  },
  'rules-and-ties': {
    title: 'Resolve a tie before the next turn',
    rule: 'Choose the smallest pile and add one counter. Break ties by taking the leftmost pile.',
    frames: [
      ['Before turn 1', 'A:2  B:1  C:1', 'B and C tie for the smallest pile. B is farther left.'],
      ['After choosing B', 'A:2  B:2  C:1', 'Only B changes. Now C is the unique smallest pile.'],
      ['After choosing C', 'A:2  B:2  C:2', 'On the next turn all three tie, so A would be chosen.']
    ]
  },
  'grid-rules': {
    title: 'Count exposed edges as a region grows',
    rule: 'Use square tiles. Only a shared side joins two tiles.',
    frames: [
      ['One tile', '■  →  4', 'All four sides are exposed.'],
      ['A neighbour', '■■  →  6', 'The second tile adds four sides. The shared pair becomes internal, removing two.'],
      ['A corner contact', '6 + 4 = 10', 'Put a third tile diagonally beyond the right-hand tile. It meets the pair at one corner and adds four exposed sides.']
    ]
  },
  'nested-input': {
    title: 'Follow the depth of a group',
    rule: 'Scan [A,[B,C],D]. A comma separates top-level items only at depth one.',
    frames: [
      ['Open the outer group', '[A,  →  depth 1', 'The comma after A ends the first top-level item.'],
      ['Inside the inner group', '[B,C]  →  depth 2 inside', 'The comma between B and C belongs to the nested group. Its closing bracket lowers the depth.'],
      ['Back at depth one', ',D]  →  depth 0 at end', 'The final top-level items are A, the whole group [B,C], and D.']
    ]
  },
  'repeat-state': {
    title: 'Recognise a repeated state',
    rule: 'Move two positions clockwise around a six-position dial, starting at zero.',
    frames: [
      ['First moves', '0 → 2 → 4', 'Each state fixes the next move.'],
      ['Third move', '4 → 0', 'The starting state returns after three moves, so the cycle length is three.'],
      ['Eighth move', '8 = 2 × 3 + 2', 'Two full cycles end at zero. Two further moves end at four.']
    ]
  },
  'shortest-routes': {
    title: 'Visit each distance in order',
    rule: 'A joins B and C. Both B and C join D. Every move takes one step.',
    frames: [
      ['Distance 0', 'queue [A]', 'Mark A as seen when it enters the queue.'],
      ['Distance 1', 'queue [B, C]', 'Remove A. Both neighbours are new, so mark them and append them.'],
      ['Distance 2', 'queue [D]', 'B discovers D. When C also reaches D, it is already marked. The shortest distance from A to D is two.']
    ]
  },
  'enumerate': {
    title: 'Count each pair once',
    rule: 'Choose two different letters from A, B and C. Swapping the letters gives the same pair.',
    frames: [
      ['First letter A', 'AB  AC', 'Use the earlier letter first. Both B and C can follow A.'],
      ['First letter B', 'BC', 'BA would repeat AB. Only C can follow B.'],
      ['First letter C', '3 pairs total', 'No letter follows C. Every unordered pair has exactly one alphabetical spelling.']
    ]
  },
  'count': {
    title: 'Reuse counts for the last move',
    rule: 'A path can advance one or two squares. Let W(n) count the ways to land exactly n squares from the start.',
    frames: [
      ['Base cases', 'W(0) = 1 · W(1) = 1', 'The empty path counts once at zero. A single step is the only way to reach one.'],
      ['Split by the last move', 'W(2) = W(1) + W(0) = 2', 'Every path to two comes from one or zero. These groups cannot overlap.'],
      ['Use the saved counts', 'W(3) = W(2) + W(1) = 3', 'In general W(n) = W(n−1) + W(n−2) for n ≥ 2. The same smaller counts serve later squares.']
    ]
  },
  'rank': {
    title: 'Skip a whole prefix block',
    rule: 'Put the two-letter strings over A, B and C in alphabetical order. Repeated letters are allowed. Find position 5, counting from one.',
    frames: [
      ['First block', 'AA  AB  AC', 'Three strings start with A. Position 5 lies past this block.'],
      ['Inside the B block', '5 − 3 = 2', 'Position 5 overall is position 2 among strings beginning with B.'],
      ['Choose the suffix', 'BA  BB  BC', 'The second suffix is B, so the requested string is BB.']
    ]
  },
  'bounded-counts': {
    title: 'Remember whether a prefix meets the bound',
    rule: 'Consider two-digit numbers from 10 to 24. Track whether the first digit still matches the upper bound.',
    frames: [
      ['Start with 1', '10–19 · 10 choices', 'The prefix is already below 2. The second digit can be anything from 0 to 9.'],
      ['Start with 2', '20–24 · 5 choices', 'The prefix still equals the bound, so the last digit can be at most 4.'],
      ['Combine the branches', '10 + 5 = 15', 'A leading zero would describe a one-digit number and lies outside this range.']
    ]
  },
  'event-and-constraints': {
    title: 'Handle tied events at the same instant',
    rule: 'Two timers ring every two and three minutes. At a ring, advance every timer due before inspecting the new state.',
    frames: [
      ['Next rings', 'A:2 · B:3', 'A rings at minute 2. Its next ring moves to 4.'],
      ['Approaching the tie', '3 → 4 → 6', 'B rings at 3 and is next due at 6. A rings at 4 and is also next due at 6.'],
      ['Minute 6', 'A:8 · B:9', 'Both ring at minute 6. Moving only A forward would leave a second event at the same instant.']
    ]
  },
  'mixed-one': {
    title: 'Justify a shortest answer on paper',
    rule: 'A token starts at zero. A move adds two or three without passing five. Give the fewest moves to five and explain why fewer cannot work.',
    frames: [
      ['Check one move', '0 → {2, 3}', 'The only possible first positions are two and three, so one move cannot reach five.'],
      ['Give a route', '0 → 2 → 5', 'Adding two and then three reaches five in two moves.'],
      ['Write the conclusion', 'Minimum: 2', 'The route proves two moves suffice. Checking the first move proves two are needed.']
    ]
  },
  'mixed-two': {
    title: 'Check what a search state leaves out',
    rule: 'Rooms S, H and D form a corridor. A side room K connects only to H. Entering K unlocks D. Each doorway takes one move.',
    frames: [
      ['Before the key', 'S → H · locked', 'At H the door to D is locked. The side room is the only way forward.'],
      ['After the key', 'H → K → H · unlocked', 'This is the second visit to H. A visited set containing only room names would discard it.'],
      ['Check the limit', '4 rooms × 2 lock states = 8 states', 'The route takes four moves. For a larger board, estimate the total states from both the room count and the possible lock configurations before testing the largest inputs.']
    ]
  },
  'written-reasoning': {
    title: 'Use an invariant to rule out a target',
    rule: 'Start at four. A move adds two or subtracts two. Can any sequence reach nine?',
    frames: [
      ['Starting property', '4 is even', 'Identify a property true of the initial state.'],
      ['One move', 'even ± 2 = even', 'Either legal move preserves the property. It therefore survives every sequence of moves.'],
      ['Target', '9 is odd', 'The target lacks the preserved property, so it is unreachable.']
    ]
  }
};
