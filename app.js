// =====================================================================
//  Math Contest Coach: app logic (screens, saving progress, rewards)
// =====================================================================

const $ = id => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const LETTERS = "ABCDEFGHIJ";
const TOPICS = [...new Set(GENERATORS.map(g => g.topic))];
const genByName = name => GENERATORS.find(g => g.name === name);
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fmtSec = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

// ---------------------------------------------------------------- saved data
const KEY = "contestCoach";
const blank = () => ({ topics: {}, contests: [], log: [], mistakes: {}, cleared: 0, adapt: {}, drills: [], badges: {}, days: [], lessons: [] });
function load() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(KEY)); } catch {}
  return Object.assign(blank(), d || {});
}
function save(d) {
  if (d.log.length > 5000) d.log = d.log.slice(-5000);
  localStorage.setItem(KEY, JSON.stringify(d));
}

// Called once per problem (first try in practice, or at the end of a paper)
function record(p, ok, sec) {
  const d = load(), day = dayKey();
  const t = d.topics[p.topic] || (d.topics[p.topic] = { right: 0, tries: 0 });
  t.tries++; if (ok) t.right++;
  d.log.push({ d: day, ty: p.type, tp: p.topic, L: p.level, ok: ok ? 1 : 0, s: Math.round(sec || 0) });
  if (!d.days.includes(day)) d.days.push(day);
  const m = d.mistakes[p.type];
  if (!ok) d.mistakes[p.type] = { L: Math.max(p.level, m ? m.L : 1), need: 2 };
  else if (m && p.level >= m.L) { m.need--; if (m.need <= 0) { delete d.mistakes[p.type]; d.cleared++; } }
  save(d);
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

// ---------------------------------------------------------------- streaks & badges
function streakOf(d) {
  const days = new Set(d.days), cur = new Date();
  if (!days.has(dayKey(cur))) cur.setDate(cur.getDate() - 1);
  let n = 0;
  while (days.has(dayKey(cur))) { n++; cur.setDate(cur.getDate() - 1); }
  return n;
}
function statsOf(d) {
  const right = d.log.filter(x => x.ok).length;
  return {
    right, streak: streakOf(d), hardRight: d.log.filter(x => x.ok && x.L === 3).length,
    papers: d.contests.length, paperIds: new Set(d.contests.map(c => c.id)),
    perfect: d.contests.filter(c => c.score === c.total && c.total >= 5).length,
    cleared: d.cleared, bestDrill: Math.max(0, ...d.drills.map(x => x.score)),
    topicsDone: TOPICS.filter(t => d.topics[t] && d.topics[t].right > 0).length, lessons: d.lessons.length,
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
  { id: "hard10", i: "🧗", n: "Climber", t: "10 Hard correct", f: s => s.hardRight >= 10 },
  { id: "hard50", i: "🦅", n: "Eagle", t: "50 Hard correct", f: s => s.hardRight >= 50 },
  { id: "paper1", i: "📝", n: "Test taker", t: "Finish a paper", f: s => s.papers >= 1 },
  { id: "moems", i: "🥇", n: "MOEMS ready", t: "Finish a MOEMS paper", f: s => s.paperIds.has("moems") },
  { id: "cml", i: "🏅", n: "CML ready", t: "Finish a CML paper", f: s => s.paperIds.has("cml") },
  { id: "noetic", i: "🎯", n: "Noetic ready", t: "Finish a Noetic paper", f: s => s.paperIds.has("noetic") },
  { id: "kangaroo", i: "🦘", n: "Kangaroo ready", t: "Finish a Kangaroo paper", f: s => s.paperIds.has("kangaroo") },
  { id: "perfect", i: "💯", n: "Perfect!", t: "Perfect paper score", f: s => s.perfect >= 1 },
  { id: "fix10", i: "🔧", n: "Fixer", t: "Clear 10 mistakes", f: s => s.cleared >= 10 },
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
let practice = null;          // { kind: normal|review|strategy, gens, strategy }
let current = null, value = "", firstTry = true, shownAt = 0;
let activeTopics = new Set(TOPICS);
let practiceLevel = 0;        // 0 = smart, 1-3 fixed
let contest = null, tick = null, lessonsReturn = "home";

const SCREENS = ["home", "intro", "play", "results", "lessons", "drill", "parent"];
function show(id) {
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
  renderPapers(); renderChips(); renderStats(d); renderBadges(d);
  show("home");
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
    <li>You can skip around and come back to problems</li><li>Have scratch paper and a pencil ready ✏️</li></ul>`;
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

// ---------------------------------------------------------------- PRACTICE
function startPractice(kind, strategyId) {
  mode = "practice";
  practice = { kind, strategy: strategyId };
  if (kind === "strategy") {
    practice.gens = GENERATORS.filter(g => STRATEGY_FOR[g.name] === strategyId);
    const st = STRATEGIES.find(s => s.id === strategyId);
    $("modeLabel").textContent = `${st.icon} ${st.title}`;
  } else $("modeLabel").textContent = kind === "review" ? "🔁 My mistakes" : "Practice";
  $("timer").textContent = ""; $("dots").innerHTML = "";
  nextPractice();
  show("play");
}

function startReview() {
  if (!Object.keys(load().mistakes).length) { toast("No mistakes to review. Great job! 🎉"); return; }
  startPractice("review");
}

function nextPractice() {
  if (practice.kind === "review") {
    const m = load().mistakes, types = Object.keys(m).filter(genByName);
    if (!types.length) { toast("All mistakes fixed! 🎉"); showHome(); return; }
    const ty = pick(types);
    current = makeProblem([genByName(ty)], m[ty].L);
    $("modeLabel").textContent = `🔁 My mistakes (${types.length} left)`;
  } else {
    const gens = practice.kind === "strategy" ? practice.gens : activeGens();
    current = practiceLevel ? makeProblem(gens, practiceLevel) : smartProblem(gens);
  }
  value = ""; firstTry = true; shownAt = Date.now();
  setTags(current, current.topic);
  $("qtext").innerHTML = qHTML(current);
  $("feedback").textContent = ""; $("feedback").className = "feedback";
  $("extra").innerHTML = "";
  renderAnswer(current, () => {});
  practiceButtons(false);
  window.scrollTo(0, 0);
}

function practiceButtons(solved) {
  const a = $("actions"); a.innerHTML = "";
  if (!solved) {
    const check = el("button", "btn primary", "Check ✓"); check.onclick = checkPractice;
    const hint = el("button", "btn", "💡 Hint"); hint.onclick = () => showBox("hint");
    const sol = el("button", "btn", "📖 Show solution"); sol.onclick = () => { if (firstTry) firstResult(false); reveal(); };
    a.append(check, hint, sol);
  } else {
    const next = el("button", "btn green", "Next problem →"); next.onclick = nextPractice;
    a.append(next);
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
  if (practice.kind !== "review" && !practiceLevel) adaptUpdate(current.topic, ok);
  checkBadges();
}

function checkPractice() {
  if (value === "") return;
  const ok = isRight(current, value);
  if (firstTry) firstResult(ok);
  const fb = $("feedback");
  if (ok) { fb.textContent = pick(["Correct! 🎉", "Nice work! 🌟", "You got it! 🚀", "Brilliant! 🧠"]); fb.className = "feedback ok"; reveal(); }
  else { fb.textContent = "Not quite. Try again, or use a hint. 💪"; fb.className = "feedback no"; }
}

// ---------------------------------------------------------------- PAPERS / CONTESTS
function startQuickQuiz() {
  const gens = activeGens();
  const problems = Array.from({ length: 5 }, () => (practiceLevel ? makeProblem(gens, practiceLevel) : smartProblem(gens))).sort((a, b) => a.level - b.level);
  startContest({ id: "quick", icon: "⏱️", name: "Quick quiz", count: 5, minutes: 15 }, problems);
}

function startContest(paper, given) {
  mode = "contest";
  const problems = given || makePaper(paper.levels, paper.multipleChoice);
  contest = { paper, problems, answers: Array(problems.length).fill(""), time: Array(problems.length).fill(0), idx: 0, enterAt: Date.now(), startAt: Date.now(), endAt: Date.now() + paper.minutes * 60000 };
  $("modeLabel").textContent = paper.name;
  $("feedback").textContent = ""; $("extra").innerHTML = "";
  showContestProblem();
  updateTimer();
  clearInterval(tick);
  tick = setInterval(updateTimer, 500);
  show("play");
}

function updateTimer() {
  const left = Math.max(0, contest.endAt - Date.now());
  $("timer").textContent = `⏱ ${fmtSec(Math.ceil(left / 1000))}`;
  $("timer").classList.toggle("low", left < 60000);
  if (left === 0) finishContest(true);
}

const pointsFor = p => (contest.paper.points ? contest.paper.points[p.level] : 1);
function leaveProblem() { contest.time[contest.idx] += (Date.now() - contest.enterAt) / 1000; }
function goTo(i) { leaveProblem(); contest.idx = i; showContestProblem(); }

function showContestProblem() {
  const p = contest.problems[contest.idx];
  contest.enterAt = Date.now();
  value = contest.answers[contest.idx];
  setTags(p, `Problem ${contest.idx + 1} of ${contest.problems.length}${contest.paper.points ? ` · ${pointsFor(p)} points` : ""}`);
  $("qtext").innerHTML = qHTML(p);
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
    list.append(r);
  });
  $("resultsTitle").textContent = `🎉 ${paper.name} results`;
  $("score").textContent = `${score} / ${problems.length}`;
  $("scoreNote").textContent = (paper.points ? `${points} out of ${maxPoints} points. ` : "") + `Time used: ${fmtSec(used)}. ` + (timeUp ? "Time's up! " : "") +
    (score === problems.length ? "Perfect score! 🏆" : score >= problems.length * 0.7 ? "Great job! 🌟" : "Missed problems were added to My mistakes. 💪");
  const d = load();
  d.contests.push({ date: new Date().toLocaleDateString(), day: dayKey(), id: paper.id, name: paper.name, score, total: problems.length, secUsed: Math.round(used), minutes: paper.minutes, ...(paper.points ? { points, maxPoints } : {}) });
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
    if (n) {
      const b = el("button", "btn small primary", `Practice this strategy (${n} problem types) →`);
      b.onclick = () => startPractice("strategy", st.id);
      det.append(b, el("p"));
    }
    det.addEventListener("toggle", () => {
      if (!det.open) return;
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
  mode = "drill";
  const best = Math.max(0, ...load().drills.map(x => x.score));
  drill = { score: 0, wrong: 0, end: Date.now() + 120000, q: null, a: 0 };
  value = "";
  $("drillBest").textContent = best ? `Best: ${best}` : "";
  $("drillScore").textContent = "0";
  $("drillPlay").classList.remove("hidden"); $("drillDone").classList.add("hidden");
  $("drillPad").innerHTML = ""; $("drillPad").append(el("div", "display", "&nbsp;"), keypad(drillKey, "Clear"));
  nextDrill();
  clearInterval(tick);
  tick = setInterval(() => {
    const left = Math.max(0, drill.end - Date.now());
    $("drillTimer").textContent = `⏱ ${fmtSec(Math.ceil(left / 1000))}`;
    $("drillTimer").classList.toggle("low", left < 15000);
    if (left === 0) endDrill(false);
  }, 250);
  show("drill");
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
  d.drills.push({ day: dayKey(), score: drill.score, wrong: drill.wrong });
  if (!d.days.includes(dayKey())) d.days.push(dayKey());
  save(d);
  checkBadges();
  $("drillPlay").classList.add("hidden");
  const done = $("drillDone"); done.classList.remove("hidden");
  done.innerHTML = `<div class="score">⚡ ${drill.score}</div><p class="muted" style="text-align:center">correct in 2 minutes${drill.score > best ? " · 🎉 New best!" : ` · Best: ${best}`}</p>
    <div class="actions"><button class="btn primary" onclick="startDrill()">Go again</button><button class="btn" onclick="showHome()">Home</button></div>`;
}

// ---------------------------------------------------------------- PARENT VIEW
function showParent() {
  const d = load(), s = statsOf(d), log = d.log;
  const acc = log.length ? Math.round((100 * s.right) / log.length) : 0;
  const totalMin = Math.round(log.reduce((a, x) => a + x.s, 0) / 60);
  let h = `<div class="tiles">
    <div class="tile"><b>${log.length}</b><span>problems answered</span></div>
    <div class="tile"><b>${log.length ? acc + "%" : "–"}</b><span>correct on first try</span></div>
    <div class="tile"><b>${d.days.length}</b><span>days practiced</span></div>
    <div class="tile"><b>${s.streak}</b><span>day streak now</span></div>
    <div class="tile"><b>${totalMin}</b><span>minutes on problems</span></div>
    <div class="tile"><b>${Object.keys(d.mistakes).length}</b><span>types to review (${d.cleared} fixed)</span></div>
  </div>`;

  // last 14 days chart
  h += `<h3>Last 14 days</h3>` + chart14(log);

  // papers
  h += `<h3>Practice papers</h3>`;
  const rows = PAPERS.map(p => {
    const runs = d.contests.filter(c => c.id === p.id || (!c.id && c.name === p.name));
    if (!runs.length) return `<tr><td>${p.icon} ${p.name}</td><td class="num">0</td><td class="num">–</td><td class="num">–</td><td class="num">–</td></tr>`;
    const pct = c => Math.round((100 * (c.points != null ? c.points / c.maxPoints : c.score / c.total)));
    const best = Math.max(...runs.map(pct)), last = runs.slice(-3).map(c => pct(c) + "%").join(", ");
    const timed = runs.filter(c => c.secUsed), pace = timed.length ? timed.reduce((a, c) => a + c.secUsed / c.total, 0) / timed.length / 60 : null;
    return `<tr><td>${p.icon} ${p.name}</td><td class="num">${runs.length}</td><td class="num">${best}%</td><td class="num">${last}</td><td class="num">${pace ? pace.toFixed(1) + " / " + (p.minutes / p.count).toFixed(1) : "–"}</td></tr>`;
  }).join("");
  h += `<table class="data"><tr><th>Paper</th><th class="num">Taken</th><th class="num">Best</th><th class="num">Last 3</th><th class="num">Min per problem (used / allowed)</th></tr>${rows}</table>`;

  // weakest problem types
  const byType = {};
  log.forEach(x => { const t = byType[x.ty] || (byType[x.ty] = { ty: x.ty, tp: x.tp, n: 0, r: 0, s: 0 }); t.n++; t.r += x.ok; t.s += x.s; });
  const types = Object.values(byType).filter(t => t.n >= 2).sort((a, b) => a.r / a.n - b.r / b.n || b.n - a.n);
  h += `<h3>Problem types that need work</h3>`;
  h += types.length
    ? `<table class="data"><tr><th>Problem type</th><th>Topic</th><th class="num">Tries</th><th class="num">Correct</th><th class="num">Avg time</th></tr>` +
      types.slice(0, 10).map(t => `<tr><td>${t.ty}</td><td>${t.tp}</td><td class="num">${t.n}</td><td class="num">${Math.round((100 * t.r) / t.n)}%</td><td class="num">${fmtSec(t.s / t.n)}</td></tr>`).join("") + `</table>`
    : `<p class="muted">Needs a few more problems (at least 2 per type) before this list appears.</p>`;

  // levels
  h += `<h3>Smart level by topic</h3><table class="data"><tr><th>Topic</th><th>Level</th><th class="num">Correct</th></tr>` +
    TOPICS.map(t => { const r = d.topics[t]; return `<tr><td>${t}</td><td>${LEVEL_NAMES[(d.adapt[t] || { L: 1 }).L]}</td><td class="num">${r && r.tries ? Math.round((100 * r.right) / r.tries) + "% of " + r.tries : "–"}</td></tr>`; }).join("") + `</table>`;

  const drills = d.drills.slice(-5).map(x => x.score).join(", ");
  h += `<h3>Speed drills</h3><p>${d.drills.length ? `Best: <b>${s.bestDrill}</b> · Last ${Math.min(5, d.drills.length)}: ${drills}` : `<span class="muted">No drills yet.</span>`}</p>`;
  h += `<p class="fine">Everything is saved only on this iPad. Clearing Safari website data removes it.</p>
    <div class="actions" style="justify-content:flex-start"><button class="btn small danger" onclick="resetAll()">Reset all progress</button></div>`;
  $("parentBody").innerHTML = h;
  show("parent");
}

function chart14(log) {
  const days = [];
  for (let i = 13; i >= 0; i--) { const t = new Date(); t.setDate(t.getDate() - i); days.push(t); }
  const data = days.map(t => { const k = dayKey(t), e = log.filter(x => x.d === k); return { t, ok: e.filter(x => x.ok).length, no: e.filter(x => !x.ok).length }; });
  const max = Math.max(5, ...data.map(x => x.ok + x.no)), W = 560, H = 190, L = 34, B = 160, T = 12, bw = (W - L - 10) / 14;
  const Y = v => B - (v / max) * (B - T);
  const GOOD = "#2e7d32", MISS = "#b0b8cc";
  let s = "";
  [0, Math.round(max / 2), max].forEach(v => { s += `<line x1="${L}" x2="${W - 6}" y1="${Y(v)}" y2="${Y(v)}" stroke="#e3e7f1"/><text x="${L - 6}" y="${Y(v) + 4}" font-size="11" fill="#6b7394" text-anchor="end">${v}</text>`; });
  data.forEach((x, i) => {
    const x0 = L + 4 + i * bw, w = bw - 8, tip = `${x.t.toLocaleDateString(undefined, { month: "short", day: "numeric" })}: ${x.ok} correct, ${x.no} missed`;
    let y = B;
    if (x.ok) { const hgt = B - Y(x.ok); s += `<rect x="${x0}" y="${y - hgt}" width="${w}" height="${hgt}" rx="${x.no ? 0 : 4}" fill="${GOOD}"><title>${tip}</title></rect>`; y -= hgt + 2; }
    if (x.no) { const hgt = B - Y(x.no); s += `<rect x="${x0}" y="${y - hgt}" width="${w}" height="${Math.max(hgt - 0, 1)}" rx="4" fill="${MISS}"><title>${tip}</title></rect>`; }
    if (!x.ok && !x.no) s += `<rect x="${x0}" y="${T}" width="${w}" height="${B - T}" fill="transparent"><title>${tip}</title></rect>`;
    if (i % 2 === 0 || i === 13) s += `<text x="${x0 + w / 2}" y="${B + 18}" font-size="11" fill="#6b7394" text-anchor="middle">${i === 13 ? "Today" : x.t.toLocaleDateString(undefined, { month: "numeric", day: "numeric" })}</text>`;
  });
  s += `<line x1="${L}" x2="${W - 6}" y1="${B}" y2="${B}" stroke="#9aa1b9"/>`;
  return `<div class="legend"><span><i style="background:${GOOD}"></i>Correct</span><span><i style="background:${MISS}"></i>Missed</span><span>(problems per day)</span></div>
    <svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Problems answered per day for the last 14 days">${s}</svg>`;
}

function resetAll() {
  if (!confirm("Erase ALL progress, badges and history on this iPad? This cannot be undone.")) return;
  if (!confirm("Are you sure? Everything will be deleted.")) return;
  localStorage.removeItem(KEY);
  toast("Progress reset.");
  showHome();
}

// ---------------------------------------------------------------- start
showHome();
if ("serviceWorker" in navigator && window.isSecureContext) navigator.serviceWorker.register("sw.js").catch(() => {});
