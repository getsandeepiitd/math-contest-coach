// =====================================================================
//  Picture problems: each one draws its own diagram (SVG) so problems
//  look like real contest questions with figures.
//
//  "anim" holds the walkthrough animation: one entry per solution step
//  (steps are separated by <br>). An entry is SVG drawn on top of the
//  picture during that step: a string, or a list of frames to flip
//  through (for counting things one at a time).
//  Loaded after problems.js; adds generators to GENERATORS.
// =====================================================================

const INK = "#1f2544", HI = "#e65100", HIFILL = "#ffb300";
const r1 = v => Math.round(v * 10) / 10;
const SVG = (w, h, inner) => `<svg class="pic" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" font-family="Arial, Helvetica, sans-serif">${inner}</svg>`;
const ln = (x1, y1, x2, y2, w = 3, c = INK) => `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const tx = (x, y, s, size = 16, c = INK, anchor = "middle", weight = "bold") => `<text x="${r1(x)}" y="${r1(y)}" font-size="${size}" fill="${c}" text-anchor="${anchor}" font-weight="${weight}">${s}</text>`;
const box = (x, y, w, h, extra = "") => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" fill="${HIFILL}" fill-opacity=".35" stroke="${HI}" stroke-width="4" rx="6" ${extra}/>`;
const ring = (x, y, r) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="none" stroke="${HI}" stroke-width="4"/>`;
const COLORS = { red: "#e53935", blue: "#1e88e5", green: "#43a047", orange: "#fb8c00", yellow: "#fdd835", purple: "#8e24aa" };

function countUpLines(start, end) {
  const nextHour = Math.ceil(start / 60) * 60, endHour = Math.floor(end / 60) * 60, parts = [];
  if (end <= nextHour || nextHour > endHour) return [`${fmtTime(start)} → ${fmtTime(end)}: ${end - start} min`];
  if (nextHour > start) parts.push(`${fmtTime(start)} → ${fmtTime(nextHour)}: ${nextHour - start} min`);
  if (endHour > nextHour) parts.push(`${fmtTime(nextHour)} → ${fmtTime(endHour)}: ${endHour - nextHour} min`);
  if (end > endHour) parts.push(`${fmtTime(endHour)} → ${fmtTime(end)}: ${end - endHour} min`);
  return parts;
}

const CLK = { cx: 110, cy: 110, r: 96 };
const clockPt = (deg, len) => [CLK.cx + len * Math.sin((deg * Math.PI) / 180), CLK.cy - len * Math.cos((deg * Math.PI) / 180)];
function clockSVG(h, m) {
  const { cx, cy, r } = CLK;
  let s = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="4"/>`;
  for (let i = 0; i < 60; i++) {
    const long = i % 5 === 0, a = clockPt(i * 6, long ? r - 12 : r - 6), b = clockPt(i * 6, r - 3);
    s += ln(a[0], a[1], b[0], b[1], long ? 3 : 1);
  }
  for (let i = 1; i <= 12; i++) { const p = clockPt(i * 30, r - 28); s += tx(p[0], p[1] + 6, i, 18); }
  const hp = clockPt((h % 12) * 30 + m * 0.5, 50), mp = clockPt(m * 6, 80);
  s += ln(cx, cy, hp[0], hp[1], 7) + ln(cx, cy, mp[0], mp[1], 4, "#c62828");
  s += `<circle cx="${cx}" cy="${cy}" r="6" fill="${INK}"/>`;
  return SVG(220, 220, s);
}
function clockHandsHL(h, m) {
  const hp = clockPt((h % 12) * 30 + m * 0.5, 50), mp = clockPt(m * 6, 80);
  return ring(hp[0], hp[1], 12) + ring(mp[0], mp[1], 12) + tx(hp[0], hp[1] - 18, "hour", 12, HI) + tx(mp[0], mp[1] - 18, "minute", 12, HI);
}
function clockWedge(a1, a2) {
  let s = Math.min(a1, a2), e = Math.max(a1, a2);
  if (e - s > 180) [s, e] = [e, s + 360];
  const p1 = clockPt(s, 60), p2 = clockPt(e, 60);
  return `<path d="M ${CLK.cx} ${CLK.cy} L ${r1(p1[0])} ${r1(p1[1])} A 60 60 0 0 1 ${r1(p2[0])} ${r1(p2[1])} Z" fill="${HIFILL}" fill-opacity=".5" stroke="${HI}" stroke-width="3"/>`;
}

function shapeSVG(kind, x, y, color) {
  const f = `fill="${COLORS[color]}" stroke="${INK}" stroke-width="2"`;
  if (kind === "circle") return `<circle cx="${x}" cy="${y}" r="14" ${f}/>`;
  if (kind === "square") return `<rect x="${x - 13}" y="${y - 13}" width="26" height="26" ${f}/>`;
  if (kind === "triangle") return `<polygon points="${x},${y - 15} ${x - 15},${y + 13} ${x + 15},${y + 13}" ${f}/>`;
  if (kind === "diamond") return `<polygon points="${x},${y - 16} ${x + 14},${y} ${x},${y + 16} ${x - 14},${y}" ${f}/>`;
  const pts = [];
  for (let i = 0; i < 10; i++) { const rr = i % 2 ? 7 : 16, a = (i * 36 * Math.PI) / 180; pts.push(`${r1(x + rr * Math.sin(a))},${r1(y - rr * Math.cos(a))}`); }
  return `<polygon points="${pts.join(" ")}" ${f}/>`;
}

function greedyCoins(T) {
  const out = [];
  let left = T;
  for (const v of [25, 10, 5, 1]) { const k = Math.floor(left / v); if (k) out.push([v, k]); left -= k * v; }
  return out;
}

GENERATORS.push(
  // ----------------------------------------------------------------- triangles
  {
    topic: "Counting", name: "Counting triangles",
    make(L) {
      const k = lv(L, R(2, 3), R(4, 5), R(3, 4));
      const ax = 160, ay = 15, bl = 20, br = 300, by = 210, midY = 125, t = (midY - ay) / (by - ay);
      const base = Array.from({ length: k + 1 }, (_, i) => [bl + (i * (br - bl)) / k, by]);
      const mid = base.map(([x]) => [ax + (x - ax) * t, midY]);
      let s = "";
      base.forEach(([x]) => { s += ln(ax, ay, x, by); });
      s += ln(bl, by, br, by);
      if (L === 3) s += ln(mid[0][0], midY, mid[k][0], midY);
      const dots = P => P.map(([x, y]) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="7" fill="#e53935"/>`).join("");
      const tris = P => { const f = []; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) f.push(`<polygon points="${ax},${ay} ${r1(P[i][0])},${r1(P[i][1])} ${r1(P[j][0])},${r1(P[j][1])}" fill="${HIFILL}" fill-opacity=".45" stroke="${HI}" stroke-width="3"/>`); return f; };
      const one = (k * (k + 1)) / 2, ans = L === 3 ? 2 * one : one;
      const sum = Array.from({ length: k }, (_, i) => k - i).join(" + ");
      return {
        svg: SVG(320, 225, s),
        anim: [dots(base), tris(base), L === 3 ? tris(mid) : dots(base)],
        text: `How many triangles of ANY size are in this picture?`,
        answer: ans,
        hint: `Every triangle uses the top point. Its bottom side goes between two points on one of the ${L === 3 ? "flat lines" : "bottom line"}.`,
        solution: `The bottom line has ${k + 1} points. Each triangle is made by the top point plus 2 of those points.<br>Pairs of points: ${sum} = ${one}.` +
          (L === 3 ? `<br>The middle line crosses all the same lines, so it makes another ${one} triangles: ${one} × 2 = <b>${ans}</b>.` : `<br>So there are <b>${ans}</b> triangles.`),
      };
    },
  },
  // ----------------------------------------------------------------- squares in a picture
  {
    topic: "Counting", name: "Squares in a picture",
    make(L) {
      const [m, n] = pick(lv(L, [[2, 2], [2, 3], [2, 4]], [[3, 3], [3, 4], [3, 5]], [[4, 4], [4, 5], [4, 6], [5, 5]]));
      const c = Math.min(44, Math.floor(300 / n));
      let s = "";
      for (let i = 0; i <= m; i++) s += ln(10, 10 + i * c, 10 + n * c, 10 + i * c, 3);
      for (let j = 0; j <= n; j++) s += ln(10 + j * c, 10, 10 + j * c, 10 + m * c, 3);
      let ans = 0;
      const parts = [], anim = [];
      for (let k = 1; k <= Math.min(m, n); k++) {
        const cnt = (m - k + 1) * (n - k + 1), frames = [];
        for (let r = 0; r <= m - k; r++) for (let q = 0; q <= n - k; q++) frames.push(box(10 + q * c + 3, 10 + r * c + 3, k * c - 6, k * c - 6));
        ans += cnt;
        parts.push(`${k}×${k} squares: ${m - k + 1} × ${n - k + 1} = ${cnt}`);
        anim.push(frames);
      }
      return {
        svg: SVG(n * c + 20, m * c + 20, s), anim,
        text: `How many squares of ALL sizes are in this ${m}-by-${n} grid?`,
        answer: ans,
        hint: `Count the small 1×1 squares first, then the 2×2 squares, then bigger ones.`,
        solution: parts.join("<br>") + `<br>Total = <b>${ans}</b>.`,
      };
    },
  },
  // ----------------------------------------------------------------- clocks
  {
    topic: "Measurement & Money", name: "Reading clocks",
    make(L) {
      if (L === 1) {
        const h = R(7, 10), m = 5 * R(1, 11), ans = 660 - (h * 60 + m);
        return {
          svg: clockSVG(h, m), anim: [clockHandsHL(h, m)],
          text: `This clock shows a time in the morning. How many minutes is it until 11:00?`,
          answer: ans,
          hint: `The short hand shows the hour. The long red hand shows the minutes: each number is 5 minutes.`,
          solution: `The clock shows ${h}:${String(m).padStart(2, "0")}.<br>` + countUpLines(h * 60 + m, 660).join("<br>") + `<br>Total: <b>${ans}</b> minutes.`,
        };
      }
      if (L === 2) {
        const h = R(1, 4), m = 5 * R(0, 11), dur = 5 * R(14, 40), start = (12 + h) * 60 + m, end = start + dur;
        return {
          svg: clockSVG(h, m), anim: [clockHandsHL(h, m)],
          text: `Piano practice starts in the afternoon at the time shown on the clock. It ends at ${fmtTime(end)}. How many minutes long is practice?`,
          answer: dur,
          hint: `Read the clock first. Then count up to the next o'clock, then whole hours, then extra minutes.`,
          solution: `The clock shows ${fmtTime(start)}.<br>` + countUpLines(start, end).join("<br>") + `<br>Total: <b>${dur}</b> minutes.`,
        };
      }
      const h = R(1, 11), m = pick([0, 30]), hourDeg = h * 30 + m / 2, raw = Math.abs(hourDeg - m * 6), ans = Math.min(raw, 360 - raw);
      const twelve = clockPt(0, 80), spokes = [m * 6, hourDeg].map(a => { const p = clockPt(a, 86); return ln(CLK.cx, CLK.cy, p[0], p[1], 2, HI); }).join("");
      return {
        svg: clockSVG(h, m),
        anim: [clockHandsHL(h, m), ln(CLK.cx, CLK.cy, twelve[0], twelve[1], 2, "#1e88e5") + spokes, clockWedge(m * 6, hourDeg) + tx(CLK.cx, CLK.cy + 40, ans + "°", 20, HI)],
        text: `What is the smaller angle, in degrees, between the two hands of this clock?`,
        answer: ans,
        hint: `Each "hour space" on a clock is 30°. ${m === 30 ? "At half past, the hour hand is halfway between two numbers!" : ""}`,
        solution: `The time is ${h}:${String(m).padStart(2, "0")}. Each hour space is 360° ÷ 12 = 30°.<br>Minute hand: ${m * 6}° from 12. Hour hand: ${h} × 30°${m ? " + 15° (halfway to the next number)" : ""} = ${hourDeg}° from 12.<br>Difference: ${raw}°${raw > 180 ? `, so the smaller angle is 360° − ${raw}°` : ""} = <b>${ans}</b>°.`,
      };
    },
  },
  // ----------------------------------------------------------------- shapes on a grid
  {
    topic: "Geometry", name: "Shapes on a grid",
    make(L) {
      const C = 7, RW = 5, c = 34;
      let cells, set, n, shared, bw, bh, minX, minY;
      for (;;) {
        n = L === 1 ? R(5, 8) : R(6, 10);
        set = new Set(["3,2"]);
        while (set.size < n) {
          const [x, y] = pick([...set]).split(",").map(Number), [dx, dy] = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
          const nx = x + dx, ny = y + dy;
          if (nx >= 0 && nx < C && ny >= 0 && ny < RW) set.add(nx + "," + ny);
        }
        cells = [...set].map(k => k.split(",").map(Number)).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
        // reject shapes with holes (empty squares completely surrounded)
        const seen = new Set(["-1,-1"]), stack = [[-1, -1]];
        while (stack.length) {
          const [x, y] = stack.pop();
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + dx, ny = y + dy, k = nx + "," + ny;
            if (nx < -1 || ny < -1 || nx > C || ny > RW || seen.has(k) || set.has(k)) continue;
            seen.add(k); stack.push([nx, ny]);
          }
        }
        if (seen.size + set.size !== (C + 2) * (RW + 2)) continue;
        shared = 0;
        for (const [x, y] of cells) { if (set.has(x + 1 + "," + y)) shared++; if (set.has(x + "," + (y + 1))) shared++; }
        const xs = cells.map(a => a[0]), ys = cells.map(a => a[1]);
        minX = Math.min(...xs); minY = Math.min(...ys);
        bw = Math.max(...xs) - minX + 1; bh = Math.max(...ys) - minY + 1;
        if (L === 3 && bw * bh === n) continue;
        break;
      }
      const X = x => 10 + x * c, Y = y => 10 + y * c;
      let s = "";
      for (let y = 0; y < RW; y++) for (let x = 0; x < C; x++) s += `<rect x="${X(x)}" y="${Y(y)}" width="${c}" height="${c}" fill="#fff" stroke="#c5cde0" stroke-width="1"/>`;
      for (const [x, y] of cells) s += `<rect x="${X(x)}" y="${Y(y)}" width="${c}" height="${c}" fill="#64b5f6" stroke="${INK}" stroke-width="2"/>`;
      const svg = SVG(C * c + 20, RW * c + 20, s), P = 4 * n - 2 * shared;
      const numbers = upto => cells.slice(0, upto).map(([x, y], i) => tx(X(x) + c / 2, Y(y) + c / 2 + 6, i + 1, 16, HI)).join("");
      if (L === 1) return {
        svg, answer: n, anim: [cells.map((_, i) => numbers(i + 1))],
        text: `Each small square is 1 square centimeter. What is the area of the shaded shape, in square centimeters?`,
        hint: `Area means how many small squares are shaded. Count carefully, row by row.`,
        solution: `Count the shaded squares row by row: there are <b>${n}</b>, so the area is ${n} square centimeters.`,
      };
      if (L === 2) {
        let sharedLines = "", edge = "";
        for (const [x, y] of cells) {
          if (set.has(x + 1 + "," + y)) sharedLines += ln(X(x + 1), Y(y) + 3, X(x + 1), Y(y + 1) - 3, 6, "#e53935");
          if (set.has(x + "," + (y + 1))) sharedLines += ln(X(x) + 3, Y(y + 1), X(x + 1) - 3, Y(y + 1), 6, "#e53935");
          if (!set.has(x + 1 + "," + y)) edge += ln(X(x + 1), Y(y), X(x + 1), Y(y + 1), 6, HI);
          if (!set.has(x - 1 + "," + y)) edge += ln(X(x), Y(y), X(x), Y(y + 1), 6, HI);
          if (!set.has(x + "," + (y + 1))) edge += ln(X(x), Y(y + 1), X(x + 1), Y(y + 1), 6, HI);
          if (!set.has(x + "," + (y - 1))) edge += ln(X(x), Y(y), X(x + 1), Y(y), 6, HI);
        }
        return {
          svg, answer: P, anim: [numbers(n), sharedLines, edge],
          text: `Each small square is 1 cm on each side. What is the PERIMETER of the shaded shape, in cm?`,
          hint: `Walk all the way around the outside edge of the shape and count the sides of small squares.`,
          solution: `There are ${n} shaded squares, each with 4 sides: ${n} × 4 = ${4 * n}.<br>Wherever two shaded squares touch, 2 sides are hidden inside. They touch in ${shared} places: ${shared} × 2 = ${2 * shared}.<br>${4 * n} − ${2 * shared} = <b>${P}</b> cm.`,
        };
      }
      const ans = bw * bh - n, rect = `<rect x="${X(minX)}" y="${Y(minY)}" width="${bw * c}" height="${bh * c}" fill="none" stroke="${HI}" stroke-width="4" stroke-dasharray="8 6"/>`;
      let empties = "";
      for (let y = minY; y < minY + bh; y++) for (let x = minX; x < minX + bw; x++) if (!set.has(x + "," + y)) empties += box(X(x) + 3, Y(y) + 3, c - 6, c - 6) + tx(X(x) + c / 2, Y(y) + c / 2 + 6, "+", 18, HI);
      return {
        svg, answer: ans, anim: [rect, rect + empties],
        text: `What is the smallest number of extra small squares you need to shade so that the shaded part becomes a rectangle?`,
        hint: `Find the smallest rectangle that covers the whole shape. How many squares does it have?`,
        solution: `The smallest rectangle around the shape is ${bw} squares wide and ${bh} squares tall: ${bw} × ${bh} = ${bw * bh} squares.<br>${n} are already shaded: ${bw * bh} − ${n} = <b>${ans}</b>.`,
      };
    },
  },
  // ----------------------------------------------------------------- matchsticks
  {
    topic: "Patterns", name: "Matchstick patterns",
    make(L) {
      const tri = L === 3 && Math.random() < 0.5, u = 26;
      const stick = (a, b, c = "#bf6f2a", w = 4) => ln(a[0], a[1], b[0], b[1], w, c);
      const green = list => list.map(([a, b]) => stick(a, b, "#2e7d32", 7)).join("");
      let s = "", x = 12, firstSticks = [], newSticks = [];
      for (let f = 1; f <= 3; f++) {
        const all = [], fresh = [];
        if (!tri) {
          const y = 22;
          for (let i = 0; i <= f; i++) all.push([[x + i * u, y], [x + i * u, y + u]]);
          for (let i = 0; i < f; i++) { all.push([[x + i * u, y], [x + (i + 1) * u, y]]); all.push([[x + i * u, y + u], [x + (i + 1) * u, y + u]]); }
          fresh.push([[x + f * u, y], [x + f * u, y + u]], [[x + (f - 1) * u, y], [x + f * u, y]], [[x + (f - 1) * u, y + u], [x + f * u, y + u]]);
          s += tx(x + (f * u) / 2, 78, `Figure ${f}`, 12, "#5a6283", "middle", "normal");
          x += f * u + 36;
        } else {
          const yb = 48, yt = 22, B = j => [x + j * u, yb], T = j => [x + u / 2 + j * u, yt];
          const triEdges = i => (i % 2 === 0 ? [[B(i / 2), B(i / 2 + 1)], [B(i / 2 + 1), T(i / 2)], [T(i / 2), B(i / 2)]]
            : [[T((i - 1) / 2), T((i + 1) / 2)], [T((i + 1) / 2), B((i + 1) / 2)], [B((i + 1) / 2), T((i - 1) / 2)]]);
          const key = ([a, b]) => [a, b].map(p => p.join(",")).sort().join("|"), seen = new Map();
          for (let i = 0; i < f; i++) triEdges(i).forEach(e => seen.set(key(e), e));
          all.push(...seen.values());
          const prev = f > 1 ? new Set(triEdges(f - 2).map(key)) : new Set();
          fresh.push(...triEdges(f - 1).filter(e => !prev.has(key(e))));
          const w = (Math.ceil(f / 2) + (f % 2 === 0 ? 0.5 : 0)) * u;
          s += tx(x + w / 2, 78, `Figure ${f}`, 12, "#5a6283", "middle", "normal");
          x += w + 36;
        }
        all.forEach(([a, b]) => { s += stick(a, b); });
        if (f === 1) firstSticks = all; else newSticks.push(...fresh);
      }
      const svg = SVG(x, 90, s), anim = [green(firstSticks), green(newSticks)];
      const what = tri ? "triangles" : "squares", per = tri ? 2 : 3, first = tri ? 3 : 4;
      if (L === 3) {
        const n = R(15, 40), X = per * n + 1;
        return {
          svg, anim, answer: n,
          text: `Matchsticks are used to make a row of ${what}, as shown. Which figure number uses exactly ${X} matchsticks?`,
          hint: `How many sticks does Figure 1 use? How many sticks are added each time?`,
          solution: `Figure 1 uses ${first} sticks, and each new figure adds ${per} sticks. So Figure n uses ${per} × n + 1 sticks.<br>${per} × n + 1 = ${X} → ${per} × n = ${X - 1} → n = <b>${n}</b>.`,
        };
      }
      const n = L === 1 ? R(4, 7) : R(10, 30), ans = 3 * n + 1;
      return {
        svg, anim, answer: ans,
        text: `Matchsticks are used to make a row of squares, as shown. How many matchsticks are needed for Figure ${n}?`,
        hint: `Figure 1 uses 4 sticks. How many more sticks does each new square need?`,
        solution: `Figure 1 uses 4 sticks. Each new square only needs 3 more sticks, because it shares a side.<br>Figure ${n}: 4 + 3 × ${n - 1} = <b>${ans}</b> sticks.`,
      };
    },
  },
  // ----------------------------------------------------------------- coins
  {
    topic: "Measurement & Money", name: "Coin pictures",
    make(L) {
      let counts;
      for (;;) {
        counts = L === 1 ? { 25: R(0, 3), 10: R(0, 3), 5: R(0, 3), 1: 0 }
          : L === 2 ? { 25: R(0, 3), 10: R(0, 4), 5: R(0, 3), 1: R(0, 6) }
          : { 25: R(0, 1), 10: R(0, 3), 5: R(1, 4), 1: R(2, 9) };
        const T = 25 * counts[25] + 10 * counts[10] + 5 * counts[5] + counts[1], nCoins = counts[25] + counts[10] + counts[5] + counts[1];
        if (nCoins < 3 || nCoins > 14) continue;
        if (L === 2 && (T < 30 || T > 95)) continue;
        if (L === 3 && greedyCoins(T).reduce((a, [, k]) => a + k, 0) >= nCoins) continue;
        break;
      }
      const radius = { 25: 24, 10: 18, 5: 21, 1: 17 }, coins = [];
      [25, 10, 5, 1].forEach(v => { for (let i = 0; i < counts[v]; i++) coins.push(v); });
      const show = shuffle(coins), pos = { 25: [], 10: [], 5: [], 1: [] };
      let s = "";
      show.forEach((v, i) => {
        const cx = 32 + (i % 7) * 52, cy = 32 + Math.floor(i / 7) * 56, copper = v === 1;
        pos[v].push([cx, cy]);
        s += `<circle cx="${cx}" cy="${cy}" r="${radius[v]}" fill="${copper ? "#d7a26a" : "#cfd8dc"}" stroke="${copper ? "#8d5524" : "#78909c"}" stroke-width="3"/>`;
        s += tx(cx, cy + 5, `${v}¢`, 13);
      });
      const rows = Math.ceil(show.length / 7), svg = SVG(Math.min(show.length, 7) * 52 + 12, rows * 56 + 8, s);
      const T = coins.reduce((a, b) => a + b, 0), present = [25, 10, 5, 1].filter(v => counts[v]);
      const anim = present.map(v => pos[v].map(([x, y]) => ring(x, y, radius[v] + 5)).join(""));
      const breakdown = present.map(v => `${counts[v]} × ${v}¢ = ${counts[v] * v}¢`).join("<br>");
      if (L === 1) return {
        svg, anim, answer: T,
        text: `How many cents are these coins worth in all?`,
        hint: `Group the coins that are the same. Count the biggest coins first.`,
        solution: breakdown + `<br>Total: <b>${T}</b> cents.`,
      };
      if (L === 2) return {
        svg, anim, answer: 100 - T,
        text: `How many more cents are needed to make exactly one dollar (100 cents)?`,
        hint: `First find how much the coins are worth. Then count up to 100.`,
        solution: breakdown + `<br>Total: ${T}¢. 100 − ${T} = <b>${100 - T}</b> cents more.`,
      };
      const g = greedyCoins(T), fewest = g.reduce((a, [, k]) => a + k, 0);
      return {
        svg, anim, answer: fewest,
        text: `These coins are traded for the SAME amount of money using as few coins as possible (quarters, dimes, nickels and pennies). How many coins will there be?`,
        hint: `Find the total first. Then use the biggest coins you can, then the next biggest...`,
        solution: breakdown + `<br>Total: ${T}¢.<br>Fewest coins: ${g.map(([v, k]) => `${k} × ${v}¢`).join(" + ")} → <b>${fewest}</b> coins.`,
      };
    },
  },
  // ----------------------------------------------------------------- number lines
  {
    topic: "Number Sense", name: "Number lines",
    make(L) {
      const N = R(7, 11);
      let start, step, li, lj, a;
      if (L === 1) { step = pick([1, 2, 5]); start = pick([0, 10, 20]); li = 0; lj = 1; a = R(3, N - 1); }
      else if (L === 2) { step = pick([2, 5, 10, 25]); start = pick([0, 10, 20, 100]); li = 0; lj = R(2, 4); do { a = R(1, N - 1); } while (a === lj); }
      else { step = pick([4, 6, 8, 12, 15, 20, 25, 50]); start = 10 * R(5, 30); li = R(1, 3); lj = li + R(2, 4); if (lj > N - 2) lj = N - 2; do { a = R(0, N - 1); } while (a === li || a === lj); }
      const val = i => start + i * step, x0 = 30, x1 = 350, y = 64, gap = (x1 - x0) / (N - 1), X = i => x0 + i * gap;
      let s = ln(x0 - 14, y, x1 + 14, y, 3);
      s += `<polygon points="${x1 + 20},${y} ${x1 + 10},${y - 6} ${x1 + 10},${y + 6}" fill="${INK}"/><polygon points="${x0 - 20},${y} ${x0 - 10},${y - 6} ${x0 - 10},${y + 6}" fill="${INK}"/>`;
      for (let i = 0; i < N; i++) s += ln(X(i), y - 9, X(i), y + 9, 3);
      s += tx(X(li), y + 32, val(li), 16) + tx(X(lj), y + 32, val(lj), 16);
      const ax = X(a);
      s += `<polygon points="${r1(ax)},${y - 12} ${r1(ax - 9)},${y - 30} ${r1(ax + 9)},${y - 30}" fill="#e53935"/>` + tx(ax, y - 36, "?", 18, "#e53935");
      const hops = (from, to, color) => {
        let h = "";
        const dir = to > from ? 1 : -1;
        for (let i = from; i !== to; i += dir) h += `<path d="M ${r1(X(i))} ${y - 4} Q ${r1((X(i) + X(i + dir)) / 2)} ${y - 30} ${r1(X(i + dir))} ${y - 4}" fill="none" stroke="${color}" stroke-width="3"/>`;
        return h;
      };
      const ans = val(a), spaces = lj - li, diff = val(lj) - val(li);
      return {
        svg: SVG(380, 108, s), answer: ans,
        anim: [hops(li, lj, "#1e88e5") + tx((X(li) + X(lj)) / 2, y - 34, `${spaces} spaces`, 12, "#1e88e5"), hops(li, a, HI) + ring(ax, y, 12)],
        text: `The marks on the number line are equally spaced. What number does the red arrow point to?`,
        hint: `How many spaces are between the two labeled numbers? How much is each space worth?`,
        solution: `From ${val(li)} to ${val(lj)} is ${diff}, over ${spaces} space${spaces > 1 ? "s" : ""}, so each space is ${diff} ÷ ${spaces} = ${step}.<br>The arrow is ${Math.abs(a - li)} space${Math.abs(a - li) === 1 ? "" : "s"} ${a > li ? "after" : "before"} ${val(li)}: ${val(li)} ${a > li ? "+" : "−"} ${Math.abs(a - li)} × ${step} = <b>${ans}</b>.`,
      };
    },
  },
  // ----------------------------------------------------------------- bar graphs
  {
    topic: "Data & Chance", name: "Bar graphs",
    make(L) {
      const cats = ["Apples", "Bananas", "Grapes", "Pears"], scale = lv(L, 1, 2, 5);
      let v;
      for (;;) {
        v = cats.map(() => scale * R(1, 10));
        if (new Set(v).size < 3) continue;
        if (L === 3 && v.reduce((a, b) => a + b, 0) % 4) continue;
        break;
      }
      const left = 52, right = 350, top = 16, bottom = 196, max = scale * 10, Y = val => bottom - (val / max) * (bottom - top), BX = i => left + 18 + i * 74;
      let s = "";
      for (let k = 0; k <= 10; k++) {
        const yy = Y(k * scale);
        s += ln(left, yy, right, yy, 1, "#dfe4ee") + tx(left - 8, yy + 4, k * scale, 11, "#5a6283", "end", "normal");
      }
      s += ln(left, top, left, bottom, 2) + ln(left, bottom, right, bottom, 2);
      v.forEach((val, i) => {
        s += `<rect x="${BX(i)}" y="${r1(Y(val))}" width="46" height="${r1(bottom - Y(val))}" fill="${["#ef5350", "#fdd835", "#8e24aa", "#66bb6a"][i]}" stroke="${INK}" stroke-width="1.5"/>`;
        s += tx(BX(i) + 23, bottom + 18, cats[i], 13, INK, "middle", "normal");
      });
      s += tx(14, 110, "Votes", 12, "#5a6283", "middle", "normal").replace("<text", `<text transform="rotate(-90 14 110)"`);
      const svg = SVG(360, 222, s), list = cats.map((c, i) => `${c} ${v[i]}`).join(", ");
      const outline = i => `<rect x="${BX(i) - 3}" y="${r1(Y(v[i]) - 3)}" width="52" height="${r1(bottom - Y(v[i]) + 3)}" fill="none" stroke="${HI}" stroke-width="4"/>` +
        `<line x1="${left}" y1="${r1(Y(v[i]))}" x2="${BX(i)}" y2="${r1(Y(v[i]))}" stroke="${HI}" stroke-width="2" stroke-dasharray="5 4"/>`;
      const labels = v.map((val, i) => tx(BX(i) + 23, Y(val) - 6, val, 15, HI)).join("");
      if (L === 1) {
        let i, j;
        do { i = R(0, 3); j = R(0, 3); } while (v[i] <= v[j]);
        const bracket = ln(BX(i) + 58, Y(v[i]), BX(i) + 58, Y(v[j]), 4, "#2e7d32") + ln(BX(i), Y(v[j]), BX(i) + 62, Y(v[j]), 2, "#2e7d32") + tx(BX(i) + 66, (Y(v[i]) + Y(v[j])) / 2 + 5, v[i] - v[j], 16, "#2e7d32", "start");
        return {
          svg, answer: v[i] - v[j], anim: [outline(i) + outline(j) + labels, outline(i) + outline(j) + bracket],
          text: `The graph shows how many students voted for their favorite fruit. How many more students chose ${cats[i]} than ${cats[j]}?`,
          hint: `Read the top of each bar using the numbers on the side.`,
          solution: `${cats[i]}: ${v[i]} votes. ${cats[j]}: ${v[j]} votes.<br>${v[i]} − ${v[j]} = <b>${v[i] - v[j]}</b>.`,
        };
      }
      const total = v.reduce((a, b) => a + b, 0);
      if (L === 2) return {
        svg, answer: total, anim: [labels, labels],
        text: `The graph shows how many students voted for their favorite fruit. Every student voted once. How many students voted in all?`,
        hint: `The lines go up by ${scale}. Read each bar carefully, then add.`,
        solution: `${list}.<br>${v.join(" + ")} = <b>${total}</b>.`,
      };
      return {
        svg, answer: total / 4, anim: [labels, labels + ln(left, Y(total / 4), right, Y(total / 4), 3, "#2e7d32") + tx(right - 4, Y(total / 4) - 6, `average ${total / 4}`, 13, "#2e7d32", "end")],
        text: `The graph shows how many students voted for each fruit. What is the average (mean) number of votes per fruit?`,
        hint: `Average = total votes ÷ number of fruits.`,
        solution: `${list}.<br>Total: ${v.join(" + ")} = ${total}. ${total} ÷ 4 = <b>${total / 4}</b>.`,
      };
    },
  },
  // ----------------------------------------------------------------- shape patterns
  {
    topic: "Patterns", name: "Shape patterns",
    make(L) {
      const shapes = shuffle(["circle", "square", "triangle", "star", "diamond"]);
      const PX = i => 26 + (i % 8) * 42, PY = i => 26 + Math.floor(i / 8) * 42;
      const group = (from, len, dash) => box(PX(from) - 19, PY(from) - 19, (len - 1) * 42 + 38, 38, dash ? `stroke-dasharray="7 5" fill-opacity=".15"` : "");
      let items, n, answer, choices, solution, hint, anim;
      if (L < 3) {
        const base = shapes.slice(0, 3);
        let pat;
        if (L === 1) pat = base;
        else { const p = R(4, 5); do { pat = Array.from({ length: p }, () => pick(base)); } while (new Set(pat).size < 3); }
        const p = pat.length;
        n = L === 1 ? R(10, 30) : R(30, 100);
        items = Array.from({ length: 2 * p }, (_, i) => [pat[i % p], "blue"]);
        const r = n % p, pos = r === 0 ? p : r;
        answer = pat[pos - 1];
        choices = [...base, shapes[3]].sort();
        const g2 = p <= 4 ? group(p, p, true) : "";
        anim = [group(0, p) + g2, group(0, p) + g2 + ring(PX(pos - 1), PY(pos - 1), 20) + ring(PX(pos - 1 + p), PY(pos - 1 + p), 20)];
        hint = `How many shapes are in the part that repeats? Then divide ${n} by that number.`;
        solution = `The pattern repeats every ${p} shapes: ${pat.join(", ")}.<br>${n} ÷ ${p} = ${Math.floor(n / p)} remainder ${r}${r === 0 ? `, so shape ${n} is the LAST shape in the group` : `, so shape ${n} is shape number ${r} in the group`}: <b>${answer}</b>.`;
      } else {
        const sh = shapes.slice(0, 3), col = ["red", "blue", "green", "orange"];
        n = R(30, 100);
        items = Array.from({ length: 12 }, (_, i) => [sh[i % 3], col[i % 4]]);
        const S = sh[(n - 1) % 3], C = col[(n - 1) % 4];
        answer = `${C} ${S}`;
        const opts = new Set([answer]);
        while (opts.size < 5) opts.add(Math.random() < 0.5 ? `${pick(col)} ${S}` : `${C} ${pick(sh)}`);
        choices = [...opts].sort();
        anim = [group(0, 3) + group(3, 3, true), group(0, 4) + group(4, 4, true)];
        hint = `The shapes and the colors repeat separately! How often does each one repeat?`;
        solution = `Shapes repeat every 3 (${sh.join(", ")}); ${n} ÷ 3 has remainder ${n % 3} → ${S}.<br>Colors repeat every 4 (${col.join(", ")}); ${n} ÷ 4 has remainder ${n % 4} → ${C}.<br>(A remainder of 0 means the last one in the group.) So shape ${n} is a <b>${answer}</b>.`;
      }
      let s = "";
      items.forEach(([k, c], i) => { s += shapeSVG(k, PX(i), PY(i), c); });
      s += tx(PX(items.length), PY(items.length) + 6, "...", 20);
      const rows = Math.ceil((items.length + 1) / 8);
      return {
        svg: SVG(350, rows * 42 + 12, s), anim,
        text: `The pattern continues forever in the same way. What is shape number ${n}?`,
        answer, choices, hint, solution,
      };
    },
  }
);
