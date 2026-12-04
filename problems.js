// =====================================================================
//  Problem generators for Math Contest Coach (grade 4 contest style)
//
//  Every generator makes a NEW version of a classic contest problem each
//  time, with random numbers. Each one has 3 levels:
//      L = 1  Easy    (warm-up)
//      L = 2  Medium  (typical grade 4 contest problem)
//      L = 3  Hard    (challenge: the last problems on a contest)
//
//  To add your own problem type, copy one block below and change it.
//  make(L) returns:
//    text     - the question (HTML allowed)
//    answer   - the correct answer (a number, or a string for choices)
//    choices  - (optional) list of answer buttons instead of the keypad
//    hint     - a nudge in the right direction
//    solution - step-by-step explanation; put the final answer in <b>..</b>
// =====================================================================

const R = (lo, hi) => Math.floor(Math.random() * (hi - lo + 1)) + lo;
const pick = arr => arr[R(0, arr.length - 1)];
const lv = (L, easy, medium, hard) => [easy, medium, hard][L - 1];
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const lcm = (a, b) => (a * b) / gcd(a, b);
const lcmAll = arr => arr.reduce(lcm);
const shuffle = arr => [...arr].sort(() => Math.random() - 0.5);
const NAMES = ["Maya", "Leo", "Aria", "Sam", "Priya", "Noah", "Zoe", "Eli", "Ava", "Ravi", "Mia", "Omar", "Lily", "Kai"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const LEVEL_NAMES = { 1: "Easy", 2: "Medium", 3: "Hard" };

function digitsUsed(N) {
  if (N < 10) return N;
  if (N < 100) return 9 + 2 * (N - 9);
  return 189 + 3 * (N - 99);
}
function fmtTime(min) {
  const h = Math.floor(min / 60) % 24, m = min % 60;
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}
function factorPairs(N) {
  const pairs = [];
  for (let i = 1; i * i <= N; i++) if (N % i === 0) pairs.push(i === N / i ? `${i}×${i}` : `${i}×${N / i}`);
  return pairs;
}
function countFactors(N) {
  let c = 0;
  for (let i = 1; i <= N; i++) if (N % i === 0) c++;
  return c;
}
function distinctDigits(k, withZero) {
  const nonzero = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const d = withZero ? [0, ...nonzero.slice(0, k - 1)] : nonzero.slice(0, k);
  return d.sort((a, b) => a - b);
}

const GENERATORS = [
  // ------------------------------------------------------------ COUNTING
  {
    topic: "Counting", name: "Handshakes",
    make(L) {
      if (L === 3) {
        const c = R(3, 7), p = 2 * c, all = (p * (p - 1)) / 2, ans = all - c;
        return {
          text: `${c} married couples go to a party. Everyone shakes hands once with every other person, except that nobody shakes hands with their own partner. How many handshakes are there?`,
          answer: ans,
          hint: `First count the handshakes as if everyone shook hands with everyone. Then take away the ones that did not happen.`,
          solution: `There are ${p} people. If everyone shook hands with everyone: ${p} × ${p - 1} ÷ 2 = ${all}.<br>The ${c} couples did not shake hands with each other, so subtract ${c}.<br>${all} − ${c} = <b>${ans}</b>.`,
        };
      }
      const n = L === 1 ? R(4, 7) : R(8, 15), ans = (n * (n - 1)) / 2;
      return {
        text: `${n} friends meet at a party. Each friend shakes hands with every other friend exactly once. How many handshakes happen in all?`,
        answer: ans,
        hint: `Each person shakes ${n - 1} hands. But be careful: that counts every handshake twice!`,
        solution: `Each of the ${n} friends shakes ${n - 1} hands: ${n} × ${n - 1} = ${n * (n - 1)}.<br>Every handshake involves 2 people, so it was counted twice.<br>${n * (n - 1)} ÷ 2 = <b>${ans}</b>.`,
      };
    },
  },
  {
    topic: "Counting", name: "Digits written",
    make(L) {
      if (L === 3) {
        const N = R(100, 350), D = digitsUsed(N);
        return {
          text: `The pages of a book are numbered 1, 2, 3, and so on. Printing all the page numbers used ${D} digits in total. How many pages does the book have?`,
          answer: N,
          hint: `How many digits do pages 1–9 use? Pages 10–99? How many digits are left for 3-digit pages?`,
          solution: `Pages 1–9 use 9 digits. Pages 10–99 use 90 × 2 = 180 digits. Together: 189 digits.<br>That leaves ${D} − 189 = ${D - 189} digits for 3-digit pages: ${D - 189} ÷ 3 = ${N - 99} pages.<br>Those are pages 100 to ${99} + ${N - 99} = <b>${N}</b>.`,
        };
      }
      const N = L === 1 ? R(20, 60) : R(60, 200), ans = digitsUsed(N);
      let sol;
      if (N < 100) sol = `1 to 9: 9 numbers × 1 digit = 9.<br>10 to ${N}: ${N - 9} numbers × 2 digits = ${2 * (N - 9)}.<br>9 + ${2 * (N - 9)} = <b>${ans}</b>.`;
      else sol = `1 to 9: 9 digits.<br>10 to 99: 90 numbers × 2 = 180 digits.<br>100 to ${N}: ${N - 99} numbers × 3 = ${3 * (N - 99)} digits.<br>9 + 180 + ${3 * (N - 99)} = <b>${ans}</b>.`;
      return {
        text: `${pick(NAMES)} writes all the whole numbers from 1 to ${N}. How many digits are written in all?`,
        answer: ans,
        hint: `Split the numbers into groups: 1-digit numbers, 2-digit numbers${N >= 100 ? ", 3-digit numbers" : ""}.`,
        solution: sol,
      };
    },
  },
  {
    topic: "Counting", name: "Squares & rectangles in a grid",
    make(L) {
      if (L === 3) {
        const n = R(3, 5), v = ((n + 1) * n) / 2, ans = 3 * v;
        return {
          text: `A large rectangle is divided into 2 rows and ${n} columns of small squares. How many rectangles of ALL sizes are in the picture? (Squares count as rectangles too.)`,
          answer: ans,
          hint: `Every rectangle is made by choosing 2 of the horizontal lines and 2 of the vertical lines.`,
          solution: `There are 3 horizontal lines. Choosing 2 of them: 3 ways.<br>There are ${n + 1} vertical lines. Choosing 2 of them: ${n + 1} × ${n} ÷ 2 = ${v} ways.<br>Each choice makes one rectangle: 3 × ${v} = <b>${ans}</b>.`,
        };
      }
      const n = L === 1 ? R(2, 3) : R(4, 6);
      let ans = 0;
      const parts = [];
      for (let k = 1; k <= n; k++) {
        const s = n - k + 1;
        ans += s * s;
        parts.push(`${k}×${k} squares: ${s} × ${s} = ${s * s}`);
      }
      return {
        text: `A ${n}-by-${n} grid is made of small squares. Counting squares of ALL sizes, how many squares are in the grid?`,
        answer: ans,
        hint: `Count the 1×1 squares, then the 2×2 squares, and so on. Add them up.`,
        solution: parts.join("<br>") + `<br>Total = <b>${ans}</b>.`,
      };
    },
  },
  {
    topic: "Counting", name: "Outfits",
    make(L) {
      const name = pick(NAMES), s = R(2, 5), p = R(2, 4), h = R(2, 4);
      if (L === 1) {
        const ans = s * p;
        return {
          text: `${name} has ${s} shirts and ${p} pairs of pants. An outfit is 1 shirt and 1 pair of pants. How many different outfits can ${name} make?`,
          answer: ans,
          hint: `For each shirt, how many pants can go with it?`,
          solution: `Each of the ${s} shirts can go with ${p} pants: ${s} × ${p} = <b>${ans}</b>.`,
        };
      }
      const all = s * p * h;
      if (L === 2) return {
        text: `${name} has ${s} shirts, ${p} pairs of pants, and ${h} hats. An outfit is 1 shirt, 1 pair of pants, and 1 hat. How many different outfits can ${name} make?`,
        answer: all,
        hint: `For each shirt, how many pants can go with it? Then for each shirt-and-pants, how many hats?`,
        solution: `${s} shirts × ${p} pants = ${s * p} shirt-and-pants pairs.<br>Each pair can go with ${h} hats: ${s * p} × ${h} = <b>${all}</b>.`,
      };
      const ans = all - p;
      return {
        text: `${name} has ${s} shirts (one of them is red), ${p} pairs of pants, and ${h} hats (one of them is green). An outfit is 1 shirt, 1 pair of pants, and 1 hat. ${name} will never wear the red shirt with the green hat. How many different outfits can ${name} make?`,
        answer: ans,
        hint: `Count all outfits first. Then count the outfits that have BOTH the red shirt and the green hat, and take them away.`,
        solution: `All outfits: ${s} × ${p} × ${h} = ${all}.<br>Outfits with the red shirt AND green hat: only the pants can change, so ${p}.<br>${all} − ${p} = <b>${ans}</b>.`,
      };
    },
  },
  {
    topic: "Counting", name: "Making numbers from digits",
    make(L) {
      if (L === 1) {
        const k = R(3, 5), d = distinctDigits(k, false), ans = k * (k - 1);
        return {
          text: `How many different 2-digit numbers can you make using the digits ${d.join(", ")} if you cannot use a digit twice in the same number?`,
          answer: ans,
          hint: `How many choices are there for the tens digit? After that, how many are left for the ones digit?`,
          solution: `Tens digit: ${k} choices. Ones digit: ${k - 1} choices left.<br>${k} × ${k - 1} = <b>${ans}</b>.`,
        };
      }
      if (L === 2) {
        const k = R(4, 6), d = distinctDigits(k, false), ans = k * (k - 1) * (k - 2);
        return {
          text: `How many different 3-digit numbers can you make using the digits ${d.join(", ")} if no digit can be used twice in the same number?`,
          answer: ans,
          hint: `Fill the hundreds, tens and ones places one at a time. How many choices for each?`,
          solution: `Hundreds: ${k} choices. Tens: ${k - 1} left. Ones: ${k - 2} left.<br>${k} × ${k - 1} × ${k - 2} = <b>${ans}</b>.`,
        };
      }
      const k = R(4, 6), d = distinctDigits(k, true), ans = (k - 1) * (k - 1) * (k - 2);
      return {
        text: `How many different 3-digit numbers can you make using the digits ${d.join(", ")} if no digit can be used twice in the same number?`,
        answer: ans,
        hint: `Careful! A 3-digit number cannot start with 0.`,
        solution: `Hundreds: any digit except 0, so ${k - 1} choices.<br>Tens: any of the ${k - 1} digits not used yet (0 is allowed now).<br>Ones: ${k - 2} digits left.<br>${k - 1} × ${k - 1} × ${k - 2} = <b>${ans}</b>.`,
      };
    },
  },

  // ------------------------------------------------------------ LOGIC
  {
    topic: "Logic", name: "Heads and legs",
    make(L) {
      const [lowName, highName, low, high, part, unit] = L === 3
        ? ["bicycles", "tricycles", 2, 3, "wheels", "vehicles"]
        : ["chickens", "cows", 2, 4, "legs", "heads"];
      const hi = L === 1 ? R(2, 6) : R(4, 18), lo = L === 1 ? R(2, 6) : R(4, 18);
      const count = hi + lo, total = high * hi + low * lo, extra = total - low * count;
      const intro = L === 3
        ? `A bike shop has only bicycles and tricycles. There are ${count} vehicles with ${total} wheels in total.`
        : `A farm has only chickens and cows. Altogether there are ${count} heads and ${total} legs.`;
      return {
        text: `${intro} How many ${highName} are there?`,
        answer: hi,
        hint: `Pretend they are ALL ${lowName}. How many ${part} would that be? Where do the extra ${part} come from?`,
        solution: `If all ${count} were ${lowName}: ${count} × ${low} = ${low * count} ${part}.<br>There are really ${total}, so ${total} − ${low * count} = ${extra} extra ${part}.<br>Each one of the ${highName} has ${high - low} more ${part}: ${extra} ÷ ${high - low} = <b>${hi}</b> ${highName}.`,
      };
    },
  },
  {
    topic: "Logic", name: "Fence posts",
    make(L) {
      if (L === 3) {
        const d = pick([2, 3, 4, 5]), s = d * R(3, 10), ans = (4 * s) / d;
        return {
          text: `A square garden has sides ${s} meters long. A fence goes all the way around it, with a post at every corner and a post every ${d} meters. How many posts are there?`,
          answer: ans,
          hint: `When a fence goes all the way around and closes up, how do the number of posts and gaps compare?`,
          solution: `All the way around is 4 × ${s} = ${4 * s} meters, so there are ${4 * s} ÷ ${d} = ${ans} gaps.<br>For a closed loop, the number of posts equals the number of gaps (the last gap ends at the first post): <b>${ans}</b>.`,
        };
      }
      const d = L === 1 ? R(2, 5) : pick([3, 4, 5, 6, 10]), gaps = L === 1 ? R(4, 10) : R(10, 30), Lm = d * gaps;
      return {
        text: `A straight fence is ${Lm} meters long. There is a post at each end, and a post every ${d} meters along the fence. How many posts are there?`,
        answer: gaps + 1,
        hint: `Draw a short fence first. Count the gaps and count the posts. Which is bigger?`,
        solution: `There are ${Lm} ÷ ${d} = ${gaps} gaps between posts.<br>A straight fence always has one more post than gaps: ${gaps} + 1 = <b>${gaps + 1}</b>.`,
      };
    },
  },
  {
    topic: "Logic", name: "Coins",
    make(L) {
      const name = pick(NAMES);
      const [hiName, loName, hv, lv_] = L === 3 ? ["quarters", "dimes", 25, 10] : ["dimes", "nickels", 10, 5];
      const hi = L === 1 ? R(1, 6) : R(3, 15), lo = L === 1 ? R(1, 6) : R(3, 15);
      const T = hi + lo, V = hv * hi + lv_ * lo, short = V - lv_ * T;
      return {
        text: `${name} has ${T} coins. All of them are ${hiName} or ${loName}. Together they are worth ${V} cents. How many ${hiName} does ${name} have?`,
        answer: hi,
        hint: `What if all ${T} coins were ${loName}? How much money would be missing?`,
        solution: `If all ${T} coins were ${loName}: ${T} × ${lv_} = ${lv_ * T} cents.<br>That is ${V} − ${lv_ * T} = ${short} cents too little.<br>Swapping one of the ${loName} for one of the ${hiName} adds ${hv - lv_} cents: ${short} ÷ ${hv - lv_} = <b>${hi}</b>.`,
      };
    },
  },
  {
    topic: "Logic", name: "Standing in line",
    make(L) {
      const A = pick(NAMES);
      if (L === 1) {
        const N = R(10, 30), a = R(2, N - 1), ans = N - a + 1;
        return {
          text: `${N} children stand in a line. ${A} is number ${a} counting from the front. What is ${A}'s position counting from the back?`,
          answer: ans,
          hint: `How many children are behind ${A}? Then add ${A}.`,
          solution: `Children behind ${A}: ${N} − ${a} = ${N - a}.<br>Counting from the back, ${A} comes right after them: ${N - a} + 1 = <b>${ans}</b>.`,
        };
      }
      if (L === 2) {
        const a = R(4, 15), b = R(4, 15), ans = a + b - 1;
        return {
          text: `Some children stand in a line. ${A} is ${a}th from the front and ${b}th from the back. How many children are in the line?`,
          answer: ans,
          hint: `If you add ${a} and ${b}, who did you count twice?`,
          solution: `${a} + ${b} = ${a + b}, but ${A} was counted in both numbers.<br>${a + b} − 1 = <b>${ans}</b>.`,
        };
      }
      const B = pick(NAMES.filter(n => n !== A)), a = R(3, 9), k = R(2, 6), b = R(3, 9), ans = a + k + b;
      return {
        text: `Children stand in a line. ${A} is ${a}th from the front. ${B} is ${b}th from the back. ${A} is ahead of ${B}, and there are exactly ${k} children between them. How many children are in the line?`,
        answer: ans,
        hint: `Draw it! Count the front part up to ${A}, the middle part, and the back part starting at ${B}.`,
        solution: `From the front up to ${A}: ${a} children.<br>Between them: ${k} children.<br>From ${B} to the back: ${b} children.<br>${a} + ${k} + ${b} = <b>${ans}</b>.`,
      };
    },
  },
  {
    topic: "Logic", name: "Socks in the dark",
    make(L) {
      const colors = shuffle(["red", "blue", "green", "black", "white"]);
      if (L === 1) {
        const c = R(2, 4), list = colors.slice(0, c), counts = list.map(() => R(5, 12));
        const desc = list.map((col, i) => `${counts[i]} ${col}`).join(", ");
        return {
          text: `A drawer has socks: ${desc}. In the dark, ${pick(NAMES)} takes socks without looking. How many socks must be taken to be SURE of getting two socks of the same color?`,
          answer: c + 1,
          hint: `Think of the unluckiest case. How many socks could you take and still have all different colors?`,
          solution: `Unluckiest case: one sock of each color, ${c} socks, and still no pair.<br>The next sock must match one of them: ${c} + 1 = <b>${c + 1}</b>.`,
        };
      }
      const [x, y, z] = colors, nx = R(4, 12), ny = R(4, 12), nz = R(4, 12);
      const desc = `${nx} ${x}, ${ny} ${y}, and ${nz} ${z}`;
      if (L === 2) {
        const ans = ny + nz + 2;
        return {
          text: `A drawer has ${desc} socks. Taking socks without looking, how many must you take to be SURE of getting 2 ${x} socks?`,
          answer: ans,
          hint: `In the unluckiest case, you pick every sock that is NOT ${x} first.`,
          solution: `Unluckiest case: all ${ny} ${y} and all ${nz} ${z} come first: ${ny + nz} socks, and no ${x} yet.<br>Then you need 2 more to get 2 ${x}: ${ny + nz} + 2 = <b>${ans}</b>.`,
        };
      }
      const sorted = [nx, ny, nz].sort((a, b) => b - a), ans = sorted[0] + sorted[1] + 1;
      return {
        text: `A drawer has ${desc} socks. Taking socks without looking, how many must you take to be SURE of getting at least one sock of EVERY color?`,
        answer: ans,
        hint: `Unluckiest case: you keep getting only two of the colors. Which two colors would make you wait the longest?`,
        solution: `Worst case: you take all socks of the two biggest colors first: ${sorted[0]} + ${sorted[1]} = ${sorted[0] + sorted[1]} socks, and still have no sock of the third color.<br>One more sock must be the missing color: <b>${ans}</b>.`,
      };
    },
  },
  {
    topic: "Logic", name: "Overlapping groups",
    make(L) {
      const C = R(2, 8), A = C + R(3, 10), B = C + R(3, 10), neither = R(1, 6), N = A + B - C + neither;
      const intro = `In a class of ${N} students, ${A} play soccer and ${B} play basketball.`;
      if (L === 1) return {
        text: `${intro} ${C} students play both sports. How many students play soccer but NOT basketball?`,
        answer: A - C,
        hint: `Draw two overlapping circles. The ${C} who play both are in the middle.`,
        solution: `Of the ${A} soccer players, ${C} also play basketball.<br>${A} − ${C} = <b>${A - C}</b> play only soccer.`,
      };
      if (L === 2) return {
        text: `${intro} ${C} students play both sports. How many students play NEITHER sport?`,
        answer: neither,
        hint: `If you add ${A} + ${B}, the students who play both get counted twice.`,
        solution: `Students who play at least one sport: ${A} + ${B} − ${C} = ${A + B - C} (subtract those counted twice).<br>${N} − ${A + B - C} = <b>${neither}</b> play neither.`,
      };
      return {
        text: `${intro} ${neither} students play neither sport. How many students play BOTH sports?`,
        answer: C,
        hint: `How many students play at least one sport? Compare that with ${A} + ${B}.`,
        solution: `Students who play at least one sport: ${N} − ${neither} = ${N - neither}.<br>But ${A} + ${B} = ${A + B}. The extra ${A + B} − ${N - neither} were counted twice, because they play both: <b>${C}</b>.`,
      };
    },
  },

  // ------------------------------------------------------------ NUMBER SENSE
  {
    topic: "Number Sense", name: "Consecutive numbers",
    make(L) {
      if (L === 1) {
        const k = R(5, 30), sum = 3 * k + 3;
        return {
          text: `The sum of three consecutive whole numbers is ${sum}. What is the largest of the three numbers?`,
          answer: k + 2,
          hint: `For three numbers in a row, the middle number is the average.`,
          solution: `The middle number is ${sum} ÷ 3 = ${k + 1}.<br>The numbers are ${k}, ${k + 1}, ${k + 2}. The largest is <b>${k + 2}</b>.`,
        };
      }
      if (L === 2) {
        const k = R(10, 60), sum = 5 * k + 10;
        return {
          text: `The sum of five consecutive whole numbers is ${sum}. What is the largest of the five numbers?`,
          answer: k + 4,
          hint: `With an odd count of numbers in a row, the middle one is the average.`,
          solution: `The middle (3rd) number is ${sum} ÷ 5 = ${k + 2}.<br>The numbers are ${k}, ${k + 1}, ${k + 2}, ${k + 3}, ${k + 4}. The largest is <b>${k + 4}</b>.`,
        };
      }
      const a = 2 * R(5, 40), sum = 4 * a + 12;
      return {
        text: `The sum of four consecutive EVEN numbers is ${sum}. What is the largest of the four numbers?`,
        answer: a + 6,
        hint: `Call the smallest number "S". The others are S+2, S+4, S+6.`,
        solution: `The numbers are S, S+2, S+4, S+6. Their sum is 4 × S + 12.<br>4 × S = ${sum} − 12 = ${sum - 12}, so S = ${a}.<br>The largest is ${a} + 6 = <b>${a + 6}</b>.`,
      };
    },
  },
  {
    topic: "Number Sense", name: "Days of the week",
    make(L) {
      const t = R(0, 6), n = lv(L, R(8, 30), R(30, 100), R(100, 400)), ans = DAYS[(t + n) % 7];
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
    topic: "Number Sense", name: "Divisibility counting",
    make(L) {
      const N = R(30, 100);
      if (L === 1) {
        const a = R(3, 9), ans = Math.floor(N / a);
        return {
          text: `How many whole numbers from 1 to ${N} are multiples of ${a}?`,
          answer: ans,
          hint: `How many times does ${a} fit into ${N}?`,
          solution: `${N} ÷ ${a} = ${ans} with remainder ${N % a}. The multiples are ${a}, ${2 * a}, ..., ${ans * a}: <b>${ans}</b> numbers.`,
        };
      }
      const [a, b] = pick([[2, 3], [3, 5], [2, 5], [3, 4], [4, 6]]), l = lcm(a, b);
      const na = Math.floor(N / a), nb = Math.floor(N / b), nl = Math.floor(N / l), either = na + nb - nl;
      const steps = `Multiples of ${a}: ${na}. Multiples of ${b}: ${nb}.<br>Multiples of both (multiples of ${l}) got counted twice: ${nl}.<br>Divisible by ${a} or ${b}: ${na} + ${nb} − ${nl} = `;
      if (L === 2) return {
        text: `How many whole numbers from 1 to ${N} are divisible by ${a} or by ${b} (or both)?`,
        answer: either,
        hint: `Count multiples of ${a}, then multiples of ${b}. Some numbers got counted twice. Which ones?`,
        solution: steps + `<b>${either}</b>.`,
      };
      const ans = N - either;
      return {
        text: `How many whole numbers from 1 to ${N} are divisible by NEITHER ${a} NOR ${b}?`,
        answer: ans,
        hint: `First count the numbers that ARE divisible by ${a} or ${b}. Then take them away from ${N}.`,
        solution: steps + `${either}.<br>Not divisible by either: ${N} − ${either} = <b>${ans}</b>.`,
      };
    },
  },
  {
    topic: "Number Sense", name: "Averages",
    make(L) {
      const name = pick(NAMES);
      if (L === 1) {
        const avg = R(10, 30), a = avg - R(1, 8), b = avg + R(1, 8), c = 3 * avg - a - b, nums = shuffle([a, b, c]);
        return {
          text: `What is the average of ${nums[0]}, ${nums[1]}, and ${nums[2]}?`,
          answer: avg,
          hint: `Add the numbers, then divide by how many numbers there are.`,
          solution: `${nums[0]} + ${nums[1]} + ${nums[2]} = ${3 * avg}.<br>${3 * avg} ÷ 3 = <b>${avg}</b>.`,
        };
      }
      if (L === 2) {
        const A = R(78, 85), B = A + R(1, 3), need = 5 * B - 4 * A;
        return {
          text: `${name}'s average score on 4 tests is ${A}. What score does ${name} need on the 5th test to make the average of all 5 tests equal ${B}?`,
          answer: need,
          hint: `Average × number of tests = total points. Find the total now and the total needed.`,
          solution: `Points so far: 4 × ${A} = ${4 * A}.<br>Points needed for an average of ${B} on 5 tests: 5 × ${B} = ${5 * B}.<br>${5 * B} − ${4 * A} = <b>${need}</b>.`,
        };
      }
      const A = R(14, 30), B = R(A - 5, A + 3), x = 5 * A - 4 * B;
      return {
        text: `The average of 5 numbers is ${A}. When one of the numbers is removed, the average of the other 4 numbers is ${B}. What number was removed?`,
        answer: x,
        hint: `Find the total of all 5 numbers, and the total of the 4 that are left.`,
        solution: `Total of 5 numbers: 5 × ${A} = ${5 * A}.<br>Total of the 4 left: 4 × ${B} = ${4 * B}.<br>Removed number: ${5 * A} − ${4 * B} = <b>${x}</b>.`,
      };
    },
  },
  {
    topic: "Number Sense", name: "Buses and LCM",
    make(L) {
      if (L === 3) {
        const t = pick([[4, 6, 10], [6, 8, 12], [3, 4, 10], [5, 6, 8], [6, 10, 15], [4, 5, 6]]), ans = lcmAll(t);
        return {
          text: `Three buses leave the station together at 7:00. The Red bus leaves every ${t[0]} minutes, the Blue bus every ${t[1]} minutes, and the Green bus every ${t[2]} minutes. How many minutes later will all three next leave together?`,
          answer: ans,
          hint: `You need a number that ${t[0]}, ${t[1]} and ${t[2]} all divide into. Find the smallest one.`,
          solution: `We need the least common multiple of ${t.join(", ")}.<br>LCM of ${t[0]} and ${t[1]} is ${lcm(t[0], t[1])}. LCM of ${lcm(t[0], t[1])} and ${t[2]} is ${ans}.<br>They next leave together after <b>${ans}</b> minutes.`,
        };
      }
      const [a, b] = L === 1 ? pick([[4, 6], [3, 5], [5, 10], [6, 9], [2, 7]]) : pick([[6, 8], [6, 10], [8, 12], [9, 12], [10, 15], [12, 18], [5, 7], [8, 10]]);
      const ans = lcm(a, b);
      return {
        text: `The Red bus leaves the station every ${a} minutes. The Blue bus leaves every ${b} minutes. They both leave at 8:00. How many minutes later will they next leave at the same time?`,
        answer: ans,
        hint: `List the times for each bus: ${a}, ${2 * a}, ${3 * a}, ... and ${b}, ${2 * b}, ... Find the first number on both lists.`,
        solution: `Red: ${[1, 2, 3, 4, 5, 6].map(i => i * a).join(", ")}, ...<br>Blue: ${[1, 2, 3, 4, 5].map(i => i * b).join(", ")}, ...<br>The first number on both lists (least common multiple) is <b>${ans}</b>.`,
      };
    },
  },
  {
    topic: "Number Sense", name: "Ones digit",
    make(L) {
      if (L === 1) {
        const nums = [R(11, 99), R(11, 99), R(11, 99)], ans = nums.reduce((p, n) => (p * (n % 10)) % 10, 1);
        const ds = nums.map(n => n % 10);
        return {
          text: `What is the ones digit of ${nums[0]} × ${nums[1]} × ${nums[2]}? (You don't need to multiply it all out!)`,
          answer: ans,
          hint: `Only the ones digits affect the ones digit of the answer.`,
          solution: `Only the ones digits matter: ${ds[0]} × ${ds[1]} = ${ds[0] * ds[1]} → ones digit ${(ds[0] * ds[1]) % 10}.<br>${(ds[0] * ds[1]) % 10} × ${ds[2]} = ${((ds[0] * ds[1]) % 10) * ds[2]} → ones digit <b>${ans}</b>.`,
        };
      }
      const base = L === 2 ? pick([2, 3]) : pick([7, 8, 13, 17]), n = L === 2 ? R(10, 40) : R(40, 120);
      const cycle = [1, 2, 3, 4].map(k => Math.pow(base % 10, k) % 10), r = (n - 1) % 4, ans = cycle[r];
      return {
        text: `What is the ones digit of ${base}<sup>${n}</sup>? (That means ${base} multiplied by itself ${n} times.)`,
        answer: ans,
        hint: `Find the ones digits of ${base}<sup>1</sup>, ${base}<sup>2</sup>, ${base}<sup>3</sup>, ... Do you see a repeating pattern?`,
        solution: `Ones digits of ${base}<sup>1</sup>, ${base}<sup>2</sup>, ${base}<sup>3</sup>, ${base}<sup>4</sup>: ${cycle.join(", ")}, and then the pattern repeats every 4.<br>${n} ÷ 4 = ${Math.floor(n / 4)} remainder ${n % 4}${n % 4 === 0 ? " (so it is the last in the pattern)" : ""}.<br>The ones digit is <b>${ans}</b>.`,
      };
    },
  },
  {
    topic: "Number Sense", name: "Factors",
    make(L) {
      if (L === 3) {
        const N = R(30, 200), k = Math.floor(Math.sqrt(N)), sq = Array.from({ length: k }, (_, i) => (i + 1) * (i + 1));
        return {
          text: `How many whole numbers from 1 to ${N} have an ODD number of factors?`,
          answer: k,
          hint: `Factors usually come in pairs, like 3 × 4 = 12. When does a factor NOT have a different partner?`,
          solution: `Factors come in pairs (a × b). The only time a factor pairs with itself is when the number is a perfect square, like 6 × 6 = 36. So only perfect squares have an odd number of factors.<br>Squares up to ${N}: ${sq.join(", ")}.<br>That is <b>${k}</b> numbers.`,
        };
      }
      const N = L === 1 ? pick([12, 16, 18, 20, 24, 28, 30, 36]) : R(40, 100), ans = countFactors(N), pairs = factorPairs(N);
      return {
        text: `How many factors does ${N} have? (A factor divides ${N} with no remainder, and 1 and ${N} both count.)`,
        answer: ans,
        hint: `List factor pairs: 1 × ${N}, then try 2, 3, 4, ... until the pairs meet.`,
        solution: `Factor pairs: ${pairs.join(", ")}.<br>Count every number in the pairs (a square like 6×6 only counts once): <b>${ans}</b> factors.`,
      };
    },
  },
  {
    topic: "Number Sense", name: "Remainders",
    make(L) {
      if (L === 3) {
        const set = pick([[3, 4, 5], [2, 3, 4, 5], [4, 5, 6], [3, 5, 7], [2, 3, 4, 5, 6]]), l = lcmAll(set), ans = l - 1;
        const conds = set.map(d => `divided by ${d} leaves remainder ${d - 1}`).join(", ");
        return {
          text: `What is the smallest whole number that, when ${conds}?`,
          answer: ans,
          hint: `What happens if you add 1 to the number? Look at the remainders.`,
          solution: `Each remainder is 1 less than the divisor, so the number + 1 is divisible by ${set.join(", ")}.<br>The smallest such number is LCM(${set.join(", ")}) = ${l}.<br>So the number is ${l} − 1 = <b>${ans}</b>.`,
        };
      }
      const set = L === 1 ? pick([[2, 3], [2, 5], [3, 4], [3, 5], [4, 5]]) : pick([[2, 3, 4], [3, 4, 5], [2, 3, 5], [2, 3, 4, 5], [4, 5, 6]]);
      const l = lcmAll(set), ans = l + 1;
      return {
        text: `What is the smallest whole number greater than 1 that leaves a remainder of 1 when divided by ${set.slice(0, -1).join(", ")} or ${set[set.length - 1]}?`,
        answer: ans,
        hint: `If you subtract 1 from the number, what can you divide it by?`,
        solution: `The number − 1 must be divisible by ${set.join(", ")}.<br>The smallest such number is LCM(${set.join(", ")}) = ${l}.<br>So the number is ${l} + 1 = <b>${ans}</b>.`,
      };
    },
  },
  {
    topic: "Measurement & Money", name: "Time and clocks",
    make(L) {
      if (L === 3) {
        const h = R(1, 11), apart = Math.min(h, 12 - h), ans = 30 * apart;
        return {
          text: `What is the smaller angle, in degrees, between the hour hand and the minute hand of a clock at exactly ${h}:00?`,
          answer: ans,
          hint: `A full circle is 360°. How many degrees are between two numbers next to each other on a clock?`,
          solution: `There are 12 numbers around the clock: 360° ÷ 12 = 30° between neighbors.<br>At ${h}:00 the minute hand is on 12 and the hour hand is on ${h}. Going the short way, they are ${apart} numbers apart.<br>${apart} × 30° = <b>${ans}</b>°.`,
        };
      }
      const start = L === 1 ? 480 + 5 * R(0, 24) : 600 + 5 * R(0, 23), dur = L === 1 ? 5 * R(4, 22) : 5 * R(12, 40), end = start + dur;
      const nextHour = Math.ceil(start / 60) * 60, endHour = Math.floor(end / 60) * 60;
      let sol;
      if (end <= nextHour || nextHour > endHour) sol = `From ${fmtTime(start)} to ${fmtTime(end)} is <b>${dur}</b> minutes.`;
      else {
        const parts = [];
        if (nextHour > start) parts.push(`${fmtTime(start)} → ${fmtTime(nextHour)}: ${nextHour - start} min`);
        if (endHour > nextHour) parts.push(`${fmtTime(nextHour)} → ${fmtTime(endHour)}: ${endHour - nextHour} min`);
        if (end > endHour) parts.push(`${fmtTime(endHour)} → ${fmtTime(end)}: ${end - endHour} min`);
        sol = parts.join("<br>") + `<br>Total: <b>${dur}</b> minutes.`;
      }
      return {
        text: `${pick(["Soccer practice", "A movie", "A field trip", "Piano lessons"])} starts at ${fmtTime(start)} and ends at ${fmtTime(end)}. How many minutes long is it?`,
        answer: dur,
        hint: `Count up in steps: first to the next o'clock, then whole hours, then the extra minutes.`,
        solution: sol,
      };
    },
  },

  // ------------------------------------------------------------ PATTERNS
  {
    topic: "Patterns", name: "Number patterns",
    make(L) {
      if (L === 3) {
        const a = R(2, 20), d = R(3, 9), k = R(30, 80), X = a + (k - 1) * d;
        return {
          text: `The pattern ${a}, ${a + d}, ${a + 2 * d}, ${a + 3 * d}, ... continues in the same way. In which position is the number ${X}? (${a} is in position 1.)`,
          answer: k,
          hint: `How many times do you add ${d} to get from ${a} to ${X}?`,
          solution: `From ${a} to ${X} is ${X} − ${a} = ${X - a}.<br>That is ${X - a} ÷ ${d} = ${k - 1} jumps of ${d}.<br>Starting at position 1, after ${k - 1} jumps we are at position <b>${k}</b>.`,
        };
      }
      const a = L === 1 ? R(1, 9) : R(2, 20), d = L === 1 ? R(2, 5) : R(3, 9), n = L === 1 ? R(8, 15) : R(20, 50), ans = a + (n - 1) * d;
      return {
        text: `The pattern ${a}, ${a + d}, ${a + 2 * d}, ${a + 3 * d}, ... continues in the same way. What is the ${n}th number in the pattern?`,
        answer: ans,
        hint: `How much is added each time? How many times has it been added to get to the ${n}th number?`,
        solution: `Each number is ${d} more than the one before.<br>To get from the 1st number to the ${n}th, we add ${d} a total of ${n - 1} times.<br>${a} + ${n - 1} × ${d} = ${a} + ${(n - 1) * d} = <b>${ans}</b>.`,
      };
    },
  },
  {
    topic: "Patterns", name: "Adding in pairs",
    make(L) {
      if (L === 3) {
        const a = R(11, 40), count = 2 * R(5, 15), b = a + count - 1, ans = ((a + b) * count) / 2;
        return {
          text: `What is ${a} + ${a + 1} + ${a + 2} + ... + ${b}?`,
          answer: ans,
          hint: `How many numbers are there? Pair the first with the last.`,
          solution: `There are ${b} − ${a} + 1 = ${count} numbers.<br>Each pair (first + last, second + second-last, ...) adds to ${a} + ${b} = ${a + b}.<br>There are ${count} ÷ 2 = ${count / 2} pairs: ${count / 2} × ${a + b} = <b>${ans}</b>.`,
        };
      }
      const N = L === 1 ? pick([10, 12, 14, 16, 20]) : pick([30, 40, 50, 60, 80, 100]), ans = (N * (N + 1)) / 2;
      return {
        text: `What is 1 + 2 + 3 + ... + ${N - 1} + ${N}?`,
        answer: ans,
        hint: `Pair the first and last numbers: 1 + ${N}. Then 2 + ${N - 1}. What do you notice?`,
        solution: `Each pair adds to ${N + 1} (1 + ${N}, 2 + ${N - 1}, ...).<br>There are ${N} ÷ 2 = ${N / 2} pairs.<br>${N / 2} × ${N + 1} = <b>${ans}</b>.`,
      };
    },
  },
  {
    topic: "Patterns", name: "Odd number sums",
    make(L) {
      if (L === 3) {
        const lo = 2 * R(3, 8) + 1, hi = 2 * R(12, 25) - 1, nb = (hi + 1) / 2, na = (lo - 1) / 2, ans = nb * nb - na * na;
        return {
          text: `What is ${lo} + ${lo + 2} + ${lo + 4} + ... + ${hi}? (all the odd numbers from ${lo} to ${hi})`,
          answer: ans,
          hint: `The sum of the first n odd numbers is n × n. Can you find 1 + 3 + ... + ${hi} and take away 1 + 3 + ... + ${lo - 2}?`,
          solution: `1 + 3 + ... + ${hi} has ${nb} odd numbers, so it equals ${nb} × ${nb} = ${nb * nb}.<br>1 + 3 + ... + ${lo - 2} has ${na} odd numbers: ${na} × ${na} = ${na * na}.<br>${nb * nb} − ${na * na} = <b>${ans}</b>.`,
        };
      }
      const n = L === 1 ? R(3, 6) : R(7, 15), last = 2 * n - 1;
      return {
        text: `What is 1 + 3 + 5 + 7 + ... + ${last}? (the sum of odd numbers from 1 to ${last})`,
        answer: n * n,
        hint: `Try small cases: 1 = ?, 1 + 3 = ?, 1 + 3 + 5 = ?. What kind of numbers are these?`,
        solution: `1 = 1×1, 1+3 = 2×2, 1+3+5 = 3×3 ... The sum of the first n odd numbers is n × n.<br>From 1 to ${last} there are ${n} odd numbers, so the sum is ${n} × ${n} = <b>${n * n}</b>.`,
      };
    },
  },

  // ------------------------------------------------------------ GEOMETRY
  {
    topic: "Geometry", name: "Rectangles",
    make(L) {
      if (L === 1) {
        const l = R(4, 15), w = R(2, l - 1), P = 2 * (l + w);
        return {
          text: `A rectangle is ${l} cm long and ${w} cm wide. What is its perimeter in cm?`,
          answer: P,
          hint: `The perimeter is the distance all the way around: two lengths and two widths.`,
          solution: `${l} + ${w} + ${l} + ${w} = 2 × ${l + w} = <b>${P}</b> cm.`,
        };
      }
      if (L === 2) {
        const w = R(3, 12), m = pick([2, 3]), l = m * w, P = 2 * (l + w);
        return {
          text: `A rectangle's length is ${m === 2 ? "twice" : "three times"} its width. Its perimeter is ${P} cm. What is its area in square cm?`,
          answer: l * w,
          hint: `Think of the width as 1 part. Then the length is ${m} parts. How many parts go all the way around?`,
          solution: `Width = 1 part, length = ${m} parts. Around the rectangle: ${m} + 1 + ${m} + 1 = ${2 * (m + 1)} parts.<br>${P} ÷ ${2 * (m + 1)} = ${w}, so width = ${w} cm and length = ${l} cm.<br>Area = ${l} × ${w} = <b>${l * w}</b> square cm.`,
        };
      }
      const w = R(3, 15), k = R(2, 9), l = w + k, P = 2 * (l + w);
      return {
        text: `A rectangle is ${k} cm longer than it is wide. Its perimeter is ${P} cm. What is its area in square cm?`,
        answer: l * w,
        hint: `If you cut ${k} cm off each long side, all four sides would be equal.`,
        solution: `The perimeter has 2 lengths and 2 widths. Take ${k} cm off each length: ${P} − ${2 * k} = ${P - 2 * k} = 4 widths.<br>Width = ${P - 2 * k} ÷ 4 = ${w} cm, length = ${w} + ${k} = ${l} cm.<br>Area = ${l} × ${w} = <b>${l * w}</b> square cm.`,
      };
    },
  },
  {
    topic: "Geometry", name: "L-shapes and square rows",
    make(L) {
      if (L === 3) {
        const s = R(2, 9), P = 4 * s, k = R(3, 7), ans = 2 * (k * s + s);
        return {
          text: `A square has a perimeter of ${P} cm. ${k} of these squares are placed side by side in a row to make one long rectangle. What is the perimeter of the rectangle in cm?`,
          answer: ans,
          hint: `First find the side of one square. Then find the length and width of the long rectangle.`,
          solution: `Side of one square: ${P} ÷ 4 = ${s} cm.<br>The rectangle is ${k} × ${s} = ${k * s} cm long and ${s} cm wide.<br>Perimeter = 2 × (${k * s} + ${s}) = <b>${ans}</b> cm.`,
        };
      }
      const W = R(8, 16), H = R(6, 14), s = R(2, Math.min(W, H) - 3);
      if (L === 1) {
        const ans = W * H - s * s;
        return {
          text: `A rectangle is ${W} cm by ${H} cm. A square ${s} cm by ${s} cm is cut out from one corner, leaving an L-shape. What is the area of the L-shape in square cm?`,
          answer: ans,
          hint: `Find the area of the whole rectangle, then subtract the piece that was cut out.`,
          solution: `Whole rectangle: ${W} × ${H} = ${W * H}.<br>Cut-out square: ${s} × ${s} = ${s * s}.<br>${W * H} − ${s * s} = <b>${ans}</b> square cm.`,
        };
      }
      const ans = 2 * (W + H);
      return {
        text: `A rectangle is ${W} cm by ${H} cm. A square ${s} cm by ${s} cm is cut out from one corner, leaving an L-shape. What is the PERIMETER of the L-shape in cm?`,
        answer: ans,
        hint: `Imagine pushing the two inside edges of the notch outward. What shape do you get?`,
        solution: `The two edges of the notch are ${s} cm and ${s} cm. Sliding them outward fills the corner back in exactly, so the perimeter is the same as the whole rectangle!<br>2 × (${W} + ${H}) = <b>${ans}</b> cm.`,
      };
    },
  },

  // ------------------------------------------------------------ ALGEBRA THINKING
  {
    topic: "Algebra Thinking", name: "Work backwards",
    make(L) {
      if (L === 1) {
        const x = R(2, 12), m = R(2, 5), a = R(1, 10), r = x * m + a;
        return {
          text: `I am thinking of a number. I multiply it by ${m}, then add ${a}. The result is ${r}. What number was I thinking of?`,
          answer: x,
          hint: `Work backwards! Undo the last step first.`,
          solution: `Undo "add ${a}": ${r} − ${a} = ${r - a}.<br>Undo "multiply by ${m}": ${r - a} ÷ ${m} = <b>${x}</b>.`,
        };
      }
      if (L === 2) {
        const x = R(3, 20), a = R(2, 9), m = R(2, 5), s = R(1, (x + a) * m - 1), r = (x + a) * m - s;
        return {
          text: `I am thinking of a number. I add ${a}, multiply the result by ${m}, then subtract ${s}. I end up with ${r}. What number was I thinking of?`,
          answer: x,
          hint: `Work backwards and do the opposite of each step, starting from the end.`,
          solution: `Undo "subtract ${s}": ${r} + ${s} = ${r + s}.<br>Undo "multiply by ${m}": ${r + s} ÷ ${m} = ${(r + s) / m}.<br>Undo "add ${a}": ${(r + s) / m} − ${a} = <b>${x}</b>.`,
        };
      }
      const name = pick(NAMES), r = R(2, 15), a = R(2, 10), t = 2 * r, s = 2 * (t + a);
      return {
        text: `${name} had some money. ${name} spent half of it on a book, then spent $${a} on a snack. Then ${name} spent half of what was left on a toy, and had $${r} left. How many dollars did ${name} start with?`,
        answer: s,
        hint: `Start from the end ($${r}) and undo each step backwards.`,
        solution: `Before buying the toy: $${r} was half, so $${r} × 2 = $${t}.<br>Before the snack: $${t} + $${a} = $${t + a}.<br>Before the book: $${t + a} was half, so $${t + a} × 2 = $<b>${s}</b>.`,
      };
    },
  },
  {
    topic: "Algebra Thinking", name: "Ages",
    make(L) {
      const name = pick(NAMES), pron = pick(["her", "his"]);
      if (L === 1) {
        const b = R(3, 10), d = R(2, 6), M = b + d, S = M + b;
        return {
          text: `${name} is ${d} years older than ${pron} brother. The sum of their ages is ${S}. How old is ${name}?`,
          answer: M,
          hint: `If ${name} were ${d} years younger, they would be the same age.`,
          solution: `Take away the ${d} extra years: ${S} − ${d} = ${S - d}. Now split it equally: ${S - d} ÷ 2 = ${b} (the brother).<br>${name} is ${b} + ${d} = <b>${M}</b>.`,
        };
      }
      if (L === 2) {
        const b = R(2, 7), m = pick([3, 4]), D = (m - 1) * b;
        return {
          text: `${name} is ${m} times as old as ${pron} little brother. The difference between their ages is ${D} years. How old is ${name}?`,
          answer: m * b,
          hint: `Draw bars: the brother is 1 bar, ${name} is ${m} bars. How many bars is the difference?`,
          solution: `Brother = 1 part, ${name} = ${m} parts. Difference = ${m - 1} parts = ${D} years.<br>1 part = ${D} ÷ ${m - 1} = ${b} years.<br>${name} = ${m} × ${b} = <b>${m * b}</b> years old.`,
        };
      }
      const y = R(2, 8), ans = 3 * y;
      return {
        text: `${name} is 3 times as old as ${pron} brother. In ${y} years, ${name} will be exactly twice as old as ${pron} brother. How old is ${name} now?`,
        answer: ans,
        hint: `The DIFFERENCE between their ages never changes. Draw bars for now and for ${y} years later.`,
        solution: `Now: brother = 1 part, ${name} = 3 parts, so the difference is 2 parts.<br>In ${y} years ${name} is twice as old, so the difference equals the brother's age then: brother + ${y} = 2 parts. That means 1 part = ${y}.<br>${name} is 3 × ${y} = <b>${ans}</b> years old.`,
      };
    },
  },
  {
    topic: "Algebra Thinking", name: "Balance scales",
    make(L) {
      if (L === 1) {
        const k = R(2, 6), n = R(2, 6), ans = k * n;
        return {
          text: `1 melon weighs the same as ${k} apples. How many apples weigh the same as ${n} melons?`,
          answer: ans,
          hint: `Each melon can be swapped for ${k} apples.`,
          solution: `Each of the ${n} melons = ${k} apples: ${n} × ${k} = <b>${ans}</b> apples.`,
        };
      }
      if (L === 2) {
        const r = R(2, 4), t = R(2, 5), c = R(2, 3), ans = c * t;
        return {
          text: `1 pear weighs the same as ${r} apples. 1 melon weighs the same as ${r * t} apples. How many pears weigh the same as ${c} melons?`,
          answer: ans,
          hint: `Change the melon into apples, then group the apples into pears.`,
          solution: `1 melon = ${r * t} apples = ${r * t} ÷ ${r} = ${t} pears.<br>${c} melons = ${c} × ${t} = <b>${ans}</b> pears.`,
        };
      }
      const c = R(5, 15), d = R(15, 40), rb = R(2, 6), X = c + d, Y = d + rb, Z = c + rb, total = (X + Y + Z) / 2;
      return {
        text: `A cat and a dog together weigh ${X} pounds. The dog and a rabbit together weigh ${Y} pounds. The cat and the rabbit together weigh ${Z} pounds. How much does the cat weigh?`,
        answer: c,
        hint: `Add all three weights. How many times did each animal get counted?`,
        solution: `${X} + ${Y} + ${Z} = ${X + Y + Z} counts every animal twice, so all three together weigh ${X + Y + Z} ÷ 2 = ${total}.<br>Dog + rabbit = ${Y}, so the cat = ${total} − ${Y} = <b>${c}</b> pounds.`,
      };
    },
  },
  {
    topic: "Algebra Thinking", name: "Speed and distance",
    make(L) {
      if (L === 1) {
        const s = 5 * R(6, 13), t = R(2, 5), ans = s * t;
        return {
          text: `A car drives at ${s} miles per hour for ${t} hours. How many miles does it travel?`,
          answer: ans,
          hint: `"${s} miles per hour" means ${s} miles every hour.`,
          solution: `${s} miles each hour × ${t} hours = <b>${ans}</b> miles.`,
        };
      }
      const a = 5 * R(6, 12), b = 5 * R(6, 12), t = R(2, 6), D = (a + b) * t;
      if (L === 2) return {
        text: `Two cars leave the same town at the same time and drive in OPPOSITE directions. One drives ${a} miles per hour and the other ${b} miles per hour. How far apart are they after ${t} hours?`,
        answer: D,
        hint: `Every hour, how much farther apart do they get?`,
        solution: `Each hour they move ${a} + ${b} = ${a + b} miles farther apart.<br>${a + b} × ${t} = <b>${D}</b> miles.`,
      };
      return {
        text: `Two trains are ${D} miles apart and drive TOWARD each other. One goes ${a} miles per hour and the other ${b} miles per hour. After how many hours do they meet?`,
        answer: t,
        hint: `Every hour, how much closer do they get to each other?`,
        solution: `Each hour they get ${a} + ${b} = ${a + b} miles closer.<br>${D} ÷ ${a + b} = <b>${t}</b> hours.`,
      };
    },
  },
  {
    topic: "Algebra Thinking", name: "Fractions of a number",
    make(L) {
      if (L === 1) {
        const k = R(2, 6), x = R(3, 15), ans = k * x;
        return {
          text: `One ${["", "", "half", "third", "fourth", "fifth", "sixth"][k]} of a number is ${x}. What is the number?`,
          answer: ans,
          hint: `If 1 of ${k} equal parts is ${x}, how much are all ${k} parts?`,
          solution: `The number has ${k} equal parts of ${x}: ${k} × ${x} = <b>${ans}</b>.`,
        };
      }
      if (L === 2) {
        const b = R(3, 6), a = R(2, b - 1), u = R(3, 12), N = b * u, X = a * u;
        return {
          text: `${a}/${b} of a number is ${X}. What is the number?`,
          answer: N,
          hint: `${a} parts out of ${b} equal parts make ${X}. How big is 1 part?`,
          solution: `${a} parts = ${X}, so 1 part = ${X} ÷ ${a} = ${u}.<br>The whole number is ${b} parts: ${b} × ${u} = <b>${N}</b>.`,
        };
      }
      const [a, b] = pick([[2, 3], [3, 4], [2, 4], [3, 2], [4, 3], [5, 4], [3, 3]]), name = pick(NAMES);
      const T = a * b * R(2, 8), afterA = (T * (a - 1)) / a, readB = afterA / b, left = afterA - readB;
      const fr = n => ["", "", "1/2", "1/3", "1/4", "1/5"][n];
      return {
        text: `${name} read ${fr(a)} of a book on Monday. On Tuesday, ${name} read ${fr(b)} of the pages that were LEFT. Now there are ${left} pages still to read. How many pages does the book have?`,
        answer: T,
        hint: `Work backwards from ${left}. Before Tuesday, what fraction of the pages were still left?`,
        solution: `After Tuesday, ${b - 1}/${b} of Monday's leftover pages remain: ${left} pages. So Monday's leftover was ${left} ÷ ${b - 1} × ${b} = ${afterA} pages.<br>After Monday, ${a - 1}/${a} of the book remained: ${afterA} pages. So the book has ${afterA} ÷ ${a - 1} × ${a} = <b>${T}</b> pages.`,
      };
    },
  },
  {
    topic: "Algebra Thinking", name: "Digit puzzles",
    make(L) {
      if (L === 1) {
        const t = R(2, 9), o = R(0, t - 1), ans = 10 * t + o;
        return {
          text: `I am a 2-digit number. The sum of my digits is ${t + o}. My tens digit is ${t - o} more than my ones digit. What number am I?`,
          answer: ans,
          hint: `Take away the difference, then split the rest equally between the two digits.`,
          solution: `${t + o} − ${t - o} = ${2 * o}, and ${2 * o} ÷ 2 = ${o}, so the ones digit is ${o}.<br>The tens digit is ${o} + ${t - o} = ${t}. The number is <b>${ans}</b>.`,
        };
      }
      if (L === 2) {
        const o = R(1, 3), m = o === 3 ? 3 : R(2, Math.floor(9 / o)), t = m * o, ans = 10 * t + o;
        return {
          text: `I am a 2-digit number. My tens digit is ${m} times my ones digit. The sum of my digits is ${t + o}. What number am I?`,
          answer: ans,
          hint: `The ones digit is 1 part and the tens digit is ${m} parts. How many parts in all?`,
          solution: `Ones = 1 part, tens = ${m} parts, so the sum is ${m + 1} parts = ${t + o}.<br>1 part = ${(t + o) / (m + 1)} → ones digit ${o}, tens digit ${t}. The number is <b>${ans}</b>.`,
        };
      }
      const t = R(1, 7), o = R(t + 1, 9), D = 9 * (o - t), ans = 10 * t + o;
      return {
        text: `I am a 2-digit number. When you reverse my digits, the new number is ${D} more than me. The sum of my digits is ${t + o}. What number am I?`,
        answer: ans,
        hint: `Try a few: reversing 13 gives 31, which is 18 more. Reversing 14 gives 41, which is 27 more. Do you see the pattern with 9s?`,
        solution: `Reversing a 2-digit number changes it by 9 × (difference of its digits). ${D} ÷ 9 = ${o - t}, so the ones digit is ${o - t} more than the tens digit.<br>Digits add to ${t + o} and differ by ${o - t}: tens = (${t + o} − ${o - t}) ÷ 2 = ${t}, ones = ${o}.<br>The number is <b>${ans}</b>.`,
      };
    },
  },
];

// (More generators are added by pictures.js and problems-more.js.)

// One problem at a given level (1-3) from a list of generators
function makeProblem(gens, L) {
  const g = pick(gens || GENERATORS);
  return { topic: g.topic, type: g.name, level: L, ...g.make(L) };
}

// Turns a keypad problem into a 5-option multiple-choice problem
function addChoices(p) {
  if (p.choices && p.choices.length > 5) {
    const keep = new Set([p.answer, ...shuffle(p.choices.filter(c => c !== p.answer)).slice(0, 4)]);
    return { ...p, choices: p.choices.filter(c => keep.has(c)) };
  }
  if (p.choices) return p;
  const a = p.answer, opts = new Set([a]);
  const tries = shuffle([a + 1, a - 1, a + 2, a - 2, a + 10, a - 10, a * 2, Math.round(a / 2), a + 5, a - 5, a + 3, a - 3, a + 4]);
  for (const t of tries) if (opts.size < 5 && Number.isInteger(t) && t >= 0) opts.add(t);
  for (let k = 6; opts.size < 5; k++) opts.add(a + k);
  return { ...p, choices: [...opts].sort((x, y) => x - y).map(String), answer: String(a) };
}

// A practice paper: one problem per level in `levels`, all different
// problem types, ordered from easiest to hardest like a real contest.
function makePaper(levels, multipleChoice) {
  const gens = shuffle(GENERATORS);
  return [...levels]
    .sort((a, b) => a - b)
    .map((L, i) => {
      const g = gens[i % gens.length];
      const p = { topic: g.topic, type: g.name, level: L, ...g.make(L) };
      return multipleChoice ? addChoices(p) : p;
    });
}

// Contest-style practice papers, based on each contest's official format.
// (These are practice papers in the same format, not real contest questions.)
const PAPERS = [
  {
    id: "moems", icon: "🥇", name: "MOEMS-style", sub: "Division E",
    count: 5, minutes: 30, levels: [2, 2, 3, 3, 3],
    note: "5 problems in 30 minutes. No calculator. Use your time however you like.",
  },
  {
    id: "cml", icon: "🏅", name: "CML-style", sub: "Grade 4 meet",
    count: 6, minutes: 30, levels: [1, 2, 2, 2, 3, 3],
    note: "6 problems in 30 minutes. No calculator.",
  },
  {
    id: "noetic", icon: "🎯", name: "Noetic-style", sub: "Grade 4",
    count: 20, minutes: 45, levels: [1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3],
    note: "20 problems in 45 minutes (the online contest allows 50). Problems get harder as you go.",
  },
  {
    id: "kangaroo", icon: "🦘", name: "Kangaroo-style", sub: "Levels 3–4",
    count: 24, minutes: 75, multipleChoice: true, points: { 1: 3, 2: 4, 3: 5 },
    levels: [...Array(8).fill(1), ...Array(8).fill(2), ...Array(8).fill(3)],
    note: "24 multiple-choice problems in 75 minutes. Questions 1–8 are worth 3 points, 9–16 are worth 4, and 17–24 are worth 5. No calculator.",
  },
];
