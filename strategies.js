// =====================================================================
//  Problem-solving strategy lessons, and which strategy fits each
//  problem type. Hints link to these lessons.
// =====================================================================

const STRATEGIES = [
  {
    id: "picture", icon: "✏️", title: "Draw a picture",
    when: "The problem talks about positions, distances, lines, shapes, times, or things moving.",
    steps: ["Read the problem and find what you know.", "Make a quick, simple sketch. Dots and lines are fine!", "Label your sketch with the numbers from the problem.", "Use the picture to count or figure out the answer."],
    example: {
      q: "Five kids stand in a straight row, 2 meters apart from each other. How far is the first kid from the last kid?",
      a: "Draw 5 dots in a row: ● — ● — ● — ● — ●<br>Count the GAPS between dots: there are 4 gaps, not 5!<br>4 gaps × 2 meters = <b>8 meters</b>.",
    },
  },
  {
    id: "backwards", icon: "⏪", title: "Work backwards",
    when: "You know how the story ENDS, and you need to find how it started.",
    steps: ["Write down the steps in order.", "Start from the final number.", "Undo each step in reverse order: add ↔ subtract, multiply ↔ divide.", "Check by doing the steps forward with your answer."],
    example: {
      q: "I think of a number. I double it, then subtract 3. I get 11. What was my number?",
      a: "Start at the end: 11.<br>Undo \"subtract 3\": 11 + 3 = 14.<br>Undo \"double\": 14 ÷ 2 = <b>7</b>.<br>Check: 7 × 2 − 3 = 11 ✓",
    },
  },
  {
    id: "list", icon: "📋", title: "Make an organized list",
    when: "The question asks \"how many ways\" or \"how many different\" things can be made.",
    steps: ["Decide on an order so you don't skip or repeat anything.", "Start with the biggest (or first) choice and change one thing at a time.", "Write each possibility on its own line.", "Count the lines."],
    example: {
      q: "How many ways can you make 25¢ using only dimes and nickels?",
      a: "Start with the most dimes and go down:<br>2 dimes + 1 nickel<br>1 dime + 3 nickels<br>0 dimes + 5 nickels<br>That's <b>3 ways</b>.",
    },
  },
  {
    id: "guess", icon: "🎯", title: "Guess, check and adjust",
    when: "You could find the answer if you just knew one number, like how many of each kind.",
    steps: ["Make a smart first guess.", "Check it against ALL the facts in the problem.", "Too big or too small? Adjust your guess in the right direction.", "Use a table to keep track of your guesses."],
    example: {
      q: "Two numbers add up to 20. One is 6 more than the other. What are they?",
      a: "Guess 10 and 10: difference 0, too small.<br>Guess 12 and 8: difference 4, closer.<br>Guess 13 and 7: difference 6 ✓<br>The numbers are <b>13 and 7</b>.",
    },
  },
  {
    id: "pattern", icon: "🔁", title: "Find a pattern",
    when: "The problem asks about the 50th, 100th or a far-away item, or about very big numbers.",
    steps: ["Write out the first few cases.", "Look for what repeats, or what changes by the same amount each time.", "Describe the rule in words.", "Use the rule to jump straight to the answer."],
    example: {
      q: "What is the ones digit of 4 × 4 × 4 × ... (4 used 25 times)?",
      a: "Ones digits: 4, 16, 64, 256, ... → 4, 6, 4, 6, ...<br>Odd counts end in 4, even counts end in 6.<br>25 is odd, so the ones digit is <b>4</b>.",
    },
  },
  {
    id: "simpler", icon: "🔍", title: "Solve a simpler problem",
    when: "The numbers are too big to count one by one.",
    steps: ["Try the same problem with tiny numbers (2, 3, 4...).", "Solve the small versions carefully.", "Look at how the answers grow.", "Use what you learned on the real numbers."],
    example: {
      q: "6 dots are placed in a circle. How many lines connect every pair of dots?",
      a: "2 dots: 1 line. 3 dots: 3 lines. 4 dots: 6 lines.<br>Each new dot adds lines to all the old dots: +2, +3, +4, ...<br>5 dots: 6 + 4 = 10. 6 dots: 10 + 5 = <b>15 lines</b>.",
    },
  },
  {
    id: "parts", icon: "📊", title: "Use a bar model (parts)",
    when: "The problem compares amounts: \"3 times as many\", \"5 more than\", \"half of\", averages or fractions.",
    steps: ["Draw a bar for each person or thing.", "Make bars the right size: same parts = same length.", "Find how many parts equal the total you know.", "Find 1 part, then answer the question."],
    example: {
      q: "Sam has 3 times as many stickers as Jo. Together they have 48. How many does Sam have?",
      a: "Jo: ▭ (1 part). Sam: ▭▭▭ (3 parts). Total: 4 parts = 48.<br>1 part = 48 ÷ 4 = 12.<br>Sam = 3 × 12 = <b>36</b>.",
    },
  },
  {
    id: "overlap", icon: "⭕", title: "Don't count twice",
    when: "Some things belong to TWO groups at once, like \"divisible by 2 or 3\" or \"likes soccer and basketball\".",
    steps: ["Count each group.", "Find the things that are in BOTH groups.", "Add the groups, then subtract the overlap once.", "Two overlapping circles (a Venn diagram) help a lot!"],
    example: {
      q: "In a class of 20, 12 kids like apples, 10 like bananas and 5 like both. How many like neither?",
      a: "Like at least one: 12 + 10 − 5 = 17 (the 5 were counted twice).<br>Neither: 20 − 17 = <b>3</b>.",
    },
  },
  {
    id: "worst", icon: "🌧️", title: "Think about the worst case",
    when: "The question says \"to be SURE\" or \"to GUARANTEE\".",
    steps: ["Imagine you are as unlucky as possible.", "Count how many you could take and STILL not have what you want.", "Add 1 more: now you are sure."],
    example: {
      q: "A drawer has 5 red and 5 blue gloves. How many must you take in the dark to be sure of 2 the same color?",
      a: "Unluckiest: 1 red, then 1 blue, with no match yet.<br>The next glove must match one of them: 2 + 1 = <b>3</b>.",
    },
  },
  {
    id: "multiples", icon: "✖️", title: "Think with multiples & factors",
    when: "Things repeat every few minutes or days, or the problem talks about remainders or dividing evenly.",
    steps: ["List multiples of each number.", "Look for the first number that is on every list (the least common multiple).", "For remainders: adding or subtracting 1 can make a number divide evenly."],
    example: {
      q: "Two lights blink together. One blinks every 4 seconds, the other every 6 seconds. When do they next blink together?",
      a: "4: 4, 8, 12, 16 ...<br>6: 6, 12, 18 ...<br>First number on both lists: <b>12 seconds</b>.",
    },
  },
  {
    id: "logic", icon: "🧩", title: "Use what you know first",
    when: "Puzzles with clues, missing digits, or grids where each answer helps find the next one.",
    steps: ["Find the clue or the spot with only ONE possibility.", "Fill it in.", "Use the new information to find the next sure thing.", "Repeat until the puzzle is done, then check every clue."],
    example: {
      q: "In 2A + A5 = 91, the letter A is the same digit both times. What is A?",
      a: "Ones column first (only one possibility there): A + 5 ends in 1, so A = 6 (6 + 5 = 11, carry 1).<br>Use it in the tens column: 2 + 6 + 1 = 9 ✓<br>Check: 26 + 65 = 91 ✓. So A = <b>6</b>.",
    },
  },
];

// Which strategy fits best for each problem type
const STRATEGY_FOR = {
  "Handshakes": "simpler", "Digits written": "simpler", "Squares & rectangles in a grid": "simpler",
  "Counting triangles": "simpler", "Squares in a picture": "simpler",
  "Outfits": "list", "Making numbers from digits": "list", "Coin pictures": "list", "Probability": "list",
  "Heads and legs": "guess", "Coins": "guess", "Digit puzzles": "guess",
  "Fence posts": "picture", "Standing in line": "picture", "Time and clocks": "picture", "Rectangles": "picture",
  "L-shapes and square rows": "picture", "Speed and distance": "picture", "Reading clocks": "picture",
  "Shapes on a grid": "picture", "Number lines": "picture", "Bar graphs": "picture",
  "Socks in the dark": "worst",
  "Overlapping groups": "overlap", "Divisibility counting": "overlap",
  "Consecutive numbers": "parts", "Averages": "parts", "Ages": "parts", "Balance scales": "parts",
  "Fractions of a number": "parts", "Measurement & money": "parts",
  "Days of the week": "pattern", "Ones digit": "pattern", "Number patterns": "pattern", "Adding in pairs": "pattern",
  "Odd number sums": "pattern", "Matchstick patterns": "pattern", "Shape patterns": "pattern",
  "Buses and LCM": "multiples", "Factors": "multiples", "Remainders": "multiples",
  "Work backwards": "backwards",
  "Logic grid puzzles": "logic", "Magic squares": "logic", "Letter sums": "logic",
};
