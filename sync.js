// =====================================================================
//  GitHub sync: keeps progress in a private GitHub repo (progress.json)
//  so every device shows the same progress. Works offline: changes are
//  saved on the device first and sent to GitHub when online.
//  Two devices' changes are MERGED (nothing is lost), except after a
//  reset or a restore, which replace progress everywhere.
// =====================================================================

const SYNC_KEY = "contestCoachSync";   // { repo, token, lastSync, lastError } (this device only, never synced or backed up)
const SYNC_PATH = "progress.json";
const DEFAULT_REPO = location.hostname.endsWith(".github.io") ? `${location.hostname.split(".")[0]}/math-contest-progress` : "";
const syncCfg = () => { try { return JSON.parse(localStorage.getItem(SYNC_KEY)) || {}; } catch { return {}; } };
const setSyncCfg = c => localStorage.setItem(SYNC_KEY, JSON.stringify(c));
const syncConfigured = () => { const c = syncCfg(); return !!(c.token && c.repo); };

// ---------------------------------------------------------------- merging
// Records (answers, papers, drills, explanations) are combined from both sides.
// Settings, levels and the mistakes list come from whichever side changed last.
function mergeData(a, b) {
  const ea = a.epoch || { id: "0", at: 0 }, eb = b.epoch || { id: "0", at: 0 };
  if (ea.id !== eb.id) return normalize(clone(ea.at >= eb.at ? a : b));   // a reset/restore happened: newest one wins
  const m = clone((a.updated || 0) >= (b.updated || 0) ? a : b);
  const key = e => (e.t ? `${e.t}|${e.ty || e.type || e.id || e.score}` : JSON.stringify(e));
  const union = (x = [], y = []) => {
    const have = new Map(), out = [];
    for (const e of x) { const k = key(e); have.set(k, (have.get(k) || 0) + 1); out.push(e); }
    const seen = new Map();
    for (const e of y) { const k = key(e), n = (seen.get(k) || 0) + 1; seen.set(k, n); if (n > (have.get(k) || 0)) out.push(e); }
    return out.sort((p, q) => (p.t || 0) - (q.t || 0));
  };
  m.log = union(a.log, b.log).slice(-5000);
  m.contests = union(a.contests, b.contests);
  m.drills = union(a.drills, b.drills);
  m.explains = union(a.explains, b.explains).slice(-40);
  m.days = [...new Set([...(a.days || []), ...(b.days || [])])].sort();
  m.lessons = [...new Set([...(a.lessons || []), ...(b.lessons || [])])];
  m.badges = { ...(b.badges || {}), ...(a.badges || {}) };
  for (const k in b.badges || {}) if (a.badges && a.badges[k] && b.badges[k] < a.badges[k]) m.badges[k] = b.badges[k];
  m.cleared = Math.max(a.cleared || 0, b.cleared || 0);
  m.updated = Math.max(a.updated || 0, b.updated || 0);
  if (m.log.length < 5000) {          // recount per-topic totals from the combined answers
    m.topics = {};
    m.log.forEach(x => { const t = m.topics[x.tp] || (m.topics[x.tp] = { right: 0, tries: 0 }); t.tries++; t.right += x.ok; });
  } else {
    m.topics = { ...(a.topics || {}) };
    for (const t in b.topics || {}) { const p = m.topics[t] || { right: 0, tries: 0 }, q = b.topics[t]; m.topics[t] = { right: Math.max(p.right, q.right), tries: Math.max(p.tries, q.tries) }; }
  }
  return normalize(m);
}
const clone = o => JSON.parse(JSON.stringify(o));
function normalize(d) { d = Object.assign(blank(), d); d.settings = Object.assign(blankSettings(), d.settings || {}); return d; }

// ---------------------------------------------------------------- GitHub API
function gh(path, opts = {}) {
  const c = syncCfg();
  return fetch(`https://api.github.com/repos/${c.repo}${path}`, {
    ...opts, cache: "no-store",
    headers: { Authorization: `Bearer ${c.token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", ...(opts.headers || {}) },
  });
}
function httpErr(r) {
  const msg = r.status === 401 ? "GitHub didn't accept the key. It may have expired: make a new one and connect again."
    : r.status === 403 ? "The key isn't allowed to save. Check that it has Contents: Read and write."
    : r.status === 404 ? "Repo not found, or the key doesn't have access to it."
    : `GitHub error ${r.status}.`;
  const e = new Error(msg); e.status = r.status; return e;
}
const b64enc = str => { const bytes = new TextEncoder().encode(str); let bin = ""; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(bin); };
const b64dec = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, "")), ch => ch.charCodeAt(0)));

async function getRemote() {
  const r = await gh(`/contents/${SYNC_PATH}`);
  if (r.status === 404) {                       // no file yet, or no access: tell them apart
    const repo = await gh("");
    if (!repo.ok) throw httpErr(repo);
    return { data: null, sha: null };
  }
  if (!r.ok) throw httpErr(r);
  const j = await r.json();
  let text;
  if (j.content) text = b64dec(j.content);
  else {                                        // files over 1 MB come without content
    const raw = await gh(`/contents/${SYNC_PATH}`, { headers: { Accept: "application/vnd.github.raw+json" } });
    if (!raw.ok) throw httpErr(raw);
    text = await raw.text();
  }
  const obj = JSON.parse(text);
  if (obj.app !== "math-contest-coach" || !obj.data) throw new Error("progress.json in the repo isn't a Math Contest Coach file.");
  return { data: obj.data, sha: j.sha };
}

// ---------------------------------------------------------------- syncing
let syncTimer = null, syncing = null, syncAgain = false, syncErrToasted = false;
function scheduleSync(ms = 4000) {
  if (!syncConfigured()) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => syncNow(), ms);
}

async function syncNow(manual) {
  if (!syncConfigured()) return false;
  clearTimeout(syncTimer);
  if (!navigator.onLine) { showSyncStatus("offline"); return false; }
  if (syncing) { syncAgain = true; return syncing; }
  showSyncStatus("busy");
  syncing = (async () => {
    let pulled = false;
    for (let attempt = 0; attempt < 3; attempt++) {
      const { data: remote, sha } = await getRemote();
      const local = load();
      const merged = remote ? mergeData(local, remote) : local;
      const mergedStr = JSON.stringify(merged);
      if (mergedStr !== JSON.stringify(local)) { save(merged, true); pulled = true; }
      if (remote && mergedStr === JSON.stringify(normalize(remote))) return pulled;   // GitHub already up to date
      const body = { message: `Progress update ${new Date().toISOString()}`,
        content: b64enc(JSON.stringify({ app: "math-contest-coach", version: 1, saved: new Date().toISOString(), data: merged })) };
      if (sha) body.sha = sha;
      const r = await gh(`/contents/${SYNC_PATH}`, { method: "PUT", body: JSON.stringify(body), headers: { "Content-Type": "application/json" } });
      if (r.ok) return pulled;
      if (r.status === 409 || r.status === 422) continue;   // another device saved first: fetch again and merge
      throw httpErr(r);
    }
    throw new Error("Couldn't save to GitHub after 3 tries. It will try again later.");
  })();
  try {
    const pulled = await syncing;
    const c = syncCfg(); c.lastSync = Date.now(); delete c.lastError; setSyncCfg(c);
    syncErrToasted = false;
    if (manual) toast("☁️ Synced with GitHub");
    if (pulled) refreshAfterPull();
    return true;
  } catch (e) {
    const c = syncCfg(); c.lastError = e.message || String(e); setSyncCfg(c);
    if (manual || !syncErrToasted) { syncErrToasted = true; toast("☁️ Couldn't sync with GitHub. See 👪 Parent view."); }
    return false;
  } finally {
    syncing = null;
    showSyncStatus();
    if (syncAgain) { syncAgain = false; scheduleSync(500); }
  }
}

// New answers from another device: refresh the screen if nothing is in progress
function refreshAfterPull() {
  if (mode) return;
  if (!$("home").classList.contains("hidden")) { const y = window.scrollY; showHome(); window.scrollTo(0, y); }
}

// ---------------------------------------------------------------- Parent view section
function ago(t) {
  const s = Math.round((Date.now() - t) / 1000);
  return s < 60 ? "just now" : s < 3600 ? `${Math.floor(s / 60)} min ago` : s < 86400 ? `${Math.floor(s / 3600)} hr ago` : new Date(t).toLocaleDateString();
}
function showSyncStatus(state) {
  const elS = $("syncStatus");
  if (!elS) return;
  const c = syncCfg();
  elS.innerHTML = state === "busy" ? "⏳ Syncing…"
    : state === "offline" ? "📴 Offline. Progress is saved on this device and will sync when you're back online."
    : c.lastError ? `<span class="warn" style="display:inline-block;padding:4px 10px">⚠️ ${c.lastError.replace(/</g, "&lt;")}</span>`
    : c.lastSync ? `✅ Synced ${ago(c.lastSync)}` : "Not synced yet.";
}
function syncSection() {
  const c = syncCfg();
  if (!c.token) return `<h3>☁️ Sync with GitHub</h3>
    <p>Save progress to your private GitHub repo, so every device (iPad, laptop, phone) shows the same, latest progress. Set it up once on each device.</p>
    <details class="lesson"><summary>How to get a key (one time, about 2 minutes)</summary><ol>
      <li>Open <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">GitHub: new fine-grained token</a> and sign in.</li>
      <li>Token name: <b>Math Contest Coach</b>. Expiration: pick the longest you're comfortable with. The app will tell you when it stops working.</li>
      <li>Repository access: <b>Only select repositories</b>, then pick <b>${(c.repo || DEFAULT_REPO).split("/")[1] || "your progress repo"}</b>.</li>
      <li>Permissions: under Repository permissions, set <b>Contents</b> to <b>Read and write</b>.</li>
      <li>Tap <b>Generate token</b>, copy it and paste it below. Keep a copy in your password manager or Notes to set up your other devices.</li></ol></details>
    <div class="form"><input type="text" id="syRepo" value="${c.repo || DEFAULT_REPO}" placeholder="owner/repo" autocapitalize="off" autocorrect="off" spellcheck="false" style="width:290px">
      <input type="password" id="syToken" placeholder="Paste key (github_pat_…)" autocomplete="off" autocapitalize="off" spellcheck="false" style="width:290px">
      <button class="btn small primary" id="syConnect">Connect</button></div>
    <p class="fine" style="margin-top:4px">The key only works on that one private repo. It stays on this device and is never put in backups or synced.</p>`;
  return `<h3>☁️ Sync with GitHub</h3>
    <p>Connected to <b>${c.repo}</b>. Progress syncs by itself after each problem and whenever the app is opened.</p>
    <p id="syncStatus"></p>
    <div class="actions" style="justify-content:flex-start"><button class="btn small primary" id="sySync">🔄 Sync now</button><button class="btn small" id="syOff">Disconnect this device</button></div>`;
}
function wireSync() {
  const c = syncCfg();
  if (c.token) {
    showSyncStatus();
    $("sySync").onclick = () => syncNow(true);
    $("syOff").onclick = () => {
      if (!confirm("Stop syncing on this device? Progress already here stays. Other devices keep syncing.")) return;
      const k = syncCfg(); delete k.token; delete k.lastError; delete k.lastSync; setSyncCfg(k); showParent();
    };
    return;
  }
  $("syConnect").onclick = async () => {
    const repo = $("syRepo").value.trim().replace(/^https:\/\/github\.com\//, "").replace(/\/$/, ""), token = $("syToken").value.trim();
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) { toast("Repo should look like owner/name"); return; }
    if (token.length < 20) { toast("Paste the whole key first 🔑"); return; }
    if (!navigator.onLine) { toast("Connect to the internet first 📶"); return; }
    $("syConnect").disabled = true; $("syConnect").textContent = "Connecting…";
    setSyncCfg({ repo, token });
    try {
      const { data: remote } = await getRemote();
      // First connect on this device: always combine this device's progress with GitHub's
      if (remote) { const local = load(); if (remote.epoch) local.epoch = remote.epoch; else delete local.epoch; save(local, true); }
      const ok = await syncNow();
      if (!ok) throw new Error(syncCfg().lastError || "Sync failed");
      toast(remote ? "☁️ Connected! Progress from GitHub is now on this device." : "☁️ Connected! This device's progress is saved to GitHub.");
    } catch (e) {
      setSyncCfg({ repo });
      alert(`Couldn't connect: ${e.message || e}`);
    }
    showParent();
  };
}

// ---------------------------------------------------------------- when to sync
window.addEventListener("online", () => scheduleSync(500));
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") scheduleSync(300);   // pick up progress from other devices
  else if (syncTimer) syncNow();                                    // send pending changes before the app goes away
});
scheduleSync(800);
