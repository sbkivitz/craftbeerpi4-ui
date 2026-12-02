/* Recipe Book mockup: the Recipe Book, a recipe's steps, importing, and Brew Steps, in the brew-day screen's world.
   A recipe is shown as Brew Day's recipe column shows it, in the same place; the book, a step's settings and importing
   sit beside it. LOAD puts a recipe on Brew Day: one tap, unless a brew has begun (then it asks) or a step runs (then it
   says why not). A new step goes in where its kind belongs in a brew; MOVE, then PUT IT HERE, moves a step any distance
   in two taps; a recipe without BrewStart offers it as step 1, filled in from the rig. Vanilla JS like the Settings and
   Hardware mockups. A mockup: nothing here talks to CraftBeerPi, and a command "answers" after a second. Recipes and
   settings are the simulator's (recipes-data.js); the plain names of each kind of step and its settings are in
   recipes-catalog.js. */
"use strict";
(() => {
const D = window.CBPI_RECIPES, CAT = window.CBPI_STEP_CATALOG;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const QS = new URLSearchParams(location.search);
const U = "°" + D.UNIT;
const narrow = () => matchMedia("(max-width:899px)").matches;
const wide = () => matchMedia("(min-width:1180px)").matches;
const PAUSED = "No connection. Controls are paused.";
const WAIT = "Waiting for CraftBeerPi to answer.";
const LONG_NAME = 24;
const ICON = {
  ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="currentColor"/><path d="M6.5 12.5l3.5 3.5 7-8" fill="none" stroke="#0a1016" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bell: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a6 6 0 0 0-6 6v4.5L4 16v1.5h16V16l-2-3.5V8a6 6 0 0 0-6-6zm-2.5 17a2.5 2.5 0 0 0 5 0z"/></svg>',
  warn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.8 23 21.5H1z"/><path d="M12 8.5v6M12 17.5v.5" stroke="#6e1414" stroke-width="2.6" stroke-linecap="round"/></svg>',
  tick: '<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="12" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M8.5 14.5l3.8 3.8 7.2-8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};

/* ---------- numbers and words ---------- */
const num = v => { if (v === null || v === undefined || String(v).trim() === "") return null; const n = Number(String(v).replace(",", ".")); return Number.isFinite(n) ? n : null; };
const fmt = n => String(Math.round(n * 10) / 10);
const norm = v => v === null || v === undefined ? "" : String(v).trim();
const same = (a, b) => norm(a) === norm(b) || (num(a) !== null && num(a) === num(b));
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const andList = xs => xs.length < 2 ? String(xs[0]) : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
// temperatures in a step's message follow the unit's sign: "170 F" -> "170 °F" (Brew Day's unitText)
const unitText = t => String(t || "").replace(/(\d)\s*°?\s*([FC])\b(?![\w'])/g, (m, d, c) => `°${c}` === U ? `${d} ${U}` : m);
const nameOf = (list, id) => (list.find(x => x.id === id) || {}).name;
const kindName = t => (CAT.KINDS[t] || {}).n || t || "No kind chosen";
const nameIn = s => s.name || kindName(s.type);
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
// BrewStart's Timing: Ready by (hot by the time) or Start at (heating starts at the time); both heat the water and hold
// it until the brewer's NEXT, and a step saved with no Timing is Ready by
const readyBy = p => norm((p || {}).Timing) !== "Start at";
const hm = t => { const m = /^\s*(\d{1,2}):(\d{2})/.exec(String(t ?? "")); return m ? `${m[1].padStart(2, "0")}:${m[2]}` : ""; };
const todayAt = hm => Date.parse(`${D.TODAY}T${hm}:00`) / 1000;
/* ---------- times of day: Brew Day's Twelve-Hour Rule ----------
   Every time of day reads the way the brewer reads a clock, by CraftBeerPi's CLOCK_FORMAT setting: exactly "12-hour"
   gives 7:00 AM and 11:15:40 PM; anything else gives 07:00 and 23:15:40. CraftBeerPi adds the setting as "12-hour", but
   a CraftBeerPi from before the setting has none and writes its own times in 24-hour, so a missing or blank setting
   means 24-hour here too. A step keeps its time as 24-hour text ("19:00") either way. Lengths of time aren't times of
   day and don't change: "in 9 h 48 min", "23:41 left" */
const TWELVE = norm(QS.has("clock") ? QS.get("clock") : D.CONFIG.CLOCK_FORMAT) === "12-hour";
const NB = "\u00a0";
// a time of day for the screen, "HH:MM" or "HH:MM:SS" in; AM or PM stays with its time (a no-break space)
function timeOfDay(t, secs) {
  const m = /^\s*(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(String(t ?? ""));
  if (!m) return "";
  const h = +m[1], sec = secs && m[3] != null ? `:${m[3]}` : "";
  return TWELVE ? `${h % 12 || 12}:${m[2]}${sec}${NB}${h < 12 ? "AM" : "PM"}` : `${String(h).padStart(2, "0")}:${m[2]}${sec}`;
}
// a time in a time box: 7:00, beside its AM and PM; or 07:00
const boxText = t => { const m = /^(\d{2}):(\d{2})$/.exec(hm(t)); return !m ? "" : TWELVE ? `${+m[1] % 12 || 12}:${m[2]}` : `${m[1]}:${m[2]}`; };
const halfOf = t => +hm(t).slice(0, 2) >= 12 ? "pm" : "am";
/* a time as typed, by the same rule: "7", "700" and "7:00", with leading zeros or without, are 7:00 in the half of the
   day the box shows (half); "7a" and "7 am" are morning; "7p", "7 pm", "19" and "19:00" are evening; "12" alone is noon
   and "12a" midnight. With 24-hour, a time without AM or PM is the 24-hour time. Answers "HH:MM", or null */
function readTime(text, half) {
  const m = /^\s*(\d{1,2})(?:[:.\s]?(\d{2}))?\s*(?:([ap])\.?\s*m?\.?)?\s*$/i.exec(String(text ?? ""));
  if (!m) return null;
  let h = +m[1];
  const mi = m[2] == null ? 0 : +m[2], mark = (m[3] || "").toLowerCase();
  if (mi > 59) return null;
  if (mark) { if (h < 1 || h > 12) return null; h = h % 12 + (mark === "p" ? 12 : 0); }
  else if (h > 23) return null;
  else if (TWELVE && half === "pm" && h >= 1 && h <= 11) h += 12;
  return `${String(h).padStart(2, "0")}:${String(mi).padStart(2, "0")}`;
}
/* ---------- CraftBeerPi's clock: Brew Day's One Clock Rule ----------
   st.clock is its time of day ("HH:MM"), on its date. A simulator's clock (st.sim) runs scale times as fast and keeps a
   date of its own; the screen's (the PC's) date is D.TODAY, and its time st.sim.pc. A recipe file's time is the PC's */
const cbDate = () => st.sim ? st.sim.day : D.TODAY;
const speed = () => st.sim ? st.sim.scale : 1;
const isoOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const dayAfter = iso => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + 1); return isoOf(d); };
const dateAt = iso => new Date(`${iso}T12:00:00`);
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
// what the title bar and BrewStart's When settings add where CraftBeerPi's clock isn't the screen's: its date, its speed
const clockTag = () => { const other = cbDate() !== D.TODAY, fast = speed() !== 1; return other || fast ? {other, fast} : null; };
// a recipe file's time, as CraftBeerPi will give it: the PC's
const fileNow = () => todayAt(st.sim ? st.sim.pc : st.clock);
/* a recipe file's time, which is the PC's: "Today 7:44 AM" in the book's column, "today at 7:44 AM" in a sentence, or
   its date */
function dateWords(ep, inLine) {
  const d = new Date(ep * 1000);
  if (isoOf(d) !== D.TODAY) return `${d.getDate()} ${MON[d.getMonth()]}`;
  const t = timeOfDay(`${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`);
  return inLine ? `today at ${t}` : `Today ${t}`;
}
/* a boil addition's words, as Brew Day splits them: "3.00 oz Centennial" -> ["Centennial", "3.00 oz"] */
const AMOUNT = /^(\d+(?:[.,]\d+)?)\s*(oz|g|gr|kg|lbs?|ml|l|tsp|tbsp|pkg|packs?|tablets?|items?|x)?\.?(?=\s|$)\s*(.*)$/i;
function splitAddition(text) {
  const s = String(text ?? "").trim(), m = AMOUNT.exec(s);
  if (!m) return [s, ""];
  return [m[3].trim(), m[2] ? `${m[1]} ${m[2]}` : m[1]];
}
function additions(p) {
  const out = [];
  if (p.First_Wort === "Yes") { const [n, a] = splitAddition(p.First_Wort_text); out.push(["First wort", n || "First-wort hops", a]); }
  for (let i = 1; i <= 6; i++) {
    const t = num(p[`Hop_${i}`]);
    if (t == null) continue;
    const [n, a] = splitAddition(p[`Hop_${i}_text`]);
    out.push([t, n || `Hop ${i}`, a]);
  }
  return out;
}
/* a step as Brew Day's recipe column lists it (live.js stepModel): its name, its temperature and minutes, a note, the
   boil's additions; a BrewStart gives the water's temperature, when it's ready by or starts heating and how much there is;
   the dough-in MashIn its pre-heat (pre), where it has one over its rest, as Brew Day's row says it */
function stepView(s, pre) {
  const p = s.props || {}, temp = num(p.Temp), t = num(p.Timer), v = {n: s.name || kindName(s.type)};
  if (s.type === "BrewStart") {
    const rt = num(p.Ready_Temp), vol = num(p.Volume), at = hm(p.StartTime), kw = readyBy(p) ? "ready by" : "start at";
    // a date's weekday stays with its time, as on Brew Day's row: "ready by 7:00 AM Sat"
    const on = norm(p.Mode) === "Date" && ymd(p.StartDate) ? WEEK[dateAt(ymd(p.StartDate)).getDay()] : "";
    v.p = [rt != null ? `${fmt(rt)}${NB}${U}` : "", at ? `${kw} ${timeOfDay(at)}${on ? NB + on : ""}` : "", vol != null && vol > 0 ? `${fmt(vol)}${NB}${p.Volume_Unit === "L" || p.Volume_Unit === "gal" ? p.Volume_Unit : D.UNIT === "C" ? "L" : "gal"}` : ""].filter(Boolean).join(`${NB}· `);
  } else v.p = [temp != null ? `${s.type === "SpargeStep" ? "water " : ""}${fmt(temp)}${NB}${U}` : "", t ? `${fmt(t)}${NB}min` : ""].filter(Boolean).join(`${NB}· `);
  // the malt is asked for at the pre-heat, so "132.5 °F, then malt" takes the place of "Add the malt when…"
  if (s.type === "MashInStep" && pre != null) v.p = [`${pre.toFixed(1)}${NB}${U}, then malt`, t ? `${fmt(t)}${NB}min` : ""].filter(Boolean).join(`${NB}· `);
  else if (s.type === "MashInStep") v.note = temp != null ? `Add the malt when it reaches ${fmt(temp)} ${U}` : "Add the malt when it is up to temperature";
  else if (s.type === "NotificationStep" && p.Notification) v.note = unitText(p.Notification);
  if (s.type === "BoilStep") { const a = additions(p); if (a.length) v.adds = a; }
  return v;
}
/* the book's numbers: the mash temperatures (mash in and rests, each once, in order) and the boil's minutes */
function mashTemps(steps) {
  const m = [];
  for (const s of steps) { const t = num((s.props || {}).Temp); if (/^Mash(In)?Step$/.test(s.type) && t != null && !m.includes(t)) m.push(t); }
  return m;
}
const boilMin = steps => { const b = steps.find(s => s.type === "BoilStep"); return b ? num(b.props.Timer) : null; };
// Brew Day's one-line summary of a recipe, for the narrow book and Brew Day's own list
function bookLine(steps) {
  const m = mashTemps(steps).map(fmt), b = boilMin(steps), parts = [`${steps.length} step${steps.length === 1 ? "" : "s"}`];
  if (m.length) parts.push(`mash ${andList(m)} ${U}`);
  if (b) parts.push(`${fmt(b)} min boil`);
  return parts.join(" · ");
}
const fromLine = r => r.desc || (r.imported_from ? `Imported from ${r.imported_from}` : "");

/* ---------- state ---------- */
let st, KEY = 0;
const keyed = steps => steps.map(s => ({_k: "k" + (KEY++), ...clone(s)}));
function fresh() {
  st = {
    page: "book",       // the RECIPE BOOK tab, or "steps": BREW STEPS
    book: clone(D.BOOK),
    open: null,         // the recipe in the column
    pane: "list",       // what the right side shows on the book page: list, edit, import, copy, new
    view: "list",       // 899 px and narrower, one at a time: list, recipe or plate
    pick: null,         // 899 px and narrower: the plate shown on its own
    q: "",
    loaded: null,       // the recipe on Brew Day: CraftBeerPi's brew steps
    pend: {},           // commands waiting for CraftBeerPi's answer
    cmp: null,          // comparing: {a: the open recipe, b: the other (null while it is chosen), only: differences only}
    figTxt: null,       // what is typed in a figure's box, as typed, while it has the focus
    ask: null,          // a question that waits for an answer, in the place it was asked
    notes: {},          // why a control can't be used, said where it was pressed, for six seconds
    ed: null,           // the Recipe Book's copy being changed
    bs: null,           // Brew Day's copy being changed (Brew Steps)
    offer: null,        // after SAVE: the copy on Brew Day is older than the book's, and LOAD AGAIN would bring it up to date
    imp: {file: "kept", result: null, bf: false, bq: "", busy: null},
    banner: null,
    link: "ok",
    clock: "07:41",
    sim: null,          // a simulator's clock: {scale, day: its date, pc: the screen's time}
    events: [["07:38:40", "Craftbeerpi Test Recipe v5 loaded", "confirmed", "ok"]]
  };
}
const book = file => st.book.find(r => r.file === file);
const sorted = () => [...st.book].sort((p, q) => q.modified - p.modified || p.name.localeCompare(q.name, undefined, {sensitivity: "base"}));
function loadFrom(file, state = "ready", cur = 0, extra = {}) {
  const r = book(file);
  const steps = clone(r.steps).map((s, i) => ({...s, status: state === "finished" ? "D" : i < cur ? "D" : i === cur ? ({ready: "I", running: "A", stopped: "S"})[state] : "I"}));
  st.loaded = {file, name: r.name, at: "07:38", day: cbDate(), steps, left: null, ran: null, mash_numbers: r.mash_numbers ? clone(r.mash_numbers) : null, ...extra};
}
/* where Brew Day is with the recipe loaded, in Brew Day's words: not begun, running, stopped (or waiting for the brewer
   at a later step), finished. begun: a step has started, so loading another makes CraftBeerPi forget how far it got */
function brew() {
  const L = st.loaded;
  if (!L || !L.steps.length) return {state: "none"};
  const S = L.steps, n = S.length;
  if (S.every(s => s.status === "D")) return {state: "finished", n, cur: n - 1};
  let cur = S.findIndex(s => s.status === "A");
  if (cur >= 0) return {state: "running", cur, n, begun: true};
  cur = S.findIndex(s => s.status === "S" || s.status === "E");
  if (cur >= 0) return {state: "stopped", cur, n, begun: true};
  cur = S.findIndex(s => s.status === "I");
  return {state: "ready", cur, n, begun: cur > 0};
}
const statusWords = b => b.state === "finished" ? "FINISHED" : `${b.state === "running" ? "RUNNING" : b.state === "ready" ? "READY TO START" : "STOPPED"} · STEP ${b.cur + 1} OF ${b.n}`;
const isLoaded = file => !!st.loaded && st.loaded.file === file;
/* whether the recipe on Brew Day can be loaded again: the Recipe Book still has the copy it was loaded from. Steps
   built on Brew Steps, or a recipe whose copy was deleted, can't, so LOAD and UNLOAD ask before replacing them */
const loadedInBook = () => !!(st.loaded && st.loaded.file && book(st.loaded.file));
/* LOAD, the same rules everywhere, Brew Day included: one tap while nothing has begun; a question once a brew has
   begun, or when the recipe it replaces isn't in the Recipe Book; while a step runs, greyed, saying in brewing words
   what runs */
function loadRule() {
  if (st.link === "lost") return {why: PAUSED};
  if (st.pend.load || st.pend.unload) return {why: WAIT};
  const b = brew();
  if (b.state === "running") return {why: runningWhy()};
  if (b.begun || (b.state !== "none" && !loadedInBook())) return {ask: true};
  return {};
}
function runningWhy() {
  const L = st.loaded, s = L.steps[brew().cur], p = s.props || {};
  const what = s.type !== "BrewStart" ? `${s.name}${L.left != null ? `, ${mmss(L.left)} left` : ""}`
    : readyBy(p) ? `BrewStart is waiting to have the ${nameOf(D.KETTLES, p.Heat_Kettle) || "water"} at ${fmt(num(p.Ready_Temp))} ${U} by ${timeOfDay(hm(p.StartTime))}`
    : `BrewStart is waiting until ${timeOfDay(hm(p.StartTime))} to start heating the ${nameOf(D.KETTLES, p.Heat_Kettle) || "water"} to ${fmt(num(p.Ready_Temp))} ${U}`;
  return `${L.name} is running: ${what}. Stop it on Brew Day first.`;
}
// where the brew stopped, for a question: "stopped at step 3, Saccharification, after 16 of its 40 min"
function whereStopped() {
  const L = st.loaded, b = brew(), s = L.steps[b.cur], t = num((s.props || {}).Timer);
  return b.state === "stopped" ? `stopped at step ${b.cur + 1}, ${s.name}${L.ran != null && t ? `, after ${L.ran} of its ${fmt(t)} min` : ""}` : `is at step ${b.cur + 1}, ${s.name}, waiting for you`;
}

/* ---------- changing a recipe: the book's copy (st.ed) or Brew Day's (st.bs, the Brew Steps page) ---------- */
const E = () => st.page === "steps" ? st.bs : st.ed;
function startEdit(file, cur) {
  const r = book(file), doc = {name: r.name, author: r.author || "", desc: r.desc || "", steps: keyed(r.steps)};
  st.ed = {file, doc, orig: clone(doc), cur: cur || "r", kinds: false, mv: null, from: null};
  st.pane = "edit"; st.open = file; st.ask = null; st.offer = null;
}
function ensureBs() {
  if (st.bs || !st.loaded) return;
  const doc = {name: st.loaded.name, steps: keyed(st.loaded.steps)};
  st.bs = {doc, orig: clone(doc), cur: "o", kinds: false, mv: null, from: null};
}
const origOf = (ed, s) => ed.orig.steps.find(o => o._k === s._k);
const live = ed => ed.doc.steps.filter(s => !s._removed);
const isRunning = s => s.status === "A";
/* what changed in a step: a new or removed step counts once; otherwise its name, kind, each setting and a move */
function stepChange(ed, s) {
  const o = origOf(ed, s);
  if (!o) return {tag: "new", n: 1, keys: []};
  if (s._removed) return {tag: "removed", n: 1, keys: []};
  const keys = [];
  if (norm(s.name) !== norm(o.name)) keys.push("name");
  if (s.type !== o.type) keys.push("type");
  new Set([...Object.keys(s.props || {}), ...Object.keys(o.props || {})]).forEach(k => { if (!same((s.props || {})[k], (o.props || {})[k])) keys.push(k); });
  const n = keys.length + (s._moved ? 1 : 0);
  return {tag: n ? (keys.length ? "changed" : "moved") : "", n, keys, moved: !!s._moved};
}
const recipeKeys = ed => ed.doc.author === undefined ? [] : ["name", "author", "desc"].filter(k => norm(ed.doc[k]) !== norm(ed.orig[k]));
const changes = ed => !ed ? 0 : recipeKeys(ed).length + ed.doc.steps.reduce((n, s) => n + stepChange(ed, s).n, 0) + figChanges(ed);
const dirty = () => changes(E()) > 0;
// a move is undone by moving the step back; once the steps are in their first order again, no step counts as moved
function settleMoves(ed) {
  const now = ed.doc.steps.filter(s => origOf(ed, s) && !s._removed).map(s => s._k), was = ed.orig.steps.map(s => s._k).filter(k => now.includes(k));
  if (now.join() === was.join()) ed.doc.steps.forEach(s => delete s._moved);
}
const stepByKey = k => E().doc.steps.find(s => s._k === k);
/* what a setting is called, what it does, and what kind of control it gets: the catalogue's plain words, or, for a
   setting it doesn't know, CraftBeerPi's own */
const meta = (type, label) => ((CAT.KINDS[type] || {}).p || {})[label] || {n: label.replace(/_/g, " ")};
const typeOf = (type, label) => (CAT.TYPES[type] || {})[label] || (/^Hop_\d$|Timer|Temp/.test(label) ? "number" : "text");
const unitOf = (m, s) => m.unit === "deg" ? U : m.unit === "vol" ? (s.props.Volume_Unit || "gal") : m.unit || "";
function shownValue(s, label, v) {
  const t = typeOf(s.type, label), m = meta(s.type, label);
  if (norm(v) === "") return m.blankAs ? `${(m.opts || {})[m.blankAs] || m.blankAs}, left blank` : m.blank || "blank";
  if (t === "kettle") return nameOf(D.KETTLES, v) || "not found";
  if (t === "sensor") return nameOf(D.SENSORS, v) || "not found";
  if (t === "actor") return nameOf(D.ACTORS, v) || "not found";
  if (Array.isArray(t)) return (m.opts || {})[v] || v;
  if (t === "time") return timeOfDay(hm(v)) || v;
  const u = unitOf(m, s);
  return `${v}${u ? " " + u : ""}`;
}
// a new step of a kind: CraftBeerPi's own starting values, and the vessel its kind belongs to. A BrewStart is filled in
// from the rig (brewStartProps), and says from where
function newStep(type) {
  const g = (CAT.KINDS[type] || {}).g, props = {...(CAT.START[type] || {})}, C = D.CONFIG;
  const types = CAT.TYPES[type] || {}, s = {_k: "n" + (KEY++), name: kindName(type), type, props, status: st.page === "steps" ? "I" : undefined};
  if (type === "BrewStart") { const f = brewStartProps(E()); s.props = f.props; s._fill = f.fill; return s; }
  if ("Kettle" in types) props.Kettle = g === "mash" ? C.MASH_TUN : g === "sparge" ? D.KETTLES[0].id : C.BoilKettle;
  if ("Heat_Kettle" in types) props.Heat_Kettle = D.KETTLES[0].id;
  if ("Mash_Tun" in types) props.Mash_Tun = C.MASH_TUN;
  if (type === "BoilStep") props.Temp = C.steps_boil_temp;
  return s;
}
const hasBrewStart = steps => steps.some(s => s.type === "BrewStart" && !s._removed);
/* the first place a step can go: on Brew Steps, after the last step that has begun (done, running, stopped or
   failed), since CraftBeerPi runs the steps still to come in order; in the book, anywhere */
function firstFree(ed) {
  if (st.page !== "steps") return 0;
  let f = 0;
  live(ed).forEach((s, i) => { if (s.status && s.status !== "I") f = i + 1; });
  return f;
}
/* where a new step of a kind belongs in a brew, so it rarely needs moving: BrewStart first, mash in before the rests,
   a rest before the mash out, the sparge after the mash, the boil after the sparge, the whirlpool after the boil,
   cooling last; anything else after the step that was open, or last. Returns the place among the live steps (0 is
   first) and where that is, in words */
function naturalPlace(ed, type) {
  const L = live(ed), cur = L.findIndex(s => s._k === (ed.from || ed.cur));
  const lastOf = f => { for (let i = L.length - 1; i >= 0; i--) if (f(L[i])) return i; return -1; };
  const isMash = s => s.type === "MashInStep" || s.type === "MashStep", isOut = s => s.type === "MashStep" && /mash\s*-?out/i.test(s.name || "");
  const after = i => i >= 0 ? {at: i + 1, where: `after ${nameIn(L[i])}`} : null, before = i => i >= 0 ? {at: i, where: `before ${nameIn(L[i])}`} : null;
  const brewStart = () => after(lastOf(s => s.type === "BrewStart")) || {at: 0, where: "first"};
  let pl;
  if (!L.length) pl = {at: 0, where: "the first step"};
  else if (type === "BrewStart") pl = {at: 0, where: "before everything else"};
  else if (type === "MashInStep") pl = before(L.findIndex(s => s.type === "MashStep")) || brewStart();
  else if (type === "MashStep") pl = before(L.findIndex(isOut)) || after(lastOf(isMash)) || brewStart();
  else if (type === "SpargeStep") pl = after(lastOf(isMash)) || brewStart();
  else if (type === "BoilStep") pl = after(Math.max(lastOf(s => s.type === "SpargeStep"), lastOf(isMash))) || brewStart();
  else if (type === "WhirlpoolStep") pl = after(lastOf(s => s.type === "WhirlpoolStep")) || after(lastOf(s => s.type === "BoilStep")) || {at: L.length, where: "at the end"};
  else if (type === "CooldownStep") pl = {at: L.length, where: "at the end"};
  else pl = cur >= 0 ? {at: cur + 1, where: `after ${nameIn(L[cur])}, the step you had open`} : {at: L.length, where: "at the end"};
  const f = firstFree(ed);
  if (pl.at < f) pl = {at: f, where: `after ${nameIn(L[f - 1])}: the steps before it have begun`};
  return pl;
}
// put a step in before the live step at place g, or after the last live step
function insertAt(ed, s, g) {
  const L = live(ed).filter(x => x !== s), target = L[g];
  if (target) return ed.doc.steps.splice(ed.doc.steps.indexOf(target), 0, s);
  const last = L[L.length - 1];
  ed.doc.steps.splice(last ? ed.doc.steps.indexOf(last) + 1 : ed.doc.steps.length, 0, s);
}
/* MOVE's PUT IT HERE: the step goes before the live step that was at place g (g past the end: last) */
function moveTo(ed, s, g) {
  const target = live(ed)[g];
  ed.doc.steps.splice(ed.doc.steps.indexOf(s), 1);
  if (target) ed.doc.steps.splice(ed.doc.steps.indexOf(target), 0, s);
  else { const L = live(ed), last = L[L.length - 1]; ed.doc.steps.splice(last ? ed.doc.steps.indexOf(last) + 1 : ed.doc.steps.length, 0, s); }
}

/* ---------- BrewStart: filled in from the rig, and its time in words ---------- */
/* the newest BrewStart there is: on Brew Day's steps, or in the newest recipe in the book that has one */
function newestBrewStart() {
  const onDay = st.loaded && st.loaded.steps.find(s => s.type === "BrewStart");
  if (onDay) return {s: onDay, from: `${st.loaded.name} on Brew Day`};
  for (const r of sorted()) { const s = r.steps.find(x => x.type === "BrewStart"); if (s) return {s, from: r.name}; }
  return null;
}
// the HLT: the vessel this recipe's sparge heats, or the one called HLT
const hltOf = steps => { const sp = steps.find(s => s.type === "SpargeStep" && s.props.Kettle); return sp ? sp.props.Kettle : (D.KETTLES.find(k => /\bHLT\b|hot liquor/i.test(k.name)) || {}).id || ""; };
const GAL_L = 3.785411784, LB_KG = 0.45359237;
/* the water a recipe needs, all of it through the HLT, from its import's figures (mash_numbers, in litres and kg): what
   goes into the boil kettle before the boil, less anything topped up there, plus what the grain keeps and what is lost
   under the mash. The grain's share is the Grain absorption setting's, since a BeerXML file has no figure for it. In
   the brewery's volume unit; null when the import didn't give the figures */
function recipeWater(mn) {
  const C = D.CONFIG, a = num(C.GRAIN_ABSORPTION), boil = mn ? num(mn.boil_l) : null, grain = mn ? num(mn.grain_kg) : null;
  if (boil == null || grain == null || a == null) return null;
  const perKg = D.UNIT === "F" ? a * GAL_L / LB_KG : a, toU = l => D.UNIT === "F" ? l / GAL_L : l;
  const before = boil - (num(mn.top_up_kettle_l) || 0), kept = grain * perKg;
  return {total: toU(before + kept + (num(mn.lauter_dead_l) || 0)), before: toU(before), kept: toU(kept), lost: toU(num(mn.lauter_dead_l) || 0),
    unit: D.UNIT === "F" ? "gal" : "L", rate: `${a} ${D.UNIT === "F" ? "gal/lb" : "L/kg"}`};
}
const v1 = n => (Math.round(n * 10) / 10).toFixed(1);
// the recipe a new BrewStart joins: Brew Day's copy on Brew Steps, else the book's copy being changed
const recipeNumbers = () => st.page === "steps" ? (st.loaded || {}).mash_numbers : st.ed && book(st.ed.file) ? book(st.ed.file).mash_numbers : null;
/* ---------- the recipe's mash figures and its strike ----------
   The recipe's grain weight and mash water (decision 15), as Brew Day's strike water card shows them: the recipe's
   mash_numbers, BeerSmith's from its import, or given on Brew Day or here. One figure, shown and changed on one plate:
   BrewStart's, beside its HLT water, with the sparge water left; with no BrewStart, the MashIn that heats the strike
   water on the HLT, else the mash tun's MashIn. A change is kept in the editor's copy (doc.figs: grain, water, each a
   number or "back" for BeerSmith's own) until SAVE. Changing BeerSmith's own figure is allowed here: it says it was
   changed, with BeerSmith's beside it and BEERSMITH'S to go back.
   The strike is the strike water step's figure, as CraftBeerPi's strike water helper takes it: BrewStart's Water
   temperature (Ready_Temp), where BrewStart heats the HLT before the dough-in MashIn, or a MashIn on the HLT's Temp.
   The dough-in MashIn is the first step on the mash tun, where that is a MashIn. Its Temp is the rest; before the malt
   it heats the moved water to its pre-heat, the strike settled after warming the share of the tun's steel BeerSmith
   counted (cbpi.api.strike dough_in_temperature, worked out here from the figures as they are typed) */
const FIG = {
  grain: {field: "grain_kg", name: "grain", places: 1, label: "Grain weight", one: "grain weight", prop: "Grain_Kg", help: "All the grain in the mash, as the recipe's grain bill has it."},
  water: {field: "infuse_l", name: "water", places: 2, label: "Mash water", one: "mash water", prop: "Mash_Water", help: "The strike water that goes to the mash tun, not the sparge."}
};
const FIG_KEYS = ["water", "grain"];
const MU = D.UNIT === "F" ? "lb" : "kg";
/* the HLT: the kettle called HLT, else the first */
const hltKettle = () => D.KETTLES.find(k => /\bHLT\b|hot liquor/i.test(k.name)) || D.KETTLES[0] || {};
/* the least water the HLT keeps over its element and coil, as CraftBeerPi works it out (cbpi.strike.vessels.least_water):
   its own least water on the Hardware page, else 15% of its capacity, else a cautious 3 gal (11.4 L); in the brewery's
   volume unit, with where it comes from */
function hltLeast() {
  const k = hltKettle(), own = num(k.min_water), cap = num(k.capacity);
  if (own > 0) return {value: own, from: "hardware", capacity: cap};
  if (cap > 0) return {value: Math.round(cap * 15) / 100, from: "capacity", capacity: cap};
  return {value: D.UNIT === "F" ? 3 : 11.4, from: "default", capacity: null};
}
/* where that comes from, in CraftBeerPi's words (util/mashwater.js leastFrom) */
const leastFrom = (l, vu) => l.from === "hardware" ? "its least water on the Hardware page" : l.from === "capacity" ? `15% of its ${+l.capacity} ${vu} capacity, until its least water is set on the Hardware page`
  : `a cautious ${l.value} ${vu}, as the Hardware page gives neither its least water nor its capacity`;
/* how much the HLT holds, where the Hardware page gives it, else null */
const hltHolds = () => num(hltKettle().capacity) > 0 ? num(hltKettle().capacity) : null;
const RATIO = D.UNIT === "F" ? {u: "qt/lb", lo: 0.75, hi: 3} : {u: "L/kg", lo: 1.6, hi: 6.3};
/* MashIn's limits for the water it heats before the malt, over the rest and at most; BeerSmith's malt specific heat */
const RISE = D.UNIT === "F" ? 27 : 15, CEIL = D.UNIT === "F" ? 179.6 : 82, MALT_HEAT = 0.38;
const toUnit = c => D.UNIT === "F" ? c * 1.8 + 32 : c;
const toShown = (k, si, vu) => si == null ? null : k === "grain" ? (MU === "lb" ? si / LB_KG : si) : (vu === "gal" ? si / GAL_L : si);
const toSi = (k, v, vu) => k === "grain" ? (MU === "lb" ? v * LB_KG : v) : (vu === "gal" ? v * GAL_L : v);
const roundTo = (v, p) => v == null ? null : Math.round(v * 10 ** p) / 10 ** p;
const typedOf = mn => mn && Array.isArray(mn.typed) ? mn.typed : [];
/* the figures in words, as util/mashwater.js says them on every page */
const volText = (x, vu) => `${(+x).toFixed(2)}${NB}${vu}`;
const ratioText = q => `${+(+q).toFixed(2)}${NB}${RATIO.u}`;
function waterRatio(w, vu, g) {
  if (!(w > 0) || !(g > 0)) return null;
  const L = vu === "L" ? w : w * GAL_L, kg = MU === "kg" ? g : g * LB_KG;
  return D.UNIT === "C" ? L / kg : (L / GAL_L * 4) / (kg / LB_KG);
}
function waterForRatio(q, g, vu) {
  if (!(q > 0) || !(g > 0)) return null;
  const kg = MU === "kg" ? g : g * LB_KG, L = D.UNIT === "C" ? q * kg : q * (kg / LB_KG) / 4 * GAL_L;
  return vu === "L" ? L : L / GAL_L;
}
function ratioWarning(q) {
  const x = q == null ? null : Math.round(q * 100) / 100;
  if (x == null || (x >= RATIO.lo && x <= RATIO.hi)) return "";
  return `${ratioText(q)} is unusual: most mashes take ${RATIO.lo} to ${RATIO.hi}${NB}${RATIO.u}. ${x > RATIO.hi ? "Is that the mash water alone, not all the HLT's water?" : "Check the mash water and the grain weight."}`;
}
/* figures to one place, or two where one would show a and b the same */
const placesOf = (a, b) => (+a).toFixed(1) === (+b).toFixed(1) ? 2 : 1;
function hltLowText(left, vu) {
  const least = hltLeast().value, l = Math.max(0, +left), p = Math.round(l * 10) < Math.round(least * 10) ? 1 : 2;
  return `Leaves ${l.toFixed(p)}${NB}${vu} in the HLT, under its ${least.toFixed(p)}${NB}${vu} minimum.`;
}
/* the recipe's mash figures as CraftBeerPi keeps them: Brew Day's copy's on Brew Steps, the book's in the Recipe Book */
function figNumbers(ed) {
  const mn = st.page === "steps" ? (st.loaded || {}).mash_numbers : (book(ed.file) || {}).mash_numbers;
  return mn && typeof mn === "object" && !Array.isArray(mn) ? mn : null;
}
/* the water's unit: BrewStart's Volume_Unit, as the strike water card takes it, else the brewery's */
function figVolUnit(ed) {
  const b = live(ed).find(s => s.type === "BrewStart"), u = norm(b && b.props.Volume_Unit).toLowerCase();
  return u.startsWith("gal") ? "gal" : u === "l" ? "L" : D.UNIT === "C" ? "L" : "gal";
}
/* the plate the figures are on: the first BrewStart; with none, the MashIn on the HLT, else the mash tun's, else the
   first MashIn. None in a recipe with neither */
function figHost(ed) {
  const L = live(ed), b = L.find(s => s.type === "BrewStart");
  if (b) return b;
  const mi = L.filter(s => s.type === "MashInStep"), hlt = hltOf(L);
  return mi.find(s => norm(s.props.Kettle) === hlt) || mi.find(s => norm(s.props.Kettle) === D.CONFIG.MASH_TUN) || mi[0] || null;
}
/* each figure as the editor shows it, in the brewery's units: now (with any change not saved), as saved (was), where it
   comes from (beersmith; typed: given on Brew Day or here where BeerSmith gave none; changed: from BeerSmith's; step: a
   MashIn's own, where the recipe has none), BeerSmith's own (bs), and the change not saved (edit) */
function figsOf(ed) {
  const mn = figNumbers(ed) || {}, vu = figVolUnit(ed), typed = typedOf(mn), kept = mn.beersmith && typeof mn.beersmith === "object" ? mn.beersmith : {};
  const out = {mu: MU, vu, numbers: mn};
  for (const k of FIG_KEYS) {
    const f = FIG[k], si = num(mn[f.field]) > 0 ? num(mn[f.field]) : null, keptSi = num(kept[f.field]) > 0 ? num(kept[f.field]) : null;
    let from = si == null ? null : !typed.includes(f.name) ? "beersmith" : keptSi != null ? "changed" : "typed";
    let was = roundTo(toShown(k, si, vu), f.places), stepOwn = null;
    if (was == null) {
      const own = live(ed).find(s => s.type === "MashInStep" && num(s.props[f.prop]) > 0);
      if (own) { stepOwn = own; was = roundTo(toShown(k, num(own.props[f.prop]), vu), f.places); from = "step"; }
    }
    const bs = from === "beersmith" ? was : from === "changed" ? roundTo(toShown(k, keptSi, vu), f.places) : null;
    const e = (ed.doc.figs || {})[k], now = e === "back" ? bs : e != null ? e : was;
    out[k] = {now, was, from, bs, edit: e, stepOwn};
  }
  // the dead space BeerSmith adds to the mash water (its infuse_l less for_grain_l): the ratio counts the water for the grain
  const fg = num(mn.for_grain_l), bsW = num(kept.infuse_l) > 0 ? num(kept.infuse_l) : out.water.from === "beersmith" ? num(mn.infuse_l) : null;
  out.dead = fg != null && bsW != null ? Math.max(0, toShown("water", bsW - fg, vu)) : 0;
  return out;
}
const figChanges = ed => Object.keys((ed && ed.doc.figs) || {}).length;
/* a figure typed or tapped: kept as a change unless it is the figure as saved */
function setFig(ed, k, v) {
  const x = figsOf(ed)[k];
  ed.doc.figs = ed.doc.figs || {};
  if (v == null) delete ed.doc.figs[k];
  else if (v === "back") { if (x.from === "changed") ed.doc.figs[k] = "back"; else delete ed.doc.figs[k]; }
  else if (x.was != null && roundTo(v, FIG[k].places) === x.was) delete ed.doc.figs[k];
  else ed.doc.figs[k] = roundTo(v, FIG[k].places);
}
const ratioNow = F => F.water.now != null && F.grain.now != null ? waterRatio(Math.max(0, F.water.now - F.dead), F.vu, F.grain.now) : null;
/* BrewStart's HLT water, which the mash water comes out of, or null */
const figHlt = ed => { const b = live(ed).find(s => s.type === "BrewStart"); return b ? num(b.props.Volume) : null; };
/* the mash water leaving the HLT less than covers its element and coil, or more than the HLT's water: said, never refused */
function figLow(ed, F) {
  const h = figHlt(ed), w = F.water.now;
  if (h == null || w == null) return "";
  if (h < w - 1e-9) return `Less than the ${(+w).toFixed(placesOf(h, w))}${NB}${F.vu} of mash water.`;
  return h - w < hltLeast().value - 1e-9 ? hltLowText(h - w, F.vu) : "";
}
/* the mash water's line: the figure and its ratio for the grain, then what needs a look, in the note colour */
function figLineHTML(ed, k, F) {
  const id = `fig-${k}-l`;
  if (k !== "water") return `<p class="figl" id="${id}"></p>`;
  const x = F.water, r = ratioNow(F), warn = [r != null ? ratioWarning(r) : "", figLow(ed, F)].filter(Boolean).join(" ");
  const line = x.now == null ? "" : `${volText(x.now, F.vu)}${r != null ? ` · ${ratioText(r)} for ${+(+F.grain.now).toFixed(1)}${NB}${F.mu}` : ""}`;
  return `<p class="figl" id="${id}">${esc(line)}${warn ? `${line ? ". " : ""}<span class="amb">${esc(warn)}</span>` : ""}</p>`;
}
/* where a figure comes from; what it was and UNDO, for a change not saved; BeerSmith's own with BEERSMITH'S, the way
   back, where it isn't the figure now and UNDO doesn't already go back to it */
function figStHTML(ed, k, F) {
  const f = FIG[k], x = F[k], unit = k === "grain" ? F.mu : F.vu, changed = x.edit != null, toBs = x.edit === "back" || (changed && x.bs != null && x.now === x.bs);
  const wasShown = x.was == null ? "blank" : `${x.was} ${unit}`;
  const undo = changed ? `<span class="was">was ${esc(wasShown)}</span><button type="button" class="lnk" data-figundo="${k}" aria-label="Undo the ${f.one}, back to ${esc(wasShown)}">UNDO</button>` : "";
  const beer = x.bs != null && !toBs && x.now !== x.bs && (x.from === "changed" || (changed && x.was !== x.bs));
  const back = beer ? `<span class="was">BeerSmith's: ${esc(`${x.bs} ${unit}`)}</span><button type="button" class="lnk" data-figback="${k}" aria-label="The ${f.one} back to BeerSmith's ${esc(`${x.bs} ${unit}`)}">BEERSMITH'S</button>` : "";
  const says = toBs ? "BeerSmith's own, at SAVE." : changed ? (x.from === "beersmith" || x.from === "changed" ? "Changed from BeerSmith's." : "")
    : x.from === "beersmith" ? "BeerSmith's." : x.from === "changed" ? "Changed from BeerSmith's." : x.from === "typed" ? "Given for this recipe, not BeerSmith's."
    : x.from === "step" ? `${nameIn(x.stepOwn)}'s own: a change here makes it the recipe's.` : "";
  return `<p class="st" id="st-fig-${k}">${says ? `<span class="from">${esc(says)}</span>` : ""}${undo}${back}</p>`;
}
/* a figure's row: its box and unit, and for the mash water the ratio's box beside it; the line under them; where it
   comes from */
function figRowHTML(ed, k, F) {
  const f = FIG[k], x = F[k], id = `fig-${k}`, unit = k === "grain" ? F.mu : F.vu, dis = st.link === "lost" ? " disabled" : "";
  const typing = (st.figTxt || {})[k], shown = typing != null ? typing : x.now == null ? "" : String(x.now);
  const box = `<span class="numf"><input id="${id}" inputmode="decimal" autocomplete="off" value="${esc(shown)}" data-fig="${k}" aria-describedby="${id}-h"${dis}><span>${esc(unit)}</span></span>`;
  let ratio = "";
  if (k === "water") {
    const r = ratioNow(F), rt = (st.figTxt || {}).ratio, rs = rt != null ? rt : r == null ? "" : String(+r.toFixed(2));
    ratio = `<span class="numf"><input id="fig-ratio" inputmode="decimal" autocomplete="off" value="${esc(rs)}" data-fig="ratio" aria-label="Mash water as a ratio, ${RATIO.u} of grain"${F.grain.now == null ? ` disabled title="Give the grain weight first"` : dis}><span>${RATIO.u}</span></span>`;
  }
  return `<div class="row figrow${x.edit != null ? " chg" : ""}" id="r-fig-${k}" data-fig="${k}"><div class="lb"><label class="nm" for="${id}" id="n-fig-${k}">${f.label}</label><p class="wh" id="${id}-h">${esc(f.help)} The recipe's, as Brew Day's strike water card has it.</p><p class="ky">the recipe's · ${f.field}</p></div>
    <div class="ct"><div class="figbox">${box}${ratio}</div>${figLineHTML(ed, k, F)}${figStHTML(ed, k, F)}</div></div>`;
}
/* the figures on their plate, under BrewStart's water or a MashIn's grain: mash water, grain weight, and with BrewStart's
   HLT water the sparge water left: what the sparge can use, as the HLT keeps its least water over its element and coil,
   counted as Brew Day's strike water card counts it. With none left it says so in the note colour, never giving a figure
   under 0, and the mash water's line says how little the HLT keeps */
const figsHTML = ed => { const F = figsOf(ed); return `${figRowHTML(ed, "water", F)}${figRowHTML(ed, "grain", F)}${figLeftHTML(ed, F)}`; };
function figLeftHTML(ed, F) {
  const h = figHlt(ed), w = F.water.now, l = hltLeast(), x = h == null || w == null ? null : Math.round((h - w - l.value) * 100) / 100;
  const keeps = `the ${volText(l.value, F.vu)} the HLT keeps`;
  const left = x == null ? "" : x < 0 ? `<span class="amb">${esc(`No sparge water left: the mash water and ${keeps} are more than the HLT water.`)}</span>`
    : esc(`Sparge water left: ${volText(x, F.vu)}: the HLT water less the mash water and ${keeps}.`);
  return `<p class="foot figleft" id="fig-left">${left}</p>`;
}
/* on a MashIn that isn't the figures' plate: where they are, and what they are now */
function figsElsewhereHTML(ed, host, s) {
  if (!host) return "";
  const F = figsOf(ed), w = F.water.now, g = F.grain.now, i = live(ed).indexOf(host);
  const what = [g != null && `${g}${NB}${F.mu} of grain`, w != null && `${w}${NB}${F.vu} of mash water`].filter(Boolean);
  return `<p class="foot figelse" id="figelse-${s._k}" data-s="${s._k}">The grain weight and the mash water are the recipe's${what.length ? `, ${esc(andList(what))}` : ""}: they are set under ${esc(nameIn(host))}, step ${i + 1}.</p>`;
}
/* SAVE: the recipe's mash figures with the changes, as CraftBeerPi keeps those changed in the recipe editor: a figure
   changed from BeerSmith's is named in typed, BeerSmith's own kept in beersmith for the way back; back to BeerSmith's,
   or changed to it, is BeerSmith's again */
function figNumbersSaved(ed) {
  const F = figsOf(ed), mn = clone(Object.keys(F.numbers).length ? F.numbers : {lacks: ["grain", "water", "tun", "infuse_temp", "grain_temp", "tun_temp"]});
  const kept = {...(mn.beersmith && typeof mn.beersmith === "object" ? mn.beersmith : {})};
  let typed = typedOf(mn).filter(t => t === "grain" || t === "water");
  for (const [k, v] of Object.entries(ed.doc.figs || {})) {
    const f = FIG[k], x = F[k], own = x.from === "beersmith" ? num(mn[f.field]) : num(kept[f.field]);
    if (v === "back" || (own != null && roundTo(toShown(k, own, F.vu), f.places) === v)) {
      if (own != null) mn[f.field] = own;
      delete kept[f.field]; typed = typed.filter(t => t !== f.name);
      continue;
    }
    if (x.from === "beersmith") kept[f.field] = num(mn[f.field]);
    mn[f.field] = Math.round(toSi(k, v, F.vu) * 1000) / 1000;
    mn.lacks = (Array.isArray(mn.lacks) ? mn.lacks : []).filter(n => n !== f.name);
    typed.push(f.name);
  }
  if (Object.keys(kept).length) mn.beersmith = kept; else delete mn.beersmith;
  mn.typed = [...new Set(typed)].sort();
  return mn;
}
/* BeerSmith's strike (mash_numbers' infuse_temp_c) in the brewery's unit, to 0.1, or null */
const beerSmithStrike = mn => mn && num(mn.infuse_temp_c) != null ? roundTo(toUnit(num(mn.infuse_temp_c)), 1) : null;
/* BeerSmith's own mash water or grain weight: the one kept aside when it was changed, else the recipe's unless it was
   given on Brew Day or here where BeerSmith gave none */
function bsOwn(mn, field, name) {
  const kept = mn.beersmith && typeof mn.beersmith === "object" ? mn.beersmith : {};
  if (num(kept[field]) > 0) return num(kept[field]);
  return typedOf(mn).includes(name) || !(num(mn[field]) > 0) ? null : num(mn[field]);
}
/* the tun's steel BeerSmith counted in its strike, as kg of water, from its own figures (cbpi.api.strike steel_counted):
   0 with "Adjust Temp for Equip" off or no tun, null where a figure it needs is missing */
function steelCounted(mn) {
  if (mn.equip_adjust === false) return 0;
  const whole = num(mn.tun_kg) > 0 && num(mn.tun_cal_g_c) > 0 ? num(mn.tun_kg) * num(mn.tun_cal_g_c) : 0;
  if (whole <= 0) return 0;
  const W = bsOwn(mn, "infuse_l", "water"), G = bsOwn(mn, "grain_kg", "grain"), S = num(mn.infuse_temp_c), R = num(mn.rest_c), Tg = num(mn.grain_temp_c), Tt = num(mn.tun_temp_c);
  if ([W, G, S, R, Tg, Tt].some(x => x == null)) return null;
  if (R - Tt <= 0) return 0;
  return Math.max(0, Math.min(whole, (W * (S - R) - MALT_HEAT * G * (R - Tg)) / (R - Tt)));
}
/* what the dough-in MashIn heats the moved water to before the malt, for strike S, its rest, and the mash water in force
   in litres: (W S + Cs Tt) / (W + Cs), within the rest and 27 °F over it, 179.6 °F at most (cbpi.api.strike
   dough_in_temperature). Null where BeerSmith's figures for it are missing: without them Brew Day works it out from the
   Hardware page's mash tun at the room's temperature, which the recipe pages don't have */
function doughIn(S, mn, rest, waterL) {
  const W = waterL > 0 ? waterL : num(mn.infuse_l);
  if (S == null || rest == null || !(W > 0) || num(mn.infuse_temp_c) == null) return null;
  const Cs = steelCounted(mn), Tt = num(mn.tun_temp_c) == null ? null : toUnit(num(mn.tun_temp_c));
  if (Cs == null || (Cs > 0 && Tt == null)) return null;
  const v = (W * S + Cs * (Tt || 0)) / (W + Cs);
  return roundTo(Math.max(rest, Math.min(Math.min(rest + RISE, CEIL), v)), 1);
}
/* the strike in a recipe's steps L, as CraftBeerPi's strike water helper finds it: the strike water step (si) and its
   setting (prop), the dough-in MashIn (mi) and its rest, the range a strike can have (lim), BeerSmith's strike (bs), the
   strike now (S), and the pre-heat for a strike (pre), for the mash water in force (waterL, litres; else the recipe's) */
function strikeIn(L, mn, waterL) {
  const at = L.findIndex(s => norm((s.props || {}).Kettle) === D.CONFIG.MASH_TUN), mi = at >= 0 && L[at].type === "MashInStep" ? L[at] : null;
  const before = mi ? L.slice(0, at) : [], hlt = hltOf(L), m = mn || {};
  let si = before.find(s => s.type === "MashInStep" && norm(s.props.Kettle) === hlt) || null, prop = si ? "Temp" : null;
  if (!si) { const b = before.find(s => s.type === "BrewStart"); if (b && norm(b.props.Heat_Kettle) === hlt) { si = b; prop = "Ready_Temp"; } }
  const rest = mi ? num(mi.props.Temp) : null, lim = rest == null ? null : [rest, Math.min(rest + RISE, CEIL)];
  return {mi, si, prop, rest, lim, bs: beerSmithStrike(m), S: si ? num(si.props[prop]) : null, pre: v => mi && lim && v != null ? doughIn(v, m, rest, waterL) : null};
}
/* the same for the recipe being changed, with its mash water as typed */
const strikeOf = ed => { const F = figsOf(ed); return {...strikeIn(live(ed), F.numbers, F.water.now != null ? toSi("water", F.water.now, F.vu) : null), F}; };
/* the dough-in MashIn's pre-heat where it is over the rest: {mi, t}, or null. A strike out of range gives the most
   MashIn heats to, as Brew Day's strike water card says it, while SAVE waits */
function preheatIn(K) {
  const t = K.S != null ? K.pre(K.S) : null;
  return t != null && t > K.rest + 0.05 ? {mi: K.mi, t} : null;
}
/* where a strike comes from, told by its figure as CraftBeerPi tells it: BeerSmith's to 0.1; the rest, on a recipe
   without BeerSmith's strike; on Brew Steps "check", CraftBeerPi's name for the strike Brew Day's ADJUST STRIKE TO wrote
   (its USE command), while it still holds that figure, said as adjusted for the grain; else yours */
function strikeFrom(v, K, s, label) {
  if (v == null) return null;
  if (K.bs != null && Math.abs(v - K.bs) < 0.05) return "beersmith";
  if (K.bs == null && K.rest != null && Math.abs(v - K.rest) < 0.05) return "rest";
  const u = st.page === "steps" && st.loaded && st.loaded.use;
  if (u && u.type === s.type && u.prop === label && Math.abs(v - u.value) < 0.05) return "check";
  return "yours";
}
/* a strike MashIn can't take: outside the rest to 27 °F over it, 179.6 °F at most. SAVE waits, as Brew Day's SET does */
function strikeRange(s) {
  const ed = E(), K = ed ? strikeOf(ed) : null;
  if (!K || K.si !== s || !K.lim) return "";
  const v = num(s.props[K.prop]), [lo, hi] = K.lim;
  if (v == null || (v >= lo - 1e-9 && v <= hi + 1e-9)) return "";
  return `${fmt(lo)}–${fmt(hi)}${NB}${U} only: from ${nameIn(K.mi)}'s rest to ${hi < lo + RISE - 1e-9 ? `${fmt(hi)}${NB}${U}, the most it heats to` : `${RISE}${NB}${U} over it`}.`;
}
/* BeerSmith's strike in use while the mash water or the grain weight isn't BeerSmith's any more: it was worked out for
   BeerSmith's own, said in the strike water card's words */
function staleWords(K) {
  const F = K.F, w = F.water, g = F.grain;
  const wd = w.bs != null && w.now != null && w.now !== w.bs ? w.bs : null, gd = g.bs != null && g.now != null && g.now !== g.bs ? g.bs : null;
  const fig = [wd != null ? `${wd.toFixed(2)}${NB}${F.vu}` : "", gd != null ? `${gd.toFixed(1)}${NB}${F.mu} of grain` : ""].filter(Boolean).join(" and ");
  return fig && K.bs != null ? `BeerSmith's ${K.bs.toFixed(1)}${NB}${U} is for ${fig}.` : "";
}
/* the strike's row, laid out as the mash water's: its box; what it does, under it, as it's typed; where it comes from */
function strikeRowHTML(ed, s, label, locked) {
  const k = s._k, m = meta(s.type, label), o = origOf(ed, s), changed = !!o && !same(s.props[label], o.props[label]);
  return `<div class="row figrow${changed ? " chg" : ""}" id="r-${k}-${label}" data-s="${k}" data-p="${label}"><div class="lb"><label class="nm" for="i-${k}-${label}" id="n-${k}-${label}">${esc(m.n)}</label>${m.h ? `<p class="wh" id="wh-${k}-${label}">${esc(m.h)}</p>` : ""}<p class="ky">${esc(label)}</p></div>
    <div class="ct"><div class="figbox">${ctlHTML(s, label, s.props[label], locked)}</div>${strikeLineHTML(ed, s, label)}${strikeStHTML(ed, s, label)}<p class="why" id="need-${k}-${label}">${esc(needOf(s, label))}</p></div></div>`;
}
/* what the strike does, as the strike water card's editor says it: the dough-in MashIn's pre-heat, or that it heats to
   the rest; then BeerSmith's strike worked out for other figures, in the note colour. Nothing while it is blank, nor
   where it can't be worked out here: a strike of your own on a recipe without BeerSmith's figures */
function strikeLineHTML(ed, s, label) {
  const K = strikeOf(ed), v = num(s.props[label]), id = `sl-${s._k}`;
  if (K.si !== s || !K.mi || v == null) return `<p class="figl" id="${id}"></p>`;
  const t = K.pre(v), from = strikeFrom(v, K, s, label), nm = nameIn(K.mi);
  const does = t != null && t > K.rest + 0.05 ? `${nm} heats to ${t.toFixed(1)}${NB}${U} before the malt.` : t != null || from === "rest" ? `${nm} heats to the ${fmt(K.rest)}${NB}${U} rest.` : "";
  const sw = from === "beersmith" ? staleWords(K) : "";
  return `<p class="figl" id="${id}">${esc(does)}${sw ? `${does ? " " : ""}<span class="amb">${esc(sw)}</span>` : ""}</p>`;
}
/* where the strike comes from; what it was and UNDO, for a change not saved; BeerSmith's own with BEERSMITH'S, where it
   isn't the figure now and UNDO doesn't already go back to it */
function strikeStHTML(ed, s, label) {
  const K = strikeOf(ed), k = s._k, o = origOf(ed, s), v = num(s.props[label]), was = o ? num(o.props[label]) : null;
  const changed = !!o && !same(s.props[label], o.props[label]), from = strikeFrom(v, K, s, label), what = meta(s.type, label).n.toLowerCase();
  const says = !changed ? ({beersmith: "BeerSmith's strike.", check: "Adjusted for the grain on Brew Day, for this brew only.", rest: "The rest: the recipe has no BeerSmith strike.",
      yours: K.bs != null ? "Changed from BeerSmith's." : "Yours: the recipe has no BeerSmith strike."})[from] || ""
    : v == null ? "" : from === "beersmith" ? "BeerSmith's own, at SAVE." : K.bs != null ? "Changed from BeerSmith's." : "";
  const wasShown = changed ? shownValue(s, label, o.props[label]) : "";
  const undo = changed ? `<span class="was">was ${esc(wasShown)}</span><button type="button" class="lnk" data-undo="${k}" data-p="${label}" aria-label="Undo the ${esc(what)}, back to ${esc(wasShown)}">UNDO</button>` : "";
  const back = K.bs != null && from !== "beersmith" && !(changed && was != null && Math.abs(was - K.bs) < 0.05)
    ? `<span class="was">BeerSmith's: ${fmt(K.bs)}${NB}${U}</span><button type="button" class="lnk" data-strikebs="${k}" data-p="${label}" aria-label="The ${esc(what)} back to BeerSmith's ${fmt(K.bs)} ${U}">BEERSMITH'S</button>` : "";
  return `<p class="st" id="st-${k}-${label}">${says ? `<span class="from">${esc(says)}</span>` : ""}${undo}${back}</p>`;
}
/* the dough-in MashIn's pre-heat, under its rest, where it is over it: worked out from the strike, the mash water and
   the rest as they are typed */
function preLineHTML(ed, s) {
  const K = strikeOf(ed), p = K.mi === s ? preheatIn(K) : null;
  return `<p class="figl" id="pre-${s._k}">${p ? `Heats to ${p.t.toFixed(1)}${NB}${U} before the malt.` : ""}</p>`;
}
/* the note under a MashIn's grain probe, where its grain weight and mash water are the recipe's: with a pre-heat, the
   pre-heat comes first and the probe isn't used */
function grainNote(ed, s, K) {
  if (s === K.mi && K.S != null && K.pre(K.S) != null) return "While it has a pre-heat, the grain temperature probe isn't used.";
  return `With no grain temperature probe, it heats to the ${s === K.mi ? "rest" : "strike"} temperature only.`;
}
/* after a figure is typed or tapped: every line that follows it, on every plate, while the box being typed in keeps its
   focus and what is typed: the strike's row, the dough-in MashIn's pre-heat and its grain probe's note, the mash water's
   and the grain weight's rows, the sparge water left, and where the figures are said on other MashIns */
function paintFigs() {
  const ed = E();
  if (!ed) return;
  // a line is redrawn only where it says something else, so a button in it that is being pressed stays
  const put = (id, html) => { const n = document.getElementById(id); if (n && n.outerHTML !== html.replace(/\u00a0/g, "&nbsp;")) n.outerHTML = html; };
  const K = strikeOf(ed), F = K.F;
  if (K.si) {
    const s = K.si, p = K.prop, k = s._k, o = origOf(ed, s), row = $(`#r-${k}-${p}`);
    if (row) {
      row.classList.toggle("chg", !!o && !same(s.props[p], o.props[p]));
      put(`sl-${k}`, strikeLineHTML(ed, s, p)); put(`st-${k}-${p}`, strikeStHTML(ed, s, p));
      const nd = $(`#need-${k}-${p}`); if (nd) nd.textContent = needOf(s, p);
    }
  }
  if (K.mi) { put(`pre-${K.mi._k}`, preLineHTML(ed, K.mi)); const gn = $(`#gn-${K.mi._k}`); if (gn) gn.textContent = grainNote(ed, K.mi, K); }
  for (const f of FIG_KEYS) {
    const row = $(`#r-fig-${f}`);
    if (!row) continue;
    row.classList.toggle("chg", (ed.doc.figs || {})[f] != null);
    put(`fig-${f}-l`, figLineHTML(ed, f, F)); put(`st-fig-${f}`, figStHTML(ed, f, F));
    const box = $(`#fig-${f}`);
    if (box && box !== document.activeElement) box.value = F[f].now == null ? "" : String(F[f].now);
  }
  const rb = $("#fig-ratio");
  if (rb) {
    const r = ratioNow(F);
    if (rb !== document.activeElement) rb.value = r == null ? "" : String(+r.toFixed(2));
    rb.disabled = F.grain.now == null || st.link === "lost";
  }
  put("fig-left", figLeftHTML(ed, F));
  $$(".figelse").forEach(n => { const s = stepByKey(n.dataset.s); if (s) put(n.id, figsElsewhereHTML(ed, figHost(ed), s)); });
}
/* a figure's box typed in: the mash water, the grain weight, or the mash water as a ratio of the grain, which gives the
   mash water (with the dead space BeerSmith adds). What is typed stays in its box as typed until it is left (figTxt);
   blank or not a number over 0 is no change */
function figInput(f) {
  const ed = E(), k = f.dataset.fig, v = num(f.value), F = figsOf(ed);
  st.figTxt = {[k]: f.value};
  if (k === "ratio") {
    const g = F.grain.now, w = v != null && v > 0 && g != null ? waterForRatio(v, g, F.vu) : null;
    setFig(ed, "water", w == null ? null : w + F.dead);
  } else setFig(ed, k, v != null && v > 0 ? v : null);
  paintFigs(); paintCounts();
}
/* a new BrewStart: Ready by, with the HLT, its element and the Campden choice of the newest BrewStart, the water this
   recipe needs with the least the HLT keeps over its element and coil (else the newest BrewStart's: the last brew's,
   which is what the HLT heated, as it was), and as its water temperature BeerSmith's strike, else
   the rest of its mash in. The time is left for the brewer: it is the one thing only he knows, and SAVE waits for it.
   The day is Tomorrow from noon by CraftBeerPi's clock (the night before), Today before */
function brewStartProps(ed) {
  const L = ed ? live(ed) : [], src = newestBrewStart(), q = src ? src.s.props : {}, mi = L.find(s => s.type === "MashInStep");
  const w = recipeWater(recipeNumbers()), unit = D.UNIT === "F" ? "gal" : "L", bsT = beerSmithStrike(recipeNumbers()), least = hltLeast();
  const props = {Timing: "Ready by", Mode: st.clock >= "12:00" ? "Tomorrow" : "Today", StartDate: "", StartTime: "",
    Heat_Kettle: q.Heat_Kettle || hltOf(L), Ready_Temp: bsT != null ? bsT : mi && num(mi.props.Temp) != null ? mi.props.Temp : q.Ready_Temp ?? "",
    Volume: w ? Math.round((w.total + least.value) * 10) / 10 : q.Volume ?? "", Volume_Unit: w ? unit : q.Volume_Unit || unit, Grain_Temp: "", Heater_Watts: q.Heater_Watts ?? "",
    Campden_Reminder: q.Campden_Reminder || "No", NotifyBefore: ""};
  const got = [props.Heat_Kettle && `the ${nameOf(D.KETTLES, props.Heat_Kettle)}`, num(props.Heater_Watts) != null && `its ${fmt(num(props.Heater_Watts))} W element`,
    !w && num(props.Volume) != null && `${fmt(num(props.Volume))} ${props.Volume_Unit} of water, the last brew's`, props.Campden_Reminder === "Yes" && "the Campden reminder"].filter(Boolean);
  const from = src && got.length ? `Filled in from ${src.from}, the newest recipe with a BrewStart: ${andList(got)}.` : "No recipe has a BrewStart yet, so the element is blank.";
  const water = w ? ` The water, ${v1(w.total + least.value)} ${w.unit}, is what this recipe needs, worked out from the recipe file: ${v1(w.before)} ${w.unit} before the boil, ${v1(w.kept)} ${w.unit} the grain keeps (Grain absorption in Settings, ${w.rate})${w.lost ? `, ${v1(w.lost)} ${w.unit} lost under the mash` : ""}, and ${v1(least.value)} ${w.unit} the HLT keeps over its element and coil (${leastFrom(least, w.unit)}).`
    : num(props.Volume) == null ? " No water figure yet: Brew Day asks for it." : "";
  const temp = bsT != null ? ` The water temperature is BeerSmith's strike, ${fmt(bsT)} ${U}.`
    : mi && num(mi.props.Temp) != null ? ` The water temperature is the rest, ${nameIn(mi)}'s ${fmt(num(mi.props.Temp))} ${U}: the recipe has no BeerSmith strike.` : "";
  return {props, fill: `${from}${water}${temp}`};
}
const ymd = t => /^\d{4}-\d{2}-\d{2}$/.test(norm(t)) ? norm(t) : "";
/* how long until then, in words; on a simulator not at 1×, in real time too (Brew Day's BrewStart box, bsIn) */
function inWords(sec) {
  const m = Math.round(sec / 60), sc = speed();
  // how long it is keeps to one line ("in 9 h 48 min"), so the sentence breaks before it or after it
  const says = (sec < 60 ? "in under a minute" : m < 60 ? `in ${m} min` : `in ${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`).replace(/ /g, NB);
  if (sc === 1) return says;
  const real = sec / sc, rm = Math.round(real / 60);
  return `${says}, ${real < 60 ? "under a real minute" : rm < 90 ? `about ${rm} real minute${rm === 1 ? "" : "s"}` : `about ${Math.round(real / 3600)} real hours`} at ${sc}×`;
}
/* when a BrewStart's time comes, as the plugin works it out, on CraftBeerPi's clock: Today and Tomorrow count from when
   START is pressed, and a time that has passed by then starts nothing by itself. Worded as Brew Day's BrewStart box
   words it, with how long that is from now */
function whenHTML(ed, s) {
  const p = s.props || {}, t = hm(p.StartTime), mode = norm(p.Mode) || "Today", ready = readyBy(p);
  if (!t || (mode === "Date" && !ymd(p.StartDate))) return "";
  const today = cbDate(), iso = mode === "Date" ? ymd(p.StartDate) : mode === "Tomorrow" ? dayAfter(today) : today, day = dateAt(iso);
  const dw = `${WEEK[day.getDay()]} ${day.getDate()} ${MON[day.getMonth()]}`, tt = timeOfDay(t);
  const rel = iso === today ? "today" : iso === dayAfter(today) ? "tomorrow" : "";
  const left = (Date.parse(`${iso}T${t}:00`) - Date.parse(`${today}T${st.clock}:00`)) / 1000;
  if (left <= 0) return `<span class="late">${tt} ${rel || dw} has passed. For tomorrow morning, choose TOMORROW.</span>`;
  const when = `<b>${tt}</b>${rel ? ` ${rel},` : ""} ${dw}: ${inWords(left)}.`;
  const what = ready ? `the ${esc(nameOf(D.KETTLES, p.Heat_Kettle) || "HLT")}'s water is hot by ${when}` : `heating starts at ${when}`;
  return mode === "Date" ? `${what[0].toUpperCase()}${what.slice(1)}` : `With START pressed today, ${what}`;
}
/* what a BrewStart still needs before it can be saved, for a setting (said under it) or for the whole step (said by
   SAVE): the time always; the vessel and the element's watts for Ready by, which works out from them when to heat; the
   water temperature, which as the strike must be one MashIn takes */
function needOf(s, label) {
  if (s.type !== "BrewStart" || s._removed) return "";
  const p = s.props || {}, ready = readyBy(p);
  // what's typed but isn't a time is said once the box is left, not while it's being typed
  if (label === "StartTime" && !hm(p.StartTime)) return !norm(s._tt) ? "Needed: without a time, BrewStart can't start." : s._typing ? ""
    : TWELVE ? "That isn't a time: type it as 7, 7:30 or 730, and tap AM or PM." : "That isn't a time: type it as 7, 7:30 or 19:30.";
  if (label === "Ready_Temp") return num(p.Ready_Temp) == null ? "Needed: how hot to heat the water." : strikeRange(s);
  if (label === "StartDate" && p.Mode === "Date" && !ymd(p.StartDate)) return "Needed with DATE.";
  if (label === "Heat_Kettle" && shows(s, "Heat_Kettle") && !norm(p.Heat_Kettle)) return "Needed: the vessel to heat.";
  if (label === "Heater_Watts" && ready && num(p.Heater_Watts) == null) return "Needed for Ready by: it works out when to start heating from the element's watts.";
  return "";
}
/* what needs a look under a setting, in the note colour, holding nothing: BrewStart's HLT water more than the HLT holds,
   where the Hardware page gives its capacity, in Brew Day's words (screen.js hltOver) */
function warnOf(s, label) {
  if (s.type !== "BrewStart" || label !== "Volume") return "";
  const v = num(s.props.Volume), cap = hltHolds(), vu = norm(s.props.Volume_Unit) === "L" ? "L" : "gal";
  const c = cap == null ? null : vu === "L" && D.UNIT === "F" ? cap * GAL_L : cap;
  return v != null && c != null && v > c + 0.005 ? `${+v.toFixed(2)} ${vu} is more than the HLT holds: ${+c.toFixed(2)} ${vu}, on the Hardware page.` : "";
}
function needsWhy(ed) {
  if (!ed) return "";
  const words = {StartTime: "Set BrewStart's time first.", StartDate: "Give BrewStart its date first.", Heat_Kettle: "Choose BrewStart's vessel first.", Heater_Watts: "Give BrewStart the element's watts first.", Ready_Temp: "Give BrewStart's water temperature first."};
  const K = strikeOf(ed);
  for (const s of live(ed)) {
    // the strike is checked against the rest too, where only the rest changed
    if (s.type !== "BrewStart" || !(stepChange(ed, s).tag || (s === K.si && K.mi && stepChange(ed, K.mi).tag))) continue;
    for (const l of Object.keys(words)) if (needOf(s, l)) return l === "Ready_Temp" && num(s.props.Ready_Temp) != null ? "Bring BrewStart's water temperature into range first." : words[l];
  }
  return "";
}
// whether a setting shows: as the plugin's form shows it, any one of the kind's conditions for it is enough
function shows(s, label) {
  const c = ((CAT.KINDS[s.type] || {}).show || {})[label];
  return !c || c.some(cond => Object.entries(cond).every(([k, vals]) => vals.includes(norm((s.props || {})[k]))));
}

/* ---------- the frame: title bar, last event, tabs ---------- */
function paintFrame() {
  const nm = (QS.get("name") ?? D.BREWERY).trim() || "CraftBeerPi", br = $(".brand"), long = nm.length > LONG_NAME;
  $(".bname", br).textContent = nm;
  br.toggleAttribute("data-long", long);
  if (long) br.title = nm; else br.removeAttribute("title");
  document.title = `${nm} · ${st.page === "steps" ? "Brew Steps" : "Recipe Book"} (mockup)`;
  const bn = $("#banner"), lost = st.link === "lost";
  if (lost) { bn.dataset.tone = "alarm"; bn.innerHTML = `${ICON.warn}<span class="msg"><b>No connection</b>Controls are paused.</span>`; }
  else if (st.banner) { bn.dataset.tone = "prompt"; bn.innerHTML = `${ICON.bell}<span class="msg"><b>${esc(st.banner[0])}</b>${esc(st.banner[1])}</span><button type="button" class="act" data-bok>OK</button>`; }
  else { bn.dataset.tone = "ok"; bn.innerHTML = `${ICON.ok}<span class="msg">No alarms</span>`; }
  const e = st.events[0];
  $("#event").innerHTML = `<span class="line"><time>${timeOfDay(e[0], true)}</time>${esc(e[1])} · <span class="res ${e[3]}">${esc(e[2])}</span></span><button type="button" class="logbtn" data-log>LOG</button>`;
  $("#app").dataset.link = st.link;
  $("#link").dataset.link = st.link;
  $("#link-t").textContent = lost ? "No connection" : "Connected";
  const ho = $("#alloff");
  if (lost) { ho.setAttribute("aria-disabled", "true"); ho.dataset.why = PAUSED; } else { ho.removeAttribute("aria-disabled"); delete ho.dataset.why; }
  paintClock();
  $$(".tabs a").forEach(a => { if ((a.dataset.tab === "Recipe Book" && st.page === "book") || (a.dataset.tab === "Brew Steps" && st.page === "steps")) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
}
/* the title bar's clock: CraftBeerPi's time, and where its clock isn't the screen's, its date and speed, as Brew Day's
   title bar shows them (clockSet). The weekday and SPEED give way on a phone */
function paintClock() {
  const el = $("#clock"), g = clockTag(), t = timeOfDay(st.clock);
  if (!g) { el.removeAttribute("data-sim"); el.textContent = t; return; }
  const d = dateAt(cbDate()), sc = speed();
  const line = [g.other ? `<span class="lg">${WEEK[d.getDay()].toUpperCase()} </span>${d.getDate()} ${MON[d.getMonth()].toUpperCase()}` : "", g.fast ? `${sc}×<span class="lg"> SPEED</span>` : ""].filter(Boolean).join(" · ");
  const said = `CraftBeerPi's clock${g.other ? `, ${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}` : ""}${g.fast ? `, running ${sc} times as fast` : ""}`;
  el.innerHTML = `<span class="ct">${t}</span><span class="cd" aria-hidden="true">${line}</span><span class="sr">${said}</span>`;
  el.setAttribute("data-sim", "");
}
/* BrewStart's When settings say what CraftBeerPi's clock reads where it isn't the screen's, in the words of Brew Day's
   BrewStart box: TODAY, TOMORROW and the time in words are all by that clock, and the brewer is looking here, not at the
   title bar, while he sets the time */
function cbClockHTML() {
  const g = clockTag();
  if (!g) return "";
  const d = dateAt(cbDate()), sc = speed(), t = timeOfDay(st.clock);
  // a narrow screen breaks the tag only after a "·", never inside a part
  const seen = ["CraftBeerPi's clock", `${WEEK[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}, ${t}`, g.fast ? `${sc}× speed` : ""].filter(Boolean).map(x => x.replace(/ /g, NB)).join(`${NB}· `);
  const said = `CraftBeerPi's clock: ${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}, ${t}${g.fast ? `, running ${sc} times as fast` : ""}.`;
  return `<div class="cbbar"><p class="cbclk"><span class="seen" aria-hidden="true">${esc(seen)}</span><span class="sr">${esc(said)}</span></p></div>`;
}
// when the steps on Brew Day were loaded, on CraftBeerPi's clock, with the weekday when it isn't CraftBeerPi's today
const loadedAt = (L = st.loaded) => `${timeOfDay(L.at)}${L.day && L.day !== cbDate() ? NB + WEEK[dateAt(L.day).getDay()] : ""}`;
function event(text, res, cls) { st.events.unshift([st.clock + ":" + String(10 + (st.events.length * 7) % 49).padStart(2, "0"), text, res, cls]); }

/* ---------- buttons ---------- */
// a command button: label, its second line, and when it can't be used, why (said when it is tapped)
function cmd(cls, label, small, o = {}) {
  const why = o.why || (st.link === "lost" && o.live ? PAUSED : "");
  return `<button type="button" class="cmd${cls ? " " + cls : ""}${o.busy ? " busy" : ""}"${o.data || ""}${o.label ? ` aria-label="${esc(o.label)}"` : ""}${why ? ` aria-disabled="true" data-why="${esc(why)}"` : ""}>${label}${small != null && small !== "" ? `<small>${small}</small>` : ""}</button>`;
}
function loadBtn(file, where) {
  const r = book(file), pend = st.pend.load === file, rule = loadRule(), why = pend ? WAIT : rule.why || "";
  const small = where === "col" ? (pend ? "waiting for CraftBeerPi" : "onto Brew Day") : "";
  return cmd("", pend ? "LOADING…" : "LOAD", small, {busy: pend, why, data: ` data-load="${esc(file)}" data-from="${where}"`, label: pend ? `Loading ${r.name}` : `Load ${r.name} onto Brew Day`});
}
function lampChip(b) {
  return `<p class="lch" data-s="${b.state}"><span class="on">On Brew Day</span><span class="lm"><i aria-hidden="true"></i>${b.state === "finished" ? "FINISHED" : statusWords(b).split(" · ")[0]}</span>${b.state === "finished" ? "" : `<span class="st2">${statusWords(b).split(" · ")[1]}</span>`}</p>`;
}

/* ---------- the recipe column ---------- */
/* while a step is being moved (ed.mv), the rows only show where things are: the buttons are PUT IT HERE between them,
   one before each place the step can go, skipping the two beside it, where it already is */
function stepsListHTML(steps, o = {}) {
  const ed = o.ed, b = o.run ? brew() : null, mv = ed && ed.mv ? steps.find(s => s._k === ed.mv) : null;
  const L = ed ? live(ed) : steps, mi = mv ? L.indexOf(mv) : -1, free = ed ? firstFree(ed) : 0;
  const slot = g => {
    if (!mv || g < free || g === mi || g === mi + 1) return "";
    const n = g < mi ? g + 1 : g;
    return `<li class="slot"><button type="button" class="put" data-put="${g}" aria-label="Put ${esc(nameIn(mv))} here, as step ${n}">PUT IT HERE<small>as step ${n}</small></button></li>`;
  };
  const rows = steps.map((s, i) => {
    const v = stepView(s, o.pre && o.pre.mi === s ? o.pre.t : null), ch = ed ? stepChange(ed, s) : {tag: ""};
    let right;
    if (o.run) {
      right = s.status === "D" ? "✓ DONE" : s.status === "A" ? `<span class="run"><i aria-hidden="true"></i>RUNNING</span>${st.loaded.left != null && i === b.cur ? `<span class="left">${mmss(st.loaded.left)} LEFT</span>` : ""}`
        : (s.status === "S" || s.status === "E") ? "STOPPED" : '<i class="todo" aria-hidden="true"></i><span class="sr">to come</span>';
    } else right = esc(kindName(s.type).toUpperCase());
    if (s === mv) right += `<span class="tag">MOVING</span>`;
    else if (ch.tag) right += `<span class="tag${ch.tag === "removed" ? " gone" : ""}">${ch.tag === "new" ? "NEW" : ch.tag === "removed" ? "REMOVED" : ch.tag === "moved" ? "MOVED" : "CHANGED"}</span>`;
    const cur = !mv && o.cur && s._k && o.cur === s._k ? ' aria-current="true"' : "";
    const cls = `step${s.status === "D" && o.run ? " done" : ""}${ch.tag === "removed" ? " removed" : ""}${s === mv ? " moving" : ""}`;
    const inner = `<span class="n">${i + 1}</span><span class="t">${esc(v.n)}</span>${v.p ? `<span class="p">${esc(v.p)}</span>` : ""}${v.note ? `<span class="p">${esc(v.note)}</span>` : ""}<span class="s">${right}</span>${v.adds ? `<span class="adds">${v.adds.map(a => `<span>${typeof a[0] === "number" ? `${fmt(a[0])} min` : esc(a[0])}</span><span>${esc(a[1])}</span><span>${esc(a[2])}</span>`).join("")}</span>` : ""}`;
    const go = s._k || "i" + i, before = mv && !s._removed ? slot(L.indexOf(s)) : "";
    if (mv) return `${before}<li id="c-${go}"><div class="${cls}">${inner}</div></li>`;
    return `<li id="c-${go}"><button type="button" class="${cls}" data-go="${go}"${cur} aria-label="Step ${i + 1}, ${esc(v.n)}${v.p ? ", " + esc(v.p) : ""}. Open its settings">${inner}</button></li>`;
  }).join("") + slot(L.length);
  const offer = o.bsadd && !mv ? `<li class="bsrow"><button type="button" class="bsadd" data-bsadd><span class="n" aria-hidden="true">+</span><b>BrewStart</b><span class="d">Hot water by a set time · goes in as step 1</span></button></li>` : "";
  return `<ol class="steps${mv ? " moving" : ""}" id="steps" aria-label="Steps">${offer}${rows}</ol>`;
}
/* MOVE's bar, over the steps while one is moved: what moves, FIRST and LAST for the far moves that are the usual ones
   (BrewStart to the top, a forgotten step to the end), and CANCEL. It stays at the top of the screen as the steps scroll */
function moveBarHTML(ed) {
  const s = stepByKey(ed.mv), L = live(ed), i = L.indexOf(s), free = firstFree(ed);
  return `<div class="mvbar" id="mvbar" role="group" aria-labelledby="mv-t"><p id="mv-t">Moving <b>${esc(nameIn(s))}</b>, now step ${i + 1}. Tap <b>PUT IT HERE</b> where it goes.</p>
    <div class="rctl">${cmd("", "FIRST", `as step ${free + 1}`, {data: ` data-put="${free}"`, why: i === free ? `It is step ${free + 1} already.` : ""})}${cmd("", "LAST", `as step ${L.length}`, {data: ` data-put="${L.length}"`, why: i === L.length - 1 ? "It is the last step already." : ""})}${cmd("", "CANCEL", "leave it there", {data: " data-mvcancel"})}</div></div>`;
}
function colHTML() {
  if (st.page === "steps") return colStepsHTML();
  const r = st.open && book(st.open);
  if (!r) return `<h2>The Recipe Book is empty</h2><p class="rmeta">Import a recipe from BeerSmith or Brewfather, or write one with + NEW.</p>`;
  const ed = st.pane === "edit" ? st.ed : null, back = `<a href="#list" class="back" data-back="list">‹ All recipes</a>`;
  if (ed) {
    const d = ed.doc, n = changes(ed);
    return `${back}<h2>${esc(d.name || "No name yet")}</h2>
      <p class="rmeta">Changing the Recipe Book's copy${n ? ` · <b>${n} ${n === 1 ? "change" : "changes"} not saved</b>` : ""}</p>
      <div class="rctl">${cmd("", "+ STEP", "add one", {data: " data-addstep"})}${cmd("", "NAME", "and notes", {data: ' data-go="r"'})}${cmd("", "CLOSE", "back to the book", {data: " data-close"})}</div>
      ${st.ask && st.ask.kind === "leave" && narrow() ? leaveHTML() : ""}
      ${ed.mv ? moveBarHTML(ed) : ""}${d.steps.length ? stepsListHTML(d.steps, {ed, cur: ed.cur, bsadd: !hasBrewStart(d.steps), pre: preheatIn(strikeOf(ed))}) : `<p class="empty"><b>No steps yet</b>+ STEP adds the first.</p>`}`;
  }
  const b = brew(), on = isLoaded(r.file) && b.state !== "finished";
  const meta = on ? `<span class="on${b.state === "running" ? " run" : ""}">On Brew Day · ${statusWords(b).toLowerCase().replace("ready to start", "ready to start")}</span>`
    : `Recipe Book${r.imported_from ? ` · imported from ${esc(r.imported_from)}, ${dateWords(r.modified, true)}` : ` · changed ${dateWords(r.modified, true)}`}`;
  const first = on ? cmd("", "BREW DAY", b.state === "running" ? "running there" : b.state === "ready" && !b.begun ? "start it there" : "where it is", {data: " data-tabgo=\"Brew Day\""}) : loadBtn(r.file, "col");
  const ask = st.ask && st.ask.kind === "load" && st.ask.from === "col" ? loadAskHTML(st.ask.file) : "";
  return `${back}<h2>${esc(r.name)}</h2>
    <p class="rmeta">${meta}</p>
    ${r.desc ? `<p class="desc">${esc(r.desc)}</p>` : ""}
    <div class="rctl four">${first}${cmd("", "EDIT", "steps and name", {data: " data-edit"})}${cmd("", "COPY", "as a new recipe", {data: " data-copy"})}${cmd("", "COMPARE", "with another", {data: " data-compare", why: st.book.length < 2 ? "There's no other recipe to compare it with." : ""})}</div>
    ${ask}${offerHTML(r.file)}<p class="note" id="col-note">${esc(st.notes.col || "")}</p>
    ${stepsListHTML(r.steps, {bsadd: !hasBrewStart(r.steps), pre: preheatIn(strikeIn(r.steps, r.mash_numbers, null))})}`;
}
/* after SAVE on the recipe that is on Brew Day: Brew Day keeps the copy it loaded, so the page says so, and LOAD AGAIN
   brings the change across, by LOAD's own rules */
function offerHTML(file) {
  if (st.offer !== file || !isLoaded(file)) return "";
  const b = brew();
  if (b.state === "running" || b.begun) return `<p class="pnote">Brew Day keeps the copy it loaded at ${esc(loadedAt())}, without this change, while its brew goes on. The change is for next time.</p>`;
  return `<div class="pnote"><b>Brew Day still has the copy loaded at ${esc(loadedAt())}</b>, without this change. LOAD AGAIN to brew with it.<div class="acts">${loadBtnAgain(file)}</div></div>`;
}
function loadBtnAgain(file) {
  const pend = st.pend.load === file, rule = loadRule();
  return cmd("", pend ? "LOADING…" : "LOAD AGAIN", pend ? "waiting for CraftBeerPi" : "replaces Brew Day's copy", {busy: pend, why: pend ? WAIT : rule.why || "", data: ` data-load="${esc(file)}" data-from="col"`});
}
function loadAskHTML(file) {
  const r = book(file), L = st.loaded, b = brew(), kept = loadedInBook(), old = L.name ? `<b>${esc(L.name)}</b>` : "the steps on Brew Day";
  const text = b.begun
    ? `Load <b>${esc(r.name)}</b> in place of ${old}? It ${whereStopped()}${kept ? "" : ", and it isn't in the Recipe Book, so it can't be loaded again"}. CraftBeerPi forgets which steps are done. Kettles, pumps and timers stay as they are.`
    : `Load <b>${esc(r.name)}</b> in place of ${old}? ${L.name ? `${esc(L.name)} isn't` : "They aren't"} in the Recipe Book, so ${L.name ? "it" : "they"} can't be loaded again. SAVE TO BOOK on Brew Steps keeps ${L.name ? "it" : "them"}. Kettles, pumps and timers stay as they are.`;
  return `<div class="confirm" role="group" aria-labelledby="ask-t" id="ask"><p id="ask-t">${text}</p><div class="acts"><button type="button" class="yes" data-yes="load">Load instead</button><button type="button" data-no>${b.begun ? `Stay at step ${b.cur + 1}` : "Don't load"}</button></div></div>`;
}
function colStepsHTML() {
  const L = st.loaded, b = brew();
  if (!L || b.state === "none") return `<h2>No recipe loaded</h2><p class="rmeta">Brew Day is brewing by hand.</p>
    <div class="rctl two">${cmd("", "RECIPE BOOK", "choose one", {data: ' data-tabgo="Recipe Book"'})}${cmd("", "+ STEP", "build steps here", {data: " data-addstep"})}</div>`;
  ensureBs();
  const ed = st.bs, n = changes(ed), un = unloadRule();
  const pendU = st.pend.unload, pendB = st.pend.tobook;
  const ask = st.ask && (st.ask.kind === "unload" ? unloadAskHTML() : st.ask.kind === "tobook" ? toBookHTML() : "");
  return `<h2>${esc(L.name || "Steps with no name")}</h2>
    <p class="rmeta"><span class="on${b.state === "running" ? " run" : ""}">On Brew Day · ${statusWords(b).toLowerCase()}</span>${n ? ` · <b>${n} ${n === 1 ? "change" : "changes"} not saved</b>` : ""}</p>
    <div class="rctl">${cmd("", "BREW DAY", b.state === "running" ? "running there" : "start it there", {data: ' data-tabgo="Brew Day"'})}${cmd("", pendB ? "SAVING…" : "SAVE TO BOOK", pendB ? "waiting for CraftBeerPi" : "keep for next time", {busy: pendB, data: " data-tobook", why: pendB ? WAIT : n ? "SAVE your changes to the brew steps first, then keep them in the book." : "", live: true})}${cmd("", pendU ? "UNLOADING…" : "UNLOAD", pendU ? "waiting for CraftBeerPi" : "brew by hand", {busy: pendU, data: " data-unload", why: pendU ? WAIT : un.why || ""})}</div>
    ${ask || ""}<p class="note" id="col-note">${esc(st.notes.col || "")}</p>
    ${ed.mv ? moveBarHTML(ed) : ""}${stepsListHTML(ed.doc.steps, {ed, cur: ed.cur, run: true, bsadd: b.state === "ready" && !b.begun && !hasBrewStart(ed.doc.steps), pre: preheatIn(strikeOf(ed))})}
    ${ed.mv ? "" : cmd("addstep", "+ STEP", "add one to this brew", {data: " data-addstep"})}`;
}
function unloadRule() {
  if (st.link === "lost") return {why: PAUSED};
  if (st.pend.load || st.pend.unload) return {why: WAIT};
  const b = brew();
  if (b.state === "running") return {why: runningWhy()};
  return b.begun || !loadedInBook() ? {ask: true} : {};
}
/* UNLOAD's question, in the brew-day screen's words for its own UNLOAD, so both screens ask the same */
function unloadAskHTML() {
  const b = brew(), kept = loadedInBook();
  const text = b.begun
    ? `Unload the recipe and brew by hand? CraftBeerPi forgets it ${whereStopped()}${kept ? ". The Recipe Book keeps the recipe" : ", and the recipe isn't in the Recipe Book, so it can't be loaded again"}. Kettles, pumps and timers stay as they are.`
    : "Unload the recipe and brew by hand? It isn't in the Recipe Book, so it can't be loaded again. Kettles, pumps and timers stay as they are.";
  return `<div class="confirm" role="group" aria-labelledby="ask-t" id="ask"><p id="ask-t">${text}</p><div class="acts"><button type="button" class="yes" data-yes="unload">Unload</button><button type="button" data-no>${b.begun ? `Stay at step ${b.cur + 1}` : "Don't unload"}</button></div></div>`;
}
/* a brew step as CraftBeerPi's book_data() keeps it (server change 8): the recipe, not this brew. A BrewStart's day,
   which Brew Day sets as a date so that a START after midnight still means the same morning, goes in as Tomorrow with
   its time; its grain temperature goes in blank, as tonight's grain belongs to the brew. A strike that still holds the
   figure Brew Day's ADJUST STRIKE TO wrote (CraftBeerPi's USE) goes in as it was before the first adjustment
   (StrikeController.recipe_temps), as each brew's grain is different; BeerSmith's own strike, or one typed here or on
   Brew Day, goes in as it is */
function bookStep(s) {
  delete s.status;
  const u = st.loaded && st.loaded.use;
  if (u && s.type === u.type && s.props && num(s.props[u.prop]) != null && Math.abs(num(s.props[u.prop]) - u.value) < 0.05) s.props[u.prop] = u.was;
  if (s.type === "BrewStart" && s.props) {
    if (s.props.Mode === "Date") Object.assign(s.props, {Mode: "Tomorrow", StartDate: ""});
    s.props.Grain_Temp = "";
  }
  return s;
}
function toBookHTML() {
  const L = st.loaded, r = book(L.file);
  const today = dateAt(cbDate()), name = L.name ? `${L.name}, ${today.getDate()} ${MON[today.getMonth()]}` : "";
  return `<div class="confirm" role="group" aria-labelledby="ask-t" id="ask"><p id="ask-t">Keep these steps in the Recipe Book. ${r ? `<b>Replace ${esc(r.name)}</b> there, the copy they were loaded from, saved ${dateWords(r.modified, true)}? Or save them as a new recipe:` : "Save them as a new recipe:"}</p>
    <input class="fld" id="tb-name" value="${esc(name)}" placeholder="Its name" aria-label="The new recipe's name"><p class="note" id="tb-note">${esc(st.notes.tb || "")}</p>
    <div class="acts">${r ? `<button type="button" class="yes" data-yes="replace">Replace the book's copy</button>` : ""}<button type="button"${r ? "" : ' class="yes"'} data-yes="asnew">Save as new</button></div>
    <div class="acts three"><button type="button" data-no>Cancel</button></div></div>`;
}
function leaveHTML() {
  const ed = E(), n = changes(ed), to = st.ask.to;
  return `<div class="confirm" role="group" aria-labelledby="lv-t" id="ask"><p id="lv-t"><b>${esc(ed.doc.name)}</b> has ${n} ${n === 1 ? "change" : "changes"} not saved. ${to ? `Save ${n === 1 ? "it" : "them"} before opening ${esc(to)}?` : "Save them before closing?"}</p>
    <div class="acts"><button type="button" class="yes" data-yes="save-go">Save and go</button><button type="button" data-yes="drop-go">Go without saving</button></div><div class="acts three"><button type="button" data-no>Stay</button></div></div>`;
}

/* ---------- the tool row ---------- */
function toolHTML() {
  if (st.page === "steps") {
    const ed = st.bs, n = ed ? changes(ed) : 0;
    if (!st.loaded) return `<h1>Brew Steps<small>The steps of the recipe on Brew Day. None is loaded.</small></h1>`;
    return `<h1>Brew Steps<small>Brew Day's copy of ${esc(st.loaded.name)}, loaded at ${esc(loadedAt())}. Changes here are for this brew.</small></h1>${saveBtns(n, "for this brew")}`;
  }
  if (st.pane === "compare" && st.cmp && st.cmp.b) {
    const A = book(st.cmp.a), B = book(st.cmp.b), only = !!st.cmp.only;
    const seg = `<div class="seg cmpshow" role="radiogroup" aria-label="Show">${[["0", "EVERYTHING"], ["1", "ONLY DIFFERENCES"]].map(([v, t]) => `<button type="button" role="radio" aria-checked="${String((v === "1") === only)}" data-cmponly="${v}">${t}</button>`).join("")}</div>`;
    return `<h1>Comparing two recipes<small>${esc(A && B ? cmpSays(cmpModel(A, B)) : "")}</small></h1>${seg}<div class="btns ed nb">${cmd("", "CLOSE", "back to the book", {data: " data-cmpclose"})}</div>`;
  }
  if (st.pane === "edit") return `<h1>Changing a recipe<small>The Recipe Book's copy. Brew Day's isn't changed.</small></h1>${saveBtns(changes(st.ed), "in the Recipe Book")}`;
  if (st.pane === "import") return `<h1>Import a recipe<small>It goes into the Recipe Book. Brew Day isn't changed.</small></h1><div class="btns ed nb">${cmd("", "RECIPE BOOK", "back to the list", {data: " data-list"})}</div>`;
  if (st.pane === "copy") return `<h1>Copy a recipe<small>The copy is a new recipe in the book.</small></h1><div class="btns ed nb">${cmd("", "CANCEL", "", {data: " data-list"})}</div>`;
  if (st.pane === "new") return `<h1>A new recipe<small>It starts with no steps.</small></h1><div class="btns ed nb">${cmd("", "CANCEL", "", {data: " data-list"})}</div>`;
  return `<div class="find fi"><label for="q">Find a recipe</label><input id="q" type="search" autocomplete="off" spellcheck="false" value="${esc(st.q)}"><button type="button" class="clr" data-clear aria-label="Clear the search"${st.q ? "" : " hidden"}>CLEAR</button></div>
    <div class="btns">${cmd("", "+ NEW", "write one", {data: " data-new"})}${cmd("", "IMPORT", "from a file or Brewfather", {data: " data-import"})}</div>`;
}
function saveBtns(n, where) {
  const s = st.pend.save, need = !s && n ? needsWhy(E()) : "";
  return `<div class="btns ed sv">${cmd("", "UNDO", n ? `all ${n}` : "nothing yet", {data: " data-undoall", why: s ? WAIT : n ? "" : "Nothing to undo."})}${cmd("go", s ? "SAVING…" : "SAVE", s ? "waiting for CraftBeerPi" : need ? need.replace(/^./, c => c.toLowerCase()).replace(/\.$/, "") : n ? `${n} ${n === 1 ? "change" : "changes"}, ${where}` : "nothing to save yet", {busy: s, data: " data-save", why: s ? WAIT : !n ? "Nothing has changed yet: change a step, then SAVE." : need, live: true})}</div>`;
}

/* ---------- the right-hand side ---------- */
function workHTML() {
  if (st.pane === "compare" && st.cmp && st.cmp.b) return compareHTML();
  if (st.page === "steps") return platesHTML();
  if (st.pane === "edit") return platesHTML();
  if (st.pane === "import") return importHTML();
  if (st.pane === "copy" || st.pane === "new") return nameHTML();
  return bookHTML();
}
/* the book: a row per recipe, newest first, the numbers that tell recipes apart in fixed columns, LOAD at the end, or
   what the recipe on Brew Day is doing. FIND looks in names, where they came from, step names and additions */
function words() { return st.q.toLowerCase().split(/\s+/).filter(Boolean); }
function hay(r) { return [r.name, r.desc, r.imported_from, ...r.steps.map(s => `${s.name} ${kindName(s.type)}`), ...r.steps.flatMap(s => s.type === "BoilStep" ? additions(s.props).map(a => `${a[1]} ${a[2]}`) : [])].join(" \u0001 ").toLowerCase(); }
const hit = r => words().every(w => hay(r).includes(w));
function marked(text) {
  let h = esc(text);
  for (const w of words()) h = h.replace(new RegExp(`(${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi"), "<mark>$1</mark>");
  return h;
}
function hitLine(r) {
  const ws = words();
  if (!ws.length || ws.every(w => `${r.name} ${fromLine(r)}`.toLowerCase().includes(w))) return "";
  for (const s of r.steps) {
    if (s.type === "BoilStep") for (const a of additions(s.props)) { const t = `${a[2]} ${a[1]}`.trim(); if (ws.some(w => t.toLowerCase().includes(w))) return `<span class="hit">Boil: ${marked(t)} at ${typeof a[0] === "number" ? fmt(a[0]) + " min" : esc(a[0])}</span>`; }
    if (ws.some(w => (s.name || "").toLowerCase().includes(w))) return `<span class="hit">Step: ${marked(s.name)}</span>`;
  }
  return "";
}
function bookRowHTML(r) {
  const b = brew(), on = isLoaded(r.file) && b.state !== "finished", m = mashTemps(r.steps), bm = boilMin(r.steps);
  const pick = picking(), me = pick && st.cmp.a === r.file;
  const act = pick ? (me ? `<p class="cmpme">COMPARING<small>this one</small></p>` : `<button type="button" class="pk" data-cmppick="${esc(r.file)}" aria-label="Compare ${esc((book(st.cmp.a) || {}).name)} with ${esc(r.name)}">COMPARE<small>with this one</small></button>`)
    : on ? lampChip(b) : loadBtn(r.file, "row");
  const tap = !pick ? `data-open="${esc(r.file)}" aria-label="${esc(r.name)}: ${esc(bookLine(r.steps))}. Open it"` : me ? `data-cmpme aria-label="${esc(r.name)}: the recipe being compared"`
    : `data-cmppick="${esc(r.file)}" aria-label="${esc(r.name)}: ${esc(bookLine(r.steps))}. Compare with it"`;
  const ask = st.ask && st.ask.kind === "load" && st.ask.from === "row" && st.ask.file === r.file ? loadAskHTML(r.file) : "";
  const note = st.notes.row && st.notes.row.file === r.file ? `<p class="note">${esc(st.notes.row.text)}</p>` : "";
  return `<li class="bk" data-f="${esc(r.file)}"${st.open === r.file ? ' aria-current="true"' : ""}>
    <button type="button" class="bko" ${tap}>
      <span class="bn">${marked(r.name)}</span><span class="bs">${marked(fromLine(r))}</span>${hitLine(r)}<span class="sum">${esc(bookLine(r.steps))}</span>
      <span class="c n">${r.steps.length}</span><span class="c m">${m.length ? `${m.map(fmt).join(", ")} ${U}` : "–"}</span><span class="c b">${bm ? `${fmt(bm)} min` : "–"}</span><span class="c d">${esc(dateWords(r.modified))}</span>
    </button><div class="act">${act}</div>${ask}${note}</li>`;
}
function bookHTML() {
  const list = sorted().filter(hit), bar = picking() ? cmpBarHTML() : "";
  if (!st.book.length) return `<div class="nohit"><b>No recipes yet</b><p>Import one from BeerSmith (as a BeerXML file) or from Brewfather, or write one with + NEW. Every recipe you import stays here.</p><p class="pnote-acts">${cmd("", "IMPORT", "from a file or Brewfather", {data: " data-import"})}</p></div>`;
  if (!list.length) return `${bar}<div class="nohit"><b>Nothing matches “${esc(st.q)}”</b><p>FIND looks in recipe names, where they came from, step names and boil additions.</p></div>`;
  return `<div class="book">${bar}<div class="bkh" aria-hidden="true"><span>Recipe · newest first</span><span>Steps</span><span>Mash</span><span>Boil</span><span>Changed</span><span></span></div>
    <ul class="bkl" aria-label="Recipes, newest first">${list.map(bookRowHTML).join("")}</ul></div>`;
}

/* ---------- comparing two recipes ----------
   COMPARE, in the column, compares the recipe open there with one chosen from the book: st.cmp = {a, b, only}. The open
   one stays on the left, as the column is on the left. While the other is chosen, each row of the book offers COMPARE,
   as MOVE offers PUT IT HERE, and any other command ends the choosing. Then the two are side by side on the right: the
   water figures, the steps, each facing its counterpart, and the boil's additions, each by what is added. A difference is
   marked in blue, the "changed" of these pages, in a box with a blue edge, so it shows without its colour too; a step or
   an addition one recipe has and the other hasn't faces a dashed, empty place. ONLY DIFFERENCES hides what is the same,
   saying how much */
const nameKey = s => norm(s).toLowerCase().replace(/\s+/g, " ");
const picking = () => !!st.cmp && !st.cmp.b;
/* how alike two steps are, for lining them up: only steps of one kind face each other; the same name, a temperature
   within a degree (else five) and the same minutes make them likelier counterparts, so a rest renamed between versions
   still faces its counterpart at the same temperature */
function cmpScore(a, b) {
  if (a.type !== b.type) return 0;
  const p = a.props || {}, q = b.props || {}, tp = s => num(s.type === "BrewStart" ? (s.props || {}).Ready_Temp : (s.props || {}).Temp);
  const ta = tp(a), tb = tp(b);
  let sc = 2;
  if (nameKey(a.name) === nameKey(b.name)) sc += 1;
  if (ta != null && tb != null) sc += Math.abs(ta - tb) <= 1 ? 1 : Math.abs(ta - tb) <= 5 ? 0.5 : 0;
  if (num(p.Timer) != null && num(p.Timer) === num(q.Timer)) sc += 0.5;
  if (a.type === "NotificationStep" && norm(p.Notification) === norm(q.Notification)) sc += 1;
  return sc;
}
/* the two recipes' steps lined up in order, as pairs [a, b], null where one recipe has no step to face the other's: the
   pairing with the most likeness over all the steps, so one step added in the middle doesn't throw out the rest */
function alignSteps(A, B) {
  const n = A.length, m = B.length, S = A.map(a => B.map(b => cmpScore(a, b)));
  const best = Array.from({length: n + 1}, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    best[i][j] = Math.max(best[i + 1][j], best[i][j + 1], S[i][j] > 0 ? S[i][j] + best[i + 1][j + 1] : 0);
  const out = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (S[i][j] > 0 && best[i][j] === S[i][j] + best[i + 1][j + 1]) out.push([A[i++], B[j++]]);
    else if (best[i][j] === best[i + 1][j]) out.push([A[i++], null]);
    else out.push([null, B[j++]]);
  }
  while (i < n) out.push([A[i++], null]);
  while (j < m) out.push([null, B[j++]]);
  return out;
}
/* what a step's box says, part by part, so each part can be marked on its own: its figures, as the column says them */
function cmpParts(s, pre) {
  const p = s.props || {}, out = [];
  if (s.type === "BrewStart") {
    const rt = num(p.Ready_Temp), vol = num(p.Volume), tm = hm(p.StartTime);
    if (rt != null) out.push({k: "temp", t: `${fmt(rt)}${NB}${U}`});
    if (tm) out.push({k: "time", t: `${readyBy(p) ? "ready by" : "start at"} ${timeOfDay(tm)}`});
    if (vol != null && vol > 0) out.push({k: "vol", t: `${fmt(vol)}${NB}${p.Volume_Unit === "L" ? "L" : "gal"}`});
    return out;
  }
  const temp = num(p.Temp), t = num(p.Timer);
  if (s.type === "MashInStep" && pre != null) out.push({k: "temp", t: `${pre.toFixed(1)}${NB}${U}, then malt`});
  else if (temp != null) out.push({k: "temp", t: `${s.type === "SpargeStep" ? "water " : ""}${fmt(temp)}${NB}${U}`});
  if (t) out.push({k: "min", t: `${fmt(t)}${NB}min`});
  return out;
}
/* the settings a step's box doesn't show that differ between the two, each with both recipes' values: so nothing that
   differs is left out. A MashIn's own grain weight and mash water are the recipe's, compared under The water */
const CMP_SHOWN = {BrewStart: ["Ready_Temp", "StartTime", "Timing", "Volume", "Volume_Unit"], MashInStep: ["Grain_Kg", "Mash_Water"],
  NotificationStep: ["Notification"], BoilStep: ["First_Wort", "First_Wort_text"]};
function cmpOthers(a, b) {
  const p = a.props || {}, q = b.props || {}, skip = new Set(["Temp", "Timer", ...((CAT.KINDS[a.type] || {}).drop || []), ...(CMP_SHOWN[a.type] || [])]);
  return [...new Set([...Object.keys(p), ...Object.keys(q)])].filter(k => !skip.has(k) && !/^Hop_\d/.test(k) && !same(p[k], q[k]))
    .map(k => ({n: meta(a.type, k).n, a: shownValue(a, k, p[k]), b: shownValue(b, k, q[k])}));
}
/* a recipe's water figures, in the brewery's units: BeerSmith's from its import (mash_numbers), its MashIn's own grain
   weight where it has none, the strike in use (the strike water step's, else BeerSmith's) and BrewStart's HLT water.
   Each {parts, w: where it comes from}, null where the recipe has none */
const CMP_FIGS = [["grain", "Grain weight"], ["water", "Mash water"], ["strike", "Strike"], ["boil", "Before the boil"], ["hlt", "HLT water"]];
function cmpFigsOf(r) {
  const mn = r.mash_numbers && typeof r.mash_numbers === "object" ? r.mash_numbers : null, L = r.steps || [], vu = D.UNIT === "C" ? "L" : "gal";
  const mi = L.find(s => s.type === "MashInStep"), bs = L.find(s => s.type === "BrewStart");
  const kg = mn && num(mn.grain_kg) > 0 ? num(mn.grain_kg) : null, own = mi && num(mi.props.Grain_Kg) > 0 ? num(mi.props.Grain_Kg) : null;
  const g = roundTo(toShown("grain", kg ?? own, vu), 1), w = roundTo(toShown("water", mn && num(mn.infuse_l) > 0 ? num(mn.infuse_l) : null, vu), 2);
  const fg = mn && num(mn.for_grain_l) > 0 ? toShown("water", num(mn.for_grain_l), vu) : w, q = g != null && fg != null ? waterRatio(fg, vu, g) : null;
  const K = strikeIn(L, mn, null), S = K.S != null ? K.S : K.bs;
  const sw = K.S == null ? "BeerSmith's" : K.bs != null && Math.abs(K.S - K.bs) < 0.05 ? "BeerSmith's" : `${nameIn(K.si)}'s`;
  const boil = mn && num(mn.boil_l) > 0 ? toShown("water", num(mn.boil_l), vu) : null, hlt = bs && num(bs.props.Volume) > 0 ? num(bs.props.Volume) : null;
  return {mn, rows: {
    grain: g == null ? null : {parts: [{k: "v", t: `${g}${NB}${MU}`}], w: kg == null ? `${nameIn(mi)}'s own` : ""},
    water: w == null ? null : {parts: [{k: "v", t: volText(w, vu)}, ...(q != null ? [{k: "q", t: ratioText(q)}] : [])], w: ""},
    strike: S == null ? null : {parts: [{k: "v", t: `${fmt(S)}${NB}${U}`}], w: sw},
    boil: boil == null ? null : {parts: [{k: "v", t: `${boil.toFixed(1)}${NB}${vu}`}], w: ""},
    hlt: hlt == null ? null : {parts: [{k: "v", t: `${fmt(hlt)}${NB}${bs.props.Volume_Unit === "L" ? "L" : "gal"}`}], w: `${nameIn(bs)}'s`}}};
}
/* a recipe's boil additions, from its boil steps, as the column lists them */
function cmpAddsOf(r) {
  const out = [];
  (r.steps || []).forEach(s => { if (s.type === "BoilStep") additions(s.props || {}).forEach(a => out.push({min: a[0], name: a[1], amt: a[2]})); });
  return out;
}
const addAt = x => typeof x.min === "number" ? x.min : 1e9;
/* the two recipes' additions lined up by what is added: the same hop or addition faces itself, the earliest of each
   with the earliest; the earliest in the boil first */
function alignAdds(xa, xb) {
  const by = new Map(), put = (x, side) => { const k = nameKey(x.name); if (!by.has(k)) by.set(k, {a: [], b: []}); by.get(k)[side].push(x); };
  xa.forEach(x => put(x, "a")); xb.forEach(x => put(x, "b"));
  const rows = [], first = r => Math.max(...r.filter(Boolean).map(addAt));
  for (const {a, b} of by.values()) {
    a.sort((p, q) => addAt(q) - addAt(p)); b.sort((p, q) => addAt(q) - addAt(p));
    for (let i = 0; i < Math.max(a.length, b.length); i++) rows.push([a[i] || null, b[i] || null]);
  }
  return rows.sort((p, q) => first(q) - first(p));
}
const addParts = x => [{k: "min", t: typeof x.min === "number" ? `${fmt(x.min)}${NB}min` : "first wort"}, ...(x.amt ? [{k: "amt", t: x.amt}] : [])];
/* which parts of two boxes differ: a part only one has, or one saying something else */
function partDiffs(pa, pb) {
  const da = new Set(), db = new Set();
  new Set([...pa.map(x => x.k), ...pb.map(x => x.k)]).forEach(k => {
    const x = pa.find(y => y.k === k), y = pb.find(z => z.k === k);
    if (!x || !y || x.t !== y.t) { if (x) da.add(k); if (y) db.add(k); }
  });
  return [da, db];
}
/* the comparison, group by group: each row with both recipes' boxes (a, b; null where one has none), the parts that
   differ (da, db), and whether it differs at all (dif). A figure one recipe lacks isn't a difference: it can't be
   compared (unk), and the group says which recipe lacks BeerSmith's mash figures */
function cmpModel(A, B) {
  const groups = [], fa = cmpFigsOf(A), fb = cmpFigsOf(B), water = [];
  for (const [k, label] of CMP_FIGS) {
    const x = fa.rows[k], y = fb.rows[k];
    if (!x && !y) continue;
    const [da, db] = x && y ? partDiffs(x.parts, y.parts) : [new Set(), new Set()];
    water.push({kind: "fig", label, a: x, b: y, xa: x ? x.parts : [], xb: y ? y.parts : [], da, db, dif: !!(x && y) && (da.size + db.size > 0), unk: !x || !y});
  }
  const lacks = [!fa.mn && A.name, !fb.mn && B.name].filter(Boolean);
  groups.push({id: "water", h: "The water", rows: water, noun: ["figure", "figures"],
    note: lacks.length === 2 ? "Neither has BeerSmith's mash figures: import their BeerSmith files again to add them." : lacks.length ? `${lacks[0]} has no BeerSmith mash figures: import its BeerSmith file again to add them.` : ""});
  const pa = preheatIn(strikeIn(A.steps, A.mash_numbers, null)), pb = preheatIn(strikeIn(B.steps, B.mash_numbers, null));
  groups.push({id: "steps", h: "The steps", noun: ["step", "steps"], rows: alignSteps(A.steps, B.steps).map(([a, b]) => {
    const xa = a ? cmpParts(a, pa && pa.mi === a ? pa.t : null) : [], xb = b ? cmpParts(b, pb && pb.mi === b ? pb.t : null) : [];
    const [da, db] = a && b ? partDiffs(xa, xb) : [new Set(), new Set()];
    const name = !!(a && b) && nameKey(a.name) !== nameKey(b.name);
    const msg = !!(a && b) && a.type === "NotificationStep" && norm(a.props.Notification) !== norm(b.props.Notification);
    const others = a && b ? cmpOthers(a, b) : [];
    return {kind: "step", label: kindName((a || b).type), a, b, ia: a ? A.steps.indexOf(a) + 1 : 0, ib: b ? B.steps.indexOf(b) + 1 : 0, xa, xb, da, db, name, msg, others,
      dif: !a || !b || name || msg || da.size + db.size > 0 || others.length > 0};
  })});
  const adds = alignAdds(cmpAddsOf(A), cmpAddsOf(B)).map(([a, b]) => {
    const xa = a ? addParts(a) : [], xb = b ? addParts(b) : [], [da, db] = a && b ? partDiffs(xa, xb) : [new Set(), new Set()];
    return {kind: "add", label: (a || b).name, a, b, xa, xb, da, db, dif: !a || !b || da.size + db.size > 0};
  });
  if (adds.length) groups.push({id: "adds", h: "The boil's additions", rows: adds, noun: ["addition", "additions"]});
  return {groups, count: groups.reduce((n, g) => n + g.rows.filter(r => r.dif).length, 0)};
}
const cmpSays = M => M.count ? `${M.count} ${M.count === 1 ? "difference" : "differences"}, marked in blue.` : "No differences in their water figures, steps or additions.";
const mk = (t, on) => on ? `<mark class="df">${esc(t)}</mark>` : esc(t);
const partsHTML = (xs, marks) => xs.map(x => mk(x.t, marks.has(x.k))).join(`${NB}· `);
/* one recipe's box in a row: a figure, a step (its number in that recipe, its name, its figures, its message and any
   other setting that differs) or an addition; a dashed place where it has none */
function cmpCellHTML(r, side) {
  const s = r[side], xs = r["x" + side], mks = r["d" + side], cls = `cc${r.dif ? " dif" : ""}`;
  const sr = r.dif && s ? `<span class="sr"> ${r[side === "a" ? "b" : "a"] ? "Different from the other recipe." : "Only in this recipe."}</span>` : "";
  if (r.kind === "fig") return s ? `<td role="cell" class="${cls}"><span class="v">${partsHTML(xs, mks)}</span>${s.w ? `<span class="w">${esc(s.w)}</span>` : ""}${sr}</td>`
    : `<td role="cell" class="cc unk"><span class="v">–</span><span class="sr">Not in this recipe.</span></td>`;
  if (!s) return `<td role="cell" class="cc gap">Not in this recipe</td>`;
  if (r.kind === "add") return `<td role="cell" class="${cls}"><span class="v">${partsHTML(xs, mks)}</span>${sr}</td>`;
  const msg = s.type === "NotificationStep" && norm(s.props.Notification) ? unitText(s.props.Notification) : "";
  const others = r.others.map(o => `<span class="o">${esc(o.n)}: ${mk(side === "a" ? o.a : o.b, true)}</span>`).join("");
  return `<td role="cell" class="${cls} stp"><div class="cs"><span class="n">${side === "a" ? r.ia : r.ib}</span><div class="cb"><span class="t">${mk(s.name || kindName(s.type), r.name)}</span>${xs.length ? `<span class="p">${partsHTML(xs, mks)}</span>` : ""}${msg ? `<span class="m">${mk(msg, r.msg)}</span>` : ""}${others}</div></div>${sr}</td>`;
}
const cmpRowHTML = r => `<tr role="row" class="cr${r.dif ? " dif" : ""}"><th role="rowheader" scope="row" class="cl">${esc(r.label)}</th>${cmpCellHTML(r, "a")}${cmpCellHTML(r, "b")}</tr>`;
/* a group: its heading, what it lacks, its rows; with ONLY DIFFERENCES, how many are the same and hidden */
function cmpGroupHTML(g, only) {
  const shown = only ? g.rows.filter(r => r.dif) : g.rows, same = g.rows.filter(r => !r.dif && !r.unk).length;
  const notes = [g.note, only && same ? `${same} ${same === 1 ? g.noun[0] : g.noun[1]} the same, hidden.` : "", only && !g.rows.some(r => r.dif) && !same && !g.note ? "Nothing to compare." : ""].filter(Boolean);
  return `<tbody role="rowgroup" id="cg-${g.id}"><tr role="row" class="cgh"><th role="rowheader" scope="rowgroup" colspan="3">${esc(g.h)}</th></tr>${notes.map(t => `<tr role="row" class="cgn"><td role="cell" colspan="3">${esc(t)}</td></tr>`).join("")}${shown.map(cmpRowHTML).join("")}</tbody>`;
}
function cmpHeadHTML(r) {
  const n = r.steps.length, on = isLoaded(r.file) && brew().state !== "finished";
  const meta = `${r.imported_from ? `Imported from ${r.imported_from}, ${dateWords(r.modified, true)}` : `Changed ${dateWords(r.modified, true)}`} · ${n} ${n === 1 ? "step" : "steps"}${on ? " · on Brew Day" : ""}`;
  return `<th role="columnheader" scope="col" class="ch"><b>${esc(r.name)}</b><span>${esc(meta)}</span></th>`;
}
function compareHTML() {
  const A = book(st.cmp.a), B = book(st.cmp.b), back = `<a href="#recipe" class="back" data-back="recipe">‹ Recipe</a>`;
  if (!A || !B) return `${back}<div class="nohit"><b>One of the two isn't in the Recipe Book any more</b><p>It may have been deleted on another screen.</p></div>`;
  const M = cmpModel(A, B);
  return `${back}<section class="cmp" id="cmp" aria-label="Two recipes side by side"><table class="cmpt" role="table" id="cmpt"><caption class="sr">${esc(A.name)} on the left, ${esc(B.name)} on the right. ${esc(cmpSays(M))}</caption>
    <colgroup><col class="cl"><col><col></colgroup><thead role="rowgroup"><tr role="row"><td role="cell" class="cl"></td>${cmpHeadHTML(A)}${cmpHeadHTML(B)}</tr></thead>
    ${M.groups.map(g => cmpGroupHTML(g, !!st.cmp.only)).join("")}</table></section>`;
}
/* the bar over the book while the other recipe is chosen */
function cmpBarHTML() {
  const a = book(st.cmp.a);
  return `<div class="mvbar cmpbar" id="cmpbar" role="group" aria-labelledby="cmpbar-t"><p id="cmpbar-t">Comparing <b>${esc(a ? a.name : "")}</b> with another recipe. Tap <b>COMPARE</b> on the other one.</p>${cmd("", "CANCEL", "compare nothing", {data: " data-cmpcancel"})}</div>`;
}

/* ---------- plates: the recipe's name and notes, each step, + STEP, delete; on Brew Steps, an overview first ---------- */
function platesHTML() {
  if (st.page === "steps" && !st.loaded) return `<div class="plates"><section class="plate pick"><div class="phd"><h2>Nothing is loaded</h2><p class="sum">Brew Day is brewing by hand.</p></div><p class="lead">Choose a recipe in the <b>Recipe Book</b> and LOAD it, and its steps appear here. Or build steps here with + STEP: they run on Brew Day like a recipe's.</p></section>${E() && E().kinds ? kindsHTML() : ""}</div>`;
  const ed = E(), steps = ed.doc.steps, back = `<a href="#recipe" class="back" data-back="recipe">‹ Steps</a>`;
  let h = "";
  if (st.page === "steps") h += overviewHTML();
  else h += recipePlateHTML();
  h += steps.map((s, i) => stepPlateHTML(ed, s, i)).join("");
  if (ed.kinds) h += kindsHTML();
  if (st.page === "book") h += deletePlateHTML();
  return `${back}${st.ask && st.ask.kind === "leave" && !narrow() ? leaveHTML() : ""}<div class="plates" id="plates">${h}</div>`;
}
const pickCls = k => E() && E().pick === k ? " pick" : "";
function overviewHTML() {
  const L = st.loaded, b = brew();
  return `<section class="plate${pickCls("o")}" id="p-o" data-k="o" aria-labelledby="h-o"><div class="phd"><h2 id="h-o">This brew's steps</h2><p class="sum">Brew Day's copy of <b>${esc(L.name)}</b>, loaded at ${esc(loadedAt(L))} from the Recipe Book.</p></div>
    <p class="lead">Change a step here and SAVE: the change is for this brew. To keep it for next time, <b>SAVE TO BOOK</b>. The steps run on <b>Brew Day</b>, where START is held for a second.</p>
    ${b.state === "running" ? `<p class="lead">Step ${b.cur + 1}, ${esc(L.steps[b.cur].name)}, is running: CraftBeerPi doesn't change a step while it runs. The steps still to come can change.</p>` : ""}</section>`;
}
function recipePlateHTML() {
  const ed = st.ed, d = ed.doc;
  const row = (k, n, h, multi) => {
    const ch = norm(d[k]) !== norm(ed.orig[k]);
    return `<div class="row${ch ? " chg" : ""}" id="r-r-${k}" data-s="r" data-p="${k}"><div class="lb"><label class="nm" for="i-r-${k}" id="n-r-${k}">${n}</label>${h ? `<p class="wh">${h}</p>` : ""}<p class="ky">${k}</p></div>
      <div class="ct"><textarea class="fld" id="i-r-${k}" rows="1" data-s="r" data-p="${k}"${multi ? "" : ""}>${esc(d[k])}</textarea>${stHTML(ch, ed.orig[k], "r", k)}</div></div>`;
  };
  return `<section class="plate${pickCls("r")}" id="p-r" data-k="r" aria-labelledby="h-r"><div class="phd"><h2 id="h-r">Name and notes</h2><p class="sum">${d.steps.length} ${d.steps.length === 1 ? "step" : "steps"} · ${esc(bookLine(d.steps.filter(s => !s._removed)).split(" · ").slice(1).join(" · ") || "no mash or boil yet")}</p></div>
    <div class="part">${row("name", "Name", "As the Recipe Book, Brew Day and BrewScribe show it.")}${row("author", "Author", "Put on recipes you write or import: Settings, Recipe author.")}${row("desc", "Description", "A line or two of your own. Shown under the name in the book.", true)}</div></section>`;
}
// a changed row's status line: what it was, and UNDO
function stHTML(changed, was, k, label, wasShown) {
  if (!changed) return `<p class="st" id="st-${k}-${label}"></p>`;
  return `<p class="st" id="st-${k}-${label}"><span class="was">was ${esc(wasShown != null ? wasShown : norm(was) === "" ? "blank" : was)}</span><button type="button" class="lnk" data-undo="${k}" data-p="${label}">UNDO</button></p>`;
}
function stepPlateHTML(ed, s, i) {
  const kc = CAT.KINDS[s.type], ch = stepChange(ed, s), run = st.page === "steps" && isRunning(s), done = st.page === "steps" && s.status === "D";
  const L = live(ed), li = L.indexOf(s), free = firstFree(ed), begun = st.page === "steps" && s.status && s.status !== "I";
  // CraftBeerPi keeps every step up to the last one that has begun in its place, a step still to come among them too
  const held = st.page === "steps" && li < free;
  const moveWhy = begun ? "It has begun, so it stays where it ran." : held ? `${nameIn(L[free - 1])} has begun, so the steps above it stay where they are.`
    : L.length - free < 2 ? (free ? "It is the only step still to come." : "It is the only step.") : "";
  const tools = ch.tag === "removed" ? `<button type="button" class="lnk" data-unremove="${s._k}">UNDO</button>`
    : run ? "" : ed.mv === s._k ? `<button type="button" class="lnk" data-mvcancel>Cancel move</button>`
    : `<button type="button" class="lnk" data-move="${s._k}"${moveWhy ? ` aria-disabled="true" data-why="${esc(moveWhy)}"` : ""}>Move</button><button type="button" class="lnk" data-remove="${s._k}">${ch.tag === "new" ? "Drop it" : "Remove step"}</button>`;
  const head = `<div class="phd"><h2 id="h-${s._k}"><span class="n">${i + 1}</span>${esc(s.name || kindName(s.type))}</h2><div class="stools">${tools}</div>
    <p class="sum"><b>${esc(kindName(s.type))}</b>${kc ? ` · ${esc(kc.h)}` : " · A kind of step from a plugin."}${ch.moved && origOf(ed, s) ? ` Moved: it was step ${ed.orig.steps.indexOf(origOf(ed, s)) + 1}.` : ""}</p></div>`;
  if (ch.tag === "removed") return `<section class="plate removed${pickCls(s._k)}" id="p-${s._k}" data-k="${s._k}" aria-labelledby="h-${s._k}">${head}<p class="lead">Removed. It goes when you SAVE; UNDO keeps it.</p></section>`;
  const lockNote = run ? `<p class="pnote"><b>Running now.</b> CraftBeerPi doesn't change a step while it runs. To change it, STOP the brew on Brew Day first; or change the steps still to come.</p>`
    : done ? `<p class="pnote"><b>Done.</b> A change here counts only if the recipe is reset to step 1.</p>` : "";
  const moving = ed.mv === s._k ? `<p class="pnote mv">Moving it: tap <b>PUT IT HERE</b> in the steps where it goes, or FIRST or LAST above them.</p>` : "";
  const placed = ch.tag === "new" && s._where ? `<p class="pnote"><b>Went in as step ${li + 1}, ${esc(s._where)}.</b> MOVE puts it elsewhere.</p>` : "";
  const parts = kc ? kc.parts : [{rows: Object.keys(s.props || {})}];
  const K = strikeOf(ed), host = figHost(ed);
  const body = [{rows: ["name", "type"]}, ...parts].map(p => {
    // the recipe's grain weight and mash water: under BrewStart's water, beside its HLT water; on a MashIn in place of
    // its own Grain_Kg and Mash_Water, on the figures' plate or saying where they are
    const figPart = (s.type === "BrewStart" && p.fill) || (s.type === "MashInStep" && (p.rows || []).includes("Grain_Kg"));
    const labels = (p.rows || []).filter(l => shows(s, l) && !(figPart && s.type === "MashInStep" && (l === "Grain_Kg" || l === "Mash_Water")));
    const rowList = labels.map(l => s === K.si && l === K.prop ? strikeRowHTML(ed, s, l, run) : rowHTML(ed, s, l, run));
    if (figPart) {
      const figs = host === s ? figsHTML(ed) : s.type === "MashInStep" ? figsElsewhereHTML(ed, host, s) : "";
      const at = Math.max(labels.lastIndexOf("Volume"), labels.lastIndexOf("Volume_Unit"));
      rowList.splice(at >= 0 ? at + 1 : rowList.length, 0, figs);
    }
    const rows = p.adds ? addsHTML(ed, s, run) : rowList.join("");
    const when = p.when ? `<p class="whenl" id="when-${s._k}">${whenHTML(ed, s)}</p>` : "";
    const fill = p.fill && s._fill && ch.tag === "new" ? `<p class="pnote fill">${esc(s._fill)}</p>` : "";
    const grain = figPart && s.type === "MashInStep", note = grain ? grainNote(ed, s, K) : p.note;
    return `<div class="part">${p.h ? `<h3>${esc(p.h)}</h3>` : ""}${p.when ? cbClockHTML() : ""}${fill}${rows}${when}${note ? `<p class="foot"${grain ? ` id="gn-${s._k}"` : ""}>${esc(note)}</p>` : ""}</div>`;
  }).join("");
  return `<section class="plate${run ? " locked" : ""}${pickCls(s._k)}" id="p-${s._k}" data-k="${s._k}" aria-labelledby="h-${s._k}">${head}${lockNote}${moving}${placed}${body}</section>`;
}
function rowHTML(ed, s, label, locked) {
  const o = origOf(ed, s), isName = label === "name", isType = label === "type";
  // the dough-in MashIn's temperature is the rest: the strike is BrewStart's, and the pre-heat is said under it
  const rest = s.type === "MashInStep" && label === "Temp" && !!meta(s.type, label).rest && strikeOf(ed).mi === s;
  const m = isName ? {n: "Name", h: "As Brew Day, the event line and BrewScribe show it."} : isType ? {n: "Kind of step", h: "What it does. Changing it keeps the settings the new kind also has."} : rest ? meta(s.type, label).rest : meta(s.type, label);
  const v = isName ? s.name : isType ? s.type : (s.props || {})[label];
  const ov = !o ? undefined : isName ? o.name : isType ? o.type : (o.props || {})[label];
  const changed = !!o && !same(v, ov);
  const key = isName ? "name" : isType ? `type · ${s.type}` : label;
  const was = !changed ? null : isType ? kindName(ov) : isName ? ov : shownValue(s, label, ov);
  // a time box says what it reads, as it's typed now rather than picked
  const help = m.h && !isName && !isType && typeOf(s.type, label) === "time" ? `${m.h} ${TWELVE ? "Type it as 7, 7:30 or 730, and tap AM or PM." : "Type it as 7, 7:30 or 19:30."}` : m.h;
  return `<div class="row${changed ? " chg" : ""}" id="r-${s._k}-${label}" data-s="${s._k}" data-p="${label}"><div class="lb"><label class="nm" for="i-${s._k}-${label}" id="n-${s._k}-${label}">${esc(m.n)}</label>${help ? `<p class="wh" id="wh-${s._k}-${label}">${esc(help)}</p>` : ""}<p class="ky">${esc(key)}</p></div>
    <div class="ct">${ctlHTML(s, label, v, locked)}${rest ? preLineHTML(ed, s) : ""}${stHTML(changed, ov, s._k, label, was)}<p class="why" id="need-${s._k}-${label}">${esc(needOf(s, label) || warnOf(s, label))}</p></div></div>`;
}
function ctlHTML(s, label, v, locked) {
  const id = `i-${s._k}-${label}`, dis = locked ? " disabled" : "", data = ` data-s="${s._k}" data-p="${label}"`;
  if (label === "name") return `<textarea class="fld" id="${id}" rows="1"${data}${dis}>${esc(v)}</textarea>`;
  if (label === "type") {
    const known = Object.keys(CAT.KINDS);
    return `<select class="fld" id="${id}"${data}${dis}>${(known.includes(v) ? known : [v, ...known]).map(t => `<option value="${esc(t)}"${t === v ? " selected" : ""}>${esc(kindName(t))}</option>`).join("")}</select>`;
  }
  const t = typeOf(s.type, label), m = meta(s.type, label);
  if (Array.isArray(t)) {
    // a blank setting shows the choice the step takes for it (blankAs): a BrewStart saved with no Timing is Ready by
    const opts = m.opts ? Object.keys(m.opts) : t, cur = norm(v) === "" && m.blankAs ? m.blankAs : norm(v);
    return `<div class="seg" role="radiogroup" aria-labelledby="n-${s._k}-${label}" id="${id}">${opts.map(x => `<button type="button" role="radio" aria-checked="${String(cur === x)}" data-set="${esc(x)}"${data}${locked ? ' aria-disabled="true" data-why="Running now: CraftBeerPi doesn\'t change a step while it runs."' : ""}>${esc((m.opts || {})[x] || x)}</button>`).join("")}</div>`;
  }
  if (t === "kettle" || t === "sensor" || t === "actor") {
    const list = t === "kettle" ? D.KETTLES : t === "sensor" ? D.SENSORS : D.ACTORS;
    return `<select class="fld" id="${id}"${data}${dis}><option value=""${norm(v) === "" ? " selected" : ""}>${esc(m.blank || "None chosen")}</option>${list.map(x => `<option value="${esc(x.id)}"${x.id === v ? " selected" : ""}>${esc(x.name)}</option>`).join("")}</select>`;
  }
  if (t === "number") { const u = unitOf(m, s); return `<span class="numf"><input id="${id}" inputmode="decimal" autocomplete="off" value="${esc(norm(v))}"${data}${dis}${m.blank ? ` placeholder="${esc(m.blank)}"` : ""}>${u ? `<span>${esc(u)}</span>` : ""}</span>`; }
  if (t === "time") return timeCtl(s, label, v, locked);
  if (t === "date") return `<input class="fld" type="date" id="${id}" value="${esc(norm(v))}"${data}${dis}>`;
  return `<textarea class="fld" id="${id}" rows="1"${data}${dis}>${esc(norm(v))}</textarea>`;
}
/* a time of day, typed in a box and read by readTime(); with 12-hour times, AM and PM are two buttons beside it, as a
   phone's number keys have no letters. A box with no time yet shows AM: BrewStart's water is nearly always for the
   morning. What can't be read stays in the box as typed (_tt), and the step has no time until it can be */
function timeCtl(s, label, v, locked) {
  const id = `i-${s._k}-${label}`, t = hm(v), half = t ? halfOf(t) : s._half || "am";
  const why = locked ? ' aria-disabled="true" data-why="Running now: CraftBeerPi doesn\'t change a step while it runs."' : "";
  const box = `<input class="fld tmbox" id="${id}" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="${TWELVE ? "7:00" : "07:00"}" value="${esc(t ? boxText(t) : norm(s._tt))}" data-s="${s._k}" data-p="${label}" aria-describedby="wh-${s._k}-${label}"${locked ? " disabled" : ""}>`;
  if (!TWELVE) return box;
  const b = h => `<button type="button" role="radio" aria-checked="${String(half === h)}" data-half="${h}" data-s="${s._k}" data-p="${label}"${why}>${h.toUpperCase()}</button>`;
  return `<div class="tmf" role="group" aria-labelledby="n-${s._k}-${label}">${box}<div class="seg ampm" role="radiogroup" aria-label="AM or PM" id="${id}-half">${b("am")}${b("pm")}</div></div>`;
}
/* the boil's additions: one line each, minutes before the end and what to add; six at most, as the boil step has six
   reminders; and first wort */
function addsHTML(ed, s, locked) {
  const p = s.props, o = origOf(ed, s), used = [];
  for (let i = 1; i <= 6; i++) if (num(p[`Hop_${i}`]) != null || norm(p[`Hop_${i}_text`]) !== "") used.push(i);
  const dis = locked ? " disabled" : "";
  const line = i => {
    const ch = !!o && (!same(p[`Hop_${i}`], o.props[`Hop_${i}`]) || !same(p[`Hop_${i}_text`], o.props[`Hop_${i}_text`]));
    return `<li id="r-${s._k}-Hop_${i}" class="${ch ? "chg" : ""}"><span class="numf"><input id="i-${s._k}-Hop_${i}" inputmode="decimal" autocomplete="off" value="${esc(norm(p[`Hop_${i}`]))}" data-s="${s._k}" data-p="Hop_${i}" aria-label="Addition ${i}, minutes left in the boil"${dis}><span>min</span></span><textarea class="fld" rows="1" id="i-${s._k}-Hop_${i}_text" data-s="${s._k}" data-p="Hop_${i}_text" aria-label="Addition ${i}, what to add"${dis}>${esc(norm(p[`Hop_${i}_text`]))}</textarea><button type="button" class="lnk" data-rmadd="${i}" data-s="${s._k}"${locked ? ' aria-disabled="true" data-why="Running now: CraftBeerPi doesn\'t change a step while it runs."' : ""}>Remove</button></li>`;
  };
  const full = used.length >= 6;
  return `${used.length ? `<div class="addh" aria-hidden="true"><span>Minutes left</span><span>What to add</span><span></span></div><ul class="addl">${used.map(line).join("")}</ul>` : `<p class="foot">No additions yet.</p>`}
    <div class="addf">${cmd("", "+ ADDITION", full ? "six already" : `${6 - used.length} more possible`, {data: ` data-addadd="${s._k}"`, why: locked ? "Running now: CraftBeerPi doesn't change a step while it runs." : full ? "The boil step has six reminders. For a seventh, set a timer on Brew Day." : ""})}<span class="fx">Six at most: the boil step has six reminders.</span></div>
    ${rowHTML(ed, s, "First_Wort", locked)}${p.First_Wort === "Yes" ? rowHTML(ed, s, "First_Wort_text", locked) : ""}`;
}
function kindsHTML() {
  const ed = E();
  const groups = CAT.GROUPS.map(([g, name]) => {
    const ks = Object.keys(CAT.KINDS).filter(k => CAT.KINDS[k].g === g);
    return `<section aria-labelledby="kg-${g}"><h3 id="kg-${g}">${esc(name)}</h3><div class="kl">${ks.map(k => {
      const pl = ed ? naturalPlace(ed, k) : null;
      return `<button type="button" class="kind" data-kind="${k}"><b>${esc(CAT.KINDS[k].n)}</b><span>${esc(CAT.KINDS[k].h)}</span>${pl ? `<em>Goes in as step ${pl.at + 1}, ${esc(pl.where)}</em>` : ""}<small>${k}</small></button>`;
    }).join("")}</div></section>`;
  }).join("");
  return `<section class="plate pick${E() && E().landKinds ? " land" : ""}" id="p-kinds" data-k="kinds" aria-labelledby="h-kinds"><div class="phd"><h2 id="h-kinds">Add a step</h2><p class="sum">Choose what kind. It goes in where that kind belongs in a brew and opens for its settings; MOVE puts it elsewhere. Nothing is saved until SAVE.</p></div>
    <div class="kinds">${groups}</div><p class="addf">${cmd("", "CANCEL", "add nothing", {data: " data-kinds-close"})}</p></section>`;
}
function deletePlateHTML() {
  const r = book(st.ed.file);
  if (!r) return "";
  const asking = st.ask && st.ask.kind === "delete", pend = st.pend.del;
  const on = isLoaded(r.file) ? " Brew Day keeps its own copy until another recipe is loaded." : "";
  return `<section class="plate${pickCls("del")}" id="p-del" data-k="del" aria-labelledby="h-del"><div class="phd"><h2 id="h-del">Delete this recipe</h2><p class="sum">Takes it out of the Recipe Book. It asks first.</p></div>
    ${asking ? `<div class="confirm" role="group" aria-labelledby="del-t" id="ask"><p id="del-t">Delete <b>${esc(r.name)}</b> from the Recipe Book? This can't be undone.${on}</p><div class="acts"><button type="button" class="yes" data-yes="delete">${pend ? "Deleting…" : "Delete it"}</button><button type="button" data-no>Keep it</button></div></div>`
      : `<p class="addf">${cmd("del", "DELETE", "asks first", {data: " data-del", live: true})}</p>`}</section>`;
}

/* ---------- copy and new: a name first ---------- */
function nameHTML() {
  const copy = st.pane === "copy", r = copy && book(st.open), v = copy ? `${r.name} copy` : "";
  return `<a href="#list" class="back" data-back="list">‹ All recipes</a><div class="plates"><section class="plate pick" aria-labelledby="h-nm"><div class="phd"><h2 id="h-nm">${copy ? `Copy ${esc(r.name)}` : "A new recipe"}</h2><p class="sum">${copy ? "Every step comes with it. The copy opens so you can change it." : "It opens with no steps; + STEP adds the first."}</p></div>
    <div class="row"><div class="lb"><label class="nm" for="nm-in">Name</label><p class="wh">As the Recipe Book and Brew Day show it.</p></div><div class="ct"><input class="fld" id="nm-in" value="${esc(v)}" autocomplete="off"${copy ? "" : ' placeholder="Its name"'}><p class="note" id="nm-note">${esc(st.notes.nm || "")}</p></div></div>
    <p class="addf">${cmd("go", copy ? "MAKE THE COPY" : "MAKE IT", copy ? "and open it" : "and add its steps", {data: " data-make", live: true})}${cmd("", "CANCEL", "", {data: " data-list"})}</p></section></div>`;
}

/* ---------- importing ---------- */
function importHTML() {
  const I = st.imp, f = D.FILES[I.file], C = D.CONFIG;
  const rows = f ? f.recipes.map(x => {
    const busy = I.busy === x.id, got = I.result && I.result.ok && I.result.id === x.id;
    return `<li class="imr${got ? " got" : ""}"><span class="in">${esc(x.name)}</span>${book(x.file || "") ? "" : ""}<span class="is">${got ? "Imported" : inBook(x.name) ? "Its earlier import is in the book; importing replaces it" : "Not in the book yet"}</span>${cmd("", busy ? "IMPORTING…" : got ? "IMPORT AGAIN" : "IMPORT", busy ? "waiting for CraftBeerPi" : "into the book", {busy, why: busy ? WAIT : I.busy ? WAIT : "", data: ` data-imp="${x.id}"`, live: true, label: `Import ${x.name} into the Recipe Book`})}</li>`;
  }).join("") : "";
  const res = I.result ? resultHTML(I.result) : "";
  const fileH = f ? `<p class="fileh"><b>${esc(f.name)}</b><span>${f.kept ? "the last file sent, kept by CraftBeerPi" : "just sent"} · ${esc(f.kind)} · ${f.recipes.length} ${f.recipes.length === 1 ? "recipe" : "recipes"}</span></p><ul class="iml">${rows}</ul>` : "";
  const bf = I.bf ? bfHTML() : `<p class="pnote">Brewfather isn't set up here. To list your Brewfather recipes, add your <b>Brewfather user ID</b> and <b>API key</b> in Settings, under Recipes.<span class="acts">${cmd("", "SETTINGS", "Recipes", {data: ' data-tabgo="Settings"'})}</span></p>`;
  const uses = `<dl class="uses">
      <dt>Mash tun<small>Mash in and the rests heat it.</small></dt><dd>${esc(nameOf(D.KETTLES, C.MASH_TUN) || "None chosen")}<small>MASH_TUN</small></dd>
      <dt>Boil kettle<small>The boil, whirlpool and cooling happen in it.</small></dt><dd>${esc(nameOf(D.KETTLES, C.BoilKettle) || "None chosen")}<small>BoilKettle</small></dd>
      <dt>Boil temperature<small>The recipe file doesn't give one.</small></dt><dd>${fmt(C.steps_boil_temp)} ${U}<small>steps_boil_temp</small></dd>
      <dt>Whirlpool temperature<small>A BeerXML file never gives one. Set it before importing a recipe that wants another.</small></dt><dd>${fmt(C.steps_whirlpool_temp)} ${U}<small>steps_whirlpool_temp</small></dd>
      <dt>The sparge<small>Heats the sparge water and leaves the pumps to you.</small></dt><dd>A sparge step<small>steps_sparge</small></dd>
      <dt>Mash in and mash out<small>Added when the recipe has none.</small></dt><dd>${C.AddMashInStep === "Yes" ? "Mash in" : ""}${C.AddMashInStep === "Yes" && C.AddMashOutStep === "Yes" ? " and " : ""}${C.AddMashOutStep === "Yes" ? "mash out" : ""}<small>AddMashInStep, AddMashOutStep</small></dd></dl>
      <p class="addf">${cmd("", "SETTINGS", "change them", {data: ' data-tabgo="Settings"'})}</p>`;
  const over = st.dragOver ? " over" : "";
  return `<a href="#list" class="back" data-back="list">‹ All recipes</a><div class="plates">
    <section class="plate pick" id="p-file" aria-labelledby="h-file"><div class="phd"><h2 id="h-file">From a file</h2><p class="sum">A BeerXML file from BeerSmith or most brewing programs, an MMuM file, or a Kleiner Brauhelfer database.</p></div>
      ${res}
      <div class="drop${over}" id="drop"><p class="big">Drop a recipe file here</p><p class="or">or</p>${cmd("go", st.pend.upload ? "SENDING…" : "CHOOSE FILE", st.pend.upload ? "waiting for CraftBeerPi" : ".xml, .json or .sqlite", {busy: st.pend.upload, data: " data-choose", live: true})}</div>
      <p class="how"><b>From BeerSmith:</b> select the recipe in My Recipes, then File, Export Selected Items, BeerXML. One recipe a file is simplest.</p>
      ${fileH}
      <p class="how">IMPORT puts the recipe in your Recipe Book; Brew Day isn't changed until you LOAD it. Importing a recipe again under the same name replaces the earlier import, never a recipe you've changed or saved here.</p></section>
    <section class="plate pick" id="p-bf" aria-labelledby="h-bf"><div class="phd"><h2 id="h-bf">From Brewfather</h2><p class="sum">Your recipes in Brewfather's web app.</p></div>${bf}</section>
    <section class="plate pick" id="p-uses" aria-labelledby="h-uses"><div class="phd"><h2 id="h-uses">Imports use these settings</h2><p class="sum">What a recipe file can't say, CraftBeerPi takes from Settings as it imports.</p></div>${uses}</section></div>`;
}
const inBook = name => st.book.some(r => r.name === name && r.imported_from);
function resultHTML(R) {
  if (!R.ok) return `<div class="fail" role="alert"><b>Not imported</b><p>${esc(R.why)}</p><div class="acts">${cmd("", "SETTINGS", "Brewhouse", {data: ' data-tabgo="Settings"'})}</div></div>`;
  const r = book(R.file);
  return `<div class="impok" role="status">${ICON.tick}<p><b>Imported ${esc(r.name)}.</b> ${R.replaced ? "Its earlier import in the Recipe Book was replaced." : "It's in your Recipe Book, at the top."} ${narrow() ? "Open it to check its steps before you brew it." : "Check its steps on the left before you brew it."}</p><ul class="bkl">${bookRowHTML(r)}</ul></div>
    ${R.warn ? `<div class="warn" role="note"><b>${esc(R.warn[0])}</b><p>${esc(R.warn[1])}</p></div>` : ""}`;
}
function bfHTML() {
  const q = st.imp.bq.toLowerCase(), list = D.BREWFATHER.filter(x => x.name.toLowerCase().includes(q));
  return `<div class="bff"><div class="find"><label for="bq">Find</label><input id="bq" type="search" autocomplete="off" value="${esc(st.imp.bq)}" style="padding-left:70px"></div>${cmd("", "REFRESH LIST", "asks Brewfather again", {data: " data-bfre", live: true})}</div>
    <p class="fileh"><b>${D.BREWFATHER.length} recipes</b><span>from Brewfather, A to Z${q ? ` · ${list.length} match` : ""}</span></p>
    <ul class="iml">${list.map(x => `<li class="imr"><span class="in">${esc(x.name)}</span><span class="is">${inBook(x.name) || st.book.some(r => r.name === x.name) ? "In the book" : "Not in the book yet"}</span>${cmd("", "IMPORT", "into the book", {data: ` data-bfimp="${x.id}"`, live: true, label: `Import ${x.name} from Brewfather`})}</li>`).join("")}</ul>`;
}

/* ---------- drawing it all ---------- */
function render() {
  // comparing lasts while its pane is open; choosing the other recipe, while the book's list is
  if (st.cmp && (st.page !== "book" || (st.cmp.b ? st.pane !== "compare" : st.pane !== "list"))) st.cmp = null;
  paintFrame();
  $("#tool").innerHTML = toolHTML();
  $("#col").innerHTML = colHTML();
  $("#work").innerHTML = workHTML();
  $("#pane").setAttribute("aria-label", st.page === "steps" ? "This brew's steps" : st.pane === "edit" ? "The recipe's settings" : st.pane === "import" ? "Import a recipe" : st.pane === "compare" ? "Two recipes compared" : "Recipe Book");
  const ed = E(), n = ed ? changes(ed) : 0, bar = $("#savebar"), editing = st.page === "steps" ? !!st.loaded : st.pane === "edit";
  bar.hidden = !(editing && (n || st.pend.save));
  if (!bar.hidden) bar.innerHTML = `<p>${st.pend.save ? "Saving…" : `${n} ${n === 1 ? "change" : "changes"} not saved`}</p>${saveBtns(n, st.page === "steps" ? "for this brew" : "in the book")}`;
  $("#app").toggleAttribute("data-dirty", !bar.hidden);
  applyView();
  grow();
  fitPinned();
}
// the tool row's height where it sticks to the top of the window (701 to 1179 px), else 0
const stickTop = () => { const t = $("#tool"); return t && getComputedStyle(t).position === "sticky" ? t.offsetHeight : 0; };
/* what is pinned over the settings, for what is kept in view under it: the tool row where it sticks (--tool-h, which
   the clock band sticks under too), and a BrewStart's clock band (--band-h, on its part) */
function fitPinned() {
  document.documentElement.style.setProperty("--tool-h", stickTop() + "px");
  $$(".cbbar").forEach(b => b.parentElement.style.setProperty("--band-h", b.offsetHeight + "px"));
}
function applyView() {
  const m = $("#main");
  m.dataset.view = narrow() ? st.view : "split";
}
function grow() { $$("textarea.fld").forEach(t => { if (!t.getClientRects().length) return; t.style.height = "auto"; t.style.height = t.scrollHeight + 2 + "px"; }); }
// a change typed in a box: the row, the column's step and the counts follow, and the box keeps its focus
function paintEdit(k, label) {
  const ed = E();
  if (k === "r") {
    const ch = norm(ed.doc[label]) !== norm(ed.orig[label]), row = $(`#r-r-${label}`);
    if (row) { row.classList.toggle("chg", ch); $(`#st-r-${label}`).outerHTML = stHTML(ch, ed.orig[label], "r", label); }
  } else {
    const s = stepByKey(k), o = origOf(ed, s), row = $(`#r-${k}-${label}`);
    if (row && o) {
      if (/^Hop_\d(_text)?$/.test(label)) { const i = label.slice(4, 5); const li = $(`#r-${k}-Hop_${i}`); li.classList.toggle("chg", !same(s.props[`Hop_${i}`], o.props[`Hop_${i}`]) || !same(s.props[`Hop_${i}_text`], o.props[`Hop_${i}_text`])); }
      else {
        const v = label === "name" ? s.name : s.props[label], ov = label === "name" ? o.name : o.props[label], ch = !same(v, ov);
        row.classList.toggle("chg", ch);
        // the strike's row says where it comes from as well: paintFigs draws it
        const K = strikeOf(ed);
        if (!(K.si === s && K.prop === label)) $(`#st-${k}-${label}`).outerHTML = stHTML(ch, ov, k, label, ch ? (label === "name" ? ov : shownValue(s, label, ov)) : null);
      }
    }
    if (s.type === "BrewStart") { const w = $(`#when-${k}`), nd = $(`#need-${k}-${label}`); if (w) w.innerHTML = whenHTML(ed, s); if (nd) nd.textContent = needOf(s, label) || warnOf(s, label); }
    if (label === "name") { const h = $(`#h-${k}`); if (h) h.innerHTML = `<span class="n">${ed.doc.steps.indexOf(s) + 1}</span>${esc(s.name || kindName(s.type))}`; }
  }
  paintFigs();
  paintCounts();
}
/* after a change typed: the column, the tool row and the save bar follow, the column keeping its place */
function paintCounts() {
  const ed = E(), sc = $("#steps"), top = sc ? sc.scrollTop : 0;
  $("#col").innerHTML = colHTML();
  if ($("#steps")) $("#steps").scrollTop = top;
  $("#tool").innerHTML = toolHTML();
  const n = changes(ed), bar = $("#savebar");
  bar.hidden = !n;
  if (n) bar.innerHTML = `<p>${n} ${n === 1 ? "change" : "changes"} not saved</p>${saveBtns(n, st.page === "steps" ? "for this brew" : "in the book")}`;
  $("#app").toggleAttribute("data-dirty", !bar.hidden);
  fitPinned();
}

/* ---------- moving about ---------- */
function setCur(k) {
  const ed = E();
  if (!ed || ed.cur === k) return;
  ed.cur = k;
  $$(".col .step").forEach(b => b.dataset.go === k ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
  const c = $(`#c-${k}`), sc = $("#steps");
  if (c && sc && wide()) { const top = c.offsetTop - sc.offsetTop; if (top < sc.scrollTop || top + c.offsetHeight > sc.scrollTop + sc.clientHeight) sc.scrollTop = top - 8; }
}
// the plate nearest the top of the pane is the one the column marks as where you are
function spy() {
  const ed = E();
  if (!ed || narrow()) return;
  const pane = $("#pane"), top = wide() ? pane.getBoundingClientRect().top : 80, plates = $$("#plates > .plate");
  let cur = plates.length ? plates[0].dataset.k : null;
  for (const p of plates) if (p.getBoundingClientRect().top - top < 140) cur = p.dataset.k;
  // the delete box and + STEP's kinds aren't steps: while they are at the top, no step is marked
  if (cur) setCur(cur);
}
function land(el) { el.classList.remove("land"); void el.offsetWidth; el.classList.add("land"); setTimeout(() => el.classList.remove("land"), 1300); }
// the top of the part of the screen BrewStart's settings scroll in: the pane's from 1180 px; else under the tool row
// where it sticks, or the window's
const coverTop = () => wide() ? $("#pane").getBoundingClientRect().top : stickTop() ? $("#tool").getBoundingClientRect().bottom : 0;
/* while BrewStart's time is set, its time box (with AM and PM) stays in view, and so does what is said under it: the
   time in words, which shows a slip of twelve hours, or with no time yet what it needs. Where both don't fit, the box
   wins. The page scrolls as little as it can, clear of the sticky tool row and the pinned clock above, and of a phone's
   save bar and tabs below (their scroll margins in recipes.css), and doesn't leave When's heading cut in two. Called as
   When opens and after a key or a tap, never as a box is left: a scroll between a finger going down and coming up can
   put the tap on another control. A phone's on-screen keyboard covers the page without making it shorter, so the
   visual viewport is checked too */
function keepWhenInView(k) {
  const box = $(`#i-${k}-StartTime`);
  if (!box) return;
  const ctl = box.closest(".tmf") || box, sc = wide() ? $("#pane") : document.scrollingElement, was = sc.scrollTop;
  const said = [$(`#when-${k}`), $(`#need-${k}-StartTime`)].find(e => e && e.textContent.trim());
  if (said) said.scrollIntoView({block: "nearest"});
  ctl.scrollIntoView({block: "nearest"});
  const vv = window.visualViewport;
  if (vv && !wide()) {
    const over = (said || ctl).getBoundingClientRect().bottom + 12 - (vv.offsetTop + vv.height);
    const room = ctl.getBoundingClientRect().top - vv.offsetTop - parseFloat(getComputedStyle(ctl).scrollMarginTop);
    if (over > 0 && room > 0) sc.scrollTop += Math.min(over, room);
  }
  if (sc.scrollTop === was) return;
  // When's heading goes out of view whole rather than cut in two; the box is well below it, so stays in view
  const h = ctl.closest(".part").querySelector(":scope > h3"), top = coverTop(), r = h && h.getBoundingClientRect();
  if (r && r.top < top - 1 && r.bottom > top + 1) sc.scrollTop += r.bottom - top;
}
/* a new BrewStart opens at its When settings with its time box ready: the time is the one thing only the brewer knows.
   The column (or, one thing at a time, the way back) still says where it went */
function showWhen(k) {
  jump(k);
  const t = $(`#r-${k}-Timing`), part = t && t.closest(".part"), f = $(`#i-${k}-StartTime`);
  if (!part) return;
  const put = () => {
    if (wide()) { const pane = $("#pane"); pane.scrollTop += part.getBoundingClientRect().top - pane.getBoundingClientRect().top - 8; }
    else window.scrollTo(0, part.getBoundingClientRect().top + scrollY - (stickTop() ? stickTop() + 16 : 8));
  };
  put();
  if (f) { f.focus({preventScroll: true}); put(); }
  keepWhenInView(k);
}
function jump(k) {
  const ed = E();
  if (!ed) return;
  if (narrow()) { ed.pick = k; ed.cur = k; st.view = "plate"; render(); window.scrollTo(0, 0); return; }
  setCur(k);
  const p = $(`#p-${k}`);
  if (!p) return;
  if (wide()) { const pane = $("#pane"); pane.scrollTop = p.offsetTop - pane.offsetTop - 8; }
  else window.scrollTo({top: p.getBoundingClientRect().top + scrollY - ($("#tool").offsetHeight + 16)});
  land(p);
  ed.cur = k;
  $$(".col .step").forEach(b => b.dataset.go === k ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
}
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 4000);
}
function say(where, file, text) {
  if (where === "row") st.notes.row = {file, text}; else st.notes.col = text;
  render();
  // the note goes by itself; only the note, so nothing being typed elsewhere loses its place
  clearTimeout(say.t); say.t = setTimeout(() => { st.notes = {}; $$(".col .note, .bk .note").forEach(n => { n.textContent = ""; }); }, 6000);
}
const later = f => setTimeout(f, 900);

/* ---------- commands ---------- */
function pressLoad(file, from) {
  const rule = loadRule();
  if (rule.why) return say(from, file, rule.why);
  if (rule.ask) { st.ask = {kind: "load", file, from}; render(); const a = $("#ask"); if (a) a.scrollIntoView({block: "nearest"}); return; }
  doLoad(file);
}
function doLoad(file) {
  st.ask = null; st.pend.load = file; render();
  later(() => {
    delete st.pend.load;
    const r = book(file);
    loadFrom(file, "ready", 0);
    st.loaded.at = st.clock; st.loaded.day = cbDate();
    st.bs = null; st.offer = null;
    event(`${r.name} loaded`, "confirmed", "ok");
    $("#sr").textContent = `${r.name} loaded onto Brew Day, ready to start.`;
    render();
  });
}
function pressUnload() {
  const rule = unloadRule();
  if (rule.why) return say("col", null, rule.why);
  if (rule.ask) { st.ask = {kind: "unload"}; return render(); }
  doUnload();
}
function doUnload() {
  st.ask = null; st.pend.unload = true; render();
  later(() => { delete st.pend.unload; const n = st.loaded.name || "The steps"; st.loaded = null; st.bs = null; event(`${n} unloaded: Brew Day is brewing by hand`, "confirmed", "ok"); render(); });
}
function save() {
  const ed = E();
  if (!ed || !changes(ed) || st.pend.save) return;
  const need = needsWhy(ed);
  if (need) return toast(need);
  st.pend.save = true; render();
  later(() => {
    delete st.pend.save;
    const figs = figChanges(ed) ? {mn: figNumbersSaved(ed), keys: Object.keys(ed.doc.figs)} : null;
    const keep = ed.doc.steps.filter(s => !s._removed).map(s => { const c = clone(s); for (const x of ["_moved", "_where", "_fill", "_tt", "_half", "_base", "_typing"]) delete c[x]; return c; });
    // a MashIn's own copy of a figure changed goes, as it reads the recipe's: on Brew Steps only the steps still to come
    if (figs) keep.forEach(s => { if (s.type === "MashInStep" && (st.page !== "steps" || s.status === "I")) figs.keys.forEach(k => { if (norm(s.props[FIG[k].prop]) !== "") s.props[FIG[k].prop] = ""; }); });
    ed.doc.steps = keep; ed.doc.figs = {}; st.figTxt = null;
    if (figs) { if (st.page === "steps") st.loaded.mash_numbers = figs.mn; else book(ed.file).mash_numbers = figs.mn; }
    if (st.page === "steps") {
      st.loaded.steps = keep.map(s => { const c = clone(s); delete c._k; return c; });
      ed.orig = clone(ed.doc);
      event(`${st.loaded.name}: brew steps saved for this brew`, "confirmed", "ok");
    } else {
      const r = book(ed.file);
      Object.assign(r, {name: ed.doc.name, author: ed.doc.author, desc: ed.doc.desc, steps: keep.map(s => { const c = clone(s); delete c._k; return c; }), modified: fileNow()});
      delete r.imported_from;
      ed.orig = clone(ed.doc);
      event(`${r.name} saved in the Recipe Book`, "confirmed", "ok");
      if (isLoaded(r.file)) st.offer = r.file;
    }
    render();
  });
}
function closeEdit(to) {
  if (dirty()) { st.ask = {kind: "leave", to: to && to.name}; st.leaveTo = to || null; render(); const a = $("#ask"); if (a) { a.scrollIntoView({block: "nearest"}); $(".yes", a).focus(); } return; }
  st.ed = null; st.pane = "list"; st.ask = null;
  if (to && to.file) st.open = to.file;
  st.view = narrow() ? "recipe" : st.view;
  render();
}
function setProp(k, label, value) {
  const ed = E();
  if (k === "r") ed.doc[label] = value;
  else {
    const s = stepByKey(k);
    if (label === "name") s.name = value;
    else if (label === "type") {
      // a new kind keeps the settings it shares with the old one: its vessel, probe, temperature, minutes
      const types = CAT.TYPES[value] || {}, props = value === "BrewStart" ? brewStartProps(E()).props : {...(CAT.START[value] || {})};
      Object.keys(types).forEach(l => { if (norm(s.props[l]) !== "") props[l] = s.props[l]; });
      s.type = value; s.props = props;
    } else s.props[label] = value;
  }
}

/* ---------- input ---------- */
document.addEventListener("click", e => {
  const b = e.target.closest("button, a");
  if (!b) return;
  const ds = b.dataset;
  if (b.closest("#mock")) return;
  if (b.getAttribute("aria-disabled") === "true") {
    e.preventDefault();
    if (ds.load) return say(ds.from, ds.load, ds.why);
    if ("unload" in ds || "tobook" in ds) return say("col", null, ds.why);
    return toast(ds.why || "Not now.");
  }
  // moving a step lasts for one placing: any other command ends it first, as CANCEL would
  const em = E();
  if (em && em.mv && ds.put === undefined && !("mvcancel" in ds) && !ds.move) em.mv = null;
  // choosing the recipe to compare with lasts for one choice, as a move does: any other command ends it
  // (a command that draws nothing new, such as the tab already open, still takes the bar away)
  if (picking() && !ds.cmppick && !("cmpme" in ds) && !("cmpcancel" in ds) && !("clear" in ds) && !("compare" in ds)) {
    st.cmp = null;
    queueMicrotask(() => { if (!st.cmp && $("#cmpbar")) render(); });
  }
  if (ds.tab) {
    e.preventDefault();
    if (ds.tab === "Recipe Book" || ds.tab === "Brew Steps") {
      const pg = ds.tab === "Recipe Book" ? "book" : "steps";
      if (pg === st.page) return;
      if (dirty()) return toast("Mockup: with changes not saved, the page asks first, as Settings does: SAVE AND GO, GO WITHOUT SAVING or STAY.");
      st.page = pg; st.ask = null; st.view = pg === "steps" ? "recipe" : "list";
      if (pg === "steps") { st.bs = null; ensureBs(); }
      return render();
    }
    if (ds.tab === "BrewScribe") return toast("Mockup: this opens BrewScribe in a browser tab of its own.");
    return toast(`Mockup: this would open ${ds.tab}.${ds.tab === "Brew Day" ? " Its OTHER RECIPE list uses the same rows and LOAD." : ""}`);
  }
  if (ds.tabgo) return toast(`Mockup: this would open ${ds.tabgo}.`);
  if ("log" in ds) return toast("Mockup: LOG lists the last eight events, as on the brew-day screen.");
  if ("bok" in ds) { st.banner = null; return paintFrame(); }
  if (b.id === "alloff") return toast("Mockup: ALL OFF works here exactly as on the brew-day screen.");
  if (ds.back) {
    e.preventDefault();
    if (ds.back === "list") { if (st.pane === "edit") return closeEdit(); st.view = "list"; st.pane = "list"; return render(); }
    if (st.pane === "compare") { st.cmp = null; st.pane = "list"; }
    st.view = "recipe"; if (E()) E().pick = null; render(); return window.scrollTo(0, 0);
  }
  if ("compare" in ds) {
    st.cmp = {a: st.open, b: null, only: !!(st.cmp && st.cmp.only)}; st.pane = "list"; st.view = "list"; st.ask = null;
    render();
    $("#sr").textContent = `Comparing ${book(st.open).name} with another recipe: tap COMPARE on the other one.`;
    return requestAnimationFrame(() => { const p = $("#cmpbar .cmd"); if (p) p.focus({preventScroll: true}); if (narrow()) window.scrollTo(0, 0); });
  }
  if (ds.cmppick) { if (!picking()) return render(); st.cmp.b = ds.cmppick; st.pane = "compare"; st.view = "plate"; render(); $("#pane").scrollTop = 0; return window.scrollTo(0, 0); }
  if ("cmpme" in ds) return picking() ? toast("That's the recipe you're comparing. Tap COMPARE on the other one.") : render();
  if ("cmpcancel" in ds) { st.cmp = null; if (narrow()) st.view = "recipe"; return render(); }
  if ("cmpclose" in ds) { st.cmp = null; st.pane = "list"; st.view = narrow() ? "recipe" : "list"; return render(); }
  if (ds.cmponly !== undefined) { if (!st.cmp) return render(); st.cmp.only = ds.cmponly === "1"; render(); const nb = $(`.cmpshow [data-cmponly="${ds.cmponly}"]`); if (nb) nb.focus({preventScroll: true}); return; }
  if (ds.open) {
    if (st.pane === "edit" && st.ed && st.ed.file !== ds.open) return closeEdit({file: ds.open, name: book(ds.open).name});
    st.open = ds.open; st.ask = null; st.notes = {}; st.offer = st.offer === ds.open ? st.offer : null;
    if (narrow()) st.view = "recipe";
    render();
    if (!narrow()) { const c = $("#col"); c.scrollTop = 0; }
    return window.scrollTo(0, narrow() ? 0 : scrollY);
  }
  if (ds.load) return pressLoad(ds.load, ds.from);
  if (ds.yes) {
    const a = st.ask;
    if (ds.yes === "load") return doLoad(a.file);
    if (ds.yes === "unload") return doUnload();
    if (ds.yes === "delete") {
      st.pend.del = true; render();
      return later(() => { const r = book(st.ed.file); st.book = st.book.filter(x => x !== r); delete st.pend.del; st.ask = null; st.ed = null; st.pane = "list"; st.open = sorted()[0] ? sorted()[0].file : null; st.view = "list"; event(`${r.name} deleted from the Recipe Book`, "confirmed", "ok"); render(); });
    }
    if (ds.yes === "replace" || ds.yes === "asnew") {
      const nm = norm(($("#tb-name") || {}).value);
      if (ds.yes === "asnew" && !nm) { st.notes.tb = "Give it a name first: the Recipe Book lists recipes by name."; render(); const f = $("#tb-name"); return f && f.focus(); }
      st.ask = null; st.notes = {}; st.pend.tobook = true; render();
      // CraftBeerPi keeps the steps as a book recipe and records it as where the steps on Brew Day came from (server
      // change 4), so LOAD and UNLOAD know they can be loaded again
      return later(() => {
        delete st.pend.tobook;
        const steps = clone(st.loaded.steps).map(bookStep);
        const mn = st.loaded.mash_numbers ? clone(st.loaded.mash_numbers) : undefined;
        if (ds.yes === "replace") { const r = book(st.loaded.file); Object.assign(r, {steps, modified: fileNow()}, mn ? {mash_numbers: mn} : {}); delete r.imported_from; event(`${r.name} replaced in the Recipe Book`, "confirmed", "ok"); }
        else { const f = "new" + (KEY++); st.book.push({file: f, name: nm, author: D.CONFIG.AUTHOR, steps, modified: fileNow(), mash_numbers: mn}); st.loaded.file = f; st.loaded.name = nm; if (st.bs) st.bs.doc.name = st.bs.orig.name = nm; event(`${nm} saved in the Recipe Book`, "confirmed", "ok"); }
        render();
      });
    }
    if (ds.yes === "save-go" || ds.yes === "drop-go") {
      const to = st.leaveTo;
      if (ds.yes === "save-go") { save(); return later(() => setTimeout(() => { st.ask = null; st.ed = null; st.pane = "list"; if (to && to.file) st.open = to.file; render(); }, 50)); }
      st.ask = null; st.ed = null; st.pane = "list"; if (to && to.file) st.open = to.file; return render();
    }
  }
  if ("no" in ds) { st.ask = null; return render(); }
  if ("edit" in ds) { startEdit(st.open); if (narrow()) st.view = "recipe"; render(); return; }
  if (ds.go) {
    if (st.page === "book" && st.pane !== "edit") { startEdit(st.open, ds.go === "r" ? "r" : null); render(); const r = book(st.open); const i = +String(ds.go).replace("i", ""); const k = ds.go === "r" ? "r" : st.ed.doc.steps[i] ? st.ed.doc.steps[i]._k : "r"; return requestAnimationFrame(() => jump(k)); }
    if (st.page === "steps") ensureBs();
    return jump(ds.go);
  }
  if ("close" in ds) return closeEdit();
  if ("copy" in ds) { st.pane = "copy"; st.view = "plate"; render(); const f = $("#nm-in"); if (f) { f.focus(); f.select(); } return; }
  if ("new" in ds) { st.pane = "new"; st.view = "plate"; render(); const f = $("#nm-in"); if (f) f.focus(); return; }
  if ("list" in ds) { st.pane = "list"; st.view = "list"; st.ed = null; return render(); }
  if ("make" in ds) {
    const nm = $("#nm-in").value.trim();
    if (!nm) { st.notes.nm = "Give it a name first: the book lists recipes by name."; return render(); }
    st.notes = {};
    const f = "made" + (KEY++), from = st.pane === "copy" ? book(st.open) : null;
    st.book.push({file: f, name: nm, author: D.CONFIG.AUTHOR, steps: from ? clone(from.steps) : [], modified: fileNow()});
    event(`${nm} ${from ? "copied" : "added"} to the Recipe Book`, "confirmed", "ok");
    startEdit(f);
    if (!from) { st.ed.kinds = true; st.ed.cur = "kinds"; }
    st.view = narrow() ? (from ? "recipe" : "plate") : st.view;
    if (!from) st.ed.pick = "kinds";
    return render();
  }
  if ("addstep" in ds) {
    if (st.page === "steps" && !st.loaded) { st.loaded = {file: null, name: "", at: st.clock, day: cbDate(), steps: [], left: null}; st.bs = null; ensureBs(); }
    const ed = E();
    ed.kinds = true; ed.from = ed.cur; ed.pick = "kinds"; ed.landKinds = true;
    if (narrow()) st.view = "plate";
    render(); ed.landKinds = false;
    const p = $("#p-kinds");
    if (p && !narrow()) { if (wide()) $("#pane").scrollTop = p.offsetTop - $("#pane").offsetTop - 8; else p.scrollIntoView(); }
    return;
  }
  if ("kindsClose" in ds) { const ed = E(); ed.kinds = false; ed.from = null; if (narrow()) st.view = "recipe"; return render(); }
  if (ds.kind) {
    const ed = E(), pl = naturalPlace(ed, ds.kind), s = newStep(ds.kind);
    insertAt(ed, s, pl.at); s._where = pl.where;
    ed.kinds = false; ed.from = null; ed.cur = s._k;
    render();
    return requestAnimationFrame(() => jump(s._k));
  }
  // + BrewStart, over step 1 of a recipe without one: added first, filled in, its time to set
  if ("bsadd" in ds) {
    if (st.page === "book" && st.pane !== "edit") startEdit(st.open);
    const ed = E(), s = newStep("BrewStart");
    insertAt(ed, s, firstFree(ed)); s._where = "before everything else";
    ed.kinds = false; ed.cur = s._k;
    if (narrow()) st.view = "recipe";
    render();
    return requestAnimationFrame(() => showWhen(s._k));
  }
  // MOVE: the step is marked, and PUT IT HERE shows between the steps; one tap there puts it, however far
  if (ds.move) {
    const ed = E(), s = stepByKey(ds.move);
    ed.mv = ds.move; ed.kinds = false; ed.cur = ds.move;
    if (narrow()) st.view = "recipe";
    render();
    $("#sr").textContent = `Moving ${nameIn(s)}. PUT IT HERE is between the steps, with FIRST and LAST above them. CANCEL leaves it where it is.`;
    return requestAnimationFrame(() => { const c = $(`#c-${ds.move}`); if (c) c.scrollIntoView({block: narrow() ? "center" : "nearest"}); });
  }
  if (ds.put !== undefined) {
    const ed = E(), s = ed && ed.mv ? stepByKey(ed.mv) : null;
    if (!s) return;
    moveTo(ed, s, +ds.put);
    if (origOf(ed, s)) s._moved = true;
    delete s._where;
    settleMoves(ed); ed.mv = null; ed.cur = s._k;
    render();
    $("#sr").textContent = `${nameIn(s)} moved: it is step ${live(ed).indexOf(s) + 1} now.`;
    return requestAnimationFrame(() => { if (!narrow()) return jump(s._k); const c = $(`#c-${s._k}`); if (c) c.scrollIntoView({block: "center"}); });
  }
  if ("mvcancel" in ds) { const ed = E(), k = ed.mv; ed.mv = null; render(); return k && !narrow() ? requestAnimationFrame(() => jump(k)) : undefined; }
  if (ds.remove) {
    const ed = E(), s = stepByKey(ds.remove);
    if (!origOf(ed, s)) ed.doc.steps = ed.doc.steps.filter(x => x !== s); else s._removed = true;
    return render();
  }
  if (ds.unremove) { const s = stepByKey(ds.unremove); delete s._removed; return render(); }
  // AM or PM: the time moves to that half of the day, and a time typed next without one is read in it
  if (ds.half) {
    const s = stepByKey(ds.s), t = hm(s.props[ds.p]);
    s._half = s._base = ds.half;
    if (t) setProp(ds.s, ds.p, `${String(+t.slice(0, 2) % 12 + (ds.half === "pm" ? 12 : 0)).padStart(2, "0")}${t.slice(2)}`);
    else if (norm(s._tt)) { const r = readTime(s._tt, ds.half); if (r) setProp(ds.s, ds.p, r); }
    render();
    const nb = $(`#i-${ds.s}-${ds.p}-half [data-half="${ds.half}"]`); if (nb) nb.focus({preventScroll: true});
    return keepWhenInView(ds.s);
  }
  if (ds.set !== undefined && b.closest(".seg")) {
    setProp(ds.s, ds.p, ds.set); const id = b.closest(".seg").id; render(); const nb = $(`#${id} [data-set="${CSS.escape(ds.set)}"]`); if (nb) nb.focus({preventScroll: true});
    const sk = ds.s && ds.s !== "r" ? stepByKey(ds.s) : null;
    if (sk && sk.type === "BrewStart" && (ds.p === "Timing" || ds.p === "Mode")) keepWhenInView(ds.s);
    return;
  }
  if (ds.figundo) { st.figTxt = null; setFig(E(), ds.figundo, null); return render(); }
  if (ds.figback) { st.figTxt = null; setFig(E(), ds.figback, "back"); return render(); }
  if (ds.strikebs) {
    const K = strikeOf(E());
    if (K.bs != null) setProp(ds.strikebs, ds.p, String(K.bs));
    render(); const n = $(`#i-${ds.strikebs}-${ds.p}`); if (n) n.focus({preventScroll: true});
    return;
  }
  if (ds.undo) {
    const ed = E(), k = ds.undo, label = ds.p;
    if (k === "r") ed.doc[label] = ed.orig[label];
    else { const s = stepByKey(k), o = origOf(ed, s); delete s._tt; delete s._typing; if (label === "name") s.name = o.name; else if (label === "type") { s.type = o.type; s.props = clone(o.props); } else s.props[label] = o.props[label]; }
    return render();
  }
  if ("undoall" in ds) { const ed = E(); st.figTxt = null; ed.doc = clone(ed.orig); ed.kinds = false; event(st.page === "steps" ? "Brew Steps: changes put back" : `${ed.doc.name}: changes put back`, "done", "ok"); return render(); }
  if ("save" in ds) return save();
  if (ds.rmadd) { const s = stepByKey(ds.s), i = +ds.rmadd; s.props[`Hop_${i}`] = null; s.props[`Hop_${i}_text`] = null; return render(); }
  if (ds.addadd) {
    const s = stepByKey(ds.addadd);
    for (let i = 1; i <= 6; i++) if (num(s.props[`Hop_${i}`]) == null && norm(s.props[`Hop_${i}_text`]) === "") { s.props[`Hop_${i}`] = 0; s.props[`Hop_${i}_text`] = ""; render(); const f = $(`#i-${s._k}-Hop_${i}`); if (f) { f.focus(); f.select(); } return; }
    return;
  }
  if ("del" in ds) { st.ask = {kind: "delete"}; render(); const a = $("#ask"); if (a) a.scrollIntoView({block: "nearest"}); return; }
  if ("unload" in ds) return pressUnload();
  if ("tobook" in ds) { st.ask = {kind: "tobook"}; render(); const f = $("#tb-name"); return f && f.focus({preventScroll: true}); }
  if ("import" in ds) { st.pane = "import"; st.view = "plate"; st.imp.result = null; render(); return; }
  if ("choose" in ds) { st.pend.upload = true; render(); return later(() => { delete st.pend.upload; st.imp.file = "v6"; st.imp.result = null; event("XML Recipe Craftbeerpi Test Recipe v6.xml has been uploaded", "from CraftBeerPi", ""); render(); }); }
  if (ds.imp) return doImport(ds.imp);
  if ("bfre" in ds) return toast("Mockup: REFRESH LIST asks Brewfather for your recipes again; the list says so while it waits.");
  if (ds.bfimp) return toast("Mockup: importing from Brewfather works as importing from a file does, and ends on the new recipe's row, with LOAD.");
  if ("clear" in ds) { st.q = ""; render(); return $("#q").focus(); }
});
function doImport(id) {
  const I = st.imp, f = D.FILES[I.file], x = f.recipes.find(r => r.id === id);
  I.busy = id; I.result = null; render();
  later(() => {
    I.busy = null;
    if (I.refuse) { I.result = {ok: false, why: "No boil kettle is set, so the boil would go on 'Mash Tun', the mash kettle. Choose the boil kettle in Settings, BoilKettle. Nothing was added to the Recipe Book."}; event("Recipe not imported", "from CraftBeerPi", "bad"); return render(); }
    const old = st.book.find(r => r.name === x.name && r.imported_from);
    const file = old ? old.file : "imp" + (KEY++);
    const mn = x.mash_numbers ? clone(x.mash_numbers) : undefined;
    if (old) Object.assign(old, {steps: clone(x.steps), modified: fileNow()}, mn ? {mash_numbers: mn} : {});
    else st.book.push({file, name: x.name, author: D.CONFIG.AUTHOR, imported_from: f.kind, steps: clone(x.steps), modified: fileNow(), mash_numbers: mn});
    I.result = {ok: true, id, file, replaced: !!old, warn: x.warn};
    st.open = file;
    event(`${f.kind} recipe imported: ${x.name}. ${old ? "Its earlier copy in your Recipe Book was replaced." : "Kept in your Recipe Book."}`, "from CraftBeerPi", "");
    if (x.warn) st.banner = x.warn;
    render();
  });
}
document.addEventListener("input", e => {
  const f = e.target;
  if (f.id === "q") { st.q = f.value; const pos = f.selectionStart; $("#work").innerHTML = bookHTML(); $(".clr").hidden = !st.q; return; }
  if (f.id === "bq") { st.imp.bq = f.value; const pos = f.selectionStart; render(); const n = $("#bq"); n.focus(); n.setSelectionRange(pos, pos); return; }
  if (f.id === "nm-in" || f.id === "tb-name") return;
  if (f.dataset.fig) return figInput(f);
  const k = f.dataset.s, label = f.dataset.p;
  if (!k || !label || f.tagName === "SELECT") return;
  if (f.classList.contains("tmbox")) {
    // read as it's typed, in the half of the day the box showed when typing began (_base); AM and PM follow the time
    const s = stepByKey(k), r = norm(f.value) === "" ? "" : readTime(f.value, s._base || (hm(s.props[label]) ? halfOf(s.props[label]) : s._half || "am"));
    s._tt = f.value; s._typing = true;
    setProp(k, label, r || "");
    if (r) { s._half = halfOf(r); $$(`#${CSS.escape(f.id)}-half [data-half]`).forEach(x => x.setAttribute("aria-checked", String(x.dataset.half === s._half))); }
    paintEdit(k, label);
    return keepWhenInView(k);
  }
  if (f.tagName === "TEXTAREA") {
    const v = f.value.replace(/(\r\n|\r|\n)+/g, " ");
    if (v !== f.value) f.value = v;
    f.style.height = "auto"; f.style.height = f.scrollHeight + 2 + "px";
  }
  setProp(k, label, f.value);
  paintEdit(k, label);
  if (label === "StartDate") keepWhenInView(k);
});
document.addEventListener("focusin", e => {
  const f = e.target;
  if (!f.classList || !f.classList.contains("tmbox")) return;
  const s = stepByKey(f.dataset.s), t = s && hm(s.props[f.dataset.p]);
  if (s) s._base = t ? halfOf(t) : s._half || "am";
});
/* a figure's box, once left, shows the figure as kept. Only the box changes: what follows it is drawn as it's typed, and
   a line redrawn now could take away the button the pointer is pressing */
document.addEventListener("focusout", e => {
  const f = e.target;
  if (!f || !f.dataset || !f.dataset.fig || !st.figTxt || !E()) return;
  st.figTxt = null;
  const F = figsOf(E()), r = f.dataset.fig === "ratio" ? ratioNow(F) : null;
  f.value = f.dataset.fig === "ratio" ? (r == null ? "" : String(+r.toFixed(2))) : F[f.dataset.fig].now == null ? "" : String(F[f.dataset.fig].now);
});
document.addEventListener("change", e => {
  const f = e.target;
  // a time box, once left (or Enter): a time it read is shown as it reads; what it couldn't read is said
  if (f.classList && f.classList.contains("tmbox")) {
    const s = stepByKey(f.dataset.s);
    if (!s) return;
    s._typing = false;
    const t = hm(s.props[f.dataset.p]);
    if (t) { f.value = boxText(t); s._tt = f.value; }
    return paintEdit(f.dataset.s, f.dataset.p);
  }
  if (f.tagName !== "SELECT" || !f.dataset.s) return;
  setProp(f.dataset.s, f.dataset.p, f.value);
  const id = f.id; render(); const n = $("#" + id); if (n) n.focus({preventScroll: true});
});
document.addEventListener("keydown", e => {
  if (e.target.tagName === "TEXTAREA" && e.key === "Enter" && !e.isComposing) e.preventDefault();
  if (e.key === "Escape") {
    if (e.target.id === "q" && st.q) { st.q = ""; e.target.value = ""; $("#work").innerHTML = bookHTML(); return; }
    if (E() && E().mv) { E().mv = null; return render(); }
    if (picking()) { st.cmp = null; if (narrow()) st.view = "recipe"; return render(); }
    if (st.ask) { st.ask = null; render(); }
  }
  if (e.target.getAttribute && e.target.getAttribute("role") === "radio" && /^Arrow(Left|Right|Up|Down)$/.test(e.key)) {
    e.preventDefault();
    const rs = $$("[role=radio]", e.target.closest(".seg")), i = rs.indexOf(e.target), nx = rs[(i + (/Right|Down/.test(e.key) ? 1 : rs.length - 1)) % rs.length];
    nx.focus(); nx.click();
  }
});
/* a file dropped on the drop area is sent as CHOOSE FILE sends one; the mockup shows the made-up v6 file */
document.addEventListener("dragover", e => { const d = e.target.closest && e.target.closest("#drop"); if (!d) return; e.preventDefault(); d.classList.add("over"); });
document.addEventListener("dragleave", e => { const d = e.target.closest && e.target.closest("#drop"); if (d) d.classList.remove("over"); });
document.addEventListener("drop", e => { const d = e.target.closest && e.target.closest("#drop"); if (!d) return; e.preventDefault(); d.classList.remove("over"); $("[data-choose]").click(); });
$("#pane").addEventListener("scroll", () => requestAnimationFrame(spy), {passive: true});
addEventListener("scroll", () => requestAnimationFrame(spy), {passive: true});
addEventListener("resize", () => { applyView(); grow(); fitPinned(); });

/* ---------- moments (the strip at the top) ---------- */
const V4 = "FtHtz5YsgsSFEikqEieXJb", V5 = "YhweWUoDCyYKB887DJ9EXd", V3 = "JimaSx8vJFQoZ2wjioiVRT", BS = "Sm2ziW9v2nxAMid7ft6PTr";
const at = (clock, evs) => { st.clock = clock; if (evs) st.events = evs.concat(st.events); };
const editScene = (file, fn, cur) => () => { loadFrom(V5); st.open = file; startEdit(file); st.view = "recipe"; fn(st.ed); if (cur != null) { const k = typeof cur === "number" ? st.ed.doc.steps[cur]._k : cur; st.after = () => jump(k); } };
const SCENES = {
  book: () => { loadFrom(V5); st.open = V5; },
  choose: () => { loadFrom(V5); st.open = V4; st.view = "recipe"; },
  loading: () => { loadFrom(V5); st.open = V4; st.pend.load = V4; st.view = "recipe"; },
  loaded: () => { loadFrom(V4); st.loaded.at = "07:42"; st.open = V4; at("07:42", [["07:42:05", "Craftbeerpi Test Recipe v4 loaded", "confirmed", "ok"]]); st.view = "recipe"; },
  ask: () => { loadFrom(V5, "stopped", 2, {ran: 16}); st.open = V4; st.ask = {kind: "load", file: V4, from: "col"}; at("09:30", [["09:24:31", "Recipe stopped", "confirmed", "ok"]]); st.view = "recipe"; },
  /* Rye Pale Ale on Brew Day, not begun, its book copy deleted: LOAD asks, as it can't be loaded again */
  "ask-lost": () => { const x = D.FILES.export.recipes[1]; st.loaded = {file: "deletedRyePaleAle000001", name: x.name, at: "07:20", steps: clone(x.steps).map(s => ({...s, status: "I"})), left: null, ran: null}; st.open = V4; st.ask = {kind: "load", file: V4, from: "col"}; st.view = "recipe"; },
  running: () => { loadFrom(V5, "running", 2, {left: 23 * 60 + 41}); st.open = V4; st.notes.col = runningWhy(); at("09:12", [["09:08:10", "Saccharification started", "confirmed", "ok"]]); st.view = "recipe"; },
  brewstart: () => { loadFrom(BS, "running", 0); st.loaded.at = "15:58"; st.open = V5; st.notes.col = runningWhy(); at("16:20", [["16:02:44", "Recipe started", "confirmed", "ok"]]); st.view = "recipe"; },
  finished: () => { loadFrom(V5, "finished"); st.open = V5; at("13:05", [["12:58:02", "Brewing Complete: Now the yeast will take over", "from CraftBeerPi", ""]]); },
  find: () => { loadFrom(V5); st.open = V5; st.q = "citra"; },
  empty: () => { st.book = []; st.open = null; st.events = [["07:30:02", "Connected to CraftBeerPi", "confirmed", "ok"]]; },
  edit: editScene(V4, ed => { const s = ed.doc.steps; s[1].name = "Protein Rest"; s[2].name = "Saccharification"; s[2].props.Timer = "45"; }, 2),
  boil: () => { editScene(V5, () => {}, 5)(); const k = st.ed.doc.steps[5]._k; st.after = () => { jump(k); const a = $(`#p-${k} .addh`), pane = $("#pane"); if (a && wide()) pane.scrollTop += a.getBoundingClientRect().top - pane.getBoundingClientRect().top - 90; }; },
  add: editScene(V4, ed => { ed.kinds = true; ed.from = ed.doc.steps[2]._k; ed.pick = "kinds"; }, "kinds"),
  saved: () => { loadFrom(V5); st.open = V5; const r = book(V5); r.steps[2].props.Temp = "150"; r.modified = todayAt("07:52"); delete r.imported_from; st.offer = V5; at("07:52", [["07:52:10", "Craftbeerpi Test Recipe v5 saved in the Recipe Book", "confirmed", "ok"]]); st.view = "recipe"; },
  copy: () => { loadFrom(V5); st.open = V4; st.pane = "copy"; st.view = "plate"; st.focus = "#nm-in"; },
  new: () => { loadFrom(V5); st.open = V5; st.pane = "new"; st.view = "plate"; },
  delete: editScene(V3, () => { st.ask = {kind: "delete"}; }, "del"),
  leave: editScene(V4, ed => { const s = ed.doc.steps; s[1].name = "Protein Rest"; s[2].props.Timer = "45"; st.ask = {kind: "leave", to: "House Pale Ale"}; st.leaveTo = {file: "demoHousePaleAle0000001", name: "House Pale Ale"}; }),
  import: () => { loadFrom(V5); st.open = V5; st.pane = "import"; st.view = "plate"; },
  "import-file": () => { loadFrom(V5); st.open = V5; st.pane = "import"; st.view = "plate"; st.imp.file = "export"; at("07:43", [["07:43:30", "XML Recipe BeerSmith export.xml has been uploaded", "from CraftBeerPi", ""]]); },
  imported: () => { loadFrom(V5); st.pane = "import"; st.view = "plate"; st.imp.file = "v6"; at("07:44"); const x = D.FILES.v6.recipes[0]; st.book.push({file: "impV6", name: x.name, author: "John Doe", imported_from: "BeerXML", steps: clone(x.steps), modified: todayAt("07:44")}); st.imp.result = {ok: true, id: "1", file: "impV6", replaced: false, warn: x.warn}; st.open = "impV6"; st.banner = x.warn; st.events.unshift(["07:44:10", "BeerXML recipe imported: Craftbeerpi Test Recipe v6. Kept in your Recipe Book.", "from CraftBeerPi", ""]); },
  reimported: () => { loadFrom(V5); st.pane = "import"; st.view = "plate"; st.imp.file = "export"; at("07:46"); book(V5).modified = todayAt("07:46"); st.imp.result = {ok: true, id: "1", file: V5, replaced: true}; st.open = V5; st.events.unshift(["07:46:12", "BeerXML recipe imported: Craftbeerpi Test Recipe v5. Its earlier copy in your Recipe Book was replaced.", "from CraftBeerPi", ""]); },
  refused: () => { loadFrom(V5); st.open = V5; st.pane = "import"; st.view = "plate"; st.imp.file = "v6"; st.imp.refuse = true; at("07:44"); st.imp.result = {ok: false, why: "No boil kettle is set, so the boil would go on 'Mash Tun', the mash kettle. Choose the boil kettle in Settings, BoilKettle. Nothing was added to the Recipe Book."}; st.events.unshift(["07:44:10", "Recipe not imported", "from CraftBeerPi", "bad"]); },
  brewfather: () => { loadFrom(V5); st.open = V5; st.pane = "import"; st.view = "plate"; st.imp.bf = true; st.after = () => { const p = $("#p-bf"); if (p && wide()) $("#pane").scrollTop = p.offsetTop - $("#pane").offsetTop - 8; }; },
  steps: () => { loadFrom(V5); st.page = "steps"; st.view = "recipe"; },
  "steps-running": () => { loadFrom(V5, "running", 2, {left: 23 * 60 + 41}); st.page = "steps"; at("09:12", [["09:08:10", "Saccharification started", "confirmed", "ok"]]); ensureBs(); st.bs.doc.steps[3].props.Timer = "15"; st.view = "recipe"; st.after = () => jump(st.bs.doc.steps[3]._k); },
  "to-book": () => { loadFrom(V5); st.page = "steps"; st.ask = {kind: "tobook"}; st.view = "recipe"; },
  "steps-none": () => { st.page = "steps"; st.view = "recipe"; st.events = [["07:30:02", "Connected to CraftBeerPi", "confirmed", "ok"]]; },
  unload: () => { loadFrom(V5, "stopped", 2, {ran: 16}); st.page = "steps"; st.ask = {kind: "unload"}; at("09:30", [["09:24:31", "Recipe stopped", "confirmed", "ok"]]); st.view = "recipe"; },
  "brewstart-add": () => { evening(); },
  "brewstart-added": () => { evening(); addedBrewStart(); },
  "brewstart-time": () => { evening(); addedBrewStart().props.StartTime = "07:00"; },
  // the try-out simulator at 30×: CraftBeerPi's clock reads Mon 23 Nov, 1:16 PM while the screen's reads Sun 22 Nov, 11:20 PM.
  // + BrewStart just tapped, with no time yet; then its time set
  "brewstart-sim-added": () => { evening(false, SIM30); addedBrewStart(); },
  "brewstart-sim": () => { evening(false, SIM30); addedBrewStart().props.StartTime = "07:00"; },
  // the strike, BeerSmith's: + BrewStart takes it; a saved BrewStart holding it, changed, kept as yours in the book,
  // adjusted for 40.0 °F grain on Brew Day (as its #card-used), with the mash water changed, out of range; MashIn's
  // pre-heat; a recipe without BeerSmith's strike
  "strike-added": () => { evening(); const s = addedBrewStart(); st.after = () => showPart(s._k, `r-${s._k}-Ready_Temp`); },
  "strike-bs": () => { const {bs} = strikeNight(134.6); st.after = () => showPart(bs._k, `r-${bs._k}-Ready_Temp`); },
  "strike-typed": () => { const {bs} = strikeNight(134.6); bs.props.Ready_Temp = "136"; st.after = () => showPart(bs._k, `r-${bs._k}-Ready_Temp`); },
  "strike-yours": () => { loadFrom(V5); book(V5).steps.unshift({name: "BrewStart", type: "BrewStart", props: nightBrewStart(136)}); st.open = V5; startEdit(V5); st.view = "recipe"; const bs = st.ed.doc.steps[0]; st.after = () => showPart(bs._k, `r-${bs._k}-Ready_Temp`); },
  "strike-check": () => {
    const {bs} = strikeNight(137.4);
    st.loaded.use = {type: "BrewStart", prop: "Ready_Temp", value: 137.4, was: 134.6};
    at("20:52", [["20:52:31", "Strike adjusted to 137.4 °F for 40.0 °F grain, was 134.6 °F", "confirmed", "ok"]]);
    st.after = () => showPart(bs._k, `r-${bs._k}-Ready_Temp`);
  },
  "strike-stale": () => {
    const {bs} = strikeNight(134.6);
    Object.assign(st.loaded.mash_numbers, {infuse_l: 26.498, typed: ["water"], beersmith: {infuse_l: 31.2675}});
    at("20:47", [["20:47:05", "Mash water set to 7.00 gal, was 8.26 gal", "confirmed", "ok"]]);
    st.after = () => showPart(bs._k, `r-${bs._k}-Ready_Temp`);
  },
  "strike-range": () => { const {bs} = strikeNight(134.6); bs.props.Ready_Temp = "160"; st.after = () => showPart(bs._k, `r-${bs._k}-Ready_Temp`); },
  "strike-mashin": () => { const {mi} = strikeNight(134.6); st.after = () => showPart(mi._k, `r-${mi._k}-Temp`); },
  "strike-rest": () => {
    const f = "demoHousePaleAle0000001";
    loadFrom(V5); st.open = f; startEdit(f); st.view = "recipe";
    const ed = st.ed, s = newStep("BrewStart");
    insertAt(ed, s, 0); s._where = "before everything else"; ed.cur = s._k;
    st.after = () => showPart(s._k, `r-${s._k}-Ready_Temp`);
  },
  // comparing: v4 open, COMPARE tapped; v4 beside v5; only the differences; v5 beside v6, imported this morning
  "compare-pick": () => { loadFrom(V5); st.open = V4; st.cmp = {a: V4, b: null}; st.view = "list"; },
  compare: () => { loadFrom(V5); st.open = V4; st.cmp = {a: V4, b: V5}; st.pane = "compare"; st.view = "plate"; },
  "compare-only": () => { SCENES.compare(); st.cmp.only = true; },
  "compare-v6": () => {
    loadFrom(V5); const x = D.FILES.v6.recipes[0];
    st.book.push({file: "impV6", name: x.name, author: "John Doe", imported_from: "BeerXML", steps: clone(x.steps), mash_numbers: clone(x.mash_numbers), modified: todayAt("07:44")});
    st.open = V5; st.cmp = {a: V5, b: "impV6"}; st.pane = "compare"; st.view = "plate"; at("07:48");
  },
  move: () => { evening(true); const ed = st.bs, s = ed.doc.steps[ed.doc.steps.length - 1]; ed.mv = s._k; ed.cur = s._k; st.after = () => inColumn(s._k); },
  moved: () => { evening(true); const ed = st.bs, s = ed.doc.steps[ed.doc.steps.length - 1]; moveTo(ed, s, 0); s._moved = true; ed.cur = s._k; st.after = () => inColumn(s._k); },
  offline: () => { loadFrom(V5); st.open = V4; st.link = "lost"; }
};
const SIM30 = {clock: "13:16", at: "13:02", sim: {scale: 30, day: "2026-11-23", pc: "23:20"}};
// a monitor opens the step's settings beside the column; one thing at a time, the steps stay in view, as after a move
const inColumn = k => { if (!narrow()) return jump(k); const c = $(`#c-${k}`); if (c) c.scrollIntoView({block: "center"}); };
/* the night before: v5 loaded on Brew Day, not begun, on the Brew Steps page. withLast adds a saved BrewStart as the last
   step, where + on today's Brew Steps page puts every new step: the case MOVE is for. o.sim puts it on a simulator whose
   clock (o.clock, o.at) isn't the screen's */
function evening(withLast, o = {}) {
  st.sim = o.sim ? {...o.sim} : null;   // a copy: its clock counts on, and may pass midnight
  loadFrom(V5); st.loaded.at = o.at || "20:31"; st.page = "steps"; st.view = "recipe";
  at(o.clock || "20:40", [[`${o.at || "20:31"}:12`, "Craftbeerpi Test Recipe v5 loaded", "confirmed", "ok"]]);
  if (withLast) st.loaded.steps.push({name: "BrewStart", type: "BrewStart", status: "I", props: {Timing: "Ready by", Mode: "Tomorrow", StartDate: "", StartTime: "07:00",
    Heat_Kettle: D.KETTLES[0].id, Ready_Temp: 134.6, Volume: 20, Volume_Unit: "gal", Grain_Temp: "", Heater_Watts: 6500, Campden_Reminder: "Yes", NotifyBefore: ""}});
  ensureBs();
}
function addedBrewStart() {
  const ed = st.bs, s = newStep("BrewStart");
  insertAt(ed, s, 0); s._where = "before everything else"; ed.cur = s._k;
  st.after = () => showWhen(s._k);
  return s;
}
/* a saved BrewStart for the night before, as + BrewStart fills it in for v5, its water temperature t */
const nightBrewStart = t => ({Timing: "Ready by", Mode: "Tomorrow", StartDate: "", StartTime: "07:00", Heat_Kettle: D.KETTLES[0].id, Ready_Temp: t,
  Volume: 28.4, Volume_Unit: "gal", Grain_Temp: "", Heater_Watts: 6500, Campden_Reminder: "Yes", NotifyBefore: ""});
/* the night before, v5 loaded on Brew Day with that BrewStart saved as step 1: its BrewStart (bs) and its MashIn (mi) */
function strikeNight(t) {
  evening();
  st.loaded.steps.unshift({name: "BrewStart", type: "BrewStart", status: "I", props: nightBrewStart(t)});
  st.bs = null; ensureBs();
  const S = st.bs.doc.steps;
  return {bs: S[0], mi: S[1]};
}
/* a moment that opens at one part of a step's plate: the part at the top of what scrolls, clear of what is pinned */
function showPart(k, rowId) {
  jump(k);
  const r = $(`#${rowId}`), part = r && r.closest(".part");
  if (!part) return;
  if (wide()) { const pane = $("#pane"); pane.scrollTop += part.getBoundingClientRect().top - pane.getBoundingClientRect().top - 8; }
  else window.scrollTo(0, part.getBoundingClientRect().top + scrollY - (stickTop() ? stickTop() + 16 : 8));
}
/* a simulator's clock counts on at its speed, a minute of CraftBeerPi's every 60/scale real seconds, and what is on that
   clock follows it: the title bar, the clock in BrewStart's settings and the time in words */
let ticker = null;
function startTick() {
  clearInterval(ticker); ticker = null;
  const reset = $("#mock-reset");
  if (reset) reset.hidden = !st.sim;
  if (!st.sim || st.sim.scale <= 1) return;
  ticker = setInterval(() => {
    const [h, m] = st.clock.split(":").map(Number), n = h * 60 + m + 1;
    if (n >= 1440) st.sim.day = dayAfter(st.sim.day);
    st.clock = `${String(Math.floor(n / 60) % 24).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
    paintClock();
    const tag = cbClockHTML(), ed = E();
    $$(".cbbar").forEach(x => { x.outerHTML = tag; });
    fitPinned();
    $$(".whenl").forEach(w => { const s = ed && ed.doc.steps.find(x => `when-${x._k}` === w.id); if (s) w.innerHTML = whenHTML(ed, s); });
  }, 60000 / st.sim.scale);
}
/* Mockup: SIM_TIME_SCALE changed in Settings. CraftBeerPi puts its clock back to the PC's date and time and tells every
   open screen at once, and the page redraws what is on that clock: at 1×, on the screen's date, the clock tags go */
const resetBtn = $("#mock-reset");
if (resetBtn) resetBtn.addEventListener("click", () => {
  if (!st.sim) return;
  st.clock = st.sim.pc; st.sim = null; startTick(); render();
  toast("Mockup: SIM_TIME_SCALE set back to 1. CraftBeerPi's clock is the PC's again, and every open screen redraws.");
});
function scene() {
  const h = location.hash.slice(1) || "book";
  if (!(h in SCENES)) return;
  fresh();
  SCENES[h]();
  if (!narrow() && (st.view === "recipe" || st.view === "plate") && st.pane === "list" && st.page === "book") st.view = "list";
  render();
  startTick();
  $("#pane").scrollTop = 0; window.scrollTo(0, 0);
  const sc = $("#steps"); if (sc) sc.scrollTop = 0;
  if (st.after) { const f = st.after; st.after = null; requestAnimationFrame(() => requestAnimationFrame(f)); }
  if (st.focus) { const f = $(st.focus); if (f) { f.focus({preventScroll: true}); if (f.select) f.select(); } st.focus = null; }
  $$('#mock a[href^="#"]').forEach(a => a.setAttribute("aria-current", String(a.getAttribute("href") === "#" + h)));
}
if (QS.has("bare")) document.documentElement.classList.add("bare");
/* the strip wraps on narrower windows: the screen under it takes what is left of the window */
const fitMock = () => { const mk = $("#mock"); if (mk && !QS.has("bare")) document.documentElement.style.setProperty("--mock-h", mk.offsetHeight + "px"); };
addEventListener("resize", fitMock);
fitMock();
if (document.fonts) document.fonts.ready.then(() => { fitMock(); grow(); });
if (QS.get("brewscribe") === "none") $('.tabs a[data-tab="BrewScribe"]').remove();
addEventListener("hashchange", scene);
scene();
})();
