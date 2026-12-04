// =====================================================================
//  Math Contest Coach: app logic (screens, saving progress, rewards,
//  walkthroughs, scratch pad, read-aloud, goals, backups, reports)
// =====================================================================

const $ = id => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const LETTERS = "ABCDEFGHIJ";
const TOPICS = [...new Set(GENERATORS.map(g => g.topic))];
const genByName = name => GENERATORS.find(g => g.name === name);
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fmtSec = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const daysBetween = (a, b) => Math.round((new Date(b + "T12:00") - new Date(a + "T12:00")) / 86400000);

// ---------------------------------------------------------------- saved data
const KEY = "contestCoach";
const blankSettings = () => ({ goal: 10, contests: [], voice: true, lastBackup: null });
const blank = () => ({ topics: {}, contests: [], log: [], mistakes: {}, cleared: 0, adapt: {}, drills: [], badges: {}, days: [], lessons: [], explains: [], settings: blankSettings() });
function load() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(KEY)); } catch {}
  d = Object.assign(blank(), d || {});
  d.settings = Object.assign(blankSettings(), d.settings || {});
  return d;
}
const newEpoch = () => ({ id: Math.random().toString(36).slice(2), at: Date.now() });
function save(d, fromSync) {
  if (!fromSync) d.updated = Date.now();
  if (d.log.length > 5000) d.log = d.log.slice(-5000);
  if (d.explains.length > 40) d.explains = d.explains.slice(-40);
  try { localStorage.setItem(KEY, JSON.stringify(d)); }
  catch { d.explains = d.explains.slice(-10).map(x => ({ ...x, img: null })); localStorage.setItem(KEY, JSON.stringify(d)); }
  if (!fromSync && typeof scheduleSync === "function") scheduleSync();
}
const todayCount = d => d.log.filter(x => x.d === dayKey()).length;

// Called once per problem (first try in practice, or at the end of a paper)
function record(p, ok, sec) {
  const d = load(), day = dayKey(), before = todayCount(d);
  const t = d.topics[p.topic] || (d.topics[p.topic] = { right: 0, tries: 0 });
  t.tries++; if (ok) t.right++;
  d.log.push({ t: Date.now(), d: day, ty: p.type, tp: p.topic, L: p.level, ok: ok ? 1 : 0, s: Math.round(sec || 0) });
  if (!d.days.includes(day)) d.days.push(day);
  const m = d.mistakes[p.type];
  if (!ok) d.mistakes[p.type] = { L: Math.max(p.level, m ? m.L : 1), need: 2 };
  else if (m && p.level >= m.L) { m.need--; if (m.need <= 0) { delete d.mistakes[p.type]; d.cleared++; } }
  save(d);
  if (before < d.settings.goal && before + 1 >= d.settings.goal) toast(`🎯 Daily goal reached: ${d.settings.goal} problems today!`);
}

// ---------------------------------------------------------------- toast messages
const toastQ = [];
let toastBusy = false;
function toast(msg) { toastQ.push(msg); if (!toastBusy) nextToast(); }
function nextToast() {
  const m = toastQ.shift();
  if (!m) { toastBusy = false; return; }
  toastBusy = true;
  const t = $("toast"); t.innerHTML = m; t.classList.add("show");
  setTimeout(() => { t.classList.remove("show"); setTimeout(nextToast, 350); }, 2600);
}

// ---------------------------------------------------------------- read aloud
const canSpeak = "speechSynthesis" in window;
const voiceOn = () => load().settings.voice;
function sayable(html) {
  const div = document.createElement("div");
  div.innerHTML = html;
  div.querySelectorAll("svg").forEach(e => e.remove());
  div.querySelectorAll("table.arith").forEach(t => {
    const rows = [...t.rows].map(r => [...r.cells].map(c => c.textContent.trim()).join(""));
    const opRow = rows[rows.length - 2], op = opRow[0] === "−" ? "minus" : "plus", spaced = r => r.replace(/^[+−]/, "").split("").join(" ");
    t.replaceWith(` ${rows.slice(0, -1).map(spaced).join(` ${op} `)} equals ${spaced(rows[rows.length - 1])}. `);
  });
  div.querySelectorAll("sup").forEach(s => s.replaceWith(` to the power of ${s.textContent}`));
  div.querySelectorAll("br").forEach(b => b.replaceWith(". "));
  return div.textContent
    .replace(/(\d)×(\d)/g, "$1 by $2").replace(/×/g, " times ").replace(/÷/g, " divided by ").replace(/−/g, " minus ").replace(/\+/g, " plus ")
    .replace(/=/g, " equals ").replace(/→/g, ", so ").replace(/←/g, ", ").replace(/°/g, " degrees").replace(/¢/g, " cents")
    .replace(/\$(\d+)/g, "$1 dollars").replace(/(\d)\/(\d)/g, "$1 over $2").replace(/[✓✗↘↙…]/g, " ").replace(/\.\s*\./g, ".").replace(/\s+/g, " ").trim();
}
function speak(text, onend) {
  if (!canSpeak) { if (onend) onend(); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.95; u.lang = "en-US";
  if (onend) { let done = false; const fin = () => { if (!done) { done = true; onend(); } }; u.onend = fin; u.onerror = fin; }
  speechSynthesis.speak(u);
}
function stopSpeaking() { if (canSpeak) speechSynthesis.cancel(); }

// ---------------------------------------------------------------- streaks & badges
function streakOf(d) {
  const days = new Set(d.days), cur = new Date();
  if (!days.has(dayKey(cur))) cur.setDate(cur.getDate() - 1);
  let n = 0;
  while (days.has(dayKey(cur))) { n++; cur.setDate(cur.getDate() - 1); }
  return n;
}
function statsOf(d) {
  const perDay = {};
  d.log.forEach(x => { perDay[x.d] = (perDay[x.d] || 0) + 1; });
  return {
    right: d.log.filter(x => x.ok).length, streak: streakOf(d), hardRight: d.log.filter(x => x.ok && x.L === 3).length,
    papers: d.contests.length, paperIds: new Set(d.contests.map(c => c.id)),
    perfect: d.contests.filter(c => c.score === c.total && c.total >= 5).length,
    cleared: d.cleared, bestDrill: Math.max(0, ...d.drills.map(x => x.score)),
    topicsDone: TOPICS.filter(t => d.topics[t] && d.topics[t].right > 0).length, lessons: d.lessons.length,
    goalDays: Object.values(perDay).filter(n => n >= d.settings.goal).length, explains: d.explains.length,
  };
}
const BADGES = [
  { id: "first", i: "🌱", n: "First step", t: "Solve 1 problem", f: s => s.right >= 1 },
  { id: "r10", i: "⭐", n: "Star", t: "10 correct", f: s => s.right >= 10 },
  { id: "r50", i: "🌟", n: "Super star", t: "50 correct", f: s => s.right >= 50 },
  { id: "r100", i: "💫", n: "Century", t: "100 correct", f: s => s.right >= 100 },
  { id: "r250", i: "🚀", n: "Rocket", t: "250 correct", f: s => s.right >= 250 },
  { id: "r500", i: "👑", n: "Math royalty", t: "500 correct", f: s => s.right >= 500 },
  { id: "st3", i: "🔥", n: "On fire", t: "3-day streak", f: s => s.streak >= 3 },
  { id: "st7", i: "📅", n: "Full week", t: "7-day streak", f: s => s.streak >= 7 },
  { id: "st14", i: "💪", n: "Unstoppable", t: "14-day streak", f: s => s.streak >= 14 },
  { id: "st30", i: "🏔️", n: "Mountain top", t: "30-day streak", f: s => s.streak >= 30 },
  { id: "goal5", i: "🎯", n: "Goal getter", t: "Hit the daily goal 5 days", f: s => s.goalDays >= 5 },
  { id: "hard10", i: "🧗", n: "Climber", t: "10 Hard correct", f: s => s.hardRight >= 10 },
  { id: "hard50", i: "🦅", n: "Eagle", t: "50 Hard correct", f: s => s.hardRight >= 50 },
  { id: "paper1", i: "📝", n: "Test taker", t: "Finish a paper", f: s => s.papers >= 1 },
  { id: "moems", i: "🥇", n: "MOEMS ready", t: "Finish a MOEMS paper", f: s => s.paperIds.has("moems") },
  { id: "cml", i: "🏅", n: "CML ready", t: "Finish a CML paper", f: s => s.paperIds.has("cml") },
  { id: "noetic", i: "🎯", n: "Noetic ready", t: "Finish a Noetic paper", f: s => s.paperIds.has("noetic") },
  { id: "kangaroo", i: "🦘", n: "Kangaroo ready", t: "Finish a Kangaroo paper", f: s => s.paperIds.has("kangaroo") },
  { id: "perfect", i: "💯", n: "Perfect!", t: "Perfect paper score", f: s => s.perfect >= 1 },
  { id: "fix10", i: "🔧", n: "Fixer", t: "Clear 10 mistakes", f: s => s.cleared >= 10 },
  { id: "explain5", i: "✍️", n: "Explainer", t: "Explain 5 solutions", f: s => s.explains >= 5 },
  { id: "speed20", i: "⚡", n: "Quick", t: "20+ in a speed drill", f: s => s.bestDrill >= 20 },
  { id: "speed30", i: "🌩️", n: "Lightning", t: "30+ in a speed drill", f: s => s.bestDrill >= 30 },
  { id: "speed40", i: "🏎️", n: "Race car", t: "40+ in a speed drill", f: s => s.bestDrill >= 40 },
  { id: "all", i: "🌈", n: "All-rounder", t: "Solve one in every topic", f: s => s.topicsDone >= TOPICS.length },
  { id: "learn", i: "📚", n: "Strategist", t: "Read 5 strategy lessons", f: s => s.lessons >= 5 },
];
function checkBadges() {
  const d = load(), s = statsOf(d);
  for (const b of BADGES) if (!d.badges[b.id] && b.f(s)) { d.badges[b.id] = dayKey(); toast(`${b.i} New badge: ${b.n}!`); }
  save(d);
}

// ---------------------------------------------------------------- app state
let mode = null;              // "practice" | "contest" | "drill"
let practice = null;          // { kind: normal|review|strategy|similar, ... }
let current = null, value = "", firstTry = true, shownAt = 0, lastOk = false;
let activeTopics = new Set(TOPICS);
let practiceLevel = 0;        // 0 = smart, 1-3 fixed
let contest = null, tick = null, lessonsReturn = "home";

const SCREENS = ["home", "intro", "play", "results", "lessons", "drill", "parent"];
function show(id) {
  stopWalk();
  stopSpeaking();
  SCREENS.forEach(s => $(s).classList.toggle("hidden", s !== id));
  window.scrollTo(0, 0);
}
const activeGens = () => GENERATORS.filter(g => activeTopics.has(g.topic));

// Smart mode: lean toward weaker topics, at the child's current level for that topic
function smartProblem(gens) {
  const d = load(), topics = [...new Set(gens.map(g => g.topic))];
  const w = topics.map(t => { const r = d.topics[t]; const acc = r && r.tries >= 3 ? r.right / r.tries : 0.5; return 0.3 + (1 - acc); });
  let x = Math.random() * w.reduce((a, b) => a + b, 0), i = 0;
  while (i < w.length - 1 && x > w[i]) { x -= w[i]; i++; }
  const t = topics[i], L = (d.adapt[t] || { L: 1 }).L;
  return makeProblem(gens.filter(g => g.topic === t), L);
}
function adaptUpdate(topic, ok) {
  const d = load(), a = d.adapt[topic] || (d.adapt[topic] = { L: 1, r: 0, w: 0 });
  let msg = null;
  if (ok) { a.r++; a.w = 0; if (a.r >= 3 && a.L < 3) { a.L++; a.r = 0; msg = `🔼 Level up! ${topic} is now ${LEVEL_NAMES[a.L]}`; } }
  else { a.w++; a.r = 0; if (a.w >= 2 && a.L > 1) { a.L--; a.w = 0; msg = `${topic} goes back to ${LEVEL_NAMES[a.L]} for a bit. You've got this! 💪`; } }
  save(d);
  if (msg) toast(msg);
}

// ---------------------------------------------------------------- HOME
function showHome() {
  clearInterval(tick);
  mode = null;
  const d = load(), s = statsOf(d);
  $("streakPill").textContent = s.streak ? `🔥 ${s.streak}-day streak` : "Start a streak today!";
  const mc = Object.keys(d.mistakes).length;
  $("mistakeCount").textContent = mc ? `(${mc})` : "";
  renderToday(d); renderPapers(); renderChips(); renderStats(d); renderBadges(d);
  show("home");
}

function ringSVG(frac) {
  const r = 34, C = 2 * Math.PI * r, f = Math.min(1, frac);
  return `<svg width="92" height="92" viewBox="0 0 92 92" aria-hidden="true"><circle cx="46" cy="46" r="${r}" fill="none" stroke="#e8edf7" stroke-width="12"/>
    <circle cx="46" cy="46" r="${r}" fill="none" stroke="${f >= 1 ? "#2e7d32" : "#ffb300"}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(C * f).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 46 46)"/>
    <text x="46" y="53" text-anchor="middle" font-size="20" font-weight="800" fill="#1f2544">${Math.round(f * 100)}%</text></svg>`;
}
function renderToday(d) {
  const n = todayCount(d), goal = d.settings.goal, card = $("todayCard");
  card.innerHTML = `${ringSVG(n / goal)}<div class="goaltxt"><b>Today: ${n} of ${goal} problems</b>${n >= goal ? "Goal reached! 🎉 Keep going or take a break." : `${goal - n} more to reach today's goal.`}</div>`;
  const today = dayKey(), up = d.settings.contests.filter(c => c.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
  const cd = el("div", "countdown");
  if (up.length) up.forEach(c => {
    const paper = PAPERS.find(p => p.id === c.id), days = daysBetween(today, c.date);
    const when = days === 0 ? "is TODAY! Good luck! 🍀" : days === 1 ? "is tomorrow!" : `in ${days} days`;
    const row = el("div", "cd", `<span>${paper ? paper.icon : "🏆"} <b>${paper ? paper.name.replace("-style", "") : c.name || "Contest"}</b> ${when}</span>`);
    if (paper && days > 0) { const b = el("button", "btn small primary", "Practice paper"); b.onclick = () => showIntro(paper); row.append(b); }
    cd.append(row);
  });
  else cd.append(el("div", "muted", "No contest dates yet. A parent can add them in 👪 Parent view."));
  const last = d.settings.lastBackup;
  if (d.log.length >= 30 && (!last || daysBetween(last, today) > 14)) cd.append(el("div", "warn", "💾 Time to back up progress! Ask a parent to tap Back up in 👪 Parent view."));
  card.append(cd);
}

function renderPapers() {
  const box = $("paperList"); box.innerHTML = "";
  PAPERS.forEach(p => {
    const b = el("button", "mode", `<b>${p.icon} ${p.name}</b><span>${p.sub} · ${p.count} problems · ${p.minutes} min${p.multipleChoice ? " · multiple choice" : ""}</span>`);
    b.onclick = () => showIntro(p);
    box.append(b);
  });
}

function renderChips() {
  const lvBox = $("levelChips"); lvBox.innerHTML = "";
  [[0, "🧭 Smart (auto)"], [1, "🟢 Easy"], [2, "🟡 Medium"], [3, "🔴 Hard"]].forEach(([n, label]) => {
    const c = el("button", "chip" + (practiceLevel === n ? " on" : ""), label);
    c.onclick = () => { practiceLevel = n; renderChips(); };
    lvBox.append(c);
  });
  const box = $("topicChips"); box.innerHTML = "";
  TOPICS.forEach(t => {
    const c = el("button", "chip" + (activeTopics.has(t) ? " on" : ""), t);
    c.onclick = () => { if (activeTopics.has(t) && activeTopics.size > 1) activeTopics.delete(t); else activeTopics.add(t); renderChips(); };
    box.append(c);
  });
}

function renderStats(d) {
  const s = $("stats"); s.innerHTML = "";
  if (!TOPICS.some(t => d.topics[t])) s.innerHTML = `<p class="muted">No problems solved yet. Let's get started!</p>`;
  else TOPICS.forEach(t => {
    const r = d.topics[t] || { right: 0, tries: 0 }, pct = r.tries ? Math.round((100 * r.right) / r.tries) : 0;
    const L = d.adapt[t] ? ` · ${LEVEL_NAMES[d.adapt[t].L]}` : "";
    s.innerHTML += `<div class="bar-row"><span>${t}<span class="muted" style="font-size:13px">${L}</span></span><div class="bar"><i style="width:${pct}%"></i></div><span>${r.tries ? pct + "%" : "–"}</span></div>`;
  });
  const recent = d.contests.slice(-6).reverse();
  $("history").innerHTML = recent.length
    ? `<p style="margin-top:18px"><b>Recent papers</b></p>` + recent.map(c =>
        `<div class="muted">${c.date} · ${c.name || "Contest"}: ${c.score} / ${c.total}${c.points != null ? ` (${c.points} / ${c.maxPoints} points)` : ""}</div>`).join("")
    : "";
}

function renderBadges(d) {
  const g = $("badgeGrid"); g.innerHTML = "";
  BADGES.forEach(b => g.append(el("div", "badge" + (d.badges[b.id] ? "" : " locked"), `<span class="i">${b.i}</span><b>${b.n}</b><br>${b.t}`)));
  $("badgeCount").textContent = `${Object.keys(d.badges).length} of ${BADGES.length}`;
}

// ---------------------------------------------------------------- PAPER INTRO + PRINT
function showIntro(p) {
  $("introTitle").textContent = `${p.icon} ${p.name} practice paper (${p.sub})`;
  $("introBody").innerHTML = `<p>${p.note}</p>
    <ul><li><b>${p.count}</b> problems, easiest first</li><li><b>${p.minutes}</b> minutes on the timer (about ${Math.round((p.minutes / p.count) * 10) / 10} min per problem)</li>
    <li>You can skip around and come back to problems</li><li>Have scratch paper and a pencil ready ✏️ (or use the scratch pad)</li></ul>`;
  $("introStart").onclick = () => startContest(p);
  $("introPrint").onclick = () => printPaper(p);
  show("intro");
}

function printPaper(paper) {
  const probs = makePaper(paper.levels, paper.multipleChoice);
  const pts = p => (paper.points ? ` <i>(${paper.points[p.level]} points)</i>` : "");
  let h = `<div class="ph"><h2 style="margin:0">${paper.name} practice paper (${paper.sub})</h2>
    <div>Name: ____________________ &nbsp; Date: ____________ &nbsp; Time allowed: ${paper.minutes} minutes · No calculators</div></div>`;
  probs.forEach((p, i) => {
    const ans = p.choices
      ? `<div class="pchoices">${p.choices.map((c, k) => `<span>${LETTERS[k]}) ${c}</span>`).join("")}</div>`
      : `<div class="pans">Answer: ______________</div>`;
    h += `<div class="pq"><div class="n">${i + 1}.</div><div>${p.svg || ""}<div>${p.text}${pts(p)}</div>${ans}</div></div>`;
  });
  h += `<div class="key-page"><h2>Answer key: ${paper.name} practice paper</h2>`;
  probs.forEach((p, i) => {
    const letter = p.choices ? `${LETTERS[p.choices.indexOf(p.answer)]}) ` : "";
    h += `<div class="key-item"><b>${i + 1}. ${letter}${p.answer}</b>: ${p.solution}</div>`;
  });
  $("printArea").innerHTML = h + `</div>`;
  setTimeout(() => window.print(), 100);
}

// ---------------------------------------------------------------- answer input
function renderAnswer(p, onChange) {
  const area = $("answerArea"); area.innerHTML = "";
  if (p.choices) {
    const wrap = el("div", "choices"), lettered = p.choices.length <= 5;
    p.choices.forEach((c, i) => {
      const b = el("button", "choice" + (value === c ? " picked" : ""), lettered ? `${LETTERS[i]})&nbsp; ${c}` : c);
      b.onclick = () => { value = c; onChange(); renderAnswer(p, onChange); };
      wrap.append(b);
    });
    area.append(wrap);
  } else {
    area.append(el("div", "display", value || "&nbsp;"));
    area.append(keypad(k => {
      if (k === "⌫") value = value.slice(0, -1);
      else if (k === "Clear") value = "";
      else if (value.length < 6) value = value === "0" ? k : value + k;
      onChange(); renderAnswer(p, onChange);
    }, "Clear"));
  }
}
function keypad(onKey, extra) {
  const pad = el("div", "keypad");
  ["1", "2", "3", "4", "5", "6", "7", "8", "9", extra, "0", "⌫"].forEach(k => {
    const b = el("button", "key", k);
    if (k.length > 1) b.style.fontSize = "22px";
    b.onclick = () => onKey(k);
    pad.append(b);
  });
  return pad;
}
const onContestChange = () => { contest.answers[contest.idx] = value; renderDots(); };

document.addEventListener("keydown", e => {
  if (e.target && /TEXTAREA|INPUT|SELECT/.test(e.target.tagName)) return;
  if (mode === "drill") {
    if (/^[0-9]$/.test(e.key)) drillKey(e.key); else if (e.key === "Backspace") drillKey("⌫");
    return;
  }
  if (mode !== "practice" && mode !== "contest") return;
  const p = mode === "practice" ? current : contest.problems[contest.idx];
  if (p.choices) return;
  if (e.key === "Enter" && mode === "practice") return checkPractice();
  if (/^[0-9]$/.test(e.key) && value.length < 6) value += e.key;
  else if (e.key === "Backspace") value = value.slice(0, -1);
  else return;
  const cb = mode === "contest" ? onContestChange : () => {};
  cb(); renderAnswer(p, cb);
});

const isRight = (p, v) => String(v) === String(p.answer);
function setTags(p, label) {
  $("tag").textContent = label;
  $("lvlTag").textContent = LEVEL_NAMES[p.level];
  $("lvlTag").className = "tag l" + p.level;
}
const qHTML = p => (p.svg || "") + p.text;
function questionSpeech(p) {
  let t = sayable(p.text);
  if (p.choices) t += ". The choices are: " + p.choices.map((c, i) => (p.choices.length <= 5 ? `${LETTERS[i]}, ` : "") + c).join(". ");
  return t;
}

// Tools row above the answer: read aloud + scratch pad
function renderTools(p) {
  const t = $("tools"); t.innerHTML = "";
  if (canSpeak) { const r = el("button", "btn", "🔊 Read aloud"); r.onclick = () => speak(questionSpeech(p)); t.append(r); }
  const s = el("button", "btn" + (pad.open ? " on" : ""), "✏️ Scratch pad");
  s.onclick = () => { togglePad(); s.classList.toggle("on", pad.open); };
  t.append(s);
}

// ---------------------------------------------------------------- SCRATCH PAD
const pad = { open: false, color: "#1f2544", eraser: false, ink: false, canvas: null, ctx: null, w: 0, h: 340, drawing: false, last: null };
function buildPad() {
  const wrap = $("padWrap");
  wrap.innerHTML = "";
  const bar = el("div", "padbar");
  [["#1f2544", "Black"], ["#1e88e5", "Blue"], ["#e53935", "Red"], ["#2e7d32", "Green"]].forEach(([c, name]) => {
    const b = el("button", "pen" + (c === pad.color && !pad.eraser ? " on" : ""));
    b.style.background = c; b.title = name; b.setAttribute("aria-label", name + " pen");
    b.onclick = () => { pad.color = c; pad.eraser = false; bar.querySelectorAll(".pen").forEach(x => x.classList.remove("on")); b.classList.add("on"); er.classList.remove("on"); };
    bar.append(b);
  });
  const er = el("button", "btn small", "🧽 Eraser");
  er.onclick = () => { pad.eraser = !pad.eraser; er.classList.toggle("on", pad.eraser); };
  const clr = el("button", "btn small", "🗑️ Clear");
  clr.onclick = clearPad;
  bar.append(er, clr);
  const c = el("canvas"); c.id = "padCanvas";
  wrap.append(bar, c);
  pad.canvas = c;
  const pos = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  c.addEventListener("pointerdown", e => { e.preventDefault(); pad.drawing = true; pad.last = pos(e); c.setPointerCapture(e.pointerId); dot(pad.last, e); });
  c.addEventListener("pointermove", e => {
    if (!pad.drawing) return;
    e.preventDefault();
    const p = pos(e), ctx = pad.ctx;
    ctx.globalCompositeOperation = pad.eraser ? "destination-out" : "source-over";
    ctx.strokeStyle = pad.color;
    ctx.lineWidth = pad.eraser ? 24 : 2 + (e.pressure && e.pointerType === "pen" ? e.pressure * 4 : 1.5);
    ctx.beginPath(); ctx.moveTo(pad.last[0], pad.last[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
    pad.last = p; pad.ink = true;
  });
  const end = () => { pad.drawing = false; };
  c.addEventListener("pointerup", end); c.addEventListener("pointercancel", end);
  sizePad();
}
function dot(p) {
  if (pad.eraser) return;
  const ctx = pad.ctx;
  ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = pad.color;
  ctx.beginPath(); ctx.arc(p[0], p[1], 1.8, 0, Math.PI * 2); ctx.fill(); pad.ink = true;
}
function sizePad() {
  const c = pad.canvas, dpr = window.devicePixelRatio || 1;
  pad.w = c.clientWidth || c.parentElement.clientWidth || 600;
  c.width = pad.w * dpr; c.height = pad.h * dpr;
  pad.ctx = c.getContext("2d");
  pad.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  pad.ctx.lineCap = "round"; pad.ctx.lineJoin = "round";
}
function togglePad() {
  pad.open = !pad.open;
  $("padWrap").classList.toggle("hidden", !pad.open);
  if (pad.open && !pad.canvas) buildPad();
  else if (pad.open && pad.canvas.clientWidth && Math.abs(pad.canvas.clientWidth - pad.w) > 2) { const img = padImage(); sizePad(); padRestore(img); }
}
function clearPad() { if (!pad.ctx) return; pad.ctx.clearRect(0, 0, pad.w, pad.h); pad.ink = false; }
const padImage = () => (pad.canvas && pad.ink ? pad.canvas.toDataURL() : null);
function padRestore(url) {
  clearPad();
  if (!url || !pad.ctx) return;
  const img = new Image();
  img.onload = () => { pad.ctx.globalCompositeOperation = "source-over"; pad.ctx.drawImage(img, 0, 0, pad.w, pad.h); pad.ink = true; };
  img.src = url;
}
function padSnapshot() {
  if (!pad.canvas || !pad.ink) return null;
  const w = Math.min(600, pad.w), h = Math.round((w / pad.w) * pad.h), t = document.createElement("canvas");
  t.width = w; t.height = h;
  const x = t.getContext("2d");
  x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); x.drawImage(pad.canvas, 0, 0, w, h);
  return t.toDataURL("image/jpeg", 0.6);
}
window.addEventListener("resize", () => { if (pad.open && pad.canvas && Math.abs(pad.canvas.clientWidth - pad.w) > 2) { const img = padImage(); sizePad(); padRestore(img); } });

// ---------------------------------------------------------------- WALKTHROUGH ("Watch it solved")
let walkState = null;
function stopWalk() {
  if (!walkState) return;
  clearTimeout(walkState.timer); clearInterval(walkState.frameTimer);
  walkState = null;
  stopSpeaking();
}
const walkSteps = p => p.walk || p.solution.split("<br>").map((html, i) => ({ html, ov: p.anim ? p.anim[i] : undefined }));
const markNums = html => html.replace(/(<[^>]+>)|(\d+)/g, (m, tag, num) => tag || `<span class="num">${num}</span>`);

function playWalk(p, container) {
  stopWalk();
  const steps = walkSteps(p), pic = p.walkSvg || p.svg || "";
  container.innerHTML = "";
  const w = el("div", "walk", `<div class="walkhead">▶ Watch it solved</div>${pic ? `<div class="walkpic">${pic}</div>` : ""}<div class="walksteps"></div><div class="walkctl"></div>`);
  container.append(w);
  const svg = w.querySelector(".walkpic svg");
  let ovG = null;
  if (svg) { ovG = document.createElementNS("http://www.w3.org/2000/svg", "g"); svg.append(ovG); }
  const stepsBox = w.querySelector(".walksteps"), ctl = w.querySelector(".walkctl");
  const st = (walkState = { i: -1, paused: false, timer: null, frameTimer: null, lastOv: "", framesEnd: 0 });
  const pauseBtn = el("button", "btn small", "⏸ Pause"), replayBtn = el("button", "btn small", "↺ Replay"), voiceBtn = el("button", "btn small");
  const voiceLabel = () => { voiceBtn.textContent = voiceOn() ? "🔊 Voice on" : "🔇 Voice off"; };
  voiceLabel();
  if (!canSpeak) voiceBtn.style.display = "none";
  ctl.append(pauseBtn, replayBtn, voiceBtn);
  replayBtn.onclick = () => playWalk(p, container);
  voiceBtn.onclick = () => { const d = load(); d.settings.voice = !d.settings.voice; save(d); voiceLabel(); if (!d.settings.voice) stopSpeaking(); };
  pauseBtn.onclick = () => {
    if (walkState !== st) return;
    st.paused = !st.paused;
    pauseBtn.textContent = st.paused ? "▶ Play" : "⏸ Pause";
    if (st.paused) { clearTimeout(st.timer); stopSpeaking(); } else showStep(st.i + 1);
  };

  function setOv(ov) {
    if (!ovG) return;
    clearInterval(st.frameTimer);
    if (ov === undefined) ov = st.lastOv;
    st.lastOv = ov;
    if (Array.isArray(ov)) {
      const ms = Math.max(250, Math.min(700, 5000 / ov.length));
      let f = 0;
      ovG.innerHTML = ov[0] || "";
      st.framesEnd = Date.now() + ms * ov.length;
      st.frameTimer = setInterval(() => { f++; if (f >= ov.length || walkState !== st) { clearInterval(st.frameTimer); return; } ovG.innerHTML = ov[f]; }, ms);
    } else { ovG.innerHTML = ov || ""; st.framesEnd = 0; }
  }
  function showStep(i) {
    if (walkState !== st || st.paused) return;
    st.i = i;
    stepsBox.querySelectorAll(".wstep").forEach(e => e.classList.remove("cur"));
    if (i >= steps.length) {
      pauseBtn.style.display = "none";
      stepsBox.append(el("div", "wdone", "✅ That's it!"));
      return;
    }
    const s = el("div", "wstep cur", markNums(steps[i].html));
    stepsBox.append(s);
    s.scrollIntoView({ block: "nearest", behavior: "smooth" });
    setOv(steps[i].ov);
    const next = () => {
      if (walkState !== st || st.paused) return;
      st.timer = setTimeout(() => showStep(i + 1), Math.max(700, st.framesEnd - Date.now() + 400));
    };
    const words = sayable(steps[i].html);
    if (voiceOn() && canSpeak) speak(words, next);
    else st.timer = setTimeout(next, Math.max(2500, words.split(" ").length * 380));
  }
  w.scrollIntoView({ block: "start", behavior: "smooth" });
  showStep(0);
}

// ---------------------------------------------------------------- PRACTICE
function startPractice(kind, extra) {
  mode = "practice";
  practice = { kind, ...(extra || {}) };
  if (kind === "strategy") {
    practice.gens = GENERATORS.filter(g => STRATEGY_FOR[g.name] === practice.strategy);
    const st = STRATEGIES.find(s => s.id === practice.strategy);
    $("modeLabel").textContent = `${st.icon} ${st.title}`;
  } else if (kind === "similar") $("modeLabel").textContent = `🔁 More like this`;
  else $("modeLabel").textContent = kind === "review" ? "🔁 My mistakes" : "Practice";
  $("timer").textContent = ""; $("dots").innerHTML = ""; $("pace").innerHTML = "";
  show("play");
  nextPractice();
}
function startSimilar(type, L) { startPractice("similar", { gen: genByName(type), L }); }
function startReview() {
  if (!Object.keys(load().mistakes).length) { toast("No mistakes to review. Great job! 🎉"); return; }
  startPractice("review");
}

function nextPractice() {
  stopWalk(); stopSpeaking();
  if (practice.kind === "review") {
    const m = load().mistakes, types = Object.keys(m).filter(genByName);
    if (!types.length) { toast("All mistakes fixed! 🎉"); showHome(); return; }
    const ty = pick(types);
    current = makeProblem([genByName(ty)], m[ty].L);
    $("modeLabel").textContent = `🔁 My mistakes (${types.length} left)`;
  } else if (practice.kind === "similar") current = makeProblem([practice.gen], practice.L);
  else {
    const gens = practice.kind === "strategy" ? practice.gens : activeGens();
    current = practiceLevel ? makeProblem(gens, practiceLevel) : smartProblem(gens);
  }
  value = ""; firstTry = true; lastOk = false; shownAt = Date.now();
  setTags(current, current.topic);
  $("qtext").innerHTML = qHTML(current);
  $("feedback").textContent = ""; $("feedback").className = "feedback";
  ["extra", "walkBox", "explainBox"].forEach(id => { $(id).innerHTML = ""; });
  renderTools(current);
  clearPad();
  renderAnswer(current, () => {});
  practiceButtons(false);
  window.scrollTo(0, 0);
}

function practiceButtons(solved) {
  const a = $("actions"); a.innerHTML = "";
  const watch = el("button", "btn", "▶ Watch it solved");
  watch.onclick = () => { if (firstTry) firstResult(false); if (!solved) practiceButtons(true); playWalk(current, $("walkBox")); };
  if (!solved) {
    const check = el("button", "btn primary", "Check ✓"); check.onclick = checkPractice;
    const hint = el("button", "btn", "💡 Hint"); hint.onclick = () => showBox("hint");
    const sol = el("button", "btn", "📖 Show solution"); sol.onclick = () => { if (firstTry) firstResult(false); reveal(); };
    a.append(check, hint, sol, watch);
  } else {
    const next = el("button", "btn green", "Next problem →"); next.onclick = nextPractice;
    const sim = el("button", "btn", "🔁 Try a similar one"); sim.onclick = () => (practice.kind === "similar" ? nextPractice() : startSimilar(current.type, current.level));
    a.append(next, sim, watch);
    if (lastOk) { const ex = el("button", "btn", "✍️ Explain how you solved it"); ex.onclick = openExplain; a.append(ex); }
  }
}

function showBox(kind) {
  if ($("extra").querySelector("." + kind)) return;
  const box = el("div", "box " + kind, kind === "hint" ? "💡 " + current.hint : "📖 " + current.solution);
  const st = STRATEGIES.find(s => s.id === STRATEGY_FOR[current.type]);
  if (kind === "hint" && st) {
    const link = el("button", "stratlink", `${st.icon} Strategy: ${st.title} →`);
    link.onclick = () => showLessons(st.id, "play");
    box.append(el("br"), link);
  }
  $("extra").append(box);
}
function reveal() { showBox("sol"); practiceButtons(true); }

function firstResult(ok) {
  firstTry = false;
  record(current, ok, (Date.now() - shownAt) / 1000);
  if (practice.kind !== "review" && practice.kind !== "similar" && !practiceLevel) adaptUpdate(current.topic, ok);
  checkBadges();
}

function checkPractice() {
  if (value === "") return;
  const ok = isRight(current, value);
  if (firstTry) firstResult(ok);
  const fb = $("feedback");
  if (ok) { lastOk = true; fb.textContent = pick(["Correct! 🎉", "Nice work! 🌟", "You got it! 🚀", "Brilliant! 🧠"]); fb.className = "feedback ok"; reveal(); }
  else { fb.textContent = "Not quite. Try again, use a hint, or watch it solved. 💪"; fb.className = "feedback no"; }
}

// ---------------------------------------------------------------- EXPLAIN YOUR THINKING
function openExplain() {
  const b = $("explainBox");
  b.innerHTML = "";
  const box = el("div", "box", `<b>✍️ How did you solve it?</b> Tell it like you're teaching a friend.`);
  const ta = el("textarea", "explain"); ta.placeholder = "First I... then I...";
  const lbl = el("label", null, ` Include my scratch pad drawing`);
  const cb = el("input"); cb.type = "checkbox"; cb.checked = pad.ink; cb.disabled = !pad.ink; lbl.prepend(cb);
  if (!pad.ink) lbl.style.color = "#9aa1b9";
  const saveB = el("button", "btn small primary", "Save");
  saveB.onclick = () => {
    const note = ta.value.trim(), img = cb.checked ? padSnapshot() : null;
    if (!note && !img) { toast("Write or draw something first ✏️"); return; }
    const d = load();
    d.explains.push({ t: Date.now(), day: dayKey(), type: current.type, level: current.level, q: current.text, svg: current.svg || "", answer: String(current.answer), note, img });
    save(d);
    b.innerHTML = "";
    toast("✍️ Saved! A parent can read it in Parent view.");
    checkBadges();
  };
  box.append(el("br"), ta, el("br"), lbl, el("br"), saveB);
  b.append(box);
  ta.focus();
}

// ---------------------------------------------------------------- PAPERS / CONTESTS
function startQuickQuiz() {
  const gens = activeGens();
  const problems = Array.from({ length: 5 }, () => (practiceLevel ? makeProblem(gens, practiceLevel) : smartProblem(gens))).sort((a, b) => a.level - b.level);
  startContest({ id: "quick", icon: "⏱️", name: "Quick quiz", count: 5, minutes: 15 }, problems);
}

function startContest(paper, given) {
  mode = "contest";
  const problems = given || makePaper(paper.levels, paper.multipleChoice), n = problems.length;
  contest = { paper, problems, answers: Array(n).fill(""), time: Array(n).fill(0), scratch: Array(n).fill(null), nudged: new Set(), half: false,
    idx: 0, enterAt: Date.now(), startAt: Date.now(), endAt: Date.now() + paper.minutes * 60000 };
  $("modeLabel").textContent = paper.name;
  ["feedback", "extra", "walkBox", "explainBox", "pace"].forEach(id => { $(id).innerHTML = ""; });
  show("play");
  showContestProblem();
  updateTimer();
  clearInterval(tick);
  tick = setInterval(updateTimer, 500);
}

function updateTimer() {
  const total = contest.paper.minutes * 60000, left = Math.max(0, contest.endAt - Date.now());
  $("timer").textContent = `⏱ ${fmtSec(Math.ceil(left / 1000))}`;
  $("timer").classList.toggle("low", left < 60000);
  // Pacing coach
  const n = contest.problems.length, allow = (contest.paper.minutes * 60) / n, i = contest.idx;
  const onThis = contest.time[i] + (Date.now() - contest.enterAt) / 1000;
  if (n > 1 && onThis > allow * 1.5 && !contest.nudged.has(i)) {
    contest.nudged.add(i);
    $("pace").innerHTML = `<div class="pace">⏰ You've spent ${Math.floor(onThis / 60)} minutes on this problem. The pace for this paper is about ${Math.round(allow / 6) / 10} minutes per problem. It's OK to skip it and come back at the end!</div>`;
  }
  if (!contest.half && left <= total / 2 && n > 1) {
    contest.half = true;
    toast(`⏳ Halfway! You've answered ${contest.answers.filter(a => a).length} of ${n}.`);
  }
  if (left === 0) finishContest(true);
}

const pointsFor = p => (contest.paper.points ? contest.paper.points[p.level] : 1);
function leaveProblem() {
  contest.time[contest.idx] += (Date.now() - contest.enterAt) / 1000;
  contest.scratch[contest.idx] = padImage();
}
function goTo(i) { leaveProblem(); contest.idx = i; showContestProblem(); }

function showContestProblem() {
  const p = contest.problems[contest.idx];
  contest.enterAt = Date.now();
  value = contest.answers[contest.idx];
  stopSpeaking();
  $("pace").innerHTML = "";
  setTags(p, `Problem ${contest.idx + 1} of ${contest.problems.length}${contest.paper.points ? ` · ${pointsFor(p)} points` : ""}`);
  $("qtext").innerHTML = qHTML(p);
  renderTools(p);
  padRestore(contest.scratch[contest.idx]);
  renderAnswer(p, onContestChange);
  const a = $("actions"); a.innerHTML = "";
  const prev = el("button", "btn", "◀ Back"); prev.disabled = contest.idx === 0; prev.onclick = () => goTo(contest.idx - 1);
  const last = contest.idx === contest.problems.length - 1;
  const next = el("button", "btn primary", last ? "Finish ✓" : "Next ▶");
  next.onclick = () => (last ? confirmFinish() : goTo(contest.idx + 1));
  a.append(prev, next);
  if (!last) { const fin = el("button", "btn", "Finish"); fin.onclick = confirmFinish; a.append(fin); }
  renderDots();
  window.scrollTo(0, 0);
}

function renderDots() {
  const d = $("dots"); d.innerHTML = "";
  contest.problems.forEach((_, i) => {
    const b = el("button", "dot" + (contest.answers[i] ? " done" : "") + (i === contest.idx ? " cur" : ""), i + 1);
    b.onclick = () => goTo(i);
    d.append(b);
  });
}

function confirmFinish() {
  const blankN = contest.answers.filter(a => !a).length;
  if (blankN && !confirm(`You have ${blankN} unanswered problem(s). Finish anyway?`)) return;
  finishContest(false);
}

function finishContest(timeUp) {
  clearInterval(tick);
  leaveProblem();
  mode = null;
  clearPad();
  const { paper, problems, answers, time } = contest, used = Math.min((Date.now() - contest.startAt) / 1000, paper.minutes * 60);
  let score = 0, points = 0, maxPoints = 0;
  const list = $("reviewList"); list.innerHTML = "";
  problems.forEach((p, i) => {
    const ok = isRight(p, answers[i]), pts = pointsFor(p);
    maxPoints += pts;
    if (ok) { score++; points += pts; }
    record(p, ok, time[i]);
    const letter = p.choices && p.choices.length <= 5 ? c => `${LETTERS[p.choices.indexOf(c)]}) ` : () => "";
    const r = el("div", "review");
    r.innerHTML = `<span class="tag">${i + 1} · ${p.topic}</span><span class="tag l${p.level}">${LEVEL_NAMES[p.level]}</span><span class="muted" style="font-size:14px">⏱ ${fmtSec(time[i])}</span>
      <div style="font-size:19px;margin-top:8px">${qHTML(p)}</div>
      <div class="res" style="color:${ok ? "#2e7d32" : "#c62828"}">${ok ? "✅" : "❌"} Your answer: ${answers[i] ? letter(answers[i]) + answers[i] : "(blank)"}${ok ? "" : ` · Correct: ${letter(p.answer)}${p.answer}`}</div>
      <details${ok ? "" : " open"}><summary>Solution</summary><div class="box sol">${p.solution}</div></details>`;
    const btns = el("div", "actions"); btns.style.justifyContent = "flex-start";
    const wbox = el("div");
    const w = el("button", "btn small", "▶ Watch it solved"); w.onclick = () => playWalk(p, wbox);
    btns.append(w);
    if (!ok) { const s = el("button", "btn small", "🔁 Try a similar one"); s.onclick = () => startSimilar(p.type, p.level); btns.append(s); }
    r.append(btns, wbox);
    list.append(r);
  });
  const allow = (paper.minutes * 60) / problems.length, slow = time.indexOf(Math.max(...time));
  $("resultsTitle").textContent = `🎉 ${paper.name} results`;
  $("score").textContent = `${score} / ${problems.length}`;
  $("scoreNote").textContent = (paper.points ? `${points} out of ${maxPoints} points. ` : "") + `Time used: ${fmtSec(used)}. ` + (timeUp ? "Time's up! " : "") +
    `Pace: about ${fmtSec(allow)} per problem allowed; longest was #${slow + 1} (${fmtSec(time[slow])}). ` +
    (score === problems.length ? "Perfect score! 🏆" : score >= problems.length * 0.7 ? "Great job! 🌟" : "Missed problems were added to My mistakes. 💪");
  const d = load();
  d.contests.push({ t: Date.now(), date: new Date().toLocaleDateString(), day: dayKey(), id: paper.id, name: paper.name, score, total: problems.length, secUsed: Math.round(used), minutes: paper.minutes, ...(paper.points ? { points, maxPoints } : {}) });
  save(d);
  checkBadges();
  show("results");
}

function quit() {
  if (mode === "contest" && !confirm("Leave this paper? Your answers will be lost.")) return;
  showHome();
}

// ---------------------------------------------------------------- LESSONS
function showLessons(openId, from) {
  lessonsReturn = from || "home";
  $("lessonsBack").onclick = () => (lessonsReturn === "play" ? show("play") : showHome());
  const box = $("lessonList"); box.innerHTML = "";
  STRATEGIES.forEach(st => {
    const n = GENERATORS.filter(g => STRATEGY_FOR[g.name] === st.id).length;
    const det = el("details", "lesson", `<summary>${st.icon} ${st.title}</summary>
      <p><b>Use it when:</b> ${st.when}</p>
      <ol>${st.steps.map(s => `<li>${s}</li>`).join("")}</ol>
      <div class="ex"><b>Example:</b> ${st.example.q}<details><summary>Show the solution</summary><p>${st.example.a}</p></details></div>`);
    if (canSpeak) {
      const say = el("button", "btn small", "🔊 Read it to me");
      say.onclick = () => speak(sayable(`${st.title}. Use it when: ${st.when}. ${st.steps.join(". ")}. Example: ${st.example.q}. Solution: ${st.example.a}`));
      det.append(say, document.createTextNode(" "));
    }
    if (n) {
      const b = el("button", "btn small primary", `Practice this strategy (${n} problem types) →`);
      b.onclick = () => startPractice("strategy", { strategy: st.id });
      det.append(b, el("p"));
    }
    det.addEventListener("toggle", () => {
      if (!det.open) { stopSpeaking(); return; }
      const d = load();
      if (!d.lessons.includes(st.id)) { d.lessons.push(st.id); save(d); checkBadges(); }
    });
    if (st.id === openId) det.open = true;
    box.append(det);
  });
  show("lessons");
  if (openId) setTimeout(() => box.querySelector("details[open]")?.scrollIntoView({ behavior: "smooth" }), 50);
}

// ---------------------------------------------------------------- SPEED DRILL
let drill = null;
function drillQuestion() {
  const t = R(1, 4);
  if (t === 1) { const a = R(10, 89), b = R(10, 99 - a + 10); return [`${a} + ${b}`, a + b]; }
  if (t === 2) { const a = R(20, 99), b = R(5, a - 5); return [`${a} − ${b}`, a - b]; }
  if (t === 3) { const a = R(2, 12), b = R(2, 12); return [`${a} × ${b}`, a * b]; }
  const b = R(2, 12), q = R(2, 12); return [`${b * q} ÷ ${b}`, q];
}
function startDrill() {
  const best = Math.max(0, ...load().drills.map(x => x.score));
  drill = { score: 0, wrong: 0, end: Date.now() + 120000, q: null, a: 0 };
  value = "";
  $("drillBest").textContent = best ? `Best: ${best}` : "";
  $("drillScore").textContent = "0";
  $("drillPlay").classList.remove("hidden"); $("drillDone").classList.add("hidden");
  $("drillPad").innerHTML = ""; $("drillPad").append(el("div", "display", "&nbsp;"), keypad(drillKey, "Clear"));
  show("drill");
  mode = "drill";
  nextDrill();
  clearInterval(tick);
  tick = setInterval(() => {
    const left = Math.max(0, drill.end - Date.now());
    $("drillTimer").textContent = `⏱ ${fmtSec(Math.ceil(left / 1000))}`;
    $("drillTimer").classList.toggle("low", left < 15000);
    if (left === 0) endDrill(false);
  }, 250);
}
function nextDrill() { [drill.q, drill.a] = drillQuestion(); value = ""; $("drillQ").textContent = `${drill.q} = ?`; drillShow(); }
function drillShow(flash) {
  const d = $("drillPad").querySelector(".display");
  d.innerHTML = value || "&nbsp;";
  if (flash) { d.classList.remove("flash-ok", "flash-no"); void d.offsetWidth; d.classList.add(flash); }
}
function drillKey(k) {
  if (mode !== "drill") return;
  if (k === "⌫") value = value.slice(0, -1);
  else if (k === "Clear") value = "";
  else value += k;
  const target = String(drill.a);
  if (value.length >= target.length) {
    if (value === target) { drill.score++; $("drillScore").textContent = drill.score; nextDrill(); drillShow("flash-ok"); return; }
    drill.wrong++; value = ""; drillShow("flash-no"); return;
  }
  drillShow();
}
function skipDrill() { if (mode === "drill") nextDrill(); }
function endDrill(quitting) {
  clearInterval(tick);
  if (mode !== "drill") return showHome();
  mode = null;
  if (quitting) return showHome();
  const d = load(), best = Math.max(0, ...d.drills.map(x => x.score));
  d.drills.push({ t: Date.now(), day: dayKey(), score: drill.score, wrong: drill.wrong });
  if (!d.days.includes(dayKey())) d.days.push(dayKey());
  save(d);
  checkBadges();
  $("drillPlay").classList.add("hidden");
  const done = $("drillDone"); done.classList.remove("hidden");
  done.innerHTML = `<div class="score">⚡ ${drill.score}</div><p class="muted" style="text-align:center">correct in 2 minutes${drill.score > best ? " · 🎉 New best!" : ` · Best: ${best}`}</p>
    <div class="actions"><button class="btn primary" onclick="startDrill()">Go again</button><button class="btn" onclick="showHome()">Home</button></div>`;
}

// ---------------------------------------------------------------- PARENT VIEW
function reportSections(d) {
  const s = statsOf(d), log = d.log, acc = log.length ? Math.round((100 * s.right) / log.length) : 0;
  const totalMin = Math.round(log.reduce((a, x) => a + x.s, 0) / 60);
  const tiles = `<div class="tiles">
    <div class="tile"><b>${log.length}</b><span>problems answered</span></div>
    <div class="tile"><b>${log.length ? acc + "%" : "–"}</b><span>correct on first try</span></div>
    <div class="tile"><b>${d.days.length}</b><span>days practiced</span></div>
    <div class="tile"><b>${s.streak}</b><span>day streak now</span></div>
    <div class="tile"><b>${totalMin}</b><span>minutes on problems</span></div>
    <div class="tile"><b>${Object.keys(d.mistakes).length}</b><span>types to review (${d.cleared} fixed)</span></div>
  </div>`;
  const paperRows = PAPERS.map(p => {
    const runs = d.contests.filter(c => c.id === p.id || (!c.id && c.name === p.name));
    if (!runs.length) return `<tr><td>${p.icon} ${p.name}</td><td class="num">0</td><td class="num">–</td><td class="num">–</td><td class="num">–</td></tr>`;
    const pct = c => Math.round(100 * (c.points != null ? c.points / c.maxPoints : c.score / c.total));
    const best = Math.max(...runs.map(pct)), last = runs.slice(-3).map(c => pct(c) + "%").join(", ");
    const timed = runs.filter(c => c.secUsed), pace = timed.length ? timed.reduce((a, c) => a + c.secUsed / c.total, 0) / timed.length / 60 : null;
    return `<tr><td>${p.icon} ${p.name}</td><td class="num">${runs.length}</td><td class="num">${best}%</td><td class="num">${last}</td><td class="num">${pace ? pace.toFixed(1) + " / " + (p.minutes / p.count).toFixed(1) : "–"}</td></tr>`;
  }).join("");
  const papers = `<table class="data"><tr><th>Paper</th><th class="num">Taken</th><th class="num">Best</th><th class="num">Last 3</th><th class="num">Min per problem (used / allowed)</th></tr>${paperRows}</table>`;
  const byType = {};
  log.forEach(x => { const t = byType[x.ty] || (byType[x.ty] = { ty: x.ty, tp: x.tp, n: 0, r: 0, s: 0 }); t.n++; t.r += x.ok; t.s += x.s; });
  const types = Object.values(byType).filter(t => t.n >= 2).sort((a, b) => a.r / a.n - b.r / b.n || b.n - a.n);
  const weak = types.length
    ? `<table class="data"><tr><th>Problem type</th><th>Topic</th><th class="num">Tries</th><th class="num">Correct</th><th class="num">Avg time</th></tr>` +
      types.slice(0, 10).map(t => `<tr><td>${t.ty}</td><td>${t.tp}</td><td class="num">${t.n}</td><td class="num">${Math.round((100 * t.r) / t.n)}%</td><td class="num">${fmtSec(t.s / t.n)}</td></tr>`).join("") + `</table>`
    : `<p class="muted">Needs a few more problems (at least 2 per type) before this list appears.</p>`;
  const levels = `<table class="data"><tr><th>Topic</th><th>Smart level</th><th class="num">Correct</th></tr>` +
    TOPICS.map(t => { const r = d.topics[t]; return `<tr><td>${t}</td><td>${LEVEL_NAMES[(d.adapt[t] || { L: 1 }).L]}</td><td class="num">${r && r.tries ? Math.round((100 * r.right) / r.tries) + "% of " + r.tries : "–"}</td></tr>`; }).join("") + `</table>`;
  const drills = d.drills.length ? `Best: <b>${s.bestDrill}</b> · Last ${Math.min(5, d.drills.length)}: ${d.drills.slice(-5).map(x => x.score).join(", ")}` : `<span class="muted">No drills yet.</span>`;
  const badges = Object.keys(d.badges).length ? BADGES.filter(b => d.badges[b.id]).map(b => `${b.i} ${b.n}`).join(" · ") : `<span class="muted">None yet.</span>`;
  return { tiles, chart: chart14(log), papers, weak, levels, drills, badges };
}

function showParent() {
  const d = load(), r = reportSections(d), st = d.settings, today = dayKey();
  let h = r.tiles + `<h3>Last 14 days</h3>` + r.chart + `<h3>Practice papers</h3>` + r.papers + `<h3>Problem types that need work</h3>` + r.weak +
    `<h3>Topics</h3>` + r.levels + `<h3>Speed drills</h3><p>${r.drills}</p>`;

  // settings: goal + contest dates
  h += `<h3>⚙️ Daily goal & contest dates</h3>
    <div class="form"><label>Daily goal: <input type="number" id="goalIn" min="1" max="100" value="${st.goal}" style="width:90px"> problems</label><button class="btn small" id="goalSave">Save</button></div>
    <div class="form"><select id="cType">${PAPERS.map(p => `<option value="${p.id}">${p.icon} ${p.name.replace("-style", "")}</option>`).join("")}<option value="other">🏆 Other contest</option></select>
      <input type="text" id="cName" placeholder="Name (for Other)" style="width:170px"><input type="date" id="cDate" min="${today}"><button class="btn small" id="cAdd">Add</button></div>
    <div id="cList">${st.contests.length ? st.contests.slice().sort((a, b) => a.date.localeCompare(b.date)).map((c, i) => {
      const p = PAPERS.find(x => x.id === c.id);
      return `<div class="cd" style="margin:6px 0"><span>${p ? p.icon + " " + p.name.replace("-style", "") : "🏆 " + (c.name || "Contest")} · ${new Date(c.date + "T12:00").toLocaleDateString()}${c.date < today ? " (past)" : ""}</span><button class="btn small danger" data-del="${c.date}|${c.id}|${c.name || ""}">Remove</button></div>`;
    }).join("") : `<p class="muted">No contest dates yet.</p>`}</div>`;

  // explanations
  const ex = d.explains.slice(-10).reverse();
  h += `<h3>✍️ Explanations from your child</h3>` + (ex.length ? ex.map(x => `<div class="exitem"><span class="muted">${new Date(x.day + "T12:00").toLocaleDateString()} · ${x.type} · ${LEVEL_NAMES[x.level]}</span>
      <details><summary>Problem (answer: ${x.answer})</summary>${x.svg || ""}<div>${x.q}</div></details>${x.note ? `<div style="font-size:18px;margin-top:6px">“${x.note.replace(/</g, "&lt;")}”</div>` : ""}${x.img ? `<img src="${x.img}" alt="Drawing">` : ""}</div>`).join("")
    : `<p class="muted">After a correct answer, your child can tap ✍️ Explain how you solved it. Their explanations will show up here.</p>`);

  // backup & report
  const last = st.lastBackup;
  h += syncSection();
  h += `<h3>💾 Backup, restore & report</h3>
    <p>Last backup: <b>${last ? new Date(last + "T12:00").toLocaleDateString() : "never"}</b>.${!last || daysBetween(last, today) > 14 ? ` <span class="warn" style="display:inline-block;padding:2px 10px">Back up soon!</span>` : ""}</p>
    <p class="fine" style="margin-top:0">A backup is a small file you can save to iCloud Drive or Files, and restore later (even on a new iPad). With GitHub sync on, you rarely need this.</p>
    <div class="actions" style="justify-content:flex-start"><button class="btn small primary" id="bkBtn">💾 Back up now</button><button class="btn small" id="rsBtn">📂 Restore from backup</button><button class="btn small" id="rpBtn">🖨️ Print progress report</button></div>
    <h3>Reset</h3><div class="actions" style="justify-content:flex-start"><button class="btn small danger" onclick="resetAll()">Reset all progress</button></div>
    <p class="fine">App version ${APP_VERSION}</p>`;
  $("parentBody").innerHTML = h;
  $("goalSave").onclick = () => { const v = Math.max(1, Math.min(100, parseInt($("goalIn").value, 10) || 10)); const dd = load(); dd.settings.goal = v; save(dd); toast(`🎯 Daily goal set to ${v}`); showParent(); };
  $("cAdd").onclick = () => {
    const date = $("cDate").value, id = $("cType").value, name = $("cName").value.trim();
    if (!date) { toast("Pick a date first 📅"); return; }
    const dd = load(); dd.settings.contests.push({ id, date, ...(id === "other" ? { name: name || "Contest" } : {}) }); save(dd); showParent();
  };
  $("cList").querySelectorAll("[data-del]").forEach(b => { b.onclick = () => {
    const [date, id, name] = b.dataset.del.split("|"), dd = load();
    const k = dd.settings.contests.findIndex(c => c.date === date && c.id === id && (c.name || "") === name);
    if (k >= 0) dd.settings.contests.splice(k, 1);
    save(dd); showParent();
  }; });
  $("bkBtn").onclick = backup;
  $("rsBtn").onclick = () => $("restoreFile").click();
  $("rpBtn").onclick = printReport;
  wireSync();
  show("parent");
}

function chart14(log) {
  const days = [];
  for (let i = 13; i >= 0; i--) { const t = new Date(); t.setDate(t.getDate() - i); days.push(t); }
  const data = days.map(t => { const k = dayKey(t), e = log.filter(x => x.d === k); return { t, ok: e.filter(x => x.ok).length, no: e.filter(x => !x.ok).length }; });
  const max = Math.max(5, ...data.map(x => x.ok + x.no)), W = 560, H = 190, L = 34, B = 160, T = 12, bw = (W - L - 10) / 14;
  const Y = v => B - (v / max) * (B - T), GOOD = "#2e7d32", MISS = "#b0b8cc";
  let s = "";
  [0, Math.round(max / 2), max].forEach(v => { s += `<line x1="${L}" x2="${W - 6}" y1="${Y(v)}" y2="${Y(v)}" stroke="#e3e7f1"/><text x="${L - 6}" y="${Y(v) + 4}" font-size="11" fill="#6b7394" text-anchor="end">${v}</text>`; });
  data.forEach((x, i) => {
    const x0 = L + 4 + i * bw, w = bw - 8, tip = `${x.t.toLocaleDateString(undefined, { month: "short", day: "numeric" })}: ${x.ok} correct, ${x.no} missed`;
    let y = B;
    if (x.ok) { const hgt = B - Y(x.ok); s += `<rect x="${x0}" y="${y - hgt}" width="${w}" height="${hgt}" rx="${x.no ? 0 : 4}" fill="${GOOD}"><title>${tip}</title></rect>`; y -= hgt + 2; }
    if (x.no) { const hgt = B - Y(x.no); s += `<rect x="${x0}" y="${y - hgt}" width="${w}" height="${Math.max(hgt, 1)}" rx="4" fill="${MISS}"><title>${tip}</title></rect>`; }
    if (!x.ok && !x.no) s += `<rect x="${x0}" y="${T}" width="${w}" height="${B - T}" fill="transparent"><title>${tip}</title></rect>`;
    if (i % 2 === 0 || i === 13) s += `<text x="${x0 + w / 2}" y="${B + 18}" font-size="11" fill="#6b7394" text-anchor="middle">${i === 13 ? "Today" : x.t.toLocaleDateString(undefined, { month: "numeric", day: "numeric" })}</text>`;
  });
  s += `<line x1="${L}" x2="${W - 6}" y1="${B}" y2="${B}" stroke="#9aa1b9"/>`;
  return `<div class="legend"><span><i style="background:${GOOD}"></i>Correct</span><span><i style="background:${MISS}"></i>Missed</span><span>(problems per day)</span></div>
    <svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Problems answered per day for the last 14 days">${s}</svg>`;
}

// ---------------------------------------------------------------- BACKUP / RESTORE / REPORT
async function backup() {
  const d = load();
  d.settings.lastBackup = dayKey();
  const json = JSON.stringify({ app: "math-contest-coach", version: 1, saved: new Date().toISOString(), data: d });
  const name = `contest-coach-backup-${dayKey()}.json`, blob = new Blob([json], { type: "application/json" });
  const done = () => { save(d); toast("💾 Backup ready! Keep it somewhere safe."); showParent(); };
  try {
    const file = new File([blob], name, { type: "application/json" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: "Math Contest Coach backup" }); done(); return; }
  } catch (e) { if (e && e.name === "AbortError") return; }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  done();
}

$("restoreFile").addEventListener("change", async e => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  try {
    const obj = JSON.parse(await f.text());
    if (obj.app !== "math-contest-coach" || !obj.data || !Array.isArray(obj.data.log)) throw new Error("not a backup");
    const when = obj.saved ? new Date(obj.saved).toLocaleDateString() : "an unknown date";
    if (!confirm(`Restore the backup from ${when}? It has ${obj.data.log.length} answered problems. This REPLACES the progress on this iPad.`)) return;
    const d = Object.assign(blank(), obj.data);
    d.epoch = newEpoch();   // replaces (not merges with) the progress on other devices too
    save(d);
    toast("📂 Progress restored!");
    showParent();
  } catch { alert("That file isn't a Math Contest Coach backup."); }
});

function printReport() {
  const d = load(), r = reportSections(d);
  $("printArea").innerHTML = `<div class="ph"><h2 style="margin:0">Math Contest Coach: progress report</h2><div>${new Date().toLocaleDateString()} · Daily goal: ${d.settings.goal} problems</div></div>
    ${r.tiles}<h3>Last 14 days</h3>${r.chart}<h3>Practice papers</h3>${r.papers}<h3>Problem types that need work</h3>${r.weak}
    <h3>Topics</h3>${r.levels}<h3>Speed drills</h3><p>${r.drills}</p><h3>Badges</h3><p>${r.badges}</p>`;
  setTimeout(() => window.print(), 100);
}

function resetAll() {
  if (!confirm(`Erase ALL progress, badges and history${syncConfigured() ? " on this iPad AND in GitHub sync (every synced device)" : " on this iPad"}? This cannot be undone. (Tip: back up first!)`)) return;
  if (!confirm("Are you sure? Everything will be deleted.")) return;
  const d = blank();
  d.epoch = newEpoch();     // tells other synced devices to reset too
  save(d);
  toast("Progress reset.");
  showHome();
}

// ---------------------------------------------------------------- start
const APP_VERSION = 6;
showHome();
if ("serviceWorker" in navigator && window.isSecureContext) {
  // When a new version takes over, reload once so it shows right away (not mid-paper or mid-drill)
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController || reloaded) return;
    reloaded = true;
    if (mode === "contest" || mode === "drill") toast("✨ An update is ready. It will appear next time you open the app.");
    else location.reload();
  });
  navigator.serviceWorker.register("sw.js").then(r => r.update()).catch(() => {});
}
