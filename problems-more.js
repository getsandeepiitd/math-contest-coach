// =====================================================================
//  More problem types: logic grids, magic squares, letter sums,
//  probability, and measurement & money.
//  Loaded after pictures.js; adds generators to GENERATORS.
// =====================================================================

function permutations(arr) {
  if (arr.length <= 1) return [arr];
  return arr.flatMap((x, i) => permutations([...arr.slice(0, i), ...arr.slice(i + 1)]).map(p => [x, ...p]));
}
const andList = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
const LT = s => `<span class="lt">${s}</span>`;

// Vertical arithmetic layout, e.g. arith(["4A", "B7"], "+", "92")
function arith(rows, op, result) {
  const w = Math.max(...rows.map(r => r.length), result.length);
  const cells = s => [...s.padStart(w, " ")].map(ch => `<td>${/[A-Z]/.test(ch) ? LT(ch) : ch.trim()}</td>`).join("");
  return `<table class="arith">` +
    rows.map((r, i) => `<tr><td class="op">${i === rows.length - 1 ? op : ""}</td>${cells(r)}</tr>`).join("") +
    `<tr class="sum"><td></td>${cells(result)}</tr></table>`;
}

const LG_SETS = [
  { items: ["cat", "dog", "fish", "bird"], intro: "each have a different pet", has: x => `has the ${x}`, not: x => `does not have the ${x}`, q: k => `Which pet does ${k} have?` },
  { items: ["red", "blue", "green", "yellow"], intro: "each have a different favorite color", has: x => `likes ${x} best`, not: x => `does not like ${x} best`, q: k => `Which color does ${k} like best?` },
  { items: ["soccer", "tennis", "swimming", "chess"], intro: "each do a different activity", has: x => `does ${x}`, not: x => `does not do ${x}`, q: k => `Which activity does ${k} do?` },
];

const MAGIC_LINES = [
  [[0, 1, 2], "top row"], [[3, 4, 5], "middle row"], [[6, 7, 8], "bottom row"],
  [[0, 3, 6], "left column"], [[1, 4, 7], "middle column"], [[2, 5, 8], "right column"],
  [[0, 4, 8], "diagonal ↘"], [[2, 4, 6], "diagonal ↙"],
];

GENERATORS.push(
  // ----------------------------------------------------------------- logic grid
  {
    topic: "Logic", name: "Logic grid puzzles",
    make(L) {
      const n = L === 3 ? 4 : 3, set = pick(LG_SETS), kids = shuffle(NAMES).slice(0, n), items = shuffle(set.items.slice(0, n));
      const truth = shuffle([...Array(n).keys()]); // kid i has items[truth[i]]
      let cands = permutations([...Array(n).keys()]);
      const pool = [];
      kids.forEach((_, i) => items.forEach((_, j) => {
        if (truth[i] === j) { if (L === 1) pool.push({ i, j, pos: true }); }
        else pool.push({ i, j, pos: false });
      }));
      const ok = (perm, c) => c.pos ? perm[c.i] === c.j : perm[c.i] !== c.j;
      let clues = [], usedPos = false;
      for (const c of shuffle(pool)) {
        if (cands.length === 1) break;
        if (c.pos && usedPos) continue;
        const next = cands.filter(p => ok(p, c));
        if (next.length < cands.length) { clues.push(c); cands = next; if (c.pos) usedPos = true; }
      }
      // remove clues that are not needed
      for (const c of shuffle([...clues])) {
        const rest = clues.filter(x => x !== c);
        if (permutations([...Array(n).keys()]).filter(p => rest.every(x => ok(p, x))).length === 1) clues = rest;
      }
      const given = new Set(clues.filter(c => c.pos).map(c => c.i));
      const askable = kids.map((_, i) => i).filter(i => !given.has(i)), ai = pick(askable.length ? askable : [0]);
      const answer = items[truth[ai]];
      const ordered = shuffle(clues), clueSay = c => `${kids[c.i]} ${c.pos ? set.has(items[c.j]) : set.not(items[c.j])}`;
      const clueText = ordered.map((c, k) => `${k + 1}. ${clueSay(c)}.`).join("<br>");
      // Walkthrough: a grid where clues are crossed off one at a time
      const cw = 70, lw = 74, th = 34, grid = kids.map(() => items.map(() => 0)); // 0 empty, -1 ✗, 1 ✓
      let gsvg = "";
      items.forEach((it, j) => { gsvg += tx(lw + j * cw + cw / 2, 24, it, 14); });
      kids.forEach((k, i) => {
        gsvg += tx(lw - 8, th + i * 44 + 28, k, 14, INK, "end");
        items.forEach((_, j) => { gsvg += `<rect x="${lw + j * cw}" y="${th + i * 44}" width="${cw}" height="44" fill="#fff" stroke="${INK}" stroke-width="2"/>`; });
      });
      const marks = (hl) => kids.map((_, i) => items.map((_, j) => grid[i][j] === 0 ? "" :
        tx(lw + j * cw + cw / 2, th + i * 44 + 32, grid[i][j] > 0 ? "✓" : "✗", 26, grid[i][j] > 0 ? "#2e7d32" : "#e53935"))).flat().join("") +
        (hl ? `<rect x="${lw + hl[1] * cw + 3}" y="${th + hl[0] * 44 + 3}" width="${cw - 6}" height="38" fill="${HIFILL}" fill-opacity=".35" stroke="${HI}" stroke-width="3" rx="5"/>` : "");
      const setYes = (i, j) => { kids.forEach((_, r) => { grid[r][j] = -1; }); items.forEach((_, q) => { grid[i][q] = -1; }); grid[i][j] = 1; };
      const walk = [];
      ordered.forEach((c, k) => {
        if (c.pos) setYes(c.i, c.j); else if (grid[c.i][c.j] === 0) grid[c.i][c.j] = -1;
        walk.push({ html: `Clue ${k + 1}: ${clueSay(c)} → ${c.pos ? "✓ (and ✗ the rest of that row and column)" : "✗"}`, ov: marks([c.i, c.j]) });
      });
      for (let guard = 0; guard < 20; guard++) {
        let did = false;
        for (let i = 0; i < n && !did; i++) {
          const open = items.map((_, j) => j).filter(j => grid[i][j] === 0);
          if (open.length === 1 && !grid[i].includes(1)) { setYes(i, open[0]); walk.push({ html: `Only one box is left for ${kids[i]}: ${items[open[0]]} ✓. Nobody else can have ${items[open[0]]}.`, ov: marks([i, open[0]]) }); did = true; }
        }
        for (let j = 0; j < n && !did; j++) {
          const open = kids.map((_, i) => i).filter(i => grid[i][j] === 0);
          if (open.length === 1 && !kids.some((_, i) => grid[i][j] === 1)) { setYes(open[0], j); walk.push({ html: `Only ${kids[open[0]]} can have ${items[j]} ✓.`, ov: marks([open[0], j]) }); did = true; }
        }
        if (!did) break;
      }
      if (kids.some((_, i) => !grid[i].includes(1))) {
        kids.forEach((_, i) => setYes(i, truth[i]));
        walk.push({ html: `Try the few choices that are left. Only one way fits every clue: ${kids.map((k, i) => `${k} – ${items[truth[i]]}`).join(", ")}.`, ov: marks() });
      }
      walk.push({ html: `So ${kids[ai]}: <b>${answer}</b>.`, ov: marks([ai, truth[ai]]) });
      return {
        walkSvg: SVG(lw + n * cw + 10, th + n * 44 + 10, gsvg), walk,
        text: `${andList(kids)} ${set.intro}: ${andList(items)}.<br><br>${clueText}<br><br>${set.q(kids[ai])}`,
        answer, choices: [...items].sort(),
        hint: `Make a grid with names down the side and choices across the top. Put an ✗ for every "not". When a row or column has only one empty box left, that must be the answer!`,
        solution: `Cross out each choice the clues say is impossible. A choice that is the only one left in its row or column must be right, so it is crossed out of all the other rows. Keep going until every person has exactly one choice.<br>The only arrangement that fits every clue is: ${kids.map((k, i) => `${k} – ${items[truth[i]]}`).join(", ")}.<br>So ${kids[ai]}: <b>${answer}</b>.`,
      };
    },
  },
  // ----------------------------------------------------------------- magic squares
  {
    topic: "Logic", name: "Magic squares",
    make(L) {
      for (;;) {
        const c = lv(L, R(5, 12), R(10, 30), R(15, 40)), lim = lv(L, 4, 8, 12);
        const a = R(-lim, lim), b = R(-lim, lim);
        const sq = [c + a, c - a - b, c + b, c - a + b, c, c + a - b, c - b, c + a + b, c - a];
        if (sq.some(v => v < 1) || new Set(sq).size < 9) continue;
        const S = 3 * c, target = pick([0, 1, 2, 3, 5, 6, 7, 8]), showN = lv(L, 6, 4, 3);
        const others = shuffle([...Array(9).keys()].filter(i => i !== target));
        const shown = new Set(L === 3 ? [4, ...others.filter(i => i !== 4).slice(0, showN - 1)] : others.slice(0, showN));
        const known = new Map([...shown].map(i => [i, sq[i]])), steps = [], anim = [], filled = [];
        const MC = i => [10 + (i % 3) * 64, 10 + Math.floor(i / 3) * 64];
        const filledSVG = () => filled.map(([i, v]) => { const [x, y] = MC(i); return `<rect x="${x + 4}" y="${y + 4}" width="56" height="56" fill="#fff"/>` + tx(x + 32, y + 41, v, 24, i === target ? HI : "#2e7d32"); }).join("");
        if (L === 3) { steps.push(`In a 3×3 magic square, the magic sum is always 3 × the middle number: 3 × ${c} = ${S}.`); anim.push(box(MC(4)[0] + 4, MC(4)[1] + 4, 56, 56)); }
        let progress = true;
        while (!known.has(target) && progress) {
          progress = false;
          for (const [line, name] of MAGIC_LINES) {
            const unknown = line.filter(i => !known.has(i));
            if (unknown.length !== 1) continue;
            const others2 = line.filter(i => known.has(i)).map(i => known.get(i)), val = S - others2[0] - others2[1];
            known.set(unknown[0], val);
            filled.push([unknown[0], val]);
            anim.push(line.map(i => box(MC(i)[0] + 4, MC(i)[1] + 4, 56, 56)).join("") + filledSVG());
            steps.push(`${name[0].toUpperCase() + name.slice(1)}: ${S} − ${others2[0]} − ${others2[1]} = ${val}${unknown[0] === target ? " ← that's the ? square" : ""}`);
            progress = true;
            if (known.has(target)) break;
          }
        }
        if (!known.has(target) || steps.length < (L === 1 ? 1 : 2)) continue;
        let svg = "";
        for (let i = 0; i < 9; i++) {
          const x = 10 + (i % 3) * 64, y = 10 + Math.floor(i / 3) * 64;
          svg += `<rect x="${x}" y="${y}" width="64" height="64" fill="${i === target ? "#fff3e0" : "#fff"}" stroke="${INK}" stroke-width="3"/>`;
          if (shown.has(i)) svg += tx(x + 32, y + 41, sq[i], 24);
          if (i === target) svg += tx(x + 32, y + 42, "?", 28, "#e65100");
        }
        return {
          svg: SVG(212, 212, svg), anim,
          text: L === 3
            ? `This is a magic square: every row, every column and both diagonals add up to the SAME number. What number goes in the ? square?`
            : `In this magic square, every row, every column and both diagonals add up to ${S}. What number goes in the ? square?`,
          answer: sq[target],
          hint: L === 3 ? `In a 3×3 magic square, the magic sum is 3 times the middle number. Then look for a line with only one empty square.` : `Look for a row, column or diagonal that has only one empty square. Fill it in, then repeat.`,
          solution: steps.join("<br>").replace(/= (\d+) ← that's the \? square$/, "= <b>$1</b> ← that's the ? square"),
        };
      }
    },
  },
  // ----------------------------------------------------------------- letter sums
  {
    topic: "Algebra Thinking", name: "Letter sums",
    make(L) {
      if (L === 1) {
        let x, y, z;
        do { x = R(12, 79); y = R(12, 89); z = x + y; } while (z > 99);
        const [x1, x0, y1, y0, z1, z0] = [Math.floor(x / 10), x % 10, Math.floor(y / 10), y % 10, Math.floor(z / 10), z % 10];
        const c = x0 + y0 >= 10 ? 1 : 0, ans = x0 + y1;
        return {
          text: `Each letter stands for one digit. What is ${LT("A")} + ${LT("B")}?` + arith([`${x1}A`, `B${y0}`], "+", `${z}`),
          answer: ans,
          hint: `Start with the ones column (on the right). Which digit plus ${y0} ends in ${z0}?`,
          solution: `Ones column: A + ${y0} ends in ${z0}, so A = ${x0} (${x0} + ${y0} = ${x0 + y0}${c ? ", carry 1" : ""}).<br>Tens column: ${x1} + B${c ? " + 1" : ""} = ${z1}, so B = ${y1}.<br>Check: ${x} + ${y} = ${z} ✓. A + B = ${x0} + ${y1} = <b>${ans}</b>.`,
        };
      }
      if (L === 2) {
        let x, y, z;
        do { x = R(100, 599); y = R(100, 399); z = x + y; } while (z > 999);
        const d = v => [Math.floor(v / 100), Math.floor(v / 10) % 10, v % 10];
        const [x2, x1, x0] = d(x), [y2, y1, y0] = d(y), [z2, z1, z0] = d(z);
        const c1 = x0 + y0 >= 10 ? 1 : 0, c2 = x1 + y1 + c1 >= 10 ? 1 : 0, ans = x0 + y1 + z2;
        return {
          text: `Each letter stands for one digit. What is ${LT("A")} + ${LT("B")} + ${LT("C")}?` + arith([`${x2}${x1}A`, `${y2}B${y0}`], "+", `C${z1}${z0}`),
          answer: ans,
          hint: `Work one column at a time, starting from the ones column. Don't forget to carry!`,
          solution: `Ones: A + ${y0} ends in ${z0} → A = ${x0}${c1 ? " (carry 1)" : ""}.<br>Tens: ${x1} + B${c1 ? " + 1" : ""} ends in ${z1} → B = ${y1}${c2 ? " (carry 1)" : ""}.<br>Hundreds: ${x2} + ${y2}${c2 ? " + 1" : ""} = C → C = ${z2}.<br>Check: ${x} + ${y} = ${z} ✓. A + B + C = <b>${ans}</b>.`,
        };
      }
      let x, y, z;
      do { x = R(400, 999); y = R(100, x - 100); z = x - y; } while (z < 100);
      const d = v => [Math.floor(v / 100), Math.floor(v / 10) % 10, v % 10];
      const [x2, x1, x0] = d(x), [y2, y1, y0] = d(y), [z2, z1, z0] = d(z);
      const b1 = x0 < y0 ? 1 : 0, b2 = x1 - b1 < y1 ? 1 : 0, ans = x1 + y2 + z0;
      return {
        text: `Each letter stands for one digit. What is ${LT("A")} + ${LT("B")} + ${LT("C")}?` + arith([`${x2}A${x0}`, `B${y1}${y0}`], "−", `${z2}${z1}C`),
        answer: ans,
        hint: `Start with the ones column. If the top digit is too small, you have to borrow!`,
        solution: `Ones: ${x0} − ${y0}${b1 ? ` needs a borrow: ${x0 + 10} − ${y0}` : ""} = ${z0} → C = ${z0}.<br>Tens: A${b1 ? " − 1 (borrowed)" : ""} − ${y1} must end in ${z1}${b2 ? " (after borrowing 10)" : ""} → A = ${x1}.<br>Hundreds: ${x2}${b2 ? " − 1" : ""} − B = ${z2} → B = ${y2}.<br>Check: ${x} − ${y} = ${z} ✓. A + B + C = <b>${ans}</b>.`,
      };
    },
  },
  // ----------------------------------------------------------------- probability
  {
    topic: "Data & Chance", name: "Probability",
    make(L) {
      const cols = shuffle(["red", "blue", "green", "yellow"]).slice(0, 3);
      let cnt;
      if (L === 1) { do { cnt = cols.map(() => R(2, 8)); } while (new Set(cnt).size < 3); }
      else if (L === 2) cnt = cols.map(() => R(2, 7));
      else { const gi = R(0, 2); cnt = cols.map((_, i) => (i === gi ? R(1, 4) : R(3, 8))); }
      const T = cnt.reduce((a, b) => a + b, 0), all = [];
      cols.forEach((c, i) => { for (let k = 0; k < cnt[i]; k++) all.push(c); });
      let s = `<rect x="4" y="4" width="332" height="${Math.ceil(T / 9) * 34 + 18}" rx="22" fill="#f3f6fc" stroke="${INK}" stroke-width="2"/>`;
      shuffle(all).forEach((c, i) => { s += `<circle cx="${28 + (i % 9) * 36}" cy="${26 + Math.floor(i / 9) * 34}" r="13" fill="${COLORS[c]}" stroke="${INK}" stroke-width="1.5"/>`; });
      const svg = SVG(340, Math.ceil(T / 9) * 34 + 26, s), desc = cols.map((c, i) => `${cnt[i]} ${c}`).join(", ");
      if (L === 1) {
        const most = Math.random() < 0.5, idx = cnt.indexOf(most ? Math.max(...cnt) : Math.min(...cnt));
        return {
          svg, answer: cols[idx], choices: [...cols].sort(),
          text: `A bag has the marbles shown. You pick one marble without looking. Which color are you ${most ? "MOST" : "LEAST"} likely to pick?`,
          hint: `Count the marbles of each color.`,
          solution: `There are ${desc}. The color with the ${most ? "most" : "fewest"} marbles is the ${most ? "most" : "least"} likely: <b>${cols[idx]}</b>.`,
        };
      }
      if (L === 2) {
        const i = R(0, 2), r = cnt[i], answer = `${r} out of ${T}`;
        const opts = new Set([answer, ...cnt.filter((_, k) => k !== i).map(v => `${v} out of ${T}`), `${r} out of ${T - r}`, `1 out of ${r}`]);
        return {
          svg, answer, choices: shuffle([...opts].slice(0, 5)),
          text: `A bag has the marbles shown. You pick one marble without looking. What is the chance of picking a ${cols[i]} marble?`,
          hint: `Chance = (number of ${cols[i]} marbles) out of (number of ALL marbles).`,
          solution: `There are ${desc}: ${T} marbles in all, and ${r} are ${cols[i]}.<br>The chance is <b>${answer}</b>.`,
        };
      }
      const gi = cnt.indexOf(Math.min(...cnt)), g = cnt[gi], others = T - g, add = others - g;
      return {
        svg, answer: add,
        text: `A bag has the marbles shown. How many ${cols[gi]} marbles must be ADDED so that there is a 1 out of 2 chance of picking a ${cols[gi]} marble?`,
        hint: `A 1 out of 2 chance means exactly half of all the marbles are ${cols[gi]}.`,
        solution: `For a 1 out of 2 chance, the ${cols[gi]} marbles must equal all the other marbles.<br>Other marbles: ${others}. ${cols[gi][0].toUpperCase() + cols[gi].slice(1)} now: ${g}.<br>Add ${others} − ${g} = <b>${add}</b>.`,
      };
    },
  },
  // ----------------------------------------------------------------- measurement & money
  {
    topic: "Measurement & Money", name: "Measurement & money",
    make(L) {
      if (L === 1) {
        const [big, small, f] = pick([["feet", "inches", 12], ["yards", "feet", 3], ["hours", "minutes", 60], ["minutes", "seconds", 60], ["weeks", "days", 7], ["gallons", "quarts", 4], ["dollars", "quarters", 4], ["days", "hours", 24]]);
        const n = R(2, 9), ans = n * f;
        return {
          text: `How many ${small} are in ${n} ${big}?`,
          answer: ans,
          hint: `How many ${small} are in 1 ${big.replace(/s$/, "")}?`,
          solution: `1 ${big.replace(/s$/, "")} = ${f} ${small}, so ${n} ${big} = ${n} × ${f} = <b>${ans}</b> ${small}.`,
        };
      }
      if (L === 2) {
        let piece, k, T;
        do { piece = R(4, 15); k = R(3, 8); T = piece * k; } while (T < 24 || T % 12 === 0);
        const ft = Math.floor(T / 12), inch = T % 12;
        return {
          text: `A ribbon is ${ft} feet ${inch} inches long. It is cut into ${k} pieces of equal length. How many inches long is each piece?`,
          answer: piece,
          hint: `Change the whole length into inches first (1 foot = 12 inches).`,
          solution: `${ft} feet = ${ft} × 12 = ${ft * 12} inches. Plus ${inch} inches: ${T} inches.<br>${T} ÷ ${k} = <b>${piece}</b> inches.`,
        };
      }
      const p = R(2, 6), k = pick([2, 3, 4]), m = R(6, 15), B = p * m, free = Math.floor(m / k), ans = m + free;
      return {
        text: `Notebooks cost $${p} each. The store has a deal: for every ${k} notebooks you buy, you get 1 more notebook free. How many notebooks can you get in all with $${B}?`,
        answer: ans,
        hint: `First find how many notebooks you can BUY. Then figure out how many free ones you get.`,
        solution: `$${B} ÷ $${p} = ${m} notebooks bought.<br>For every ${k} bought you get 1 free: ${m} ÷ ${k} = ${free}${m % k ? ` (remainder ${m % k})` : ""} free.<br>${m} + ${free} = <b>${ans}</b> notebooks.`,
      };
    },
  }
);
