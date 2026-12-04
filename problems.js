// =====================================================================
//  Problem generators for Math Contest Coach (grade 4 contest style)
//
//  Each generator makes a NEW version of a classic problem type every
//  time, with random numbers, so your child never runs out of practice.
//
//  To add your own problem type, copy one block below and change it.
//  A generator returns:
//    text     - the question (HTML allowed)
//    answer   - the correct answer (a number, or a string for choices)
//    choices  - (optional) list of answer buttons instead of the keypad
//    hint     - a nudge in the right direction
//    solution - a step-by-step explanation
// =====================================================================

const R = (lo, hi) => Math.floor(Math.random() * (hi - lo + 1)) + lo;
const pick = arr => arr[R(0, arr.length - 1)];
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const lcm = (a, b) => (a * b) / gcd(a, b);
const NAMES = ["Maya", "Leo", "Aria", "Sam", "Priya", "Noah", "Zoe", "Eli", "Ava", "Ravi", "Mia", "Omar"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const GENERATORS = [
  {
    topic: "Counting",
    make() {
      const n = R(5, 12), ans = (n * (n - 1)) / 2;
      return {
        text: `${n} friends meet at a party. Each friend shakes hands with every other friend exactly once. How many handshakes happen in all?`,
        answer: ans,
        hint: `Each person shakes ${n - 1} hands. But be careful: that counts every handshake twice!`,
        solution: `Each of the ${n} friends shakes ${n - 1} hands: ${n} × ${n - 1} = ${n * (n - 1)}.<br>Every handshake involves 2 people, so it was counted twice.<br>${n * (n - 1)} ÷ 2 = <b>${ans}</b>.`,
      };
    },
  },
  {
    topic: "Logic",
    make() {
      const cows = R(3, 12), chickens = R(3, 15);
      const heads = cows + chickens, legs = 4 * cows + 2 * chickens;
      return {
        text: `A farm has only cows and chickens. Altogether there are ${heads} heads and ${legs} legs. How many cows are there?`,
        answer: cows,
        hint: `Pretend every animal is a chicken. How many legs would that be? Where do the extra legs come from?`,
        solution: `If all ${heads} animals were chickens: ${heads} × 2 = ${2 * heads} legs.<br>There are really ${legs} legs, so ${legs} − ${2 * heads} = ${legs - 2 * heads} extra legs.<br>Each cow has 2 more legs than a chicken: ${legs - 2 * heads} ÷ 2 = <b>${cows}</b> cows.`,
      };
    },
  },
  {
    topic: "Number Sense",
    make() {
      const k = R(10, 60), sum = 3 * k + 3;
      return {
        text: `The sum of three consecutive whole numbers is ${sum}. What is the largest of the three numbers?`,
        answer: k + 2,
        hint: `For three numbers in a row, the middle number is the average.`,
        solution: `The middle number is the sum divided by 3: ${sum} ÷ 3 = ${k + 1}.<br>The numbers are ${k}, ${k + 1}, ${k + 2}. The largest is <b>${k + 2}</b>.`,
      };
    },
  },
  {
    topic: "Patterns",
    make() {
      const a = R(2, 9), d = R(3, 8), n = R(15, 30), ans = a + (n - 1) * d;
      return {
        text: `The pattern ${a}, ${a + d}, ${a + 2 * d}, ${a + 3 * d}, ... continues in the same way. What is the ${n}th number in the pattern?`,
        answer: ans,
        hint: `How much is added each time? How many times has it been added to get to the ${n}th number?`,
        solution: `Each number is ${d} more than the one before.<br>To get from the 1st number to the ${n}th, we add ${d} a total of ${n - 1} times.<br>${a} + ${n - 1} × ${d} = ${a} + ${(n - 1) * d} = <b>${ans}</b>.`,
      };
    },
  },
  {
    topic: "Logic",
    make() {
      const d = pick([2, 3, 4, 5]), gaps = R(8, 20), L = d * gaps;
      return {
        text: `A straight fence is ${L} meters long. There is a post at each end, and a post every ${d} meters along the fence. How many posts are there?`,
        answer: gaps + 1,
        hint: `Draw a short fence first. Count the gaps and count the posts. Which is bigger?`,
        solution: `There are ${L} ÷ ${d} = ${gaps} gaps between posts.<br>A straight fence always has one more post than gaps: ${gaps} + 1 = <b>${gaps + 1}</b>.`,
      };
    },
  },
  {
    topic: "Geometry",
    make() {
      const w = R(3, 12), m = pick([2, 3]), l = m * w, P = 2 * (l + w);
      const times = m === 2 ? "twice" : "three times";
      return {
        text: `A rectangle's length is ${times} its width. Its perimeter is ${P} cm. What is its area in square cm?`,
        answer: l * w,
        hint: `Think of the width as 1 part. Then the length is ${m} parts. How many parts go all the way around?`,
        solution: `Width = 1 part, length = ${m} parts. Around the rectangle: ${m} + 1 + ${m} + 1 = ${2 * (m + 1)} parts.<br>${P} ÷ ${2 * (m + 1)} = ${w}, so width = ${w} cm and length = ${l} cm.<br>Area = ${l} × ${w} = <b>${l * w}</b> square cm.`,
      };
    },
  },
  {
    topic: "Counting",
    make() {
      const N = R(25, 150);
      let ans, sol;
      if (N < 100) {
        ans = 9 + 2 * (N - 9);
        sol = `1 to 9: 9 numbers × 1 digit = 9.<br>10 to ${N}: ${N - 9} numbers × 2 digits = ${2 * (N - 9)}.<br>9 + ${2 * (N - 9)} = <b>${ans}</b>.`;
      } else {
        ans = 9 + 180 + 3 * (N - 99);
        sol = `1 to 9: 9 digits.<br>10 to 99: 90 numbers × 2 = 180 digits.<br>100 to ${N}: ${N - 99} numbers × 3 = ${3 * (N - 99)} digits.<br>9 + 180 + ${3 * (N - 99)} = <b>${ans}</b>.`;
      }
      return {
        text: `${pick(NAMES)} writes all the whole numbers from 1 to ${N}. How many digits does ${pick(["she", "he"])} write in all?`,
        answer: ans,
        hint: `Split the numbers into groups: 1-digit numbers, 2-digit numbers${N >= 100 ? ", 3-digit numbers" : ""}.`,
        solution: sol,
      };
    },
  },
  {
    topic: "Number Sense",
    make() {
      const t = R(0, 6), n = R(20, 100), ans = DAYS[(t + n) % 7];
      return {
        text: `Today is ${DAYS[t]}. What day of the week will it be ${n} days from today?`,
        answer: ans,
        choices: DAYS,
        hint: `Every 7 days it is the same day of the week again. What is the remainder when you divide ${n} by 7?`,
        solution: `${n} = 7 × ${Math.floor(n / 7)} + ${n % 7}.<br>After ${7 * Math.floor(n / 7)} days it is ${DAYS[t]} again. Then count ${n % 7} more day(s): <b>${ans}</b>.`,
      };
    },
  },
  {
    topic: "Logic",
    make() {
      const dimes = R(2, 12), nickels = R(2, 12), T = dimes + nickels, V = 10 * dimes + 5 * nickels;
      const name = pick(NAMES);
      return {
        text: `${name} has ${T} coins. All of them are dimes or nickels. Together they are worth ${V} cents. How many dimes does ${name} have?`,
        answer: dimes,
        hint: `What if all ${T} coins were nickels? How much money is missing?`,
        solution: `If all ${T} coins were nickels: ${T} × 5 = ${5 * T} cents.<br>That is ${V} − ${5 * T} = ${V - 5 * T} cents too little.<br>Swapping a nickel for a dime adds 5 cents: ${V - 5 * T} ÷ 5 = <b>${dimes}</b> dimes.`,
      };
    },
  },
  {
    topic: "Algebra Thinking",
    make() {
      const x = R(2, 20), m = R(2, 6), a = R(3, 15), r = x * m + a;
      return {
        text: `I am thinking of a number. I multiply it by ${m}, then add ${a}. The result is ${r}. What number was I thinking of?`,
        answer: x,
        hint: `Work backwards! Undo the last step first.`,
        solution: `Undo "add ${a}": ${r} − ${a} = ${r - a}.<br>Undo "multiply by ${m}": ${r - a} ÷ ${m} = <b>${x}</b>.`,
      };
    },
  },
  {
    topic: "Number Sense",
    make() {
      const [a, b] = pick([[2, 3], [3, 5], [2, 5], [3, 4], [4, 6]]);
      const N = R(30, 100), l = lcm(a, b);
      const na = Math.floor(N / a), nb = Math.floor(N / b), nl = Math.floor(N / l), ans = na + nb - nl;
      return {
        text: `How many whole numbers from 1 to ${N} are divisible by ${a} or by ${b} (or both)?`,
        answer: ans,
        hint: `Count multiples of ${a}, then multiples of ${b}. Some numbers got counted twice. Which ones?`,
        solution: `Multiples of ${a}: ${N} ÷ ${a} → ${na}.<br>Multiples of ${b}: ${N} ÷ ${b} → ${nb}.<br>Multiples of both (multiples of ${l}) were counted twice: ${nl}.<br>${na} + ${nb} − ${nl} = <b>${ans}</b>.`,
      };
    },
  },
  {
    topic: "Geometry",
    make() {
      const n = R(2, 5);
      let ans = 0;
      const parts = [];
      for (let k = n; k >= 1; k--) {
        const s = n - k + 1;
        ans += s * s;
        parts.push(`${k}×${k} squares: ${s} × ${s} = ${s * s}`);
      }
      return {
        text: `A ${n}-by-${n} grid is made of small squares. Counting squares of ALL sizes, how many squares are in the grid?`,
        answer: ans,
        hint: `Count the 1×1 squares, then the 2×2 squares, and so on. Add them up.`,
        solution: parts.reverse().join("<br>") + `<br>Total = <b>${ans}</b>.`,
      };
    },
  },
  {
    topic: "Number Sense",
    make() {
      const A = R(78, 85), B = A + R(1, 3), need = 5 * B - 4 * A, name = pick(NAMES);
      return {
        text: `${name}'s average score on 4 tests is ${A}. What score does ${name} need on the 5th test to make the average of all 5 tests equal ${B}?`,
        answer: need,
        hint: `Average × number of tests = total points. Find the total now and the total needed.`,
        solution: `Points so far: 4 × ${A} = ${4 * A}.<br>Points needed for an average of ${B} on 5 tests: 5 × ${B} = ${5 * B}.<br>${5 * B} − ${4 * A} = <b>${need}</b>.`,
      };
    },
  },
  {
    topic: "Patterns",
    make() {
      const N = pick([10, 20, 30, 40, 50, 60, 100]), ans = (N * (N + 1)) / 2;
      return {
        text: `What is 1 + 2 + 3 + ... + ${N - 1} + ${N}?`,
        answer: ans,
        hint: `Pair the first and last numbers: 1 + ${N}. Then 2 + ${N - 1}. What do you notice?`,
        solution: `Each pair adds to ${N + 1} (1 + ${N}, 2 + ${N - 1}, ...).<br>There are ${N} ÷ 2 = ${N / 2} pairs.<br>${N / 2} × ${N + 1} = <b>${ans}</b>.`,
      };
    },
  },
  {
    topic: "Number Sense",
    make() {
      const [a, b] = pick([[4, 6], [6, 8], [6, 10], [8, 12], [9, 12], [10, 15], [12, 18], [5, 7], [6, 9]]);
      return {
        text: `The Red bus leaves the station every ${a} minutes. The Blue bus leaves every ${b} minutes. They both leave at 8:00. How many minutes later will they next leave at the same time?`,
        answer: lcm(a, b),
        hint: `List the times for each bus: ${a}, ${2 * a}, ${3 * a}, ... and ${b}, ${2 * b}, ... Find the first number on both lists.`,
        solution: `Red: ${[1, 2, 3, 4, 5].map(i => i * a).join(", ")}, ...<br>Blue: ${[1, 2, 3, 4].map(i => i * b).join(", ")}, ...<br>The first number on both lists (least common multiple) is <b>${lcm(a, b)}</b>.`,
      };
    },
  },
  {
    topic: "Counting",
    make() {
      const s = R(3, 6), p = R(2, 5), h = R(2, 4), name = pick(NAMES), ans = s * p * h;
      return {
        text: `${name} has ${s} shirts, ${p} pairs of pants, and ${h} hats. An outfit is 1 shirt, 1 pair of pants, and 1 hat. How many different outfits can ${name} make?`,
        answer: ans,
        hint: `For each shirt, how many pants can go with it? Then for each shirt-and-pants, how many hats?`,
        solution: `${s} shirts × ${p} pants = ${s * p} shirt-and-pants pairs.<br>Each pair can go with ${h} hats: ${s * p} × ${h} = <b>${ans}</b>.`,
      };
    },
  },
  {
    topic: "Patterns",
    make() {
      const n = R(5, 15), last = 2 * n - 1;
      return {
        text: `What is 1 + 3 + 5 + 7 + ... + ${last}? (the sum of odd numbers from 1 to ${last})`,
        answer: n * n,
        hint: `Try small cases: 1 = ?, 1 + 3 = ?, 1 + 3 + 5 = ?. What kind of numbers are these?`,
        solution: `1 = 1×1, 1+3 = 2×2, 1+3+5 = 3×3 ... The sum of the first n odd numbers is n × n.<br>From 1 to ${last} there are ${n} odd numbers, so the sum is ${n} × ${n} = <b>${n * n}</b>.`,
      };
    },
  },
  {
    topic: "Algebra Thinking",
    make() {
      const b = R(2, 7), m = pick([3, 4]), D = (m - 1) * b, name = pick(NAMES);
      return {
        text: `${name} is ${m} times as old as ${pick(["her", "his"])} little brother. The difference between their ages is ${D} years. How old is ${name}?`,
        answer: m * b,
        hint: `Draw bars: the brother is 1 bar, ${name} is ${m} bars. How many bars is the difference?`,
        solution: `Brother = 1 part, ${name} = ${m} parts. Difference = ${m - 1} parts = ${D} years.<br>1 part = ${D} ÷ ${m - 1} = ${b} years.<br>${name} = ${m} × ${b} = <b>${m * b}</b> years old.`,
      };
    },
  },
];

const TOPICS = [...new Set(GENERATORS.map(g => g.topic))];

function makeProblem(gen) {
  const g = gen || pick(GENERATORS);
  return { topic: g.topic, ...g.make() };
}

// A contest set: different problem types, no repeats
function makeContest(count) {
  const shuffled = [...GENERATORS].sort(() => Math.random() - 0.5);
  const list = [];
  for (let i = 0; i < count; i++) list.push(makeProblem(shuffled[i % shuffled.length]));
  return list;
}
