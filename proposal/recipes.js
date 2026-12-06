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
/* whether CraftBeerPi has BrewScribe (its brewscribe, read as the screen connects): the pages name it, and show its tab,
   only where it has; ?brewscribe=none shows them without it */
const BREWSCRIBE = QS.get("brewscribe") !== "none";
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
   boil's additions; the strike water step gives what the HLT heats the water to (hot), where that is under its strike; a
   BrewStart gives the water's temperature, when it heats (when the step starts, with no time or one that has passed;
   else when it's ready by or starts heating) and how much water the HLT holds, named as the HLT's (hltWater): the
   strike and sparge water together; the dough-in MashIn its pre-heat (pre), where it has one over its rest, as Brew
   Day's row says it */
const START_WORDS = "heats when the step starts";
// what BrewStart's When says with no time: on Brew Steps, and in the Recipe Book, which keeps none
const NO_TIME_LINE = "With no time, it heats as soon as the step starts.";
const BOOK_LINE = `${NO_TIME_LINE} A time is set for each brew, on Brew Day or Brew Steps.`;
// how far under the strike the HLT heats, for a screen reader, to 0.1 as the cut is: ", 4.4 °F under the recipe's strike"
const underWords = hot => `, ${hot.d.toFixed(1)}${NB}${U} under the ${hot.own ? "recipe's " : ""}strike`;
// a BrewStart's water, all the HLT holds: "HLT 17.7 gal", never split across lines
const hltWater = (vol, unit) => `HLT${NB}${fmt(vol)}${NB}${unit}`;
function stepView(s, pre, live, hot) {
  const h = hot ? hot.t : null, p = s.props || {}, temp = h != null ? h : num(p.Temp), t = num(p.Timer), v = {n: s.name || kindName(s.type)};
  // what the HLT heats to is worked out, so it is said to 0.1, as the pre-heat is
  const deg = x => h != null ? h.toFixed(1) : fmt(x);
  if (s.type === "BrewStart") {
    const now = heatsAtStart(s), rt = h != null ? h : num(p.Ready_Temp), vol = num(p.Volume), at = hm(p.StartTime), kw = readyBy(p) ? "ready by" : "start at";
    // a date's weekday stays with its time, as on Brew Day's row: "ready by 7:00 AM Sat"
    const on = norm(p.Mode) === "Date" && ymd(p.StartDate) ? WEEK[dateAt(ymd(p.StartDate)).getDay()] : "";
    const parts = [rt != null ? `${deg(rt)}${NB}${U}` : "", now ? START_WORDS : `${kw} ${timeOfDay(at)}${on ? NB + on : ""}`, vol != null && vol > 0 ? hltWater(vol, p.Volume_Unit === "L" || p.Volume_Unit === "gal" ? p.Volume_Unit : D.UNIT === "C" ? "L" : "gal") : ""].filter(Boolean);
    v.p = parts.join(`${NB}· `);
  } else v.p = [temp != null ? `${s.type === "SpargeStep" ? "water " : ""}${deg(temp)}${NB}${U}` : "", t ? `${fmt(t)}${NB}min` : ""].filter(Boolean).join(`${NB}· `);
  // the malt is asked for at the pre-heat, so "158.2 °F, then malt" takes the place of "Add the malt when…"
  if (s.type === "MashInStep" && pre != null) v.p = [`${pre.toFixed(1)}${NB}${U}, then malt`, t ? `${fmt(t)}${NB}min` : ""].filter(Boolean).join(`${NB}· `);
  // a MashIn on the HLT heats the strike water: its line is its own question, else what it does, to the figure its row
  // shows, what the HLT heats to where that is under the strike (live.js stepModel)
  else if (s.type === "MashInStep" && norm(p.Kettle) === hltOf([])) v.note = unitText(p.Notification).trim() || (temp != null ? `Heats the water to ${deg(temp)} ${U}` : "Heats the water");
  else if (s.type === "MashInStep") v.note = temp != null ? `Add the malt when it reaches ${deg(temp)} ${U}` : "Add the malt when it is up to temperature";
  else if (s.type === "NotificationStep" && p.Notification) v.note = unitText(p.Notification);
  if (s.type === "BoilStep") { const a = additions(p); if (a.length) v.adds = a; }
  // for a screen reader, how far under the strike the HLT heats, as Brew Day's row says it
  if (hot && v.p) v.sr = v.p.replace(`${h.toFixed(1)}${NB}${U}`, `${h.toFixed(1)}${NB}${U}${underWords(hot)}`);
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
/* Mockup only: CraftBeerPi's one-time fix with change 14, on the Recipe Book as read from the simulator. The book keeps
   no time, so every BrewStart in it heats as soon as its step starts (bookTime). And on a MashIn on the mash tun, the
   old words for the malt become the ones an import writes, a sentence at a time (MALT_NOW); anything else in its
   Message stays as it is. A MashIn on another vessel, such as one on the HLT heating an older recipe's strike water,
   keeps its words, as the new ones name the mash tun */
const MALT_NOW = [["Target temperature reached.", "The mash tun is at temperature."], ["Please add malt.", "Add the malt."]];
const maltNow = t => MALT_NOW.reduce((x, [was, now]) => x.split(was).join(now), String(t));
const onMashTun = s => { const k = norm(s.props.Kettle), mt = norm(D.CONFIG.MASH_TUN); return !k || !mt || k === mt; };
function bookFix(rs) {
  rs.forEach(r => (r.steps || []).forEach(s => {
    if (s.type === "BrewStart") bookTime(s.props);
    if (s.type === "MashInStep" && onMashTun(s) && norm(s.props.Notification)) s.props.Notification = maltNow(s.props.Notification);
  }));
  return rs;
}
function fresh() {
  st = {
    page: "book",       // the RECIPE BOOK tab, or "steps": BREW STEPS
    book: bookFix(clone(D.BOOK)),
    open: null,         // the recipe in the column
    pane: "list",       // what the right side shows on the book page: list, edit, import, copy, new
    view: "list",       // 899 px and narrower, one at a time: list, recipe or plate
    pick: null,         // 899 px and narrower: the plate shown on its own
    q: "",
    loaded: null,       // the recipe on Brew Day: CraftBeerPi's brew steps; with no BrewStart, the HLT water typed on Brew Day (dayVol)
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
  // the temperature BrewStart heats to: the strike less its cut, where it heats the strike water
  const hot = s.type === "BrewStart" ? hltIn(strikeIn(L.steps, L.mash_numbers, null)) : null, to = hot && hot.si === s ? hot.t.toFixed(1) : fmt(num(p.Ready_Temp));
  const what = s.type !== "BrewStart" ? `${s.name}${L.left != null ? `, ${mmss(L.left)} left` : ""}`
    : !hm(p.StartTime) || bsDoing(s) !== "waiting" ? `BrewStart is heating the ${nameOf(D.KETTLES, p.Heat_Kettle) || "water"} to ${to} ${U}`
    : readyBy(p) ? `BrewStart is waiting to have the ${nameOf(D.KETTLES, p.Heat_Kettle) || "water"} at ${to} ${U} by ${timeOfDay(hm(p.StartTime))}`
    : `BrewStart is waiting until ${timeOfDay(hm(p.StartTime))} to start heating the ${nameOf(D.KETTLES, p.Heat_Kettle) || "water"} to ${to} ${U}`;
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
/* what a running BrewStart is doing, as it keeps it with the step: heating the water, holding it for the move, or
   waiting for its time (the built page's bsDoing) */
const bsDoing = s => { const p = s.props || {}; return p._brewstart_heating ? (p._brewstart_asked ? "holding" : "heating") : "waiting"; };
/* BrewStart heats as soon as its step starts with no time, or, on a step not begun yet, with a time that has passed by
   CraftBeerPi's clock (Today and Tomorrow count from a START pressed now): only a time still to come waits. On a running
   BrewStart a time has come or is still to come, and one that has come started its heating */
function heatsAtStart(s) {
  const p = s.props || {};
  if (!hm(p.StartTime)) return true;
  if (s.status === "A" || s.status === "D") return false;
  const w = bsLeft(p);
  return !!w && w.left <= 0;
}
// the settings only a time still to come uses: the element's watts for Ready by, which plans the heating from them, and
// the notice before heating starts
const TIMED = ["Heater_Watts", "NotifyBefore"];
const usesTime = (s, label) => !heatsAtStart(s) && (label !== "Heater_Watts" || readyBy(s.props));
/* a running BrewStart's plate says what it is doing, in the built page's words (page.js bsRunNote): waiting for its
   time, heating or holding the water, as BrewStart keeps it with the step (bsDoing). It is how the page shows that a
   held HEAT NOW started the heating, as BrewStart says nothing of its own when its time is cleared */
function bsRunNote(ed, s) {
  const o = origOf(ed, s), kn = esc(nameOf(D.KETTLES, ((o || s).props || {}).Heat_Kettle) || "HLT"), doing = bsDoing(s);
  const takes = `SAVE gives BrewStart the changes at once: a new water temperature is the ${kn}'s target from then, and a new vessel asks first.`;
  const now = doing === "heating" ? `<b>Heating the ${kn}'s water now.</b> ${takes}` : doing === "holding" ? `<b>Holding the ${kn}'s water now.</b> ${takes}`
    : "<b>Waiting for its time.</b> SAVE gives BrewStart the changes at once, and it plans again from them.";
  return `<p class="pnote">${now} Its name and kind stay as they are while it runs.</p>`;
}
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
// the choice a blank setting stands for (blankAs); a BrewStart's blank day, the noon rule's that SAVE gives a time (bsDay)
const blankOf = (s, label, m) => s.type === "BrewStart" && label === "Mode" ? noonDay() : m.blankAs;
function shownValue(s, label, v) {
  const t = typeOf(s.type, label), m = meta(s.type, label), b = blankOf(s, label, m);
  // a BrewStart with no time has no day, which is normal, so its day is said as shown, with no "left blank"
  if (norm(v) === "" && s.type === "BrewStart" && label === "Mode") return (m.opts || {})[b] || b;
  if (norm(v) === "") return b ? `${(m.opts || {})[b] || b}, left blank` : m.blank || "blank";
  if (t === "kettle") return nameOf(D.KETTLES, v) || "not found";
  if (t === "sensor") return nameOf(D.SENSORS, v) || "not found";
  if (t === "actor") return nameOf(D.ACTORS, v) || "not found";
  if (Array.isArray(t)) return (m.opts || {})[v] || v;
  if (t === "time") return timeOfDay(hm(v)) || v;
  const u = unitOf(m, s);
  return `${v}${u ? " " + u : ""}`;
}
// a new step of a kind: CraftBeerPi's own starting values, and the vessel its kind belongs to. A BrewStart is filled in
// from the rig (brewStartProps), says from where, and is named as the one CraftBeerPi adds to imports and at LOAD
function newStep(type) {
  const g = (CAT.KINDS[type] || {}).g, props = {...(CAT.START[type] || {})}, C = D.CONFIG;
  const types = CAT.TYPES[type] || {}, s = {_k: "n" + (KEY++), name: type === "BrewStart" ? STRIKE_STEP : kindName(type), type, props, status: st.page === "steps" ? "I" : undefined};
  if (type === "BrewStart") { const f = brewStartProps(E()); s.props = f.props; s._fill = f.fill; return s; }
  if ("Kettle" in types) props.Kettle = g === "mash" ? C.MASH_TUN : g === "sparge" ? D.KETTLES[0].id : C.BoilKettle;
  if ("Heat_Kettle" in types) props.Heat_Kettle = D.KETTLES[0].id;
  if ("Mash_Tun" in types) props.Mash_Tun = C.MASH_TUN;
  if (type === "BoilStep") props.Temp = C.steps_boil_temp;
  return s;
}
/* whether steps heat the strike water already, as CraftBeerPi tells it (strike_water_step.has_one): a BrewStart, or a
   MashIn on the HLT. One removed and not saved yet counts, as UNDO brings it back */
const heatsStrike = steps => { const hlt = hltOf(steps); return steps.some(s => s.type === "BrewStart" || (s.type === "MashInStep" && norm((s.props || {}).Kettle) === hlt)); };
// whether steps mash in the mash tun (mashes_in): a MashIn or a mash rest on it
const mashesIn = steps => steps.some(s => /^Mash(In)?Step$/.test(s.type) && norm((s.props || {}).Kettle) === D.CONFIG.MASH_TUN);
// steps Heat strike water goes first in (needs_one), and the ones + Heat strike water is offered on
const wantsStrike = steps => mashesIn(steps) && !heatsStrike(steps);
// CraftBeerPi puts it in by itself on a HERMS brewery, unless AddStrikeWaterStep is No
const strikeAuto = () => D.HERMS && D.CONFIG.AddStrikeWaterStep !== "No";
// the day for a BrewStart's time where it has none: Tomorrow from noon by CraftBeerPi's clock (the night before), Today
// before, as Brew Day's box takes it (bsNoon)
const noonDay = () => st.clock >= "12:00" ? "Tomorrow" : "Today";
/* a BrewStart's day goes with its time. With no time it has none, as Brew Day, an import, LOAD and the Recipe Book leave
   it; the page shows the noon rule's (bsDay), and SAVE gives that day to a time typed (sendDay), as BrewStart itself
   reads a blank day as Today */
const bsDay = p => norm(p.Mode) || noonDay();
function sendDay(p) {
  if (!hm(p.StartTime)) Object.assign(p, {Mode: "", StartDate: ""});
  else if (!norm(p.Mode)) p.Mode = noonDay();
}
/* the step that heats the strike water. On a HERMS brewery (D.HERMS: the mash tun's logic works the HLT, as PID_HERMS
   does) CraftBeerPi puts one first in every recipe it imports, and in a recipe LOAD puts on Brew Day, that wants one
   (wantsStrike): a BrewStart filled in as + Heat strike water fills one, with no time or day, so it heats as soon as it
   starts */
const STRIKE_STEP = "Heat strike water";
// CraftBeerPi's own sentence for an import that put it in (strike_water_step.IMPORT_WORDS)
const STRIKE_WORDS = `It starts with ${STRIKE_STEP}, a BrewStart on the HLT that ${START_WORDS}.`;
const strikeStep = R => ({name: STRIKE_STEP, type: "BrewStart", props: brewStartProps(null, R).props});
const withStrike = (steps, mn) => strikeAuto() && wantsStrike(steps) ? [strikeStep({steps, mash_numbers: mn}), ...steps] : steps;
/* LOAD after the update: the recipe's steps onto Brew Day, with Heat strike water first where they want it */
function loadNew(file) {
  const r = book(file);
  loadFrom(file);
  if (strikeAuto() && wantsStrike(st.loaded.steps)) st.loaded.steps.unshift({...strikeStep({steps: r.steps, mash_numbers: r.mash_numbers}), status: "I"});
}
/* Brew Day's copy of a book recipe starting with the Heat strike water LOAD put first, which the book's copy hasn't */
const addedOnDay = r => isLoaded(r.file) && strikeAuto() && wantsStrike(r.steps) && (st.loaded.steps[0] || {}).type === "BrewStart";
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
/* the newest BrewStart the rig has used: on Brew Day's steps, one with its time set for this brew, or in the newest recipe
   of the simulator's book, as it was read, with its time set (the Recipe Book itself keeps no set time since change 14's
   fix). One added by an import or LOAD was filled in from the rig, so it gives nothing new; and its water was a
   recipe's, never a brew's. (The build takes the HLT, the element and the Campden choice from the newest BrewStart, and
   the water from past brews: GET /figures/.) */
function newestBrewStart() {
  const used = s => s.type === "BrewStart" && !!hm((s.props || {}).StartTime);
  const onDay = st.loaded && st.loaded.steps.find(used);
  if (onDay) return {s: onDay, from: `${st.loaded.name} on Brew Day`};
  for (const r of [...D.BOOK].sort((p, q) => q.modified - p.modified)) { const s = r.steps.find(used); if (s) return {s, from: r.name}; }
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
   The recipe's grain weight and mash water (decision 15): its mash_numbers, from its BeerSmith file's import, or typed
   here. Each is an ordinary setting, shown and changed on one plate: BrewStart's, beside its HLT water, with the sparge
   water left; with no BrewStart, the MashIn that heats the strike water on the HLT, else the mash tun's MashIn. A change
   is kept in the editor's copy (doc.figs: grain, water) until SAVE, which keeps the file's own figure aside, as the
   pre-heat is worked out from it (figNumbersSaved, steelCounted).
   The strike is the strike water step's figure, as CraftBeerPi's strike water helper takes it: BrewStart's Strike
   temperature (Ready_Temp), where BrewStart heats the HLT before the dough-in MashIn, or a MashIn on the HLT's Temp.
   The dough-in MashIn is the first step on the mash tun, where that is a MashIn. Its Temp is the rest; before the malt
   it heats the moved water to its pre-heat, the strike settled after warming the share of the tun's steel the recipe
   file counted (cbpi.api.strike dough_in_temperature, worked out here from the figures as they are typed) */
const FIG = {
  grain: {field: "grain_kg", name: "grain", places: 1, label: "Grain weight", one: "grain weight", prop: "Grain_Kg", help: "All the grain in the mash."},
  water: {field: "infuse_l", name: "water", places: 2, label: "Mash water", one: "mash water", prop: "Mash_Water", help: "The strike water that goes to the mash tun."}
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
// the room a kilogram of grain takes in the mash, in litres: BeerSmith's 0.625 fl oz an ounce
const GRAIN_VOLUME = 0.625 * 29.5735295625 / 28.349523125;
/* how far under the strike CraftBeerPi heats the HLT (cbpi.strike.cut), so the heat the HLT keeps once the strike
   water has moved brings the mash up to its rest rather than past it: 0.65 of the strike's lead over the rest
   (CraftBeerPi's CUT_SHARE), times the share of the HLT's water that stays behind, (V - M) / V, rounded up to 0.1. V
   is the HLT's fill and M the mash water, both in litres. None where nothing is left above the rest (S at or under
   it, or V no more than M), without a fill or a mash water, or where it would be under 0.05 (CraftBeerPi's
   CUT_LEAST) */
const CUT = 0.65;
function strikeCut(S, rest, V, M) {
  if (S == null || rest == null || !(V > 0) || !(M > 0) || S <= rest + 1e-9 || V <= M + 1e-9) return 0;
  const d = CUT * (S - rest) * (V - M) / V;
  return d < 0.05 ? 0 : Math.ceil(d * 10 - 1e-6) / 10;
}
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
function ratioWarning(q) {
  const x = q == null ? null : Math.round(q * 100) / 100;
  if (x == null || (x >= RATIO.lo && x <= RATIO.hi)) return "";
  return `${ratioText(q)} is unusual: most mashes take ${RATIO.lo} to ${RATIO.hi}${NB}${RATIO.u}. ${x > RATIO.hi ? "Is that the mash water alone, not all the HLT's water?" : "Check the mash water and the grain weight."}`;
}
/* the recipe's mash figures as CraftBeerPi keeps them: Brew Day's copy's on Brew Steps, the book's in the Recipe Book */
function figNumbers(ed) {
  const mn = st.page === "steps" ? (st.loaded || {}).mash_numbers : (book(ed.file) || {}).mash_numbers;
  return mn && typeof mn === "object" && !Array.isArray(mn) ? mn : null;
}
/* the water's unit: BrewStart's Volume_Unit, else the brewery's */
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
   comes from (beersmith: the file's import; typed: typed here or on Brew Day where the file gave none; changed: from
   the file's; step: a MashIn's own, where the recipe has none), and the change not saved (edit) */
function figsOf(ed) {
  const mn = figNumbers(ed) || {}, vu = figVolUnit(ed), typed = typedOf(mn), kept = mn.beersmith && typeof mn.beersmith === "object" ? mn.beersmith : {};
  const out = {mu: MU, vu, numbers: mn};
  for (const k of FIG_KEYS) {
    const f = FIG[k], si = num(mn[f.field]) > 0 ? num(mn[f.field]) : null, keptSi = num(kept[f.field]) > 0 ? num(kept[f.field]) : null;
    let from = si == null ? null : !typed.includes(f.name) ? "beersmith" : keptSi != null ? "changed" : "typed";
    let was = roundTo(toShown(k, si, vu), f.places);
    if (was == null) {
      const own = live(ed).find(s => s.type === "MashInStep" && num(s.props[f.prop]) > 0);
      if (own) { was = roundTo(toShown(k, num(own.props[f.prop]), vu), f.places); from = "step"; }
    }
    const e = (ed.doc.figs || {})[k];
    out[k] = {now: e != null ? e : was, was, from, edit: e};
  }
  // the dead space BeerSmith adds to the mash water (its infuse_l less for_grain_l): the ratio counts the water for the grain
  const fg = num(mn.for_grain_l), bsW = num(kept.infuse_l) > 0 ? num(kept.infuse_l) : out.water.from === "beersmith" ? num(mn.infuse_l) : null;
  out.dead = fg != null && bsW != null ? Math.max(0, toShown("water", bsW - fg, vu)) : 0;
  return out;
}
const figChanges = ed => Object.keys((ed && ed.doc.figs) || {}).length;
/* a figure typed: kept as a change unless it is the figure as saved */
function setFig(ed, k, v) {
  const x = figsOf(ed)[k];
  ed.doc.figs = ed.doc.figs || {};
  if (v == null || (x.was != null && roundTo(v, FIG[k].places) === x.was)) delete ed.doc.figs[k];
  else ed.doc.figs[k] = roundTo(v, FIG[k].places);
}
const ratioNow = F => F.water.now != null && F.grain.now != null ? waterRatio(Math.max(0, F.water.now - F.dead), F.vu, F.grain.now) : null;
/* what needs a look under the mash water, in the note colour, holding nothing: a ratio to the grain few mashes take */
const figWarn = (k, F) => { const r = k === "water" ? ratioNow(F) : null; return r != null ? ratioWarning(r) : ""; };
/* a figure's status line, as any setting's: what it was and UNDO, for a change not saved */
function figStHTML(ed, k, F) {
  const f = FIG[k], x = F[k], unit = k === "grain" ? F.mu : F.vu, wasShown = x.was == null ? "blank" : `${x.was} ${unit}`;
  const undo = x.edit != null ? `<span class="was">was ${esc(wasShown)}</span><button type="button" class="lnk" data-figundo="${k}" aria-label="Undo the ${f.one}, back to ${esc(wasShown)}">UNDO</button>` : "";
  return `<p class="st" id="st-fig-${k}">${undo}</p>`;
}
/* a figure's row, as an ordinary setting's: its box and unit, its status line, and what needs a look */
function figRowHTML(ed, k, F) {
  const f = FIG[k], x = F[k], id = `fig-${k}`, unit = k === "grain" ? F.mu : F.vu, dis = st.link === "lost" ? " disabled" : "";
  const typing = (st.figTxt || {})[k], shown = typing != null ? typing : x.now == null ? "" : String(x.now);
  return `<div class="row figrow${x.edit != null ? " chg" : ""}" id="r-fig-${k}" data-fig="${k}"><div class="lb"><label class="nm" for="${id}" id="n-fig-${k}">${f.label}</label><p class="wh" id="${id}-h">${esc(f.help)}</p><p class="ky">${f.field}</p></div>
    <div class="ct"><span class="numf"><input id="${id}" inputmode="decimal" autocomplete="off" value="${esc(shown)}" data-fig="${k}" aria-describedby="${id}-h"${dis}><span>${esc(unit)}</span></span>${figStHTML(ed, k, F)}<p class="why" id="need-fig-${k}">${esc(figWarn(k, F))}</p></div></div>`;
}
/* the figures on their plate, under BrewStart's water or a MashIn's grain: mash water and grain weight */
const figsHTML = ed => { const F = figsOf(ed); return `${figRowHTML(ed, "water", F)}${figRowHTML(ed, "grain", F)}`; };
/* under BrewStart's HLT water, where its water goes, as figures that add up to it: on the plate the figures are on, the
   mash water and the sparge water left; and what the HLT keeps over its element and coil. With too little for the mash
   water and what the HLT keeps, the sparge water is none, short by how much, in the note colour: never a figure under 0 */
function hltSplitHTML(ed, s) {
  const F = figsOf(ed), l = hltLeast(), h = num(s.props.Volume), w = figHost(ed) === s ? F.water.now : null, rows = [];
  const x = h == null || w == null ? null : Math.round((h - w - l.value) * 100) / 100;
  if (w != null) rows.push({k: "Mash water", v: volText(w, F.vu)});
  if (x != null) rows.push(x < 0 ? {k: "Sparge", v: "none", n: `${volText(-x, F.vu)} short`, amb: true} : {k: "Sparge", v: volText(x, F.vu), n: "what's left"});
  rows.push({k: "HLT keeps", v: volText(l.value, F.vu), n: "over the element and coil"});
  return readoutsHTML(`ws-${s._k}`, rows, ` data-s="${s._k}"`);
}
/* on a MashIn that isn't the figures' plate: where they are set, then what they are now, as figures; a dash for one
   not given */
function figsElsewhereHTML(ed, host, s) {
  if (!host) return "";
  const F = figsOf(ed), i = live(ed).indexOf(host), fig = (k, x, u) => ({k, v: x.now != null ? `${x.now}${NB}${u}` : "–"});
  return `<div class="foot figelse" id="figelse-${s._k}" data-s="${s._k}"><p>${esc(`Set under ${nameIn(host)}, step ${i + 1}:`)}</p>${readoutsHTML(`fe-${s._k}`, [fig("Grain weight", F.grain, F.mu), fig("Mash water", F.water, F.vu)])}</div>`;
}
/* SAVE: the recipe's mash figures with the changes, as CraftBeerPi keeps those changed in the recipe editor: a figure
   changed from the file's is named in typed, and the file's own is kept in beersmith, as the pre-heat is worked out
   from it (steelCounted); changed back to the file's own, it is the file's again */
function figNumbersSaved(ed) {
  const F = figsOf(ed), mn = clone(Object.keys(F.numbers).length ? F.numbers : {lacks: ["grain", "water", "tun", "infuse_temp", "grain_temp", "tun_temp"]});
  const kept = {...(mn.beersmith && typeof mn.beersmith === "object" ? mn.beersmith : {})};
  let typed = typedOf(mn).filter(t => t === "grain" || t === "water");
  for (const [k, v] of Object.entries(ed.doc.figs || {})) {
    const f = FIG[k], x = F[k], own = x.from === "beersmith" ? num(mn[f.field]) : num(kept[f.field]);
    if (own != null && roundTo(toShown(k, own, F.vu), f.places) === v) {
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
/* the recipe's strike, from its BeerSmith file (mash_numbers' infuse_temp_c), in the brewery's unit, to 0.1, or null */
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
/* the part of that steel the moved water wets, which MashIn's pre-heat has warmed by the time the malt goes in
   (cbpi.api.strike steel_warmed): W / (W + 0.652 G) of it, BeerSmith's own mash water and grain, as the band above the
   water is the grain's; all of it where BeerSmith counted the whole tun */
function steelWarmed(mn) {
  const counted = steelCounted(mn);
  if (!counted) return counted;
  if (counted >= num(mn.tun_kg) * num(mn.tun_cal_g_c) - 1e-9) return counted;
  const W = bsOwn(mn, "infuse_l", "water"), G = bsOwn(mn, "grain_kg", "grain");
  return counted * W / (W + GRAIN_VOLUME * G);
}
/* what the dough-in MashIn heats the moved water to before the malt, for strike S, its rest, and the mash water in force
   in litres: the strike less its allowance for the steel the water has warmed, S - Cw (R - Tt) / W, held between the
   rest and 27 °F over it, 179.6 °F at most (cbpi.api.strike dough_in_temperature). Null where BeerSmith's figures for it
   are missing: without them Brew Day works it out from the Hardware page's mash tun at the room's temperature, which
   the recipe pages don't have */
function doughIn(S, mn, rest, waterL) {
  const W = waterL != null ? (waterL > 0 ? waterL : null) : num(mn.infuse_l) > 0 ? num(mn.infuse_l) : null;
  const hi = rest == null ? null : Math.min(rest + RISE, CEIL);
  if (S == null || rest == null || W == null || hi < rest || num(mn.infuse_temp_c) == null) return null;
  const Cw = steelWarmed(mn), Tt = num(mn.tun_temp_c) == null ? null : toUnit(num(mn.tun_temp_c));
  if (Cw == null || (Cw > 0 && Tt == null)) return null;
  return roundTo(Math.max(rest, Math.min(hi, S - Cw * Math.max(0, rest - (Tt || 0)) / W)), 1);
}
/* the strike in a recipe's steps L, as CraftBeerPi's strike water helper finds it: the strike water step (si) and its
   setting (prop), the dough-in MashIn (mi) and its rest, the range its pre-heat is held in (lim), the recipe file's
   strike (bs), the strike now (S), the HLT's fill the cut counts on (fill: its figure v and unit u, and the BrewStart it
   is set under, by, or none for the HLT water typed on Brew Day), what the HLT heats to for a strike (hlt: the strike
   less its cut, for that fill and the mash water in force), and the pre-heat for a strike (pre), worked out from what
   the HLT heats to, for the mash water in force (waterL, litres; else the recipe's). day: on Brew Steps, the HLT water
   typed on Brew Day for this brew, {value, unit} (CraftBeerPi's strike state's inputs.vol, its vol_from "brewday") */
function strikeIn(L, mn, waterL, day = null) {
  const at = L.findIndex(s => norm((s.props || {}).Kettle) === D.CONFIG.MASH_TUN), mi = at >= 0 && L[at].type === "MashInStep" ? L[at] : null;
  const before = mi ? L.slice(0, at) : [], hlt = hltOf(L), m = mn || {};
  let si = before.find(s => s.type === "MashInStep" && norm(s.props.Kettle) === hlt) || null, prop = si ? "Temp" : null;
  if (!si) { const b = before.find(s => s.type === "BrewStart"); if (b && norm(b.props.Heat_Kettle) === hlt) { si = b; prop = "Ready_Temp"; } }
  const rest = mi ? num(mi.props.Temp) : null, lim = rest == null ? null : [rest, Math.min(rest + RISE, CEIL)];
  /* the HLT's fill, whichever step heats the strike water (BrewStart, or a MashIn on the HLT in an older recipe): the
     water of the first BrewStart before MashIn, else of the first anywhere; with no BrewStart, the HLT water typed on
     Brew Day. A BrewStart without water leaves none, as Brew Day's box writes the HLT water into the BrewStart */
  const by = before.find(s => s.type === "BrewStart") || L.find(s => s.type === "BrewStart") || null;
  const unitOf = b => b.props.Volume_Unit === "L" ? "L" : b.props.Volume_Unit === "gal" ? "gal" : D.UNIT === "C" ? "L" : "gal";
  const fill = by ? (num(by.props.Volume) > 0 ? {v: num(by.props.Volume), u: unitOf(by), by} : null)
    : day && num(day.value) > 0 ? {v: num(day.value), u: day.unit === "L" ? "L" : "gal", by: null} : null;
  const V = fill ? (fill.u === "L" ? fill.v : fill.v * GAL_L) : null, M = waterL != null ? waterL : num(m.infuse_l);
  const hot = v => roundTo(v - strikeCut(v, rest, V, M), 1);
  return {mi, si, prop, rest, lim, bs: beerSmithStrike(m), S: si ? num(si.props[prop]) : null, fill, hlt: v => v != null ? hot(v) : null,
    pre: v => mi && lim && v != null ? doughIn(hot(v), m, rest, waterL) : null};
}
/* the same for the recipe being changed: its mash water as typed, or a MashIn's own; else the recipe's own figure, unrounded,
   as CraftBeerPi has it. On Brew Steps, with the HLT water typed on Brew Day for this brew */
const strikeOf = ed => {
  const F = figsOf(ed), w = F.water;
  const waterL = w.edit != null ? toSi("water", w.edit, F.vu) : w.from === "step" && w.now != null ? toSi("water", w.now, F.vu) : null;
  const day = st.page === "steps" && st.loaded ? st.loaded.dayVol || null : null;
  return {...strikeIn(live(ed), F.numbers, waterL, day), F};
};
/* the dough-in MashIn's pre-heat where it is over the rest: {mi, t}, or null */
function preheatIn(K) {
  const t = K.S != null ? K.pre(K.S) : null;
  return t != null && t > K.rest + 0.05 ? {mi: K.mi, t} : null;
}
/* what the HLT heats the strike water step's water to, where it is under its strike: {si, t, the cut d, and whether the
   strike is the recipe's own (own)}, or null */
function hltIn(K) {
  const t = K.si && K.S != null ? K.hlt(K.S) : null;
  return t != null && t < K.S - 0.05 ? {si: K.si, t, d: roundTo(K.S - t, 1), own: K.bs != null && Math.abs(K.S - K.bs) < 0.05} : null;
}
/* the figures a step list shows for the strike: what the HLT heats to on the strike water step's row, the pre-heat on
   the dough-in MashIn's */
const listFigs = K => ({pre: preheatIn(K), hot: hltIn(K)});
/* figures to read at a glance under a box, drawn as Brew Day's key figures are: a label, a figure and a few words a row
   ({k, v, n}; amb: in the note colour). A screen reader hears each row as a phrase, "HLT heats to: 160.6 °F, 4.4 °F
   under.", from words only it gets (.sr); readoutsSaid gives the same phrases for the live region */
function readoutsHTML(id, rows, attrs = "") {
  const row = r => `<dt>${esc(r.k)}<span class="sr">: </span></dt><dd${r.amb ? ' class="amb"' : ""}>${esc(r.v)}</dd><dd class="nt${r.amb ? " amb" : ""}">${r.n ? `<span class="sr">, </span>${esc(r.n)}` : ""}<span class="sr">. </span></dd>`;
  return `<dl class="figl" id="${id}"${attrs}>${rows.map(row).join("")}</dl>`;
}
const readoutsSaid = rows => rows.map(r => `${r.k} ${r.v}${r.n ? `, ${r.n}` : ""}.`).join(" ");
/* what the strike does, under its box, as it's typed: what the HLT heats to and how far under, where that is under the
   strike; the dough-in MashIn's pre-heat, or that it heats to the rest; and with the HLT under the strike, the mash's
   rest, which the HLT's leftover heat brings the mash up to, and on a MashIn on the HLT, which has no HLT water of its
   own, the water the cut counts on and where it is set. None while it is blank; no pre-heat where it can't be worked
   out here: a strike other than the rest on a recipe without its file's mash figures, which Brew Day works out from the
   Hardware page's mash tun */
function strikeRows(ed, s, label) {
  const K = strikeOf(ed), v = num(s.props[label]);
  if (K.si !== s || !K.mi || v == null) return [];
  const h = K.hlt(v), t = K.pre(v), deg = x => `${x}${NB}${U}`, under = h != null && h < v - 0.05, rows = [];
  if (under) rows.push({k: "HLT heats to", v: deg(h.toFixed(1)), n: `${deg(roundTo(v - h, 1).toFixed(1))} under`});
  if (t != null && t > K.rest + 0.05) rows.push({k: nameIn(K.mi), v: deg(t.toFixed(1)), n: "before the malt"});
  else if (t != null || (K.rest != null && Math.abs(v - K.rest) < 0.05)) rows.push({k: nameIn(K.mi), v: deg(fmt(K.rest)), n: "the rest"});
  if (under) rows.push({k: "Mash rest", v: deg(fmt(K.rest)), n: "the HLT's leftover heat brings it up"});
  if (under && s.type === "MashInStep") rows.push({k: "HLT water", v: `${fmt(K.fill.v)}${NB}${K.fill.u}`,
    n: K.fill.by ? `set under ${nameIn(K.fill.by)}, step ${live(ed).indexOf(K.fill.by) + 1}` : "typed on Brew Day"});
  return rows;
}
function strikeLineHTML(ed, s, label) { return readoutsHTML(`sl-${s._k}`, strikeRows(ed, s, label)); }
/* a setting's help line as its row shows it: on the strike water step's strike, where the HLT heats under it (hltIn),
   the words for that (under); a line that follows another setting (hBy: that setting, then a line for each of its
   values, its blank taken as the step takes it); else its own. K: the recipe's strike, for the strike's row */
function helpOf(s, label, m, K) {
  if (K && K.si === s && K.prop === label && m.under && hltIn(K)) return m.under.h;
  if (m.hBy) { const [p, by] = m.hBy, v = norm((s.props || {})[p]) || meta(s.type, p).blankAs; return by[v] || ""; }
  return m.h || "";
}
/* what each of a setting's choices or special values does, a row each, [label, words] (means); for a time box, how to
   type one, first */
function meansOf(s, label, m) {
  const rows = [...(m.means || [])];
  if (typeOf(s.type, label) === "time") rows.unshift(["Type", TWELVE ? "7, 7:30 or 730, then tap AM or PM" : "7, 7:30 or 19:30"]);
  return rows;
}
/* which of a setting's rows says what it does now, lit as its button is: the choice it shows (a blank one as the step
   takes it, blankOf), BLANK or NONE while it's blank, 0 at nought; -1 for none */
function litOf(s, label, v, rows) {
  const m = meta(s.type, label), blank = norm(v) === "", cur = blank ? blankOf(s, label, m) || "" : norm(v);
  const say = Array.isArray(typeOf(s.type, label)) && cur !== "" ? String((m.opts || {})[cur] || cur).toLowerCase() : null;
  return rows.findIndex(([k]) => { const l = k.toLowerCase(); return say != null ? l === say : blank ? l === "blank" || l === "none" : l === "0" && num(v) === 0; });
}
/* a row's help: its line (wh), then what each choice or special value does (whl), the label as the control reads it,
   the row for what it does now lit (on). A screen reader hears each row as a phrase, "Yes: AUTO on as it starts, off
   as it ends."; each row's words have an id, so a choice button can be described by its own */
const meansHTML = (id, rows, on = -1) => rows.length ? `<dl class="whl"${id ? ` id="${id}"` : ""}>${rows.map(([k, w], i) => `<dt${i === on ? ' class="on"' : ""}>${esc(k)}<span class="sr">: </span></dt><dd${id ? ` id="${id}-${i}"` : ""}${i === on ? ' class="on"' : ""}>${esc(w)}<span class="sr">.</span></dd>`).join("")}</dl>` : "";
const helpHTML = (id, h, rows, on) => `${h ? `<p class="wh" id="wh-${id}">${esc(h)}</p>` : ""}${meansHTML(`whl-${id}`, rows, on)}`;
/* the dough-in MashIn's pre-heat, under its rest, where it is over it: worked out from the strike, the mash water and
   the rest as they are typed */
function preLineHTML(ed, s) {
  const K = strikeOf(ed), p = K.mi === s ? preheatIn(K) : null;
  return readoutsHTML(`pre-${s._k}`, p ? [{k: "Heats to", v: `${p.t.toFixed(1)}${NB}${U}`, n: "before the malt"}] : []);
}
/* what a MashIn's grain probe does, as its row's help: on the dough-in MashIn with a pre-heat, the pre-heat allows for
   the grain and the probe isn't used; else what NONE does, and with a probe chosen but the grain weight or the mash
   water missing, that it isn't used without what's missing (the figures are drawn under the probe's row) */
function grainNote(ed, s, K) {
  if (s === K.mi && K.S != null && K.pre(K.S) != null) return {h: `Not used: ${nameIn(s)} heats before the malt instead.`, means: []};
  const none = [["None", `heats to the ${s === K.mi ? "rest" : "strike"} only`]];
  const lack = [K.F.grain.now == null && "the grain weight", K.F.water.now == null && "the mash water"].filter(Boolean);
  if (norm((s.props || {}).Grain_Sensor) && lack.length) return {h: `Not used without ${lack.join(" and ")} below.`, means: none};
  return {h: meta(s.type, "Grain_Sensor").h, means: none};
}
/* a row's help redrawn where what it says has changed: the row lit for a value typed, or the grain probe's as the mash
   figures are typed. Only the column beside the control is redrawn, so the box being typed in keeps its focus */
function paintHelp(ed, s, label) {
  const lb = $(`#r-${s._k}-${label} > .lb`), c = $(`#i-${s._k}-${label}`);
  if (!lb) return;
  const t = document.createElement("div");
  t.innerHTML = rowHTML(ed, s, label, st.page === "steps" && isRunning(s));
  const nl = $(".lb", t), nc = t.querySelector(`#i-${s._k}-${label}`);
  if (nl && lb.innerHTML !== nl.innerHTML) lb.innerHTML = nl.innerHTML;
  if (c && nc) { const d = nc.getAttribute("aria-describedby"); if (d) c.setAttribute("aria-describedby", d); else c.removeAttribute("aria-describedby"); }
}
/* after a figure is typed: every line that follows it, on every plate, while the box being typed in keeps its focus and
   what is typed: the strike's figures and help, the dough-in MashIn's pre-heat, every MashIn's grain probe help, the
   mash water's and the grain weight's rows, where the HLT water goes, and where the figures are said on other MashIns */
function paintFigs() {
  const ed = E();
  if (!ed) return;
  // a line is redrawn only where it says something else, so a button in it that is being pressed stays
  const put = (id, html) => { const n = document.getElementById(id); if (n && n.outerHTML !== html.replace(/\u00a0/g, "&nbsp;")) n.outerHTML = html; };
  const K = strikeOf(ed), F = K.F;
  if (K.si) {
    put(`sl-${K.si._k}`, strikeLineHTML(ed, K.si, K.prop));
    const wh = $(`#wh-${K.si._k}-${K.prop}`), h = helpOf(K.si, K.prop, meta(K.si.type, K.prop), K);
    if (wh && wh.textContent !== h) wh.textContent = h;
  }
  if (K.mi) put(`pre-${K.mi._k}`, preLineHTML(ed, K.mi));
  live(ed).filter(x => x.type === "MashInStep").forEach(x => paintHelp(ed, x, "Grain_Sensor"));
  for (const f of FIG_KEYS) {
    const row = $(`#r-fig-${f}`);
    if (!row) continue;
    row.classList.toggle("chg", (ed.doc.figs || {})[f] != null);
    put(`st-fig-${f}`, figStHTML(ed, f, F));
    const nd = $(`#need-fig-${f}`); if (nd) nd.textContent = figWarn(f, F);
    const box = $(`#fig-${f}`);
    if (box && box !== document.activeElement) box.value = F[f].now == null ? "" : String(F[f].now);
  }
  $$("dl[id^='ws-']").forEach(n => { const s = stepByKey(n.dataset.s); if (s) put(n.id, hltSplitHTML(ed, s)); });
  $$(".figelse").forEach(n => { const s = stepByKey(n.dataset.s); if (s) put(n.id, figsElsewhereHTML(ed, figHost(ed), s)); });
}
/* a figure's box typed in: the mash water or the grain weight. What is typed stays in its box as typed until it is left
   (figTxt); blank or not a number over 0 is no change */
function figInput(f) {
  const ed = E(), k = f.dataset.fig, v = num(f.value);
  st.figTxt = {[k]: f.value};
  setFig(ed, k, v != null && v > 0 ? v : null);
  paintFigs(); paintCounts();
}
/* a new BrewStart: Ready by, with no time, so it heats as soon as the step starts, and a time typed is the time the
   water is hot by; with the HLT, its element and the Campden choice of the newest BrewStart, the water this recipe
   needs with the least the HLT keeps over its element and coil (else the newest BrewStart's: the last brew's, which is
   what the HLT heated, as it was), and as its strike temperature the recipe's strike, else the rest of its mash in. The
   element is filled in though only a time still to come uses it, so a time typed needs nothing more. It has no day
   either, as the day goes with the time (bsDay). R: a recipe ({steps, mash_numbers}) being imported or loaded, rather
   than the one being changed */
function brewStartProps(ed, R) {
  const L = R ? R.steps : ed ? live(ed) : [], numbers = R ? R.mash_numbers : recipeNumbers(), src = newestBrewStart(), q = src ? src.s.props : {}, mi = L.find(s => s.type === "MashInStep");
  const w = recipeWater(numbers), unit = D.UNIT === "F" ? "gal" : "L", bsT = beerSmithStrike(numbers), least = hltLeast();
  const props = {Timing: "Ready by", Mode: "", StartDate: "", StartTime: "",
    Heat_Kettle: q.Heat_Kettle || hltOf(L), Ready_Temp: bsT != null ? bsT : mi && num(mi.props.Temp) != null ? mi.props.Temp : q.Ready_Temp ?? "",
    Volume: w ? Math.round((w.total + least.value) * 10) / 10 : q.Volume ?? "", Volume_Unit: w ? unit : q.Volume_Unit || unit, Grain_Temp: "", Heater_Watts: q.Heater_Watts ?? "",
    Campden_Reminder: q.Campden_Reminder || "No", NotifyBefore: ""};
  const got = [props.Heat_Kettle && `the ${nameOf(D.KETTLES, props.Heat_Kettle)}`, num(props.Heater_Watts) != null && `its ${fmt(num(props.Heater_Watts))} W element`,
    !w && num(props.Volume) != null && `${fmt(num(props.Volume))} ${props.Volume_Unit} of water, the last brew's`, props.Campden_Reminder === "Yes" && "the Campden reminder"].filter(Boolean);
  const from = src && got.length ? `Filled in from ${src.from}, the newest recipe with a BrewStart: ${andList(got)}.` : "No recipe has a BrewStart yet, so the element is blank.";
  const water = w ? ` The water, ${v1(w.total + least.value)} ${w.unit}, is what this recipe needs, worked out from the recipe file: ${v1(w.before)} ${w.unit} before the boil, ${v1(w.kept)} ${w.unit} the grain keeps (Grain absorption in Settings, ${w.rate})${w.lost ? `, ${v1(w.lost)} ${w.unit} lost under the mash` : ""}, and ${v1(least.value)} ${w.unit} the HLT keeps over its element and coil (${leastFrom(least, w.unit)}).`
    : num(props.Volume) == null ? " No water figure yet: give it under HLT water." : "";
  return {props, fill: `${from}${water}`};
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
/* a length of time, "55 min" or "1 h 5 min", kept on one line, for a ready time too soon to wait for (Brew Day's bsDur) */
const durWords = sec => { const m = Math.round(sec / 60); return (sec < 60 ? "under a minute" : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`).replace(/ /g, NB); };
/* a BrewStart's time on CraftBeerPi's clock: its day (iso), its time (t) and how far off it is from now (left, in
   seconds). Today and Tomorrow count from today; none without a time, or a date with DATE */
function bsLeft(p) {
  const t = hm(p.StartTime), mode = bsDay(p);
  if (!t || (mode === "Date" && !ymd(p.StartDate))) return null;
  const today = cbDate(), iso = mode === "Date" ? ymd(p.StartDate) : mode === "Tomorrow" ? dayAfter(today) : today;
  return {iso, t, left: (Date.parse(`${iso}T${t}:00`) - Date.parse(`${today}T${st.clock}:00`)) / 1000};
}
/* a running BrewStart that waits with Ready by, given a new time it can't heat the water by: what it plans for heating
   (its ready time less its heating start, which its status line gives: "heating from 5:40 PM"; in the mockup,
   st.loaded.plan), and a new time no further off than that and a minute. BrewStart then starts heating at once
   (change_settings), as START does for a time too soon, and SAVE asks first (heatNowOf) */
function tooSoon(ed, s) {
  const o = origOf(ed, s), P = st.loaded && st.loaded.plan;
  if (!o || !P || !isRunning(s) || s.type !== "BrewStart" || !hm(s.props.StartTime) || !readyBy(s.props) || !readyBy(o.props) || bsDoing(s) !== "waiting") return null;
  const was = bsLeft(o.props), now = bsLeft(s.props);
  if (!was || !now || now.left <= 0 || (now.iso === was.iso && now.t === was.t)) return null;
  const lead = (Date.parse(`${was.iso}T${was.t}:00`) - Date.parse(`${was.iso}T${P.starts}:00`)) / 1000;
  if (!(lead > 0 && now.left <= lead + 60)) return null;
  // when the water will be hot, heating from now: BrewStart says it once it heats (notify_ready_late)
  const [ch, cm] = st.clock.split(":").map(Number), m = (ch * 60 + cm + Math.round(lead / 60)) % 1440, eta = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  return {need: durWords(lead), at: timeOfDay(now.t), away: durWords(now.left), eta: timeOfDay(eta)};
}
/* what a BrewStart's time means, in the words of Brew Day's box, under its When settings, on CraftBeerPi's clock. With no
   time, or one that has passed when START is pressed (Today and Tomorrow count from it), it heats as soon as the step
   starts, and how to have it later is said; a time still to come is said in words, with how long that is from now, and
   on a running step, whose START has been pressed, as the time it is. On a BrewStart waiting for its time, a change that
   would have it heat at once (no time, a time that has passed, or a ready time too soon for its heating) says so: SAVE
   asks first. In the Recipe Book, which keeps no time, it says so, and where a time is set */
function whenHTML(ed, s) {
  if (st.page !== "steps") return BOOK_LINE;
  const p = s.props || {}, t = hm(p.StartTime), mode = bsDay(p), ready = readyBy(p), o = origOf(ed, s);
  const waits = isRunning(s) && bsDoing(s) === "waiting" && !!o && !!hm(o.props.StartTime);
  if (!t) return waits ? `<span class="late">With no time, BrewStart heats now. SAVE asks first.</span>` : NO_TIME_LINE;
  const w = bsLeft(p);
  if (!w) return "";
  const {iso, left} = w, today = cbDate(), day = dateAt(iso);
  const dw = `${WEEK[day.getDay()]} ${day.getDate()} ${MON[day.getMonth()]}`, tt = timeOfDay(t);
  const rel = iso === today ? "today" : iso === dayAfter(today) ? "tomorrow" : "";
  if (left <= 0) {
    if (waits) return `<span class="late">${tt} ${rel || dw} has passed, so BrewStart heats now. SAVE asks first.</span>`;
    if (isRunning(s)) return "";
    return `${tt} ${rel || dw} has passed, so it heats as soon as the step starts. ${ready ? "Choose TOMORROW to have it ready tomorrow." : `Choose TOMORROW to start heating at ${tt} tomorrow.`}`;
  }
  const soon = tooSoon(ed, s);
  if (soon) return `<span class="late">${soon.at} is ${soon.away} away, and heating needs ${soon.need}, so BrewStart heats now. SAVE asks first.</span>`;
  const when = `<b>${tt}</b>${rel ? ` ${rel},` : ""} ${dw}: ${inWords(left)}.`;
  const what = ready ? `the ${esc(nameOf(D.KETTLES, p.Heat_Kettle) || "HLT")}'s water is hot by ${when}` : `heating starts at ${when}`;
  return mode === "Date" || isRunning(s) ? `${what[0].toUpperCase()}${what.slice(1)}` : `With START pressed today, ${what}`;
}
/* what a BrewStart still needs before it can be saved, for a setting (said under it) or for the whole step (said by
   SAVE): a time it can read, where one is typed (with none it heats as soon as the step starts); a date with DATE, where
   there's a time; the vessel; the element's watts for Ready by with a time still to come, which works out from them
   when to start heating; the strike temperature */
function needOf(s, label) {
  if (s.type !== "BrewStart" || s._removed) return "";
  const p = s.props || {};
  // what's typed but isn't a time is said once the box is left, not while it's being typed
  if (label === "StartTime" && !hm(p.StartTime)) return !norm(s._tt) || s._typing ? ""
    : TWELVE ? "That isn't a time: type it as 7, 7:30 or 730, and tap AM or PM." : "That isn't a time: type it as 7, 7:30 or 19:30.";
  if (label === "Ready_Temp") return num(p.Ready_Temp) == null ? "Needed: how hot to heat the water." : "";
  if (label === "StartDate" && hm(p.StartTime) && p.Mode === "Date" && !ymd(p.StartDate)) return "Needed with DATE.";
  if (label === "Heat_Kettle" && shows(s, "Heat_Kettle") && !norm(p.Heat_Kettle)) return "Needed: the vessel to heat.";
  if (label === "Heater_Watts" && usesTime(s, "Heater_Watts") && num(p.Heater_Watts) == null) return "Needed for Ready by: it works out when to start heating from the element's watts.";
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
/* a tap on SAVE while it waits: the first setting it waits for, its plate open and its box ready, its "Needed" line
   saying why, and a screen reader told the same */
const NEEDS = ["StartTime", "StartDate", "Heat_Kettle", "Heater_Watts", "Ready_Temp"];
function goToNeed(ed) {
  for (const s of live(ed)) {
    if (s.type !== "BrewStart" || !stepChange(ed, s).tag) continue;
    const l = NEEDS.find(x => needOf(s, x));
    if (!l) continue;
    $("#sr").textContent = needsWhy(ed);
    if (l === "StartTime") return showWhen(s._k);
    jump(s._k);
    const r = $(`#r-${s._k}-${l}`), f = $(`#i-${s._k}-${l}`);
    if (r) r.scrollIntoView({block: "center"});
    if (f) f.focus({preventScroll: true});
    return;
  }
}
function needsWhy(ed) {
  if (!ed) return "";
  for (const s of live(ed)) {
    if (s.type !== "BrewStart" || !stepChange(ed, s).tag) continue;
    // the step by the name the column shows it by
    const nm = nameIn(s), words = {StartTime: `Set the time for ${nm} first.`, StartDate: `Give ${nm} its date first.`, Heat_Kettle: `Choose the vessel for ${nm} first.`, Heater_Watts: `Give ${nm} the element's watts first.`, Ready_Temp: `Give ${nm} its strike temperature first.`};
    for (const l of Object.keys(words)) if (needOf(s, l)) return words[l];
  }
  return "";
}
/* whether a setting shows: as the plugin's form shows it, any one of the kind's conditions for it is enough. The Recipe
   Book keeps no time, so there BrewStart's When has no settings: its line says it heats as soon as the step starts */
function shows(s, label) {
  if (s.type === "BrewStart" && st.page !== "steps" && ["Timing", "Mode", "StartDate", "StartTime"].includes(label)) return false;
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
    const v = stepView(s, o.pre && o.pre.mi === s ? o.pre.t : null, !!o.run && !s._removed && (!s.status || s.status === "I"), o.hot && o.hot.si === s ? o.hot : null), ch = ed ? stepChange(ed, s) : {tag: ""};
    let right;
    if (o.run) {
      right = s.status === "D" ? "✓ DONE" : s.status === "A" ? `<span class="run"><i aria-hidden="true"></i>RUNNING</span>${st.loaded.left != null && i === b.cur ? `<span class="left">${mmss(st.loaded.left)} LEFT</span>` : ""}`
        : (s.status === "S" || s.status === "E") ? "STOPPED" : '<i class="todo" aria-hidden="true"></i><span class="sr">to come</span>';
    } else right = esc(kindName(s.type).toUpperCase());
    if (s === mv) right += `<span class="tag">MOVING</span>`;
    else if (ch.tag) right += `<span class="tag${ch.tag === "removed" ? " gone" : ""}">${ch.tag === "new" ? "NEW" : ch.tag === "removed" ? "REMOVED" : ch.tag === "moved" ? "MOVED" : "CHANGED"}</span>`;
    const cur = !mv && o.cur && s._k && o.cur === s._k ? ' aria-current="true"' : "";
    const cls = `step${s.status === "D" && o.run ? " done" : ""}${ch.tag === "removed" ? " removed" : ""}${s === mv ? " moving" : ""}`;
    const inner = `<span class="n">${i + 1}</span><span class="t">${esc(v.n)}</span>${v.ph ? `<span class="p">${v.ph}</span>` : v.p ? `<span class="p">${esc(v.p)}</span>` : ""}${v.note ? `<span class="p">${esc(v.note)}</span>` : ""}<span class="s">${right}</span>${v.adds ? `<span class="adds">${v.adds.map(a => `<span>${typeof a[0] === "number" ? `${fmt(a[0])} min` : esc(a[0])}</span><span>${esc(a[1])}</span><span>${esc(a[2])}</span>`).join("")}</span>` : ""}`;
    const go = s._k || "i" + i, before = mv && !s._removed ? slot(L.indexOf(s)) : "";
    if (mv) return `${before}<li id="c-${go}"><div class="${cls}">${inner}</div></li>`;
    return `<li id="c-${go}"><button type="button" class="${cls}" data-go="${go}"${cur} aria-label="Step ${i + 1}, ${esc(v.n)}${v.sr || v.p ? ", " + esc(v.sr || v.p) : ""}. Open its settings">${inner}</button></li>`;
  }).join("") + slot(L.length);
  const offer = o.bsadd && !mv ? `<li class="bsrow"><button type="button" class="bsadd" data-bsadd aria-label="Add ${STRIKE_STEP}: a BrewStart that ${START_WORDS}, goes in as step 1"><span class="n" aria-hidden="true">+</span><b>${STRIKE_STEP}</b><span class="d">${["BrewStart", START_WORDS, "goes in as step 1"].map(x => `<span class="nw">${x}</span>`).join(" · ")}</span></button></li>` : "";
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
      ${ed.mv ? moveBarHTML(ed) : ""}${d.steps.length ? stepsListHTML(d.steps, {ed, cur: ed.cur, bsadd: wantsStrike(d.steps), ...listFigs(strikeOf(ed))}) : `<p class="empty"><b>No steps yet</b>+ STEP adds the first.</p>`}`;
  }
  const b = brew(), on = isLoaded(r.file) && b.state !== "finished";
  const plus = on && addedOnDay(r) ? `, with ${esc(nameIn(st.loaded.steps[0]))} added` : "";
  // each part of Brew Day's status stays whole where the longer line wraps: "step 1 of 7", never "step" and "1 of 7"
  const meta = on ? `<span class="on${b.state === "running" ? " run" : ""}">On Brew Day${plus} · ${statusWords(b).toLowerCase().split(" · ").map(x => x.replace(/ /g, NB)).join(" · ")}</span>`
    : `Recipe Book${r.imported_from ? ` · imported from ${esc(r.imported_from)}, ${dateWords(r.modified, true)}` : ` · changed ${dateWords(r.modified, true)}`}`;
  const first = on ? cmd("", "BREW DAY", b.state === "running" ? "running there" : b.state === "ready" && !b.begun ? "start it there" : "where it is", {data: " data-tabgo=\"Brew Day\""}) : loadBtn(r.file, "col");
  const ask = st.ask && st.ask.kind === "load" && st.ask.from === "col" ? loadAskHTML(st.ask.file) : "";
  return `${back}<h2>${esc(r.name)}</h2>
    <p class="rmeta">${meta}</p>
    ${r.desc ? `<p class="desc">${esc(r.desc)}</p>` : ""}
    <div class="rctl four">${first}${cmd("", "EDIT", "steps and name", {data: " data-edit"})}${cmd("", "COPY", "as a new recipe", {data: " data-copy"})}${cmd("", "COMPARE", "with another", {data: " data-compare", why: st.book.length < 2 ? "There's no other recipe to compare it with." : ""})}</div>
    ${ask}${offerHTML(r.file)}<p class="note" id="col-note">${esc(st.notes.col || "")}</p>
    ${stepsListHTML(r.steps, {bsadd: wantsStrike(r.steps), ...listFigs(strikeIn(r.steps, r.mash_numbers, null))})}`;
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
  const ask = st.ask && (st.ask.kind === "unload" ? unloadAskHTML() : st.ask.kind === "tobook" ? toBookHTML() : st.ask.kind === "heatnow" && narrow() && st.view !== "plate" ? heatNowHTML() : "");
  return `<h2>${esc(L.name || "Steps with no name")}</h2>
    <p class="rmeta"><span class="on${b.state === "running" ? " run" : ""}">On Brew Day · ${statusWords(b).toLowerCase()}</span>${n ? ` · <b>${n} ${n === 1 ? "change" : "changes"} not saved</b>` : ""}</p>
    <div class="rctl">${cmd("", "BREW DAY", b.state === "running" ? "running there" : "start it there", {data: ' data-tabgo="Brew Day"'})}${cmd("", pendB ? "SAVING…" : "SAVE TO BOOK", pendB ? "waiting for CraftBeerPi" : "keep for next time", {busy: pendB, data: " data-tobook", why: pendB ? WAIT : n ? "SAVE your changes to the brew steps first, then keep them in the book." : "", live: true})}${cmd("", pendU ? "UNLOADING…" : "UNLOAD", pendU ? "waiting for CraftBeerPi" : "brew by hand", {busy: pendU, data: " data-unload", why: pendU ? WAIT : un.why || ""})}</div>
    ${ask || ""}<p class="note" id="col-note">${esc(st.notes.col || "")}</p>
    ${ed.mv ? moveBarHTML(ed) : ""}${stepsListHTML(ed.doc.steps, {ed, cur: ed.cur, run: true, bsadd: b.state === "ready" && !b.begun && wantsStrike(ed.doc.steps), ...listFigs(strikeOf(ed))})}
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
/* a BrewStart's time as the Recipe Book keeps it: none, and so no day or date, as the day goes with the time (bsDay). It
   heats as soon as its step starts */
const bookTime = p => Object.assign(p, {StartTime: "", Mode: "", StartDate: ""});
/* a brew step as CraftBeerPi's book_data() keeps it (server changes 8 and 14): the recipe, not this brew. A BrewStart
   goes in with no time (bookTime): a time is a plan for one brew day, set on Brew Day or Brew Steps for that day, and a
   recipe that kept one would wait for it at the next brew's START. Its grain temperature goes in blank, as tonight's
   grain belongs to the brew. CraftBeerPi also puts back a strike Brew Day's RAISE or LOWER STRIKE set for tonight's
   grain, as it was before (StrikeController.recipe_temps) */
function bookStep(s) {
  delete s.status;
  if (s.type === "BrewStart" && s.props) {
    bookTime(s.props);
    s.props.Grain_Temp = "";
  }
  return s;
}
function toBookHTML() {
  const L = st.loaded, r = book(L.file);
  const today = dateAt(cbDate()), name = L.name ? `${L.name}, ${today.getDate()} ${MON[today.getMonth()]}` : "";
  // a time set for this brew doesn't go into the book (bookStep), so the question says so
  const set = L.steps.find(s => s.type === "BrewStart" && hm((s.props || {}).StartTime));
  const keeps = set ? `<p>In the book, ${esc(nameIn(set))} ${START_WORDS}. ${readyBy(set.props) ? "Ready by" : "Start at"} ${esc(timeOfDay(hm(set.props.StartTime)))} is for this brew only.</p>` : "";
  return `<div class="confirm" role="group" aria-labelledby="ask-t" id="ask"><p id="ask-t">Keep these steps in the Recipe Book. ${r ? `<b>Replace ${esc(r.name)}</b> there, the copy they were loaded from, saved ${dateWords(r.modified, true)}? Or save them as a new recipe:` : "Save them as a new recipe:"}</p>${keeps}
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
// bar: a phone's save bar, where what SAVE waits for is the bar's own line (saveBarHTML), so SAVE keeps a short one
function saveBtns(n, where, bar) {
  const s = st.pend.save, need = !s && n ? needsWhy(E()) : "", count = `${n} ${n === 1 ? "change" : "changes"}`;
  const says = s ? "waiting for CraftBeerPi" : need ? (bar ? count : need.replace(/^./, c => c.toLowerCase()).replace(/\.$/, "")) : n ? `${count}, ${where}` : "nothing to save yet";
  return `<div class="btns ed sv">${cmd("", "UNDO", n ? `all ${n}` : "nothing yet", {data: " data-undoall", why: s ? WAIT : n ? "" : "Nothing to undo."})}${cmd("go", s ? "SAVING…" : "SAVE", says, {busy: s, data: " data-save", why: s ? WAIT : !n ? "Nothing has changed yet: change a step, then SAVE." : need, live: true})}</div>`;
}
/* a phone's save bar: how many changes aren't saved, or while SAVE waits, what it waits for, in the note colour */
function saveBarHTML(n) {
  const s = st.pend.save, need = !s && n ? needsWhy(E()) : "";
  return `<p${need ? ' class="nd"' : ""}>${s ? "Saving…" : need ? esc(need) : `${n} ${n === 1 ? "change" : "changes"} not saved`}</p>${saveBtns(n, st.page === "steps" ? "for this brew" : "in the book", true)}`;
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
function cmpParts(s, pre, hot) {
  const p = s.props || {}, out = [];
  if (s.type === "BrewStart") {
    const rt = num(p.Ready_Temp), vol = num(p.Volume), tm = hm(p.StartTime);
    if (hot) out.push({k: "temp", t: `${hot.t.toFixed(1)}${NB}${U}`, sr: underWords(hot)});
    else if (rt != null) out.push({k: "temp", t: `${fmt(rt)}${NB}${U}`});
    out.push({k: "time", t: heatsAtStart(s) ? START_WORDS : `${readyBy(p) ? "ready by" : "start at"} ${timeOfDay(tm)}`});
    if (vol != null && vol > 0) out.push({k: "vol", t: hltWater(vol, p.Volume_Unit === "L" ? "L" : "gal")});
    return out;
  }
  const temp = num(p.Temp), t = num(p.Timer);
  if (s.type === "MashInStep" && pre != null) out.push({k: "temp", t: `${pre.toFixed(1)}${NB}${U}, then malt`});
  else if (hot) out.push({k: "temp", t: `${hot.t.toFixed(1)}${NB}${U}`, sr: underWords(hot)});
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
/* a recipe's water figures, in the brewery's units: from its BeerSmith file's import (mash_numbers), its MashIn's own
   grain weight where it has none, the strike in use (the strike water step's, else the file's) and BrewStart's HLT
   water. Each {parts, w: the step it is that of, where it isn't the recipe's own figure}, null where the recipe has none */
const CMP_FIGS = [["grain", "Grain weight"], ["water", "Mash water"], ["strike", "Strike"], ["boil", "Before the boil"], ["hlt", "HLT water"]];
function cmpFigsOf(r) {
  const mn = r.mash_numbers && typeof r.mash_numbers === "object" ? r.mash_numbers : null, L = r.steps || [], vu = D.UNIT === "C" ? "L" : "gal";
  const mi = L.find(s => s.type === "MashInStep"), bs = L.find(s => s.type === "BrewStart");
  const kg = mn && num(mn.grain_kg) > 0 ? num(mn.grain_kg) : null, own = mi && num(mi.props.Grain_Kg) > 0 ? num(mi.props.Grain_Kg) : null;
  const g = roundTo(toShown("grain", kg ?? own, vu), 1), w = roundTo(toShown("water", mn && num(mn.infuse_l) > 0 ? num(mn.infuse_l) : null, vu), 2);
  const fg = mn && num(mn.for_grain_l) > 0 ? toShown("water", num(mn.for_grain_l), vu) : w, q = g != null && fg != null ? waterRatio(fg, vu, g) : null;
  const K = strikeIn(L, mn, null), S = K.S != null ? K.S : K.bs;
  const boil = mn && num(mn.boil_l) > 0 ? toShown("water", num(mn.boil_l), vu) : null, hlt = bs && num(bs.props.Volume) > 0 ? num(bs.props.Volume) : null;
  return {mn, rows: {
    grain: g == null ? null : {parts: [{k: "v", t: `${g}${NB}${MU}`}], w: kg == null ? `${nameIn(mi)}'s own` : ""},
    water: w == null ? null : {parts: [{k: "v", t: volText(w, vu)}, ...(q != null ? [{k: "q", t: ratioText(q)}] : [])], w: ""},
    strike: S == null ? null : {parts: [{k: "v", t: `${fmt(S)}${NB}${U}`}], w: ""},
    boil: boil == null ? null : {parts: [{k: "v", t: `${boil.toFixed(1)}${NB}${vu}`}], w: ""},
    hlt: hlt == null ? null : {parts: [{k: "v", t: `${fmt(hlt)}${NB}${bs.props.Volume_Unit === "L" ? "L" : "gal"}`}], w: ""}}};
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
/* the recipes with no mash figures, and what adds them: only a BeerSmith file's import keeps them, so one imported
   from BeerXML gets them by importing its file again */
function lacksNote(rs) {
  const file = r => r.imported_from === "BeerXML";
  if (rs.length === 2 && file(rs[0]) === file(rs[1])) return file(rs[0]) ? "Neither has mash figures from its BeerSmith file: import the files again to add them." : "Neither has mash figures: they come only from a BeerSmith file.";
  return rs.map(r => file(r) ? `${r.name} has no mash figures from its BeerSmith file: import the file again to add them.` : `${r.name} has no mash figures: they come only from a BeerSmith file.`).join(" ");
}
/* the comparison, group by group: each row with both recipes' boxes (a, b; null where one has none), the parts that
   differ (da, db), and whether it differs at all (dif). A figure one recipe lacks isn't a difference: it can't be
   compared (unk), and the group says which recipe has no mash figures, and what adds them */
function cmpModel(A, B) {
  const groups = [], fa = cmpFigsOf(A), fb = cmpFigsOf(B), water = [];
  for (const [k, label] of CMP_FIGS) {
    const x = fa.rows[k], y = fb.rows[k];
    if (!x && !y) continue;
    const [da, db] = x && y ? partDiffs(x.parts, y.parts) : [new Set(), new Set()];
    water.push({kind: "fig", label, a: x, b: y, xa: x ? x.parts : [], xb: y ? y.parts : [], da, db, dif: !!(x && y) && (da.size + db.size > 0), unk: !x || !y});
  }
  groups.push({id: "water", h: "The water", rows: water, noun: ["figure", "figures"], note: lacksNote([!fa.mn && A, !fb.mn && B].filter(Boolean))});
  const KA = strikeIn(A.steps, A.mash_numbers, null), KB = strikeIn(B.steps, B.mash_numbers, null);
  const pa = preheatIn(KA), pb = preheatIn(KB), ha = hltIn(KA), hb = hltIn(KB);
  groups.push({id: "steps", h: "The steps", noun: ["step", "steps"], rows: alignSteps(A.steps, B.steps).map(([a, b]) => {
    const xa = a ? cmpParts(a, pa && pa.mi === a ? pa.t : null, ha && ha.si === a ? ha : null) : [];
    const xb = b ? cmpParts(b, pb && pb.mi === b ? pb.t : null, hb && hb.si === b ? hb : null) : [];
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
const partsHTML = (xs, marks) => xs.map(x => mk(x.t, marks.has(x.k)) + (x.sr ? `<span class="sr">${esc(x.sr)}</span>` : "")).join(`${NB}· `);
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
  const hn = st.ask && st.ask.kind === "heatnow" && (!narrow() || st.view === "plate") ? heatNowHTML() : "";
  return `${back}${st.ask && st.ask.kind === "leave" && !narrow() ? leaveHTML() : ""}${hn}<div class="plates" id="plates">${h}</div>`;
}
const pickCls = k => E() && E().pick === k ? " pick" : "";
function overviewHTML() {
  const L = st.loaded, b = brew();
  return `<section class="plate${pickCls("o")}" id="p-o" data-k="o" aria-labelledby="h-o"><div class="phd"><h2 id="h-o">This brew's steps</h2><p class="sum">Brew Day's copy of <b>${esc(L.name)}</b>, loaded at ${esc(loadedAt(L))} from the Recipe Book.</p></div>
    <p class="lead">Change a step here and SAVE: the change is for this brew. To keep it for next time, <b>SAVE TO BOOK</b>. The steps run on <b>Brew Day</b>, where START is held for a second.</p>
    ${b.state === "running" ? `<p class="lead">Step ${b.cur + 1}, ${esc(L.steps[b.cur].name)}, is running: ${L.steps[b.cur].type === "BrewStart" ? "BrewStart takes its own settings while it runs, at SAVE, and the steps still to come can change too." : "CraftBeerPi doesn't change a step while it runs. The steps still to come can change."}</p>` : ""}</section>`;
}
function recipePlateHTML() {
  const ed = st.ed, d = ed.doc;
  const row = (k, n, h, multi) => {
    const ch = norm(d[k]) !== norm(ed.orig[k]);
    return `<div class="row${ch ? " chg" : ""}" id="r-r-${k}" data-s="r" data-p="${k}"><div class="lb"><label class="nm" for="i-r-${k}" id="n-r-${k}">${n}</label>${h ? `<p class="wh">${h}</p>` : ""}<p class="ky">${k}</p></div>
      <div class="ct"><textarea class="fld" id="i-r-${k}" rows="1" data-s="r" data-p="${k}"${multi ? "" : ""}>${esc(d[k])}</textarea>${stHTML(ch, ed.orig[k], "r", k)}</div></div>`;
  };
  return `<section class="plate${pickCls("r")}" id="p-r" data-k="r" aria-labelledby="h-r"><div class="phd"><h2 id="h-r">Name and notes</h2><p class="sum">${d.steps.length} ${d.steps.length === 1 ? "step" : "steps"} · ${esc(bookLine(d.steps.filter(s => !s._removed)).split(" · ").slice(1).join(" · ") || "no mash or boil yet")}</p></div>
    <div class="part">${row("name", "Name", BREWSCRIBE ? "As the Recipe Book, Brew Day and BrewScribe show it." : "As the Recipe Book and Brew Day show it.")}${row("author", "Author", "Put on recipes you write or import: Settings, Recipe author.")}${row("desc", "Description", "A line or two of your own. Shown under the name in the book.", true)}</div></section>`;
}
// a changed row's status line: what it was, and UNDO
function stHTML(changed, was, k, label, wasShown) {
  if (!changed) return `<p class="st" id="st-${k}-${label}"></p>`;
  return `<p class="st" id="st-${k}-${label}"><span class="was">was ${esc(wasShown != null ? wasShown : norm(was) === "" ? "blank" : was)}</span><button type="button" class="lnk" data-undo="${k}" data-p="${label}">UNDO</button></p>`;
}
function stepPlateHTML(ed, s, i) {
  const kc = CAT.KINDS[s.type], ch = stepChange(ed, s), run = st.page === "steps" && isRunning(s), done = st.page === "steps" && s.status === "D";
  // a running BrewStart takes its own settings at SAVE (change_settings), as the built page has it (liveBs): only its
  // name and kind stay as they are while it runs, and every other running step stays locked
  const lv = run && s.type === "BrewStart", lockOf = l => run && !(lv && l !== "name" && l !== "type");
  const L = live(ed), li = L.indexOf(s), free = firstFree(ed), begun = st.page === "steps" && s.status && s.status !== "I";
  // CraftBeerPi keeps every step up to the last one that has begun in its place, a step still to come among them too
  const held = st.page === "steps" && li >= 0 && li < free && origOf(ed, s) && !s._moved;
  const moveWhy = begun ? "It has begun, so it stays where it ran." : held ? `${nameIn(L[free - 1])} has begun, so the steps above it stay where they are.`
    : L.length - free < 2 ? (free ? "It is the only step still to come." : "It is the only step.") : "";
  const tools = ch.tag === "removed" ? `<button type="button" class="lnk" data-unremove="${s._k}">UNDO</button>`
    : run ? "" : ed.mv === s._k ? `<button type="button" class="lnk" data-mvcancel>Cancel move</button>`
    : `<button type="button" class="lnk" data-move="${s._k}"${moveWhy ? ` aria-disabled="true" data-why="${esc(moveWhy)}"` : ""}>Move</button><button type="button" class="lnk" data-remove="${s._k}">${ch.tag === "new" ? "Drop it" : "Remove step"}</button>`;
  const head = `<div class="phd"><h2 id="h-${s._k}"><span class="n">${i + 1}</span>${esc(s.name || kindName(s.type))}</h2><div class="stools">${tools}</div>
    <p class="sum"><b>${esc(kindName(s.type))}</b>${kc ? ` · ${esc(kc.h)}` : " · A kind of step from a plugin."}${ch.moved && origOf(ed, s) ? ` Moved: it was step ${ed.orig.steps.indexOf(origOf(ed, s)) + 1}.` : ""}</p></div>`;
  if (ch.tag === "removed") return `<section class="plate removed${pickCls(s._k)}" id="p-${s._k}" data-k="${s._k}" aria-labelledby="h-${s._k}">${head}<p class="lead">Removed. It goes when you SAVE; UNDO keeps it.</p></section>`;
  const lockNote = lv ? bsRunNote(ed, s)
    : run ? `<p class="pnote"><b>Running now.</b> CraftBeerPi doesn't change a step while it runs. To change it, STOP the brew on Brew Day first; or change the steps still to come.</p>`
    : done ? `<p class="pnote"><b>Done.</b> A change here counts only if the recipe is reset to step 1.</p>` : "";
  const moving = ed.mv === s._k ? `<p class="pnote mv">Moving it: tap <b>PUT IT HERE</b> in the steps where it goes, or FIRST or LAST above them.</p>` : "";
  const placed = ch.tag === "new" && s._where ? `<p class="pnote"><b>Went in as step ${li + 1}, ${esc(s._where)}.</b> MOVE puts it elsewhere.</p>` : "";
  const parts = kc ? kc.parts : [{rows: Object.keys(s.props || {})}];
  const host = figHost(ed);
  const body = [{rows: ["name", "type"]}, ...parts].map(p => {
    // the recipe's grain weight and mash water: under BrewStart's water, beside its HLT water; on a MashIn in place of
    // its own Grain_Kg and Mash_Water, on the figures' plate or saying where they are
    const figPart = (s.type === "BrewStart" && p.fill) || (s.type === "MashInStep" && (p.rows || []).includes("Grain_Kg"));
    const labels = (p.rows || []).filter(l => shows(s, l) && !(figPart && s.type === "MashInStep" && (l === "Grain_Kg" || l === "Mash_Water")));
    const rowList = labels.map(l => rowHTML(ed, s, l, lockOf(l)));
    if (figPart) {
      const figs = host === s ? figsHTML(ed) : s.type === "MashInStep" ? figsElsewhereHTML(ed, host, s) : "";
      const at = Math.max(labels.lastIndexOf("Volume"), labels.lastIndexOf("Volume_Unit"));
      rowList.splice(at >= 0 ? at + 1 : rowList.length, 0, figs);
    }
    const rows = p.adds ? addsHTML(ed, s, run) : rowList.join("");
    // BrewStart's When says what CraftBeerPi's clock reads, on Brew Steps (cbClockHTML), and when it heats (whenHTML);
    // with no time still to come it gives no notice, so the last part is the HLT's alone (hBare)
    const ph = s.type === "BrewStart" && p.hBare && !usesTime(s, "NotifyBefore") ? p.hBare : p.h;
    const when = p.when ? `<p class="whenl" id="when-${s._k}">${whenHTML(ed, s)}</p>` : "";
    const fill = p.fill && s._fill && ch.tag === "new" ? `<p class="pnote fill">${esc(s._fill)}</p>` : "";
    return `<div class="part">${ph ? `<h3>${esc(ph)}</h3>` : ""}${p.when && st.page === "steps" ? cbClockHTML() : ""}${fill}${rows}${when}</div>`;
  }).join("");
  return `<section class="plate${run && !lv ? " locked" : ""}${pickCls(s._k)}" id="p-${s._k}" data-k="${s._k}" aria-labelledby="h-${s._k}">${head}${lockNote}${moving}${placed}${body}</section>`;
}
function rowHTML(ed, s, label, locked) {
  const o = origOf(ed, s), isName = label === "name", isType = label === "type";
  // the dough-in MashIn's temperature is the rest, its pre-heat said under it; under the strike water step's strike,
  // what the HLT and MashIn heat to; under BrewStart's HLT water, where the water goes
  const K = s.type === "BrewStart" || s.type === "MashInStep" ? strikeOf(ed) : null;
  const rest = !!K && s.type === "MashInStep" && label === "Temp" && !!meta(s.type, label).rest && K.mi === s;
  const strike = !!K && K.si === s && K.prop === label, split = s.type === "BrewStart" && label === "Volume";
  const m = isName ? {n: "Name", h: BREWSCRIBE ? "As Brew Day, the event line and BrewScribe show it." : "As Brew Day and the event line show it."} : isType ? {n: "Kind of step", h: "Changing it keeps the settings both kinds have."} : rest ? meta(s.type, label).rest : meta(s.type, label);
  const v = isName ? s.name : isType ? s.type : (s.props || {})[label];
  const ov = !o ? undefined : isName ? o.name : isType ? o.type : (o.props || {})[label];
  const changed = !!o && !same(v, ov);
  const key = isName ? "name" : isType ? `type · ${s.type}` : label;
  const was = !changed ? null : isType ? kindName(ov) : isName ? ov : shownValue(s, label, ov);
  // the help: its line, and what each choice or special value does, the one for its value now lit; a MashIn's grain
  // probe's follows its pre-heat and the mash figures
  let h = isName || isType ? m.h : helpOf(s, label, m, strike ? K : null), means = isName || isType ? [] : meansOf(s, label, m);
  if (K && s.type === "MashInStep" && label === "Grain_Sensor") ({h, means} = grainNote(ed, s, K));
  const id = `${s._k}-${label}`, figs = strike ? `sl-${s._k}` : rest ? `pre-${s._k}` : split ? `ws-${s._k}` : "";
  // each choice button is described by its own row; the help line, the rows no button has and the figures under the
  // control describe the control as a whole
  const t = isName || isType ? null : typeOf(s.type, label);
  const says = Array.isArray(t) ? (m.opts ? Object.values(m.opts) : t).map(x => String(x).toLowerCase()) : [], own = {}, group = [];
  means.forEach(([k], i) => { if (says.includes(k.toLowerCase())) own[k.toLowerCase()] = `whl-${id}-${i}`; else group.push(`whl-${id}-${i}`); });
  const desc = [h && `wh-${id}`, ...(says.length ? group : means.length ? [`whl-${id}`] : []), figs].filter(Boolean).join(" ");
  // a setting only a time still to come uses is there, hidden, while there's none: typing a time shows it in place
  const hid = s.type === "BrewStart" && TIMED.includes(label) && !usesTime(s, label);
  return `<div class="row${changed ? " chg" : ""}" id="r-${id}" data-s="${s._k}" data-p="${label}"${hid ? " hidden" : ""}><div class="lb"><label class="nm" for="i-${id}" id="n-${id}">${esc(m.n)}</label>${helpHTML(id, h, means, litOf(s, label, v, means))}<p class="ky">${esc(key)}</p></div>
    <div class="ct">${ctlHTML(s, label, v, locked, desc, own)}${rest ? preLineHTML(ed, s) : ""}${strike ? strikeLineHTML(ed, s, label) : ""}${split ? hltSplitHTML(ed, s) : ""}${stHTML(changed, ov, s._k, label, was)}<p class="why" id="need-${id}">${esc(needOf(s, label) || warnOf(s, label))}</p></div></div>`;
}
function ctlHTML(s, label, v, locked, desc, own = {}) {
  const id = `i-${s._k}-${label}`, dis = locked ? " disabled" : "", data = ` data-s="${s._k}" data-p="${label}"`, dsc = desc ? ` aria-describedby="${desc}"` : "";
  if (label === "name") return `<textarea class="fld" id="${id}" rows="1"${data}${dsc}${dis}>${esc(v)}</textarea>`;
  if (label === "type") {
    const known = Object.keys(CAT.KINDS);
    return `<select class="fld" id="${id}"${data}${dsc}${dis}>${(known.includes(v) ? known : [v, ...known]).map(t => `<option value="${esc(t)}"${t === v ? " selected" : ""}>${esc(kindName(t))}</option>`).join("")}</select>`;
  }
  const t = typeOf(s.type, label), m = meta(s.type, label);
  if (Array.isArray(t)) {
    // a blank setting shows the choice the step takes for it (blankOf): a BrewStart saved with no Timing is Ready by
    const opts = m.opts ? Object.keys(m.opts) : t, cur = norm(v) === "" ? blankOf(s, label, m) || "" : norm(v);
    return `<div class="seg" role="radiogroup" aria-labelledby="n-${s._k}-${label}"${dsc} id="${id}" data-v="${esc(norm(v))}">${opts.map(x => { const d = own[String((m.opts || {})[x] || x).toLowerCase()]; return `<button type="button" role="radio" aria-checked="${String(cur === x)}"${d ? ` aria-describedby="${d}"` : ""} data-set="${esc(x)}"${data}${locked ? ' aria-disabled="true" data-why="Running now: CraftBeerPi doesn\'t change a step while it runs."' : ""}>${esc((m.opts || {})[x] || x)}</button>`; }).join("")}</div>`;
  }
  if (t === "kettle" || t === "sensor" || t === "actor") {
    const list = t === "kettle" ? D.KETTLES : t === "sensor" ? D.SENSORS : D.ACTORS;
    return `<select class="fld" id="${id}"${data}${dsc}${dis}><option value=""${norm(v) === "" ? " selected" : ""}>${esc(m.blank || "None chosen")}</option>${list.map(x => `<option value="${esc(x.id)}"${x.id === v ? " selected" : ""}>${esc(x.name)}</option>`).join("")}</select>`;
  }
  if (t === "number") { const u = unitOf(m, s); return `<span class="numf"><input id="${id}" inputmode="decimal" autocomplete="off" value="${esc(norm(v))}"${data}${dis}${dsc}${m.blank ? ` placeholder="${esc(m.blank)}"` : ""}>${u ? `<span>${esc(u)}</span>` : ""}</span>`; }
  if (t === "time") return timeCtl(s, label, v, locked, desc);
  if (t === "date") return `<input class="fld" type="date" id="${id}" value="${esc(norm(v))}"${data}${dsc}${dis}>`;
  return `<textarea class="fld" id="${id}" rows="1"${data}${dsc}${dis}>${esc(norm(v))}</textarea>`;
}
/* a time of day, typed in a box and read by readTime(); with 12-hour times, AM and PM are two buttons beside it, as a
   phone's number keys have no letters. A box with no time yet shows AM: BrewStart's water is nearly always for the
   morning. It has no example time in it, which would read as a time set; its help says how to type one (TYPE), and the
   box is described by its help and by what's needed under it. What can't be read stays in the box as typed (_tt), and
   the step has no time until it can be. CLEAR TIME, beside a time or what's typed, empties the box: with no time the
   step heats as soon as it starts */
function timeCtl(s, label, v, locked, desc) {
  const id = `i-${s._k}-${label}`, t = hm(v), half = t ? halfOf(t) : s._half || "am";
  const why = locked ? ' aria-disabled="true" data-why="Running now: CraftBeerPi doesn\'t change a step while it runs."' : "";
  const box = `<input class="fld tmbox" id="${id}" inputmode="numeric" autocomplete="off" maxlength="8" value="${esc(t ? boxText(t) : norm(s._tt))}" data-s="${s._k}" data-p="${label}" aria-describedby="${[desc, `need-${s._k}-${label}`].filter(Boolean).join(" ")}"${locked ? " disabled" : ""}>`;
  const clr = `<button type="button" class="lnk" id="ct-${s._k}" data-cleartime="${s._k}"${t || norm(s._tt) ? "" : " hidden"}${why}>Clear time</button>`;
  if (!TWELVE) return `<div class="tmf" role="group" aria-labelledby="n-${s._k}-${label}">${box}${clr}</div>`;
  const b = h => `<button type="button" role="radio" aria-checked="${String(half === h)}" data-half="${h}" data-s="${s._k}" data-p="${label}"${why}>${h.toUpperCase()}</button>`;
  return `<div class="tmf" role="group" aria-labelledby="n-${s._k}-${label}">${box}<div class="seg ampm" role="radiogroup" aria-label="AM or PM" id="${id}-half">${b("am")}${b("pm")}</div>${clr}</div>`;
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
      <dt>Mash in and mash out<small>Added when the recipe has none.</small></dt><dd>${C.AddMashInStep === "Yes" ? "Mash in" : ""}${C.AddMashInStep === "Yes" && C.AddMashOutStep === "Yes" ? " and " : ""}${C.AddMashOutStep === "Yes" ? "mash out" : ""}<small>AddMashInStep, AddMashOutStep</small></dd>
      ${D.HERMS ? `<dt>${STRIKE_STEP}<small>${C.AddStrikeWaterStep === "No" ? "A" : "Added as step 1: a"} recipe file never has the step that heats the strike water.</small></dt><dd>${C.AddStrikeWaterStep === "No" ? "Not added" : `BrewStart, on the ${esc(nameOf(D.KETTLES, hltOf([])) || "HLT")}`}<small>AddStrikeWaterStep</small></dd>` : ""}</dl>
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
  // no recipe file carries a BrewStart, so an import's first step is one only where CraftBeerPi added it (added)
  const r = book(R.file), added = R.added ? ` CraftBeerPi added ${esc(r.steps[0].name)} as step 1.` : "";
  return `<div class="impok" role="status">${ICON.tick}<p><b>Imported ${esc(r.name)}.</b> ${R.replaced ? "Its earlier import in the Recipe Book was replaced." : "It's in your Recipe Book, at the top."}${added} ${narrow() ? "Open it to check its steps before you brew it." : "Check its steps on the left before you brew it."}</p><ul class="bkl">${bookRowHTML(r)}</ul></div>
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
  // the question before heating now stands while SAVE would still do what it says: UNDO or another time closes it
  if (st.ask && st.ask.kind === "heatnow") { const hn = E() ? heatNowOf(E()) : null; if (!hn || hn.k !== st.ask.k || hn.say !== st.ask.say) st.ask = null; }
  // comparing lasts while its pane is open; choosing the other recipe, while the book's list is
  if (st.cmp && (st.page !== "book" || (st.cmp.b ? st.pane !== "compare" : st.pane !== "list"))) st.cmp = null;
  paintFrame();
  $("#tool").innerHTML = toolHTML();
  $("#col").innerHTML = colHTML();
  $("#work").innerHTML = workHTML();
  $("#pane").setAttribute("aria-label", st.page === "steps" ? "This brew's steps" : st.pane === "edit" ? "The recipe's settings" : st.pane === "import" ? "Import a recipe" : st.pane === "compare" ? "Two recipes compared" : "Recipe Book");
  const ed = E(), n = ed ? changes(ed) : 0, bar = $("#savebar"), editing = st.page === "steps" ? !!st.loaded : st.pane === "edit";
  bar.hidden = !(editing && (n || st.pend.save));
  if (!bar.hidden) bar.innerHTML = saveBarHTML(n);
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
        $(`#st-${k}-${label}`).outerHTML = stHTML(ch, ov, k, label, ch ? (label === "name" ? ov : shownValue(s, label, ov)) : null);
      }
    }
    if (label !== "name") paintHelp(ed, s, label);
    if (s.type === "BrewStart") { const w = $(`#when-${k}`), nd = $(`#need-${k}-${label}`); if (w) w.innerHTML = whenHTML(ed, s); if (nd) nd.textContent = needOf(s, label) || warnOf(s, label); paintTimed(k, s); }
    if (label === "name") { const h = $(`#h-${k}`); if (h) h.innerHTML = `<span class="n">${ed.doc.steps.indexOf(s) + 1}</span>${esc(s.name || kindName(s.type))}`; }
  }
  paintFigs();
  paintCounts();
}
/* as BrewStart's time is typed: CLEAR TIME beside a time or what's typed, the element's watts and the notice before
   heating only with a time still to come (usesTime), and the last part's heading naming the notice only while it shows.
   Shown and hidden in place, so the box being typed in keeps its focus */
function paintTimed(k, s) {
  const c = $(`#ct-${k}`);
  if (c) c.hidden = !hm(s.props.StartTime) && !norm(s._tt);
  TIMED.forEach(l => { const r = $(`#r-${k}-${l}`), nd = $(`#need-${k}-${l}`); if (r) r.hidden = !usesTime(s, l); if (nd) nd.textContent = needOf(s, l) || warnOf(s, l); });
  const h = $(`#p-${k} .part:has(#r-${k}-Heat_Kettle) > h3`), part = CAT.KINDS.BrewStart.parts.find(x => x.hBare);
  if (h && part) h.textContent = usesTime(s, "NotifyBefore") ? part.h : part.hBare;
}
/* after a change typed: the column, the tool row and the save bar follow, the column keeping its place */
function paintCounts() {
  const ed = E(), sc = $("#steps"), top = sc ? sc.scrollTop : 0;
  $("#col").innerHTML = colHTML();
  if ($("#steps")) $("#steps").scrollTop = top;
  $("#tool").innerHTML = toolHTML();
  const n = changes(ed), bar = $("#savebar");
  bar.hidden = !n;
  if (n) bar.innerHTML = saveBarHTML(n);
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
  // the question before heating now sits over the plates: the step it asks about stays marked
  if (st.ask && st.ask.kind === "heatnow") cur = st.ask.k;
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
   save bar and tabs below (their scroll margins in recipes.css), and doesn't leave When's heading or a setting's row
   cut in two. Called as When opens and after a key or a tap, never as a box is left: a scroll between a finger going
   down and coming up can put the tap on another control. A phone's on-screen keyboard covers the page without making
   it shorter, so the visual viewport is checked too */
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
  // what the pinned bars cut goes out of view whole: When's heading, or a setting's row under the clock band, so no
  // help shows without its control. The time's own row stays, and the box is well below what goes
  const part = ctl.closest(".part"), top = coverTop(), band = $(".cbbar", part), own = box.closest(".row");
  const h = part.querySelector(":scope > h3"), r = h && h.getBoundingClientRect();
  if (r && r.top < top - 1 && r.bottom > top + 1) return void (sc.scrollTop += r.bottom - top);
  const under = band ? Math.max(top, band.getBoundingClientRect().bottom) : top;
  const cut = $$(".row", part).filter(x => x !== own).map(x => x.getBoundingClientRect()).find(b => b.top < under - 1 && b.bottom > under + 1);
  if (cut) sc.scrollTop += cut.bottom - under;
}
/* a BrewStart opens at its When settings, the focus in its time box: the time is the one thing only the brewer knows,
   and CLEAR TIME is beside one. The column (or, one thing at a time, the way back) still says where it went */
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
/* the focus on a setting's control: a switch's lit choice, else its box; after UNDO, whose button goes with the change,
   and after the question before heating now, whose buttons go with it. Brought into view only where it is out of it;
   BrewStart's time box with what's said under it, above a phone's save bar (keepWhenInView) */
function focusCtl(k, label) {
  requestAnimationFrame(() => {
    const c = $(`#i-${k}-${label}`), f = !c ? null : c.matches("button, input, select, textarea") ? c : $('[role=radio][aria-checked="true"]', c) || $("button, input, select, textarea", c);
    if (!f) return;
    f.focus({preventScroll: true});
    if (label === "StartTime") return keepWhenInView(k);
    const r = f.getBoundingClientRect();
    if (r.top < coverTop() || r.bottom > innerHeight) f.scrollIntoView({block: "center"});
  });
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
    loadNew(file);
    st.loaded.at = st.clock; st.loaded.day = cbDate();
    st.bs = null; st.offer = null;
    const added = addedOnDay(r) ? `, with ${nameIn(st.loaded.steps[0])} added as step 1` : "";
    event(`${r.name} loaded${added}`, "confirmed", "ok");
    $("#sr").textContent = `${r.name} loaded onto Brew Day${added}, ready to start.`;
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
/* what SAVE would have a running BrewStart do at once while it waits for its time: heat the HLT now. No time in place
   of its time (CLEAR TIME), a time that has passed, or with Ready by a new time too soon for its heating (tooSoon). SAVE
   asks first, as heat only comes on with a held press (Brew Day's Held Heat Rule): what it heats, and why now (say).
   For a time too soon BrewStart also says why once it heats (heard, its notify_ready_late). With no time it says
   nothing of its own, as at START: the plate says it heats (bsRunNote). Not once it heats or holds the water, which a
   new time doesn't change */
function heatNowOf(ed) {
  for (const s of live(ed)) {
    const o = origOf(ed, s);
    if (s.type !== "BrewStart" || !isRunning(s) || !o || !hm(o.props.StartTime) || bsDoing(s) !== "waiting") continue;
    const at = timeOfDay(hm(o.props.StartTime)), by = readyBy(o.props) ? "by" : "at", kettle = nameOf(D.KETTLES, s.props.Heat_Kettle) || "HLT", w = bsLeft(s.props);
    if (!hm(s.props.StartTime) || (w && w.left <= 0)) return {k: s._k, at, by, say: `BrewStart heats the ${kettle} now, not ${by} ${at}.`};
    const soon = tooSoon(ed, s);
    if (soon) return {k: s._k, at, by, soon: true, say: `BrewStart heats the ${kettle} now: it needs ${soon.need}, and ${soon.at} is ${soon.away} away.`,
      heard: `Heating now. The water will be ready about ${soon.eta}, later than the ${soon.at} you set.`};
  }
  return null;
}
/* the question, in Brew Day's words for its HEAT NOW: what happens and why now. HEAT NOW is held for a second, with
   "hold to start" under it, as every press that switches heat on is; KEEP is a tap. Neither has the focus, which goes to
   the words, and a press let go too early is said under them */
function heatNowHTML() {
  const a = st.ask;
  return `<div class="confirm" role="group" aria-labelledby="hn-t" id="ask"><p id="hn-t" tabindex="-1">${esc(a.say)}</p>
    <div class="acts"><button type="button" class="yes hold" data-hold="heatnow"><span class="fill"></span><span class="lb">HEAT NOW</span><small>hold to start</small></button><button type="button" data-yes="keeptime">KEEP ${esc(a.at.toUpperCase())}</button></div>
    <p class="note" id="hn-note" aria-live="polite"></p></div>`;
}
// the question in view, the focus on its words rather than on an answer
const focusHeatNow = () => requestAnimationFrame(() => { const a = $("#ask"), p = $("#hn-t"); if (a) a.scrollIntoView({block: "nearest"}); if (p) p.focus({preventScroll: true}); });
/* asked: the question before heating now, answered with a held HEAT NOW; SAVE goes on only while it still says what
   SAVE would do. back: the setting the focus goes back to once saved */
function save(asked, back) {
  const ed = E();
  if (!ed || !changes(ed) || st.pend.save) return;
  if (needsWhy(ed)) return goToNeed(ed);
  // a waiting BrewStart that would heat at once: SAVE asks first, naming what happens and why now
  const hn = st.page === "steps" ? heatNowOf(ed) : null;
  if (hn && !(asked && asked.k === hn.k && asked.say === hn.say)) { st.ask = {kind: "heatnow", ...hn}; render(); return focusHeatNow(); }
  const after = back || (hn ? {k: hn.k, label: "StartTime"} : null);
  st.pend.save = true; render();
  later(() => {
    delete st.pend.save;
    const figs = figChanges(ed) ? {mn: figNumbersSaved(ed), keys: Object.keys(ed.doc.figs)} : null, gone = ed.doc.steps.filter(s => s._removed).map(s => s._k);
    const keep = ed.doc.steps.filter(s => !s._removed).map(s => { const c = clone(s); for (const x of ["_moved", "_where", "_fill", "_tt", "_half", "_base", "_typing"]) delete c[x]; return c; });
    // on Brew Steps a BrewStart's day goes with its time (sendDay)
    if (st.page === "steps") keep.forEach(s => { if (s.type === "BrewStart" && s.props) sendDay(s.props); });
    // a MashIn's own copy of a figure changed goes, as it reads the recipe's: on Brew Steps only the steps still to come
    if (figs) keep.forEach(s => { if (s.type === "MashInStep" && (st.page !== "steps" || s.status === "I")) figs.keys.forEach(k => { if (norm(s.props[FIG[k].prop]) !== "") s.props[FIG[k].prop] = ""; }); });
    ed.doc.steps = keep; ed.doc.figs = {}; st.figTxt = null;
    // a removed step has no plate once saved: a phone showing it goes back to the steps
    if (gone.includes(ed.pick)) { ed.pick = null; if (narrow() && st.view === "plate") st.view = "recipe"; }
    if (figs) { if (st.page === "steps") st.loaded.mash_numbers = figs.mn; else book(ed.file).mash_numbers = figs.mn; }
    if (st.page === "steps") {
      // with HEAT NOW held BrewStart heats at once and keeps that with the step (_brewstart_heating), so its plate says
      // it heats (bsRunNote); the plan it waited by is over
      if (hn) { keep.forEach(s => { if (s._k === hn.k) s.props._brewstart_heating = true; }); delete st.loaded.plan; }
      st.loaded.steps = keep.map(s => { const c = clone(s); delete c._k; return c; });
      ed.orig = clone(ed.doc);
      event(`${st.loaded.name}: brew steps saved for this brew`, "confirmed", "ok");
      // for a time too soon, BrewStart's own word for why it heats now (notify_ready_late)
      if (hn && hn.heard) event(hn.heard, "from CraftBeerPi", "");
    } else {
      const r = book(ed.file);
      Object.assign(r, {name: ed.doc.name, author: ed.doc.author, desc: ed.doc.desc, steps: keep.map(s => { const c = clone(s); delete c._k; return c; }), modified: fileNow()});
      delete r.imported_from;
      ed.orig = clone(ed.doc);
      event(`${r.name} saved in the Recipe Book`, "confirmed", "ok");
      if (isLoaded(r.file)) st.offer = r.file;
    }
    render();
    if (after) focusCtl(after.k, after.label);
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
  if ("hold" in ds) return;
  if (b.getAttribute("aria-disabled") === "true") {
    e.preventDefault();
    if (ds.load) return say(ds.from, ds.load, ds.why);
    if ("unload" in ds || "tobook" in ds) return say("col", null, ds.why);
    // SAVE waiting for a setting goes to it, where its "Needed" line says why
    if ("save" in ds && !st.pend.save && needsWhy(E())) return goToNeed(E());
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
    // KEEP puts the timing, day and time back as saved, says BrewStart keeps waiting, and saves anything else changed,
    // as SAVE was pressed. HEAT NOW is held (held())
    if (ds.yes === "keeptime") {
      const ed = E(), s = stepByKey(a.k), o = s && origOf(ed, s), back = {k: a.k, label: "StartTime"};
      st.ask = null;
      if (s && o) { for (const x of ["Timing", "Mode", "StartDate", "StartTime"]) s.props[x] = o.props[x]; delete s._tt; delete s._typing; }
      toast(`BrewStart keeps waiting: ${a.by === "by" ? "ready by" : "start at"} ${a.at}.`);
      if (changes(ed)) return save(null, back);
      render();
      return focusCtl(back.k, back.label);
    }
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
    const s = stepByKey(ds.go);
    // a BrewStart on Brew Steps, still to come or running, opens at When, at its time
    if (st.page === "steps" && s && s.type === "BrewStart" && (!s.status || s.status === "I" || s.status === "A")) return showWhen(ds.go);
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
  // + Heat strike water, over step 1 of a recipe without one: added first, filled in, heating as soon as it starts
  if ("bsadd" in ds) {
    if (st.page === "book" && st.pane !== "edit") startEdit(st.open);
    const ed = E(), s = newStep("BrewStart");
    insertAt(ed, s, firstFree(ed)); s._where = "before everything else";
    ed.kinds = false; ed.cur = s._k;
    if (narrow()) st.view = "recipe";
    render();
    return requestAnimationFrame(() => showWhen(s._k));
  }
  // CLEAR TIME: no time, so the step heats as soon as it starts; a change like any other, which SAVE sends and UNDO
  // puts back. The focus goes to the emptied box, as the button goes with the time
  if (ds.cleartime) {
    const k = ds.cleartime, s = stepByKey(k);
    setProp(k, "StartTime", ""); delete s._tt; delete s._typing;
    render(); return focusCtl(k, "StartTime");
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
    // BrewStart's lit day, where it has none, is the day it takes already (bsDay): a tap on it changes nothing
    if (ds.p === "Mode" && b.getAttribute("aria-checked") === "true") return;
    setProp(ds.s, ds.p, ds.set); const id = b.closest(".seg").id; render(); const nb = $(`#${id} [data-set="${CSS.escape(ds.set)}"]`); if (nb) nb.focus({preventScroll: true});
    const sk = ds.s && ds.s !== "r" ? stepByKey(ds.s) : null;
    if (sk && sk.type === "BrewStart" && (ds.p === "Timing" || ds.p === "Mode")) keepWhenInView(ds.s);
    return;
  }
  if (ds.figundo) { st.figTxt = null; setFig(E(), ds.figundo, null); return render(); }
  if (ds.undo) {
    const ed = E(), k = ds.undo, label = ds.p;
    if (k === "r") ed.doc[label] = ed.orig[label];
    else { const s = stepByKey(k), o = origOf(ed, s); delete s._tt; delete s._typing; if (label === "name") s.name = o.name; else if (label === "type") { s.type = o.type; s.props = clone(o.props); } else s.props[label] = o.props[label]; }
    render();
    return focusCtl(k, label);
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
    // the file's steps, with Heat strike water first where they want it; added, as CraftBeerPi's answer has strike_water
    const mn = x.mash_numbers ? clone(x.mash_numbers) : undefined, raw = clone(x.steps), steps = withStrike(raw, mn || (old && old.mash_numbers)), added = steps !== raw;
    if (old) {
      Object.assign(old, {steps, modified: fileNow()}, mn ? {mash_numbers: mn} : {});
      // Brew Day keeps the copy it loaded; the column says so, with LOAD AGAIN, as after SAVE
      if (isLoaded(file)) st.offer = file;
    } else st.book.push({file, name: x.name, author: D.CONFIG.AUTHOR, imported_from: f.kind, steps, modified: fileNow(), mash_numbers: mn});
    I.result = {ok: true, id, file, replaced: !!old, warn: x.warn, added};
    st.open = file;
    event(`${f.kind} recipe imported: ${x.name}. ${old ? "Its earlier copy in your Recipe Book was replaced." : "Kept in your Recipe Book."}${added ? " " + STRIKE_WORDS : ""}`, "from CraftBeerPi", "");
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
  const x = figsOf(E())[f.dataset.fig];
  f.value = x.now == null ? "" : String(x.now);
});
/* a box the strike's figures follow (the strike, the HLT's water, MashIn's rest, the mash water), once left after a
   change: a screen reader hears them as they now read, once, rather than at every key */
function sayStrike(f) {
  const ed = E();
  if (!ed || !(f.dataset.fig === "water" || ["Ready_Temp", "Volume", "Temp"].includes(f.dataset.p))) return;
  const K = strikeOf(ed), said = K.si ? readoutsSaid(strikeRows(ed, K.si, K.prop)) : "";
  if (said) $("#sr").textContent = said;
}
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
  sayStrike(f);
  if (f.tagName !== "SELECT" || !f.dataset.s) return;
  setProp(f.dataset.s, f.dataset.p, f.value);
  const id = f.id; render(); const n = $("#" + id); if (n) n.focus({preventScroll: true});
});
document.addEventListener("keydown", e => {
  const hl = e.target.closest ? e.target.closest("[data-hold]") : null;
  if (hl && (e.key === " " || e.key === "Enter")) { e.preventDefault(); if (!e.repeat) { holdKey = true; holdStart(hl); } return; }
  if (e.target.tagName === "TEXTAREA" && e.key === "Enter" && !e.isComposing) e.preventDefault();
  if (e.key === "Escape") {
    holdEnd(false);
    if (e.target.id === "q" && st.q) { st.q = ""; e.target.value = ""; $("#work").innerHTML = bookHTML(); return; }
    if (E() && E().mv) { E().mv = null; return render(); }
    if (picking()) { st.cmp = null; if (narrow()) st.view = "recipe"; return render(); }
    if (st.ask) { const a = st.ask; st.ask = null; render(); if (a.kind === "heatnow") focusCtl(a.k, "StartTime"); }
  }
  if (e.target.getAttribute && e.target.getAttribute("role") === "radio" && /^Arrow(Left|Right|Up|Down)$/.test(e.key)) {
    e.preventDefault();
    const rs = $$("[role=radio]", e.target.closest(".seg")), i = rs.indexOf(e.target), nx = rs[(i + (/Right|Down/.test(e.key) ? 1 : rs.length - 1)) % rs.length];
    nx.focus(); nx.click();
  }
});
/* ---------- press and hold: heat only comes on with a held press (Brew Day's Held Heat Rule) ----------
   one second, by pointer or with Space or Enter, Element Orange sweeping across the button as it's held. Letting go
   early starts nothing, and the question says so. After a pointer hold that acted, the click that ends the press would
   land on whatever is under the finger once the question has gone, so it is dropped */
const HOLD_MS = 1000;
let hold = null, holdKey = false, swallow = false;
function holdStart(el) {
  if (hold) return;
  el.classList.add("holding");
  hold = {el, key: holdKey, timer: setTimeout(() => {
    const what = hold.el.dataset.hold;
    swallow = !hold.key; el.classList.remove("holding"); hold = null;
    held(what);
  }, HOLD_MS)};
}
function holdEnd(early) {
  if (!hold) return;
  const el = hold.el;
  clearTimeout(hold.timer); el.classList.remove("holding"); hold = null;
  const n = early ? $("#hn-note") : null;
  if (n) n.textContent = "Keep holding for one second. Heat only comes on with a held press.";
}
// HEAT NOW held: SAVE goes on with the question it answers
function held(what) {
  if (what !== "heatnow" || !st.ask || st.ask.kind !== "heatnow") return;
  const a = st.ask;
  st.ask = null;
  save(a);
}
document.addEventListener("pointerdown", e => {
  const el = e.target.closest ? e.target.closest("[data-hold]") : null;
  if (!el || e.button !== 0) return;
  // no focus on a pointer press: the focus ring is for the keyboard
  e.preventDefault();
  try { el.setPointerCapture(e.pointerId); } catch (_) {}
  holdKey = false; holdStart(el);
});
document.addEventListener("pointerup", () => { holdEnd(true); if (swallow) setTimeout(() => { swallow = false; }, 0); });
document.addEventListener("pointercancel", () => holdEnd(false));
document.addEventListener("click", e => { if (swallow) { e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener("contextmenu", e => { if (e.target.closest && e.target.closest("[data-hold]")) e.preventDefault(); });
document.addEventListener("keyup", e => { if (holdKey && (e.key === " " || e.key === "Enter")) { e.preventDefault(); holdKey = false; holdEnd(true); } });
/* a file dropped on the drop area is sent as CHOOSE FILE sends one; the mockup shows the made-up v6 file */
document.addEventListener("dragover", e => { const d = e.target.closest && e.target.closest("#drop"); if (!d) return; e.preventDefault(); d.classList.add("over"); });
document.addEventListener("dragleave", e => { const d = e.target.closest && e.target.closest("#drop"); if (d) d.classList.remove("over"); });
document.addEventListener("drop", e => { const d = e.target.closest && e.target.closest("#drop"); if (!d) return; e.preventDefault(); d.classList.remove("over"); $("[data-choose]").click(); });
$("#pane").addEventListener("scroll", () => requestAnimationFrame(spy), {passive: true});
addEventListener("scroll", () => requestAnimationFrame(spy), {passive: true});
addEventListener("resize", () => { applyView(); grow(); fitPinned(); });

/* ---------- moments (the strip at the top) ---------- */
const V4 = "FtHtz5YsgsSFEikqEieXJb", V5 = "YhweWUoDCyYKB887DJ9EXd", V3 = "JimaSx8vJFQoZ2wjioiVRT", BS = "Sm2ziW9v2nxAMid7ft6PTr", GL = "goldilocksPaleAle000001";
const at = (clock, evs) => { st.clock = clock; if (evs) st.events = evs.concat(st.events); };
const editScene = (file, fn, cur) => () => { loadFrom(V5); st.open = file; startEdit(file); st.view = "recipe"; fn(st.ed); if (cur != null) { const k = typeof cur === "number" ? st.ed.doc.steps[cur]._k : cur; st.after = () => jump(k); } };
const SCENES = {
  book: () => { loadFrom(V5); st.open = V5; },
  choose: () => { loadFrom(V5); st.open = V4; st.view = "recipe"; },
  loading: () => { loadFrom(V5); st.open = V4; st.pend.load = V4; st.view = "recipe"; },
  loaded: () => { loadNew(V4); st.loaded.at = "07:42"; st.open = V4; at("07:42", [["07:42:05", "Craftbeerpi Test Recipe v4 loaded, with Heat strike water added as step 1", "confirmed", "ok"]]); st.view = "recipe"; },
  ask: () => { loadFrom(V5, "stopped", 2, {ran: 16}); st.open = V4; st.ask = {kind: "load", file: V4, from: "col"}; at("09:30", [["09:24:31", "Recipe stopped", "confirmed", "ok"]]); st.view = "recipe"; },
  /* Rye Pale Ale on Brew Day, not begun, its book copy deleted: LOAD asks, as it can't be loaded again */
  "ask-lost": () => { const x = D.FILES.export.recipes[1]; st.loaded = {file: "deletedRyePaleAle000001", name: x.name, at: "07:20", steps: clone(x.steps).map(s => ({...s, status: "I"})), left: null, ran: null}; st.open = V4; st.ask = {kind: "load", file: V4, from: "col"}; st.view = "recipe"; },
  running: () => { loadFrom(V5, "running", 2, {left: 23 * 60 + 41}); st.open = V4; st.notes.col = runningWhy(); at("09:12", [["09:08:10", "Saccharification started", "confirmed", "ok"]]); st.view = "recipe"; },
  brewstart: () => { loadFrom(BS, "running", 0); setForBrew(st.loaded.steps[0], "Today", "18:35"); st.loaded.at = "15:58"; st.open = V5; st.notes.col = runningWhy(); at("16:20", [["16:02:44", "Recipe started", "confirmed", "ok"]]); st.view = "recipe"; },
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
  imported: () => { loadFrom(V5); st.pane = "import"; st.view = "plate"; st.imp.file = "v6"; at("07:44"); const x = D.FILES.v6.recipes[0], mn = clone(x.mash_numbers); st.book.push({file: "impV6", name: x.name, author: "John Doe", imported_from: "BeerXML", steps: withStrike(clone(x.steps), mn), mash_numbers: mn, modified: todayAt("07:44")}); st.imp.result = {ok: true, id: "1", file: "impV6", replaced: false, warn: x.warn, added: true}; st.open = "impV6"; st.banner = x.warn; st.events.unshift(["07:44:10", `BeerXML recipe imported: Craftbeerpi Test Recipe v6. Kept in your Recipe Book. ${STRIKE_WORDS}`, "from CraftBeerPi", ""]); },
  reimported: () => { loadFrom(V5); st.pane = "import"; st.view = "plate"; st.imp.file = "export"; at("07:46"); const r = book(V5); r.steps = withStrike(clone(D.FILES.export.recipes[0].steps), r.mash_numbers); r.modified = todayAt("07:46"); st.imp.result = {ok: true, id: "1", file: V5, replaced: true, added: true}; st.open = V5; st.offer = V5; st.events.unshift(["07:46:12", `BeerXML recipe imported: Craftbeerpi Test Recipe v5. Its earlier copy in your Recipe Book was replaced. ${STRIKE_WORDS}`, "from CraftBeerPi", ""]); },
  refused: () => { loadFrom(V5); st.open = V5; st.pane = "import"; st.view = "plate"; st.imp.file = "v6"; st.imp.refuse = true; at("07:44"); st.imp.result = {ok: false, why: "No boil kettle is set, so the boil would go on 'Mash Tun', the mash kettle. Choose the boil kettle in Settings, BoilKettle. Nothing was added to the Recipe Book."}; st.events.unshift(["07:44:10", "Recipe not imported", "from CraftBeerPi", "bad"]); },
  brewfather: () => { loadFrom(V5); st.open = V5; st.pane = "import"; st.view = "plate"; st.imp.bf = true; st.after = () => { const p = $("#p-bf"); if (p && wide()) $("#pane").scrollTop = p.offsetTop - $("#pane").offsetTop - 8; }; },
  steps: () => { loadFrom(V5); st.page = "steps"; st.view = "recipe"; },
  "steps-running": () => { loadFrom(V5, "running", 2, {left: 23 * 60 + 41}); st.page = "steps"; at("09:12", [["09:08:10", "Saccharification started", "confirmed", "ok"]]); ensureBs(); st.bs.doc.steps[3].props.Timer = "15"; st.view = "recipe"; st.after = () => jump(st.bs.doc.steps[3]._k); },
  "to-book": () => { loadFrom(V5); st.page = "steps"; st.ask = {kind: "tobook"}; st.view = "recipe"; },
  "steps-none": () => { st.page = "steps"; st.view = "recipe"; st.events = [["07:30:02", "Connected to CraftBeerPi", "confirmed", "ok"]]; },
  unload: () => { loadFrom(V5, "stopped", 2, {ran: 16}); st.page = "steps"; st.ask = {kind: "unload"}; at("09:30", [["09:24:31", "Recipe stopped", "confirmed", "ok"]]); st.view = "recipe"; },
  // the night before: Goldilocks Pale Ale loaded, its step 1 the Heat strike water its import added, with no time, so it
  // heats as soon as it starts; step 1 opened from the column, at When; a time typed; a time that has passed (7:00 AM
  // today, at 8:40 PM); a time saved for this brew, CLEAR TIME beside it; and CLEAR TIME tapped
  night: () => { evening(); },
  "night-open": () => { evening(); strikeStepOpen(); },
  "night-time": () => { evening(); strikeStepOpen().props.StartTime = "07:00"; },
  "night-passed": () => { evening(); Object.assign(strikeStepOpen().props, {Mode: "Today", StartTime: "07:00"}); },
  "night-set": () => { evening(); setForBrew(st.loaded.steps[0], "Tomorrow", "07:00"); st.bs = null; ensureBs(); strikeStepOpen(); },
  "night-clear": () => { SCENES["night-set"](); strikeStepOpen().props.StartTime = ""; },
  // the try-out simulator at 30×: CraftBeerPi's clock reads Mon 23 Nov, 1:16 PM while the screen's reads Sun 22 Nov, 11:20 PM.
  // step 1 opened, with no time; then a time typed
  "night-sim-open": () => { evening(false, SIM30); strikeStepOpen(); },
  "night-sim": () => { evening(false, SIM30); strikeStepOpen().props.StartTime = "07:00"; },
  // the strike: step 1's, as the import filled it in from the recipe, its time saved; MashIn's rest and pre-heat; a
  // recipe without a strike, where + Heat strike water takes the rest
  "strike-saved": () => { const {bs} = strikeNight(165.0); st.after = () => showPart(bs._k, `r-${bs._k}-Ready_Temp`); },
  "strike-mashin": () => { const {mi} = strikeNight(165.0); st.after = () => showPart(mi._k, `r-${mi._k}-Temp`); },
  "strike-rest": () => {
    const f = "demoHousePaleAle0000001";
    loadFrom(V5); st.open = f; startEdit(f); st.view = "recipe";
    const ed = st.ed, s = newStep("BrewStart");
    insertAt(ed, s, 0); s._where = "before everything else"; ed.cur = s._k;
    st.after = () => showPart(s._k, `r-${s._k}-Ready_Temp`);
  },
  // an older recipe whose strike water step is a MashIn on the HLT, the night before on Brew Steps, with 17.7 gal of
  // HLT water typed on Brew Day: its strike cut as Heat strike water's is, step 1 open at it
  "strike-hlt": () => {
    olderRecipe(); loadNew(OLDER); st.loaded.at = "20:31"; st.loaded.dayVol = {value: 17.7, unit: "gal"};
    st.page = "steps"; st.view = "recipe"; at("20:40", [["20:31:12", `${book(OLDER).name} loaded`, "confirmed", "ok"]]);
    ensureBs(); const s = st.bs.doc.steps[0]; st.after = () => showPart(s._k, `r-${s._k}-Temp`);
  },
  // comparing: v4 open, COMPARE tapped; v4 beside v5; only the differences; v5 beside v6, imported this morning, the
  // book's v5 with the Heat strike water the book's one-time fix put first, as v6's import did
  "compare-pick": () => { loadFrom(V5); st.open = V4; st.cmp = {a: V4, b: null}; st.view = "list"; },
  compare: () => { loadFrom(V5); st.open = V4; st.cmp = {a: V4, b: V5}; st.pane = "compare"; st.view = "plate"; },
  "compare-only": () => { SCENES.compare(); st.cmp.only = true; },
  "compare-v6": () => {
    const x = D.FILES.v6.recipes[0], mn = clone(x.mash_numbers), b5 = book(V5);
    b5.steps = withStrike(b5.steps, b5.mash_numbers);
    loadFrom(V5);
    st.book.push({file: "impV6", name: x.name, author: "John Doe", imported_from: "BeerXML", steps: withStrike(clone(x.steps), mn), mash_numbers: mn, modified: todayAt("07:44")});
    st.open = V5; st.cmp = {a: V5, b: "impV6"}; st.pane = "compare"; st.view = "plate"; at("07:48");
  },
  // Goldilocks Pale Ale in the Recipe Book, step 1 open at When: the book keeps no time, so it heats as soon as it
  // starts, and When says where a time is set
  "start-book": () => {
    loadFrom(V5); st.open = GL; startEdit(GL); st.view = "plate";
    const s = st.ed.doc.steps[0]; st.ed.cur = s._k; st.ed.pick = s._k; st.after = () => showPart(s._k, `when-${s._k}`);
  },
  // Goldilocks Pale Ale started on Brew Day, its Heat strike water set there to be ready by 6:35 PM and waiting, heating
  // from 5:40 PM by BrewStart's plan (its status line); on Brew Steps CLEAR TIME, then SAVE, which asks first, as the
  // HLT would heat at once
  "heat-now": () => {
    loadFrom(GL, "running", 0); setForBrew(st.loaded.steps[0], "Today", "18:35"); st.loaded.at = "15:58"; st.loaded.plan = {starts: "17:40"};
    at("16:20", [["16:02:44", "Recipe started", "confirmed", "ok"]]); st.page = "steps"; st.view = "plate"; ensureBs();
    const ed = st.bs, s = ed.doc.steps[0]; ed.cur = s._k; ed.pick = s._k; s.props.StartTime = "";
    st.ask = {kind: "heatnow", ...heatNowOf(ed)}; st.after = () => { jump(s._k); focusHeatNow(); };
  },
  move: () => { evening(true); const ed = st.bs, s = ed.doc.steps[ed.doc.steps.length - 1]; ed.mv = s._k; ed.cur = s._k; st.after = () => inColumn(s._k); },
  moved: () => { evening(true); const ed = st.bs, s = ed.doc.steps[ed.doc.steps.length - 1]; moveTo(ed, s, 0); s._moved = true; ed.cur = s._k; st.after = () => inColumn(s._k); },
  offline: () => { loadFrom(V5); st.open = V4; st.link = "lost"; }
};
const SIM30 = {clock: "13:16", at: "13:02", sim: {scale: 30, day: "2026-11-23", pc: "23:20"}};
// a monitor opens the step's settings beside the column; one thing at a time, the steps stay in view, as after a move
const inColumn = k => { if (!narrow()) return jump(k); const c = $(`#c-${k}`); if (c) c.scrollIntoView({block: "center"}); };
/* the night before: Goldilocks Pale Ale loaded on Brew Day, not begun, on the Brew Steps page, starting with the Heat
   strike water its import added, which heats as soon as it starts. withLast: Test Recipe v5 instead, as the brewer's practice had
   it, with a BrewStart saved as its last step, where + on today's Brew Steps page puts every new step: the case MOVE
   is for. A recipe with a BrewStart, wherever it is, gets no other at LOAD. o.sim puts it on a simulator whose clock
   (o.clock, o.at) isn't the screen's */
function evening(withLast, o = {}) {
  st.sim = o.sim ? {...o.sim} : null;   // a copy: its clock counts on, and may pass midnight
  const f = withLast ? V5 : GL;
  if (withLast) loadFrom(f); else loadNew(f);
  st.loaded.at = o.at || "20:31"; st.page = "steps"; st.view = "recipe";
  at(o.clock || "20:40", [[`${o.at || "20:31"}:12`, `${book(f).name} loaded`, "confirmed", "ok"]]);
  if (withLast) st.loaded.steps.push({name: "BrewStart", type: "BrewStart", status: "I", props: {...nightBrewStart(134.6), Volume: 20}});
  ensureBs();
}
/* step 1, Heat strike water, opened from the column the night before: at When, the focus in its time box */
function strikeStepOpen() {
  const s = st.bs.doc.steps.find(x => x.type === "BrewStart");
  st.bs.cur = s._k; st.after = () => showWhen(s._k);
  return s;
}
/* a time set on Brew Day for one brew, as its BrewStart box sets it: Ready by on a day, at a time */
const setForBrew = (s, Mode, StartTime) => Object.assign(s.props, {Timing: "Ready by", Mode, StartDate: "", StartTime});
/* a BrewStart for the night before, filled in as + Heat strike water fills it for Goldilocks Pale Ale, with a time set
   (ready by 7:00 AM tomorrow), its strike t */
const nightBrewStart = t => ({Timing: "Ready by", Mode: "Tomorrow", StartDate: "", StartTime: "07:00", Heat_Kettle: D.KETTLES[0].id, Ready_Temp: t,
  Volume: 17.7, Volume_Unit: "gal", Grain_Temp: "", Heater_Watts: 6500, Campden_Reminder: "Yes", NotifyBefore: ""});
/* the night before, Goldilocks Pale Ale on Brew Day with its step 1's time saved and its strike t: its BrewStart (bs) and
   its MashIn (mi) */
function strikeNight(t) {
  evening();
  setForBrew(st.loaded.steps[0], "Tomorrow", "07:00"); st.loaded.steps[0].props.Ready_Temp = t;
  st.bs = null; ensureBs();
  const S = st.bs.doc.steps;
  return {bs: S[0], mi: S[1]};
}
/* an older recipe whose strike water step is a MashIn on the HLT, made up from Goldilocks Pale Ale's steps and figures:
   with no BrewStart, LOAD adds no Heat strike water, and CraftBeerPi cuts its strike by the HLT water typed on Brew Day */
const OLDER = "olderPaleAle0000000001";
function olderRecipe() {
  const g = book(GL), sp = g.steps.find(s => s.type === "SpargeStep").props;
  st.book.push({file: OLDER, name: "Older Pale Ale", author: "John Doe", modified: g.modified - 30 * 86400, mash_numbers: clone(g.mash_numbers),
    desc: "Made up for the mockup: Goldilocks Pale Ale's figures in an older recipe, its strike water heated by a MashIn on the HLT.",
    steps: [{name: "Strike water", type: "MashInStep", props: {AutoMode: "Yes", Kettle: sp.Kettle, Sensor: sp.Sensor, Temp: "165", Timer: 0, Notification: "", Stop_Pump_At_Strike: "No"}},
      ...clone(g.steps.slice(1))]});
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
if (!BREWSCRIBE) $('.tabs a[data-tab="BrewScribe"]').remove();
addEventListener("hashchange", scene);
scene();
})();
