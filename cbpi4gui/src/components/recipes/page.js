// The recipe pages: the Recipe Book, a recipe's steps, importing a recipe, and Brew Steps.
//
// A recipe is shown as Brew Day's recipe column shows it, in the same place; the book, a step's settings and importing
// sit beside it. LOAD puts a recipe on Brew Day: one tap, unless a brew has begun or the recipe it replaces isn't in the
// Recipe Book (then it asks), or a step runs (then it says why not). A new step goes in where its kind belongs in a brew;
// MOVE, then PUT IT HERE, moves a step any distance in two taps; a recipe without BrewStart offers Heat strike water, a
// BrewStart, as step 1, filled in from the rig, as CraftBeerPi adds it to every import and LOAD on a HERMS. The recipe pages' mockup (design/recipes) is this page: this is its recipes.js, the same functions
// writing the same markup, styled by its own stylesheet (recipes.css, made from the mockup's by design/recipes/port.mjs).
// What the page knows about each kind of step - plain names, lines, units, parts - is catalog.js, made from the mockup's
// recipes-catalog.js by the same script. A step reads as Brew Day reads it (brewday/live.js stepModel and bookLine).
//
// What is different from the mockup:
// - It sits in the brew-day screen's frame (screen.js with page "recipes" or "brewsteps"): the live title bar, last event
//   and tabs, with RECIPE BOOK or BREW STEPS lit; LOG and ALL OFF are the frame's own. It draws in a shadow root on the
//   frame's host, so the brew-day screen's rules for .main, .steps, .plate and the rest (the same names for other things)
//   can't reach it, nor its rules the title bar. One mode per page: the Recipe Book's addresses open "book", Brew Steps'
//   open "steps", and a tab between them opens the other page.
// - The recipes are CraftBeerPi's Recipe Book (GET /recipe/, then every recipe's steps, GET /recipe/{file}), read again
//   after anything that changes it. The brew steps, vessels, probes, switches, settings and kinds of step are CraftBeerPi's
//   (GET /system/, kept current by its websocket).
// - Every command waits for CraftBeerPi's answer, up to 5 s: LOAD (POST /recipe/{file}/brew), UNLOAD (POST /step2/clear),
//   SAVE in the book (PUT /recipe/{file}, the whole recipe), SAVE on Brew Steps (each changed step, each removed one, the
//   new order, then each new step at its place: PUT /step2/{id}, DELETE /step2/{id}, PUT /step2/order, POST /step2/ with
//   index, then the recipe's mash water and grain weight changed: POST /step2/strike/recipe with edit or back), a
//   suggestion for a mash figure the recipe lacks (GET /step2/strike/suggest), SAVE TO BOOK (POST /step2/savetobook),
//   COPY, + NEW and DELETE (POST /recipe/{file}/clone, POST
//   /recipe/create, DELETE /recipe/{file}), sending a file (POST /upload/) and IMPORT (POST /upload/{kind}). A refusal
//   says CraftBeerPi's own sentence under the button for 6 s; no answer is a failed command, in the event line.
// - Where CraftBeerPi doesn't yet say which book recipe the brew steps came from (book_file and loaded_at in their basic
//   data), the page goes by names: the book's recipe of the same name. SAVE TO BOOK then saves the steps as a new recipe,
//   under their own name. Where an import doesn't yet answer with the book file it kept, the page finds it in the book by
//   its name. Where a recipe has no water figures from its import (mash_numbers' boil_l) or CraftBeerPi has no
//   GRAIN_ABSORPTION setting, a new BrewStart takes the water of the newest past brew that recorded it (GET /figures/),
//   saying which brew, and else none, saying so. Before CraftBeerPi 4.7.7.post72, an IMPORT of a BeerXML recipe whose
//   name the book has doesn't ask whether to UPDATE that recipe or ADD AS A NEW RECIPE: it replaces an earlier import, as
//   it always did. Before CraftBeerPi 4.7.7.post58, which has no
//   PUT /step2/order and ignores a new step's index, MOVE on Brew Steps is greyed and a new step goes last.
// - The addresses: #/recipes (the book), #/recipes/<file> (that recipe in the column), #/recipes/<file>/compare/<other>
//   (that recipe beside another), #/recipe/<file> (changing it),
//   #/upload (importing), #/mashprofile and #/brewsteps (Brew Steps), #/step/<id> (that step's settings) and #/step
//   (+ STEP). At 899 px and narrower, where one thing shows at a time, each move to the next is a history entry, so Back
//   goes back one, as the ‹ link does; a comparison is one at every width, so the browser's Back closes it.
// - Leaving with changes not saved, by a tab, MORE's list, a link or Back within these pages, asks first; closing or
//   reloading the browser tab can only get the browser's own question.
// - Times of day follow CraftBeerPi's CLOCK_FORMAT setting through util/timefmt.js, the one formatter and typed-time
//   reader for every screen, where the mockup has its own timeOfDay, boxText and readTime.
import { GROUPS, KINDS, TYPES, START } from "./catalog";
import { call, why as callWhy } from "../brewday/api";
import { stepModel, bookLine as dayBookLine, cfg as cfgOf, parseLeft, recipeWater, waterLacks, pastWater, brewWords, beerSmithFigures, typedFigures, inWords, durWords, kettleRoles, hermsLogics, ROLES, declares, unitText, hltWater } from "../brewday/live";
import { settingsClockFormat, formatTimeOfDay, formatDayTime, parseTypedTime, halfOfDay, NBSP, TWELVE_HOUR } from "../util/timefmt";
import { clearKeyboard } from "../util/keyboard";
import { MASH_WATER, waterRatio, ratioWarning, leastWater, hltFill, leastFrom, volText, ratioText } from "../util/mashwater";
import { doughIn, strikeCut } from "../util/strike";
// As text, exactly as written (config-overrides.js): recipes.css for the shadow root; recipes-frame.css, the mockup's
// .app rules (one screen tall from 620 px, scrolling below 1180 px, room for the phone's save bar), for the document,
// where they apply only while <html> has data-page=recipes or brewsteps
import RECIPES_CSS from "./recipes.css";
import FRAME_CSS from "./recipes-frame.css";
import { brewNow, brewScale, strikeNow } from "../brewday/screen";

/* the page's own rules, for a state the mockup doesn't draw: + BrewStart, and BrewStart among + STEP's kinds, greyed
   while CraftBeerPi's clock, Brew Day's steps or the Recipe Book's steps are still coming (bsWhy), as a greyed command
   is; a recipe without mash figures (nofigSays), on its book row and in its column, quieter than what the row
   says of it; the question before importing a BeerXML recipe of a name the book has, whose answers each say what they
   do; on Brew Steps, the recipe's author over its notes; BrewStart's plate opened from Brew Day (ALL SETTINGS),
   whose BACK TO BREW DAY is as tall as SAVE's answers; the line under the strike and the rest (what MashIn heats to),
   and the sparge water left, with none left in the note colour; a suggestion for a figure, in the quieter type of "was" */
const OWN_CSS = `
.bsadd[aria-disabled=true],.kind[aria-disabled=true]{color:var(--text-3);cursor:not-allowed}
.bsadd[aria-disabled=true]:hover,.kind[aria-disabled=true]:hover{background:none}
.kind[aria-disabled=true]:hover{background:var(--panel-2)}
.bsadd[aria-disabled=true] .n,.bsadd[aria-disabled=true] .d,.kind[aria-disabled=true] span,.kind[aria-disabled=true] em{color:var(--text-3)}
.bko .nofig{grid-column:1;font:500 15px/1.3 var(--cond);letter-spacing:.02em;color:var(--text-3)}
.bk[aria-current=true] .nofig{color:var(--active-ink)}
.col .nofig{margin:0;font:500 15px/1.35 var(--cond);letter-spacing:.02em;color:var(--text-3)}
.col .by{margin:0;font:500 15px/1.35 var(--sans);color:var(--text-3)}
.imr .confirm{grid-column:1/-1;margin:8px 0 4px}
.confirm .acts.ways{grid-template-columns:1fr}
.confirm .acts.ways button{display:grid;gap:3px;justify-items:start;padding:8px 12px;text-align:left}
.confirm .acts.ways button small{font:500 15px/1.25 var(--sans);letter-spacing:0;text-transform:none;color:var(--text-2)}
.pnote.day{border-color:var(--select)}
.pnote.day .cmd{min-height:54px}
/* the figures under a box (the strike's, the HLT water's, the dough-in MashIn's rest), read at a glance as Brew Day's
   key figures are: a label, a figure and a few words a row, the figure brightest; anything that needs a look in the note
   colour. The labels take one width wherever they fit it, so the figures of every list on a plate line up; a long label
   wraps rather than squeezing the figures */
.figl{display:grid;grid-template-columns:fit-content(45%) max-content minmax(0,1fr);column-gap:12px;row-gap:6px;align-items:baseline;margin:0}
.figl dt{min-width:5.1rem;font:600 14px/1.2 var(--cond);letter-spacing:.08em;text-transform:uppercase;color:var(--text-3);overflow-wrap:anywhere}
.figl dd{margin:0;font:600 18px/1.2 var(--cond);letter-spacing:.02em;color:var(--text);font-variant-numeric:tabular-nums;white-space:nowrap}
.figl dd.nt{font:500 14px/1.25 var(--cond);letter-spacing:.03em;color:var(--text-3);white-space:normal;text-wrap:pretty}
.figl dd.amb{color:var(--note)}
.figl:empty,.part .foot:empty{display:none}
.st .sugg{text-transform:none;letter-spacing:.02em;font-weight:500;color:var(--text-2)}
.col-scroll{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:10px;padding:0 2px 0 0;overscroll-behavior:contain}
.col-scroll .steps{flex:none;overflow:visible;padding:0}
@media (max-width:899px){.col-scroll{overflow:visible}}
.col-scroll .pnote{margin:0}
.pnote.stale{border-color:var(--prompt);background:#261e0c;color:var(--prompt-ink)}
.pnote.stale b{color:var(--prompt)}
.pnote.stale .acts .cmd{flex:1 1 100%}
.cmd.again:not([aria-disabled=true]){background:var(--prompt-bg);border-color:var(--prompt);color:var(--prompt-ink)}
.cmd.again:not([aria-disabled=true]) small,.cmd.again:not(.go):not(.ans):not([aria-disabled=true]):hover small{color:var(--note)}
.cmd.again:not([aria-disabled=true]):hover{background:#4d380a}
.pnote.fly{display:grid;gap:0;margin:0;padding:12px;background:#111922;border-color:var(--edge)}
.pnote.fly .fly-h{margin:0 0 4px;font:700 15px/1.15 var(--cond);letter-spacing:.06em;text-transform:uppercase;color:var(--text)}
.pnote.fly .fly-p{margin:0 0 10px;color:var(--text-2);font:500 14px/1.35 var(--sans)}
.pnote.fly .fly-row{display:grid;gap:5px;margin-bottom:10px}
.pnote.fly .fly-lb{font:600 13px/1 var(--cond);letter-spacing:.08em;text-transform:uppercase;color:var(--text-3)}
.pnote.fly .seg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));width:100%}
.pnote.fly .seg button{min-height:38px;padding:0 4px;font-size:15px}
.pnote.fly .fly-prev{margin:0 0 10px;font:500 14px/1.35 var(--sans);color:var(--text)}
.pnote.fly .fly-prev.bad{color:var(--note)}
.pnote.fly .acts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:0}
.pnote.fly .acts .cmd{width:100%;min-height:48px;min-width:0;padding:6px 6px;font-size:15px;letter-spacing:.04em}
.pnote.fly .acts .cmd small{font-size:12px}
.pnote.fly .acts .cmd.fly-safe{border-color:var(--active-edge);background:rgb(42 111 192/.18)}
.pnote.fly .acts .cmd.fly-safe:hover{background:rgb(42 111 192/.28)}
.pnote.fly .acts .cmd.fly-mut{background:transparent;border-color:var(--line);color:var(--text-2)}
.pnote.fly .acts .cmd.fly-mut:hover{background:var(--hover);color:var(--text)}
.pnote.fly .note:empty{display:none}
`;

const CAT = {GROUPS, KINDS, TYPES, START};
const PAUSED = "No connection. Controls are paused.";
const WAIT = "Waiting for CraftBeerPi to answer.";
const NOTE_MS = 6000;
/* how long the page keeps its own copy of the brew steps after SAVE, while CraftBeerPi's word on them comes */
const SETTLE_MS = 1500;
const ICON = {
  tick: '<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="12" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M8.5 14.5l3.8 3.8 7.2-8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};
const TAB_PATH = {"Brew Day": "/", "Brew Steps": "/mashprofile", "Recipe Book": "/recipes", "Settings": "/settings/All"};
/* the files CraftBeerPi keeps from the last one of each kind sent (UploadController.UPLOAD_KINDS), and the importer for each */
const FILES = [{kind: "xml", file: "beer.xml", label: "BeerXML", ext: /\.xml$/i}, {kind: "json", file: "mmum.json", label: "MMuM", ext: /\.json$/i},
  {kind: "kbh", file: "kbh.db", label: "Kleiner Brauhelfer", ext: /\.(sqlite|db)$/i}];

/* ---------- the page: one at a time, as the brew-day screen ---------- */
let host = null, sr = null, env = {}, gen = 0, timers = [], off = [], raf = 0, fileIn = null;
let st = null, D = null, KEY = 0;
const $ = (s, r = sr) => r.querySelector(s), $$ = (s, r = sr) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const narrow = () => matchMedia("(max-width:899px)").matches;
const wide = () => matchMedia("(min-width:1180px)").matches;
const later = (fn, ms) => { const g = gen; const t = setTimeout(() => { if (g === gen && st) fn(); }, ms); timers.push(t); return t; };
const toast = msg => env.frame && env.frame.toast(msg);
const say = msg => env.frame && env.frame.say(msg);
const log = (what, res, tone) => env.frame && env.frame.log(what, res, tone);
/* whether BrewScribe is there, as the frame has it from CraftBeerPi (core 4.7.7.post108's brewscribe): the Name helps
   name it only where it is (RECIPES.md agreed item 16) */
const scribeOn = () => !(env.frame && env.frame.brewscribe) || env.frame.brewscribe();
const enc = s => encodeURIComponent(s);
const pad2 = n => String(n).padStart(2, "0");
/* now, by CraftBeerPi's clock (brewNow(), the one the title bar shows; on a simulator it can run fast and be on another
   date), as a Date; null until CraftBeerPi has said where its clock is. Real seconds (Date.now()) are only for the page's
   own waits */
const cbNow = () => { const e = brewNow(); return e == null ? null : new Date(e * 1000); };
const hhmmOf = d => `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
const isoOf = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const today = () => { const d = cbNow(); return d ? isoOf(d) : null; };
const CLOCK_WAIT = "Waiting for CraftBeerPi's clock.";
const STEPS_WAIT = "Waiting for Brew Day's steps from CraftBeerPi.";
/* times of day as the brewer reads them, by CLOCK_FORMAT (util/timefmt.js): "7:00 AM" or "07:00", 24-hour on a
   CraftBeerPi without the setting. Times kept in a step stay "HH:MM" */
const clockFmt = () => settingsClockFormat(D.config);
const twelve = () => clockFmt() === TWELVE_HOUR;
const tod = (t, o = {}) => formatTimeOfDay(t, {...o, format: clockFmt()});

/* ---------- numbers and words ---------- */
const num = v => { if (v === null || v === undefined || typeof v === "boolean" || String(v).trim() === "") return null; const n = Number(String(v).replace(",", ".")); return Number.isFinite(n) ? n : null; };
const fmt = n => String(Math.round(n * 10) / 10);
const norm = v => v === null || v === undefined ? "" : String(v).trim();
const same = (a, b) => norm(a) === norm(b) || (num(a) !== null && num(a) === num(b));
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const andList = xs => xs.length < 2 ? String(xs[0]) : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
const U = () => (D.unit === "F" ? "°F" : "°C");
const nameOf = (list, id) => (list.find(x => x.id === id) || {}).name;
const firstSentence = s => { s = String(s || "").trim(); const m = s.match(/^.*?[.!?](\s|$)/); return m ? m[0].trim() : s; };
/* the kinds of step CraftBeerPi has (GET /system/ step.types); until they come, the catalogue's */
const hasKind = t => !Object.keys(D.types).length || t in D.types;
const kindName = t => (CAT.KINDS[t] || {}).n || (D.types[t] && (D.types[t].display_label || D.types[t].name)) || t || "No kind chosen";
const nameIn = s => s.name || kindName(s.type);
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
// BrewStart's Timing: Ready by (hot by the time) or Start at (heating starts at the time); both heat the water and hold
// it until the brewer's NEXT (BrewStart 1.3.0.post7), and a step saved with no Timing is Ready by, as it reads it
const readyBy = p => norm((p || {}).Timing) !== "Start at";
const hm = t => { const m = /^\s*(\d{1,2}):(\d{2})/.exec(String(t ?? "")); return m ? `${m[1].padStart(2, "0")}:${m[2]}` : ""; };
/* CraftBeerPi's times, as seconds (GET /recipe/'s modified), milliseconds or a date and time */
function epoch(v) {
  if (v == null || v === "") return null;
  if (typeof v === "number" || /^\d+(\.\d+)?$/.test(String(v))) { const n = +v; return n > 1e11 ? n / 1000 : n; }
  const t = Date.parse(String(v));
  return Number.isFinite(t) ? t / 1000 : null;
}
/* a recipe file's time: "Today 7:44 AM" in the book's column, "today at 7:44 AM" in a sentence (inLine), or its date */
function dateWords(ep, inLine) {
  if (ep == null) return "";
  const d = new Date(ep * 1000);
  if (isoOf(d) === today()) return `${inLine ? "today at" : "Today"} ${tod(d)}`;
  return `${d.getDate()} ${MON[d.getMonth()]}`;
}
/* when the brew steps were loaded, on CraftBeerPi's clock, for "loaded at 7:38 AM": the time today; within the week
   before, the time and its weekday, "loaded at 8:31 PM Sat"; else its date, "loaded at 8:31 PM 14 Nov". Nothing when
   CraftBeerPi doesn't say */
function atWords(ep) {
  if (ep == null) return "";
  const d = new Date(ep * 1000), now = cbNow();
  if (isoOf(d) === today()) return ` at ${tod(d)}`;
  const week = now && now - d > 0 && now - d < 6 * 86400000;
  return ` at ${formatDayTime(d, {day: week ? "weekday" : "date", format: clockFmt()})}`;
}
/* a step as Brew Day's recipe column lists it (live.js stepModel): its name, its temperature and minutes, a note, the
   boil's additions; a BrewStart gives the water's temperature, when it heats (when the step starts, with no time or one
   that has passed on a step not begun, heatsAtStart; else when it's ready by or starts heating, with the weekday where
   its day is a date: "ready by 7:00 AM Sat", "start at 5:30 AM Sat") and how much water the HLT holds, named as the
   HLT's (hltWater): the strike and sparge water together; the dough-in MashIn its pre-heat (pre), where it has one over
   its rest, as Brew Day's row says it; the strike water step what the HLT heats the water to (hot), where that is under
   its strike, to 0.1, and for a screen reader how far under (sr) */
const START_WORDS = "heats when the step starts";
// what BrewStart's When says with no time: on Brew Steps, and in the Recipe Book, which keeps none
const NO_TIME_LINE = "With no time, it heats as soon as the step starts.";
const BOOK_LINE = `${NO_TIME_LINE} A time is set for each brew, on Brew Day or Brew Steps.`;
// how far under the strike the HLT heats, for a screen reader, to 0.1 as the cut is: ", 4.0 °F under the recipe's strike"
const underWords = hot => `, ${hot.d.toFixed(1)}${NB}${U()} under the ${hot.own ? "recipe's " : ""}strike`;
function stepView(s, pre, live, hot) {
  // a MashIn on the HLT heating under its strike says, on its line too, what the HLT heats to (stepModel's heat)
  const p = s.props || {}, m = stepModel({...s, props: p}, D.roles, U(), {}, hot ? hot.t : null), v = {n: s.name || kindName(s.type)};
  // what the HLT heats to is worked out, so it is said to 0.1, as the pre-heat is
  const h = hot ? hot.t : null, deg = x => h != null ? h.toFixed(1) : fmt(x), temp = h != null ? h : m.temp;
  if (s.type === "BrewStart") {
    const on = norm(p.Mode) === "Date" && ymd(p.StartDate) ? WEEK[new Date(`${ymd(p.StartDate)}T12:00:00`).getDay()] : "", at = m.ready || m.start;
    const parts = [temp != null ? `${deg(temp)} ${U()}` : "", heatsAtStart(s) || !at ? START_WORDS : `${m.ready ? "ready by" : "start at"} ${tod(at)}${on ? NBSP + on : ""}`, m.vol ? hltWater(fmt(m.vol), m.volU) : ""].filter(Boolean);
    v.p = parts.join(" · ");
  } else v.p = [temp != null ? `${s.type === "SpargeStep" ? "water " : ""}${deg(temp)} ${U()}` : "", m.min ? `${fmt(m.min)} min` : ""].filter(Boolean).join(" · ");
  if (m.note) v.note = m.note;
  // the malt is asked for at the pre-heat, so "158.6 °F, then malt" takes the place of "Add the malt when…"
  if (s.type === "MashInStep" && pre != null) { v.p = [`${pre.toFixed(1)} ${U()}, then malt`, m.min ? `${fmt(m.min)} min` : ""].filter(Boolean).join(" · "); delete v.note; }
  if (m.adds) v.adds = m.adds;
  // for a screen reader, how far under the strike the HLT heats, as Brew Day's row says it
  if (hot && v.p) v.sr = v.p.replace(`${h.toFixed(1)} ${U()}`, `${h.toFixed(1)} ${U()}${underWords(hot)}`);
  return v;
}
const additionsOf = p => stepModel({type: "BoilStep", props: p || {}}, {}, U()).adds || [];
/* the book's numbers: the mash temperatures (mash in and rests, each once, in order) and the boil's minutes */
function mashTemps(steps) {
  const m = [];
  for (const s of steps) { const t = num((s.props || {}).Temp); if (/^Mash(In)?Step$/.test(s.type) && t != null && !m.includes(t)) m.push(t); }
  return m;
}
const boilMin = steps => { const b = steps.find(s => s.type === "BoilStep"); return b ? num((b.props || {}).Timer) : null; };
// Brew Day's one-line summary of a recipe, for the narrow book
const bookLine = steps => dayBookLine({steps}, U());
const fromLine = r => r.desc || (r.imported_from ? `Imported from ${r.imported_from}` : "");
/* a book recipe without mash figures (basic data mash_numbers), which a new BrewStart's water needs, and what adds
   them: only a BeerSmith file's import keeps them, so one imported from BeerXML gets them by importing its file again
   (UPDATE); figures typed for it aren't the file's, so a recipe with only those still has the note */
const nofigSays = r => r.imported_from === "BeerXML" ? "No mash figures: import the recipe's BeerSmith file again to add them." : "No mash figures: they come only from a BeerSmith file.";
const noFig = r => !!r && !r.bad && !r.figures;

/* ---------- state ---------- */
function fresh() {
  st = {
    page: env.mode === "steps" ? "steps" : "book",   // the RECIPE BOOK tab, or "steps": BREW STEPS
    book: [],           // the Recipe Book: GET /recipe/, each recipe's steps as they arrive (GET /recipe/{file})
    bookRead: false,    // the list has come
    bookFail: "",       // the list couldn't be read, and why
    open: null,         // the recipe in the column
    pane: "list",       // what the right side shows on the book page: list, edit, import, copy, new
    view: "list",       // 899 px and narrower, one at a time: list, recipe or plate
    q: "",
    loaded: null,       // the recipe on Brew Day: CraftBeerPi's brew steps
    pend: {},           // commands waiting for CraftBeerPi's answer
    cmp: null,          // comparing: {a: the open recipe, b: the other (null while it is chosen), only: differences only}
    cmpPushed: false,   // the comparison's address is a history entry the page added, which CLOSE goes back through
    ask: null,          // a question that waits for an answer, in the place it was asked
    notes: {},          // why a control can't be used, or what CraftBeerPi said, where it was pressed, for six seconds
    ed: null,           // the Recipe Book's copy being changed
    bs: null,           // Brew Day's copy being changed (Brew Steps)
    offer: null,        // after SAVE: the copy on Brew Day is older than the book's, and LOAD AGAIN would bring it up to date
    imp: {lists: null, sent: null, result: null, bq: "", busy: null, path: "upload", bfBusy: false, ask: null},
    past: undefined,    // a past brew's water for a new BrewStart (askPast): "wait" while CraftBeerPi is asked, then it or null
    link: "ok",
    leaveTo: null,      // where a question about changes not saved would go
    elsewhere: false,   // the brew steps were changed on another screen while this page had changes
    hold: 0,            // until when the page keeps its own copy of the brew steps after SAVE
    wantEdit: null,     // a recipe to open for changing once its steps arrive
    wantPick: null,     // a step's settings to open once the brew steps arrive
    nav: "",            // the address and history entry the page last moved to
    pushed: 0,          // history entries the page has added, which ‹ and Back go back through
    land: null,         // a plate to flash its heading, until when
    dragOver: false,
    stepsSig: "",
    flyRatio: null      // selected mash thickness for no-sparge -> fly-sparge conversion (qt/lb in F, L/kg in C)
  };
  D = {unit: "C", kettles: [], sensors: [], actors: [], config: {}, types: {}, version: "", connected: false, loaded: false, steps: [], basic: {}, bf: [], roles: {}, herms: false, hlt: ""};
}
const book = file => st.book.find(r => r.file === file);
const sorted = () => [...st.book].sort((p, q) => (q.modified || 0) - (p.modified || 0) || String(p.name).localeCompare(String(q.name), undefined, {sensitivity: "base"}));
const stepsOf = r => (r && Array.isArray(r.steps) ? r.steps : []);
const C = k => D.config[k];
/* CraftBeerPi says which book recipe the brew steps came from (book_file, book_modified, loaded_at); before it does, the
   page goes by names */
const knowsBook = () => !!D.basic && ("book_file" in D.basic || "book_modified" in D.basic || "loaded_at" in D.basic);
/* whether CraftBeerPi is 4.7.7.post<post> or later; null while it hasn't said its version */
function coreFrom(post) {
  const m = /^(\d+)\.(\d+)\.(\d+)(?:\.(\d+))?(?:\.post(\d+))?/.exec(String(D.version || ""));
  if (!m) return null;
  const v = [+m[1], +m[2], +m[3], m[4] == null ? 0 : +m[4], m[5] == null ? -1 : +m[5]], want = [4, 7, 7, 0, post];
  for (let i = 0; i < want.length; i++) if (v[i] !== want[i]) return v[i] > want[i];
  return true;
}
/* PUT /step2/order and POST /step2/'s index: CraftBeerPi 4.7.7.post58 and later */
const orders = () => coreFrom(58);
/* an import's UPDATE and ADD AS A NEW RECIPE (POST /upload/xml with update or new): 4.7.7.post72 and later */
const updates = () => coreFrom(72) === true;
/* a HERMS brewery on a CraftBeerPi that puts Heat strike water first in what it imports and loads (4.7.7.post101 and
   later, strike_water_step.herms), and whether it does: AddStrikeWaterStep not No */
const strikeKnown = () => D.herms && coreFrom(101) === true;
const flySpargeKnown = () => D.herms && coreFrom(121) === true;
const strikeAdds = () => strikeKnown() && norm(C("AddStrikeWaterStep")) !== "No";
/* the recipe on Brew Day, from CraftBeerPi's brew steps: where it came from in the book, when, and how far it has got */
function refreshLoaded() {
  const S = D.steps, B = D.basic || {};
  if (!S.length) { st.loaded = null; return; }
  let file = null;
  if (knowsBook()) file = B.book_file || null;
  else if (norm(B.name)) { const r = sorted().find(x => x.name === B.name); file = r ? r.file : null; }
  const steps = S.map(s => ({id: s.id, name: s.name, type: s.type, status: s.status, state_text: s.state_text, props: s.props || {}}));
  const L = {file, name: B.name || "", author: norm(B.author), desc: norm(B.desc), at: epoch(B.loaded_at), bm: epoch(B.book_modified), steps, left: null, ran: null, mash_numbers: B.mash_numbers || null};
  st.loaded = L;
  const b = brew();
  if (b.state === "running" || b.state === "stopped") {
    const s = steps[b.cur], left = parseLeft(s.state_text), t = num((s.props || {}).Timer);
    if (b.state === "running") L.left = left;
    else if (left != null && t) L.ran = Math.max(0, Math.floor((t * 60 - left) / 60));
    else if (num(s.props._elapsed_seconds) != null) L.ran = Math.floor(num(s.props._elapsed_seconds) / 60);
  }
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
  if (st.pend.load || st.pend.unload || !st.bookRead) return {why: WAIT};
  const b = brew();
  if (b.state === "running") return {why: runningWhy()};
  if (b.begun || (b.state !== "none" && !loadedInBook())) return {ask: true};
  return {};
}
function runningWhy() {
  const L = st.loaded, s = L.steps[brew().cur], p = s.props || {};
  // the temperature BrewStart heats to: the strike less its cut, where it heats the strike water
  const hot = s.type === "BrewStart" ? hltIn(strikeIn(L.steps, L.mash_numbers, null, true)) : null, to = hot && hot.si === s ? hot.t.toFixed(1) : fmt(num(p.Ready_Temp));
  const what = s.type !== "BrewStart" ? `${s.name}${L.left != null ? `, ${mmss(L.left)} left` : ""}`
    : !hm(p.StartTime) || bsDoing(s) !== "waiting" ? `BrewStart is heating the ${nameOf(D.kettles, p.Heat_Kettle) || "water"} to ${to} ${U()}`
    : readyBy(p) ? `BrewStart is waiting to have the ${nameOf(D.kettles, p.Heat_Kettle) || "water"} at ${to} ${U()} by ${tod(hm(p.StartTime)) || norm(p.StartTime)}`
    : `BrewStart is waiting until ${tod(hm(p.StartTime)) || norm(p.StartTime)} to start heating the ${nameOf(D.kettles, p.Heat_Kettle) || "water"} to ${to} ${U()}`;
  return `${L.name || "The steps on Brew Day"} ${L.name ? "is" : "are"} running: ${what}. Stop it on Brew Day first.`;
}
// where the brew stopped, for a question: "stopped at step 3, Saccharification, after 16 of its 40 min"
function whereStopped() {
  const L = st.loaded, b = brew(), s = L.steps[b.cur], t = num((s.props || {}).Timer);
  return b.state === "stopped" ? `stopped at step ${b.cur + 1}, ${s.name}${L.ran != null && t ? `, after ${L.ran} of its ${fmt(t)} min` : ""}` : `is at step ${b.cur + 1}, ${s.name}, waiting for you`;
}
/* ---------- changing a recipe: the book's copy (st.ed) or Brew Day's (st.bs, the Brew Steps page) ---------- */
const E = () => st.page === "steps" ? st.bs : st.ed;
/* a book recipe's steps have no ids: the page gives each a key of its own. Brew Day's steps are keyed by CraftBeerPi's
   ids, and a new one by the page's until CraftBeerPi gives it one */
const keyed = steps => steps.map(s => ({_k: "k" + (KEY++), name: s.name, type: s.type, props: clone(s.props || {})}));
const keyedById = steps => steps.map(s => ({_k: s.id, id: s.id, name: s.name, type: s.type, status: s.status, state_text: s.state_text, props: clone(s.props || {})}));
function startEdit(file, cur) {
  const r = book(file);
  if (!r || !Array.isArray(r.steps)) { st.wantEdit = {file, cur: cur || null}; st.pane = "edit"; st.open = file; return false; }
  const doc = {name: r.name, author: r.author || "", desc: r.desc || "", steps: keyed(r.steps), figs: {}};
  st.ed = {file, doc, orig: clone(doc), cur: cur || "r", kinds: cur === "kinds", mv: null, from: null, pick: cur === "kinds" ? "kinds" : null};
  st.pane = "edit"; st.open = file; st.ask = null; st.offer = null; st.wantEdit = null;
  return true;
}
function ensureBs() {
  if (st.bs) return;
  const doc = {name: st.loaded ? st.loaded.name : "", steps: keyedById(st.loaded ? st.loaded.steps : []), figs: {}};
  st.bs = {doc, orig: clone(doc), cur: "o", kinds: false, mv: null, from: null, pick: null};
}
const origOf = (ed, s) => ed.orig.steps.find(o => o._k === s._k);
const live = ed => ed.doc.steps.filter(s => !s._removed);
const isRunning = s => s.status === "A";
/* a running BrewStart's settings still change on Brew Steps, where BrewStart takes them while it runs (its own
   change_settings, 1.3.0.post6): waiting for its time, heating the water or holding it. SAVE sends them through it
   (saveSteps), as CraftBeerPi changes no running step itself. Its name and kind stay as they are while it runs, and
   every other running step stays locked */
const bsTakes = () => declares(Object.values(D.types), "BrewStart", "change_settings");
const liveBs = s => st.page === "steps" && isRunning(s) && s.type === "BrewStart" && bsTakes();
/* what a running BrewStart is doing, as it keeps it with the step: heating the water, holding it for the move, or
   waiting for its time */
const bsDoing = s => { const p = s.props || {}; return p._brewstart_heating ? (p._brewstart_asked ? "holding" : "heating") : "waiting"; };
/* a running BrewStart whose name or kind has a change not saved (made before it began, on this page): BrewStart can't
   take those, so SAVE waits for them to be put back */
const bsFixed = (ed, s) => liveBs(s) && stepChange(ed, s).keys.some(k => k === "name" || k === "type");
/* a step's settings as the brewer sets them: not the ones a step keeps for itself while it runs (_elapsed_seconds and
   the rest), which CraftBeerPi writes */
const ownKeys = p => Object.keys(p || {}).filter(k => !k.startsWith("_"));
/* what changed in a step: a new or removed step counts once; otherwise its name, kind, each setting and a move */
function stepChange(ed, s) {
  const o = origOf(ed, s);
  if (!o) return {tag: "new", n: 1, keys: []};
  if (s._removed) return {tag: "removed", n: 1, keys: []};
  const keys = [];
  if (norm(s.name) !== norm(o.name)) keys.push("name");
  if (s.type !== o.type) keys.push("type");
  new Set([...ownKeys(s.props), ...ownKeys(o.props)]).forEach(k => { if (!same((s.props || {})[k], (o.props || {})[k])) keys.push(k); });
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
const stepByKey = k => E() && E().doc.steps.find(s => s._k === k);
/* what CraftBeerPi declares about a kind's setting (GET /system/ step.types) */
function propOf(type, label) {
  const t = D.types[type];
  return t && Array.isArray(t.properties) ? t.properties.find(p => p && p.label === label) || null : null;
}
/* what a setting is called, what it does, and what kind of control it gets: the catalogue's plain words, or, for a
   setting it doesn't know, CraftBeerPi's own */
function meta(type, label) {
  const m = ((CAT.KINDS[type] || {}).p || {})[label];
  if (m) return m;
  const p = propOf(type, label);
  return p ? {n: p.display_label || label.replace(/_/g, " "), h: firstSentence(p.description), unit: p.unit || "", raw: true} : {n: label.replace(/_/g, " ")};
}
const optVal = o => String(o && typeof o === "object" ? (o.value ?? o.label) : o);
function typeOf(type, label) {
  const c = (CAT.TYPES[type] || {})[label];
  if (c) return c;
  const p = propOf(type, label), k = p ? String(p.type || "").toLowerCase() : "";
  if (k === "select") return Array.isArray(p.options) ? p.options.map(optVal) : "text";
  if (["number", "kettle", "sensor", "actor", "date", "time"].includes(k)) return k;
  if (p) return "text";
  return /^Hop_\d$|Timer|Temp/.test(label) ? "number" : "text";
}
/* every setting a kind has: the catalogue's, and any CraftBeerPi declares for it */
const labelsOf = type => [...new Set([...Object.keys(CAT.TYPES[type] || {}), ...((D.types[type] || {}).properties || []).filter(p => p && p.label).map(p => p.label)])];
const volUnit = () => (D.unit === "C" ? "L" : "gal");
const unitOf = (m, s) => m.unit === "deg" ? U() : m.unit === "vol" ? ((s.props || {}).Volume_Unit || volUnit()) : m.unit || "";
// the choice a blank setting stands for (blankAs); a BrewStart's blank day, the noon rule's that SAVE gives a time (bsDay)
const blankOf = (s, label, m) => s.type === "BrewStart" && label === "Mode" ? noonDay() : m.blankAs;
function shownValue(s, label, v) {
  const t = typeOf(s.type, label), m = meta(s.type, label), b = blankOf(s, label, m);
  // a BrewStart with no time has no day, which is normal, so its day is said as shown, with no "left blank"
  if (norm(v) === "" && s.type === "BrewStart" && label === "Mode") return (m.opts || {})[b] || b;
  if (norm(v) === "") return b ? `${(m.opts || {})[b] || b}, left blank` : m.blank || "blank";
  if (t === "kettle") return nameOf(D.kettles, v) || "not found";
  if (t === "sensor") return nameOf(D.sensors, v) || "not found";
  if (t === "actor") return nameOf(D.actors, v) || "not found";
  if (Array.isArray(t)) return (m.opts || {})[v] || v;
  if (t === "time") return tod(hm(v)) || v;
  const u = unitOf(m, s);
  return `${v}${u ? " " + u : ""}`;
}
/* the HLT: the vessel this recipe's sparge heats, else the kettle that is neither the mash tun nor the boil kettle, else
   the one called HLT */
function hltOf(steps) {
  const sp = (steps || []).find(s => s.type === "SpargeStep" && (s.props || {}).Kettle);
  if (sp) return sp.props.Kettle;
  const other = D.kettles.find(k => k.id !== C("MASH_TUN") && k.id !== C("BoilKettle"));
  return (other || D.kettles.find(k => /\bHLT\b|hot liquor/i.test(k.name)) || {}).id || "";
}
// a new step of a kind: CraftBeerPi's own starting values, and the vessel its kind belongs to. A BrewStart is filled in
// from the rig (brewStartProps), says from where, and is named as the one CraftBeerPi adds to imports and at LOAD
function newStep(type) {
  const g = (CAT.KINDS[type] || {}).g, ed = E(), props = {...(CAT.START[type] || {})};
  const s = {_k: "n" + (KEY++), name: type === "BrewStart" ? STRIKE_STEP : kindName(type), type, props, status: st.page === "steps" ? "I" : undefined};
  if (type === "BrewStart") { const f = brewStartProps(ed); s.props = f.props; s._fill = f.fill; return s; }
  if (!CAT.KINDS[type]) ((D.types[type] || {}).properties || []).forEach(p => { if (p && p.label && p.default_value != null && !(p.label in props)) props[p.label] = p.default_value; });
  const labels = labelsOf(type), kettleish = l => typeOf(type, l) === "kettle";
  if (labels.includes("Kettle") && kettleish("Kettle")) props.Kettle = g === "mash" ? C("MASH_TUN") || "" : g === "sparge" ? hltOf(ed ? live(ed) : []) : C("BoilKettle") || "";
  if (labels.includes("Heat_Kettle")) props.Heat_Kettle = hltOf(ed ? live(ed) : []);
  if (labels.includes("Mash_Tun")) props.Mash_Tun = C("MASH_TUN") || "";
  if (type === "BoilStep" && num(C("steps_boil_temp")) != null) props.Temp = C("steps_boil_temp");
  return s;
}
/* whether steps heat the strike water already, as CraftBeerPi tells it (strike_water_step.has_one): a BrewStart, or a
   MashIn on the HLT. One removed and not saved yet counts, as UNDO brings it back */
const mashInTypes = () => ["MashInStep", norm(C("steps_mashin"))].filter(Boolean);
const heatsStrike = steps => { const hlt = D.hlt || hltOf(steps); return steps.some(s => s.type === "BrewStart" || (mashInTypes().includes(s.type) && !!hlt && norm((s.props || {}).Kettle) === hlt)); };
// whether steps mash in the mash tun (strike_water_step.mashes_in): a MashIn or a mash rest on it
const mashesIn = steps => { const mt = norm(C("MASH_TUN")), kinds = [...mashInTypes(), "MashStep", norm(C("steps_mash"))].filter(Boolean); return !!mt && steps.some(s => kinds.includes(s.type) && norm((s.props || {}).Kettle) === mt); };
/* the steps Heat strike water goes first in (strike_water_step.needs_one), and the ones + Heat strike water is offered
   on: they mash in the mash tun, and nothing listed heats their strike water */
const wantsStrike = steps => mashesIn(steps) && !heatsStrike(steps);
/* the step that heats the strike water. On a HERMS brewery (D.herms) CraftBeerPi puts one first in every recipe it
   imports, in a recipe LOAD puts on Brew Day, that wants one (wantsStrike), and once in every Recipe Book recipe that
   wants one (core 4.7.7.post101, AddStrikeWaterStep): a BrewStart filled in as + Heat strike water fills one, its time
   left blank */
const STRIKE_STEP = "Heat strike water";
/* Brew Day's copy of a book recipe starting with the Heat strike water LOAD put first, which the book's copy wants */
const addedOnDay = r => !!r && isLoaded(r.file) && Array.isArray(r.steps) && strikeAdds() && wantsStrike(r.steps) && (st.loaded.steps[0] || {}).type === "BrewStart";
/* the first place a step can go: on Brew Steps, after the last step that has begun (done, running, stopped or
   failed), since CraftBeerPi runs the steps still to come in order; in the book, anywhere */
function firstFree(ed) {
  if (st.page !== "steps") return 0;
  let f = 0;
  live(ed).forEach((s, i) => { if (s.status && s.status !== "I") f = i + 1; });
  return f;
}
/* Brew Steps on a CraftBeerPi before 4.7.7.post58: no order in one change, and a new step's place is ignored */
const lastOnly = () => st.page === "steps" && orders() === false;
/* where a new step of a kind belongs in a brew, so it rarely needs moving: BrewStart first, mash in before the rests,
   a rest before the mash out, the sparge after the mash, the boil after the sparge, the whirlpool after the boil,
   cooling last; anything else after the step that was open, or last. Returns the place among the live steps (0 is
   first) and where that is, in words */
function naturalPlace(ed, type) {
  const L = live(ed), cur = L.findIndex(s => s._k === (ed.from || ed.cur));
  if (lastOnly()) return {at: L.length, where: L.length ? "at the end: this CraftBeerPi adds every step last" : "the first step"};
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

/* ---------- BrewStart's time: none means it heats when the step starts ---------- */
/* the day for a BrewStart's time where it has none: TOMORROW from noon by CraftBeerPi's clock (the night before), TODAY
   before, as Brew Day's box takes it (bsNoon) */
const noonDay = () => { const now = cbNow(); return now && hhmmOf(now) >= "12:00" ? "Tomorrow" : "Today"; };
/* a BrewStart's day goes with its time. With no time it has none, as Brew Day, an import, LOAD and the Recipe Book leave
   it; the page shows the noon rule's (bsDay), and SAVE on Brew Steps gives that day to a time typed (sendDay), as
   BrewStart itself reads a blank day as Today */
const bsDay = p => norm(p.Mode) || noonDay();
function sendDay(p) {
  if (!hm(p.StartTime)) Object.assign(p, {Mode: "", StartDate: ""});
  else if (!norm(p.Mode)) p.Mode = noonDay();
}
/* a BrewStart's time on CraftBeerPi's clock: its day (iso), its time (t) and how far off it is from now (left, in
   seconds). Today and Tomorrow count from today, as from a START pressed now; none without a time, without that clock,
   or a date with DATE */
function bsLeft(p) {
  const t = hm(p.StartTime), mode = bsDay(p), cb = cbNow();
  if (!t || !cb || (mode === "Date" && !ymd(p.StartDate))) return null;
  const now = isoOf(cb), iso = mode === "Date" ? ymd(p.StartDate) : mode === "Tomorrow" ? dayAfter(now) : now;
  return {iso, t, left: daySecs(iso, +t.slice(0, 2) * 3600 + +t.slice(3) * 60) - daySecs(now, cb.getHours() * 3600 + cb.getMinutes() * 60 + cb.getSeconds())};
}
/* BrewStart heats as soon as its step starts with no time, or, on a step not begun yet, with a time that has passed by
   CraftBeerPi's clock (Today and Tomorrow count from a START pressed now): only a time still to come waits
   (BrewStart 1.3.0.post18). On a running or finished BrewStart a time has come or is still to come */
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
/* a running BrewStart waiting with Ready by, given a new time it can't heat the water by: what it plans for heating
   (its ready time less its heating start, which its status line gives: "heating from 5:40 PM"), and a new time no
   further off than that and a minute. BrewStart then starts heating at once (change_settings), as START does for a time
   too soon, and SAVE asks first (heatNowOf) */
function bsLead(s, o) {
  const pl = plannedOf({...s, props: o.props}), m = /heating from\s+[^·]*?(\d{1,2}):(\d{2})(?:\s?([AP]M))?\s*·/i.exec(norm(s.state_text));
  if (!pl || !m) return null;
  const h = +m[1] % (m[3] ? 12 : 24) + (/pm/i.test(m[3] || "") ? 12 : 0), heat = h * 3600 + +m[2] * 60, ready = +pl.t.slice(0, 2) * 3600 + +pl.t.slice(3) * 60;
  return heat > ready ? ready + 86400 - heat : ready - heat;
}
function tooSoon(ed, s) {
  const o = origOf(ed, s);
  if (!o || !liveBs(s) || bsDoing(s) !== "waiting" || !hm(s.props.StartTime) || !readyBy(s.props) || !readyBy(o.props)) return null;
  const now = bsLeft(s.props), lead = bsLead(s, o);
  if (!now || now.left <= 0 || lead == null || !(lead > 0 && now.left <= lead + 60) || !whenChanged(s, o)) return null;
  return {need: durWords(lead).replace(/ /g, NBSP), at: tod(now.t), away: durWords(now.left).replace(/ /g, NBSP)};
}
// whether a BrewStart's When settings differ from what CraftBeerPi has: Ready by or Start at, the day, the date, the time
const whenChanged = (s, o) => !["Timing", "Mode", "StartDate", "StartTime"].every(k => same((s.props || {})[k], (o.props || {})[k]));
/* ---------- BrewStart: filled in from the rig, and its time in words ---------- */
/* the newest BrewStart there is: on Brew Day's steps, or in the newest recipe in the book that has one. Its HLT, element
   and Campden choice are the rig's, which a new BrewStart takes; never its water, which was that recipe's */
function newestBrewStart() {
  const onDay = st.loaded && st.loaded.steps.find(s => s.type === "BrewStart");
  if (onDay) return {s: onDay, from: `${st.loaded.name || "the steps"} on Brew Day`};
  for (const r of sorted()) { const s = stepsOf(r).find(x => x.type === "BrewStart"); if (s) return {s, from: r.name}; }
  return null;
}
const PAST_WAIT = "Waiting for CraftBeerPi's past brews, for the HLT's water.";
/* the water of a brew that was brewed, for a new BrewStart on a recipe whose own can't be worked out: the newest past
   brew in CraftBeerPi's logs and BrewScribe (GET /figures/) whose HLT heating recorded its water (pastWater, which Brew
   Day's + BrewStart shares). Asked once, when a new BrewStart first needs it; st.past is "wait" until it answers, then
   the brew or null. A recipe that was only loaded, or kept in the book, is never where it comes from */
async function askPast() {
  if (st.past !== undefined) return;
  st.past = "wait";
  const g = gen, res = await call("GET", "/figures/", undefined, 15000);
  if (g !== gen || !st) return;
  st.past = pastWater(res.ok ? res.data : null, volUnit());
  schedule();
}
/* whether a new BrewStart's water can't come from the recipe it joins: no BeerSmith mash figures, or no Grain absorption */
const waterFromPast = () => !recipeWater(recipeNumbers(), C("GRAIN_ABSORPTION"), D.unit);
/* why adding a BrewStart waits: CraftBeerPi's clock isn't known yet (its day); Brew Day's steps haven't come (GET
   /system/ not answered, so a BrewStart there isn't known), which on a slow Pi can come after the clock and the book;
   the Recipe Book's steps are still coming, where its HLT, element and Campden choice come from when Brew Day has no
   BrewStart; or, for a recipe whose own water can't be worked out, CraftBeerPi's past brews */
function bsWhy() {
  const fromPast = waterFromPast();
  if (fromPast && st.past === undefined) askPast();
  if (!cbNow()) return CLOCK_WAIT;
  if (!D.loaded) return STEPS_WAIT;
  const onDay = st.loaded && st.loaded.steps.some(s => s.type === "BrewStart");
  if (!onDay && !st.bookFail && !(st.bookRead && st.book.every(r => Array.isArray(r.steps) || r.bad))) return WAIT;
  if (fromPast && st.past === "wait") return PAST_WAIT;
  return "";
}
const v1 = n => (Math.round(n * 10) / 10).toFixed(1);
// the recipe a new BrewStart joins: Brew Day's copy on Brew Steps, else the book's copy being changed or open
function recipeNumbers() {
  if (st.page === "steps") return (st.loaded || {}).mash_numbers;
  const r = book(st.ed ? st.ed.file : st.open);
  return r ? (r.basic || {}).mash_numbers : null;
}
/* a new BrewStart: Ready by, with no time, so it heats as soon as the step starts, and a time typed is the time the
   water is hot by; with the HLT, its element and the Campden choice of the newest BrewStart, the water this recipe needs
   and the least the HLT keeps over its element and coil (hltFill), else the water of the newest past brew that recorded
   it (labelled with that brew), else none, saying so, and as its strike temperature the recipe's strike, else the
   temperature of its mash in. The element is filled in though only a time still to come uses it, so a time typed needs
   nothing more. It has no day either, as the day goes with the time (bsDay); every way of adding one waits for
   CraftBeerPi's clock (bsWhy), which the noon rule's day is shown by */
function brewStartProps(ed) {
  const L = ed ? live(ed) : [], src = newestBrewStart(), q = src ? src.s.props || {} : {}, mi = L.find(s => s.type === "MashInStep");
  const numbers = recipeNumbers(), w = recipeWater(numbers, C("GRAIN_ABSORPTION"), D.unit), unit = volUnit();
  const past = !w && st.past && st.past !== "wait" ? st.past : null;
  const kettle = q.Heat_Kettle || hltOf(L), least = w ? leastWater((D.kettleData || []).find(x => x && x.id === kettle) || null, D.unit, w.unit) : null;
  const props = {Timing: "Ready by", Mode: "", StartDate: "", StartTime: "",
    Heat_Kettle: kettle, Ready_Temp: recipeStrike(numbers) ?? (mi && num(mi.props.Temp) != null ? mi.props.Temp : q.Ready_Temp ?? ""),
    Volume: w ? hltFill(w, least) : past ? Math.round(past.vol * 10) / 10 : "", Volume_Unit: w ? w.unit : past ? past.unit : unit, Grain_Temp: "", Heater_Watts: q.Heater_Watts ?? "",
    Campden_Reminder: q.Campden_Reminder || "No", NotifyBefore: ""};
  const got = [props.Heat_Kettle && nameOf(D.kettles, props.Heat_Kettle) && `the ${nameOf(D.kettles, props.Heat_Kettle)}`, num(props.Heater_Watts) != null && `its ${fmt(num(props.Heater_Watts))} W element`,
    props.Campden_Reminder === "Yes" && "the Campden reminder"].filter(Boolean);
  const from = src && got.length ? `Filled in from ${src.from}, the newest recipe with a BrewStart: ${andList(got)}.` : "No recipe has a BrewStart yet, so the element is blank.";
  const lacks = waterLacks(numbers, C("GRAIN_ABSORPTION"));
  /* a grain weight typed on Brew Day that goes into the water worked out is said so: it isn't the recipe file's */
  const typedGrain = typedFigures(numbers).includes("grain");
  const parts = w ? [`${v1(w.before)} ${w.unit} before the boil`, `${v1(w.kept)} ${w.unit} the grain keeps (Grain absorption in Settings, ${w.rate})`,
    w.lost ? `${v1(w.lost)} ${w.unit} lost under the mash` : ""].filter(Boolean) : [];
  const water = w ? ` The water, ${v1(props.Volume)} ${w.unit}, is what this recipe needs, worked out from the recipe file${typedGrain ? " and its grain weight typed for it" : ""}: ${parts.join(", ")}, and ${v1(least.value)} ${w.unit} the HLT keeps over its element and coil (${leastFrom(least, w.unit)}).`
    : past ? ` The water, ${v1(past.vol)} ${past.unit}, is what the HLT heated for ${brewWords(past)}, the last brew that recorded it: ${lacks}.`
    : ` No water filled in: ${lacks}, and ${st.past === "wait" ? "CraftBeerPi's past brews haven't come yet" : "no past brew recorded the HLT's water"}. Give it under HLT water.`;
  return {props, fill: `${from}${water}`};
}
/* ---------- the recipe's mash figures: its grain weight and mash water ----------
   The recipe's grain weight and its mash water (the strike water that goes to the mash tun), ordinary settings: the
   recipe's mash_numbers, from its BeerSmith file's import, or given on Brew Day or here. One figure, shown and changed
   on one plate: BrewStart's, beside its HLT water, with the sparge water left; with no BrewStart, the MashIn that heats
   the strike water on the HLT, else the mash tun's MashIn. A MashIn's own Grain_Kg and Mash_Water are the recipe's
   there, not a second copy: CraftBeerPi's MashIn reads the recipe's where it has them. A change is kept in the editor's
   copy (doc.figs: grain, water, each a number) until SAVE: on Brew Steps CraftBeerPi takes it at once through its own
   command (POST /step2/strike/recipe, "edit": true); in the Recipe Book it goes into the recipe's file with the rest */
const FIG = {
  grain: {field: "grain_kg", name: "grain", key: "grain", places: 1, label: "Grain weight", one: "grain weight", prop: "Grain_Kg",
    help: "All the grain in the mash, as the recipe's grain bill has it."},
  water: {field: "infuse_l", name: "water", key: "strike_vol", places: 2, label: "Mash water", one: "mash water", prop: "Mash_Water",
    help: `${MASH_WATER.says[0].toUpperCase()}${MASH_WATER.says.slice(1)}, not the sparge.`}
};
const FIG_KEYS = ["water", "grain"];
const KG_PER_LB = 0.45359237, L_PER_GAL = 3.785411784;
const ALL_LACKS = ["grain", "water", "tun", "infuse_temp", "grain_temp", "tun_temp"];
/* CraftBeerPi takes a change of the recipe's figures through its own command, and its MashIn reads the recipe's, from
   4.7.7.post78 */
const FIGS_POST = 78;
const figsTaken = () => st.page !== "steps" || coreFrom(FIGS_POST) === true;
const massUnit = () => (D.unit === "F" ? "lb" : "kg");
/* the recipe's mash figures as CraftBeerPi keeps them: Brew Day's copy's on Brew Steps, the book's in the Recipe Book */
function figNumbers(ed) {
  const mn = st.page === "steps" ? (st.loaded || {}).mash_numbers : ((book(ed.file) || {}).basic || {}).mash_numbers;
  return mn && typeof mn === "object" && !Array.isArray(mn) ? mn : null;
}
/* the water's unit: BrewStart's Volume_Unit, as the strike water box takes it, else the brewery's */
function figVolUnit(ed) {
  const bs = live(ed).find(s => s.type === "BrewStart"), u = norm(bs && bs.props.Volume_Unit).toLowerCase();
  return u.startsWith("gal") ? "gal" : u === "l" ? "L" : volUnit();
}
const toShown = (k, si, mu, vu) => si == null ? null : k === "grain" ? (mu === "lb" ? si / KG_PER_LB : si) : (vu === "gal" ? si / L_PER_GAL : si);
const toSi = (k, v, mu, vu) => k === "grain" ? (mu === "lb" ? v * KG_PER_LB : v) : (vu === "gal" ? v * L_PER_GAL : v);
const roundTo = (v, p) => v == null ? null : Math.round(v * 10 ** p) / 10 ** p;
/* the plate the figures are on: the first BrewStart; with none, the MashIn on the HLT, else the mash tun's, else the
   first MashIn. None in a recipe with neither */
function figHost(ed) {
  const L = live(ed), bs = L.find(s => s.type === "BrewStart");
  if (bs) return bs;
  const role = id => D.roles[id], mi = L.filter(s => s.type === "MashInStep");
  return mi.find(s => role(s.props.Kettle) === "hlt") || mi.find(s => role(s.props.Kettle) === "mt") || mi[0] || null;
}
/* each figure as the editor shows it, in the brewery's units: now (with any change not saved), as saved (was), where it
   comes from, which SAVE keeps (beersmith: the file's, typed: given on Brew Day or here where the file gave none,
   changed: from the file's, step: a MashIn's own, where the recipe has none), and the change not saved (edit) */
function figsOf(ed) {
  const mn = figNumbers(ed) || {}, mu = massUnit(), vu = figVolUnit(ed), typed = typedFigures(mn), kept = mn.beersmith && typeof mn.beersmith === "object" ? mn.beersmith : {};
  const out = {mu, vu, numbers: mn};
  for (const k of FIG_KEYS) {
    const f = FIG[k], si = num(mn[f.field]) > 0 ? num(mn[f.field]) : null, keptSi = num(kept[f.field]) > 0 ? num(kept[f.field]) : null;
    let from = si == null ? null : !typed.includes(f.name) ? "beersmith" : keptSi != null ? "changed" : "typed";
    let was = roundTo(toShown(k, si, mu, vu), f.places), stepOwn = null;
    if (was == null) {
      const own = live(ed).find(s => s.type === "MashInStep" && num(s.props[f.prop]) > 0);
      if (own) { stepOwn = own; was = roundTo(toShown(k, num(own.props[f.prop]), mu, vu), f.places); from = "step"; }
    }
    const e = (ed.doc.figs || {})[k];
    out[k] = {now: e != null ? e : was, was, from, edit: e, stepOwn};
  }
  // the dead space BeerSmith adds to the mash water (its infuse_l less for_grain_l): the ratio counts the water for the grain
  const fg = num(mn.for_grain_l), bsW = num(kept.infuse_l) > 0 ? num(kept.infuse_l) : out.water.from === "beersmith" ? num(mn.infuse_l) : null;
  out.dead = fg != null && bsW != null ? Math.max(0, toShown("water", bsW - fg, mu, vu)) : 0;
  return out;
}
const figChanges = ed => Object.keys((ed && ed.doc.figs) || {}).length;
/* a figure typed or tapped: kept as a change unless it is the figure as saved */
function setFig(ed, k, v) {
  const F = figsOf(ed), f = F[k];
  ed.doc.figs = ed.doc.figs || {};
  if (v == null) delete ed.doc.figs[k];
  else if (f.was != null && roundTo(v, FIG[k].places) === f.was) delete ed.doc.figs[k];
  else ed.doc.figs[k] = roundTo(v, FIG[k].places);
}
/* the suggestion for a figure the recipe has none of, from the recipe's data (GET /step2/strike/suggest): asked once per
   recipe opened; "wait" while CraftBeerPi answers, then its answer, or null */
async function askSuggest(ed) {
  const key = st.page === "steps" ? `loaded:${(D.basic || {}).book_file || ""}:${(D.basic || {}).loaded_at || ""}:${(D.basic || {}).name || ""}` : `book:${ed.file}`;
  if (st.sugg && st.sugg.key === key) return;
  st.sugg = {key, data: "wait"};
  const g = gen, res = await call("GET", `/step2/strike/suggest${st.page === "steps" ? "" : `?file=${enc(ed.file)}`}`, undefined, 10000);
  if (g !== gen || !st || !st.sugg || st.sugg.key !== key) return;
  st.sugg.data = res.ok && res.data && typeof res.data === "object" ? res.data : null;
  schedule();
}
function suggestionOf(ed, k, F) {
  const d = st.sugg && st.sugg.data;
  if (!d || d === "wait" || F[k].now != null) return null;
  const s = d[FIG[k].key];
  if (!s || typeof s !== "object" || num(s.value) == null) return null;
  const u = k === "grain" ? d.mass_unit : d.vol_unit, mine = k === "grain" ? F.mu : F.vu;
  const si = k === "grain" ? toSi(k, num(s.value), u, F.vu) : toSi(k, num(s.value), F.mu, u);
  const v = u === mine ? num(s.value) : toShown(k, si, F.mu, F.vu);
  return {value: roundTo(v, FIG[k].places), says: String(s.says || ""), from: s.from};
}
/* a figure's row, as an ordinary setting's: its box and unit; what it was and UNDO, for a change not saved; a suggestion
   where the recipe has none, in CraftBeerPi's words, with USE; and what needs a look, in the note colour, holding
   nothing: under the mash water, a ratio to the grain few mashes take */
function figRowHTML(ed, k, F) {
  const f = FIG[k], x = F[k], id = `fig-${k}`, unit = k === "grain" ? F.mu : F.vu, dis = st.link === "lost" ? " disabled" : "";
  const typing = (st.figTxt || {})[k], shown = typing != null ? typing : x.now == null ? "" : String(x.now);
  const sug = x.now == null && x.edit == null ? suggestionOf(ed, k, F) : null;
  const wasShown = x.was == null ? "blank" : `${x.was} ${unit}`;
  const undo = x.edit != null ? `<span class="was">was ${esc(wasShown)}</span><button type="button" class="lnk" data-figundo="${k}" aria-label="Undo the ${f.one}, back to ${esc(wasShown)}">UNDO</button>` : "";
  const sugSays = sug ? `<span class="sugg">${esc(`${sug.value} ${unit}`)} suggested, ${esc(sug.says)}.</span><button type="button" class="lnk" data-figuse="${k}" data-v="${esc(sug.value)}" aria-label="Use the ${f.one} suggested, ${esc(`${sug.value} ${unit}`)}">USE ${esc(`${sug.value} ${unit.toUpperCase()}`)}</button>` : "";
  const r = k === "water" && x.now != null && F.grain.now != null ? waterRatio(Math.max(0, x.now - F.dead), F.vu, F.grain.now, F.mu, D.unit) : null;
  const warn = r != null ? ratioWarning(r, D.unit) : "";
  return `<div class="row figrow${x.edit != null ? " chg" : ""}" id="r-fig-${k}" data-fig="${k}"><div class="lb"><label class="nm" for="${id}" id="n-fig-${k}">${f.label}</label><p class="wh" id="${id}-h">${esc(f.help)}</p><p class="ky">${f.field}</p></div>
    <div class="ct"><span class="numf"><input id="${id}" inputmode="decimal" autocomplete="off" value="${esc(shown)}" data-fig="${k}"${sug ? ` placeholder="${esc(sug.value)}"` : ""} aria-describedby="${id}-h"${dis}><span>${esc(unit)}</span></span><p class="st" id="st-fig-${k}">${undo}${sugSays}</p><p class="why" id="need-fig-${k}" role="status">${esc(warn)}</p></div></div>`;
}
/* the figures on their plate, under its water (BrewStart) or for the grain (MashIn): mash water and grain weight */
function figsHTML(ed) {
  if (!figsTaken()) return "";
  const F = figsOf(ed);
  if ((F.water.now == null || F.grain.now == null) && st.link !== "lost") askSuggest(ed);
  return `${figRowHTML(ed, "water", F)}${figRowHTML(ed, "grain", F)}`;
}
/* under BrewStart's HLT water, where its water goes, as figures that add up to it: on the plate the figures are on, the
   mash water and the sparge water left; and what the HLT keeps over its element and coil. With too little for the mash
   water and what the HLT keeps, the sparge water is none, short by how much, in the note colour (with CraftBeerPi's
   liquid level warnings off, WATER_LEVEL_WARNINGS No, none and no more): never a figure under 0 */
function hltSplitHTML(ed, s) {
  const F = figsOf(ed), vol = num(s.props.Volume), kid = norm(s.props.Heat_Kettle) || Object.keys(D.roles).find(id => D.roles[id] === "hlt");
  const l = leastWater((D.kettleData || []).find(x => x && x.id === kid) || null, D.unit, F.vu), w = figsTaken() && figHost(ed) === s ? F.water.now : null, rows = [];
  const x = vol == null || w == null ? null : Math.round((vol - w - l.value) * 100) / 100, quiet = String(C("WATER_LEVEL_WARNINGS") ?? "Yes") === "No";
  if (w != null) rows.push({k: "Mash water", v: volText(w, F.vu)});
  if (x != null) rows.push(x < 0 ? (quiet ? {k: "Sparge", v: "none"} : {k: "Sparge", v: "none", n: `${volText(-x, F.vu)} short`, amb: true}) : {k: "Sparge", v: volText(x, F.vu), n: "what's left"});
  rows.push({k: "HLT keeps", v: volText(l.value, F.vu), n: "over the element and coil"});
  return readoutsHTML(`ws-${esc(s._k)}`, rows, ` data-s="${esc(s._k)}"`);
}
/* SAVE on Brew Steps: the figures changed, for CraftBeerPi's command, with the file's allowed (edit) */
function figBody(ed) {
  const body = {edit: true};
  for (const [k, v] of Object.entries(ed.doc.figs || {})) body[FIG[k].key] = v;
  return body;
}
/* SAVE in the Recipe Book: the recipe's mash figures with the changes, kept as CraftBeerPi keeps those changed on Brew
   Steps: a figure changed from the file's is named in typed, and the file's own kept in beersmith, as the pre-heat is
   worked out from it (util/strike.js); changed back to the file's own, it is the file's again; one the recipe's file
   gives, taken as suggested, is the file's */
function figNumbersSaved(ed) {
  const F = figsOf(ed), mn = clone(Object.keys(F.numbers).length ? F.numbers : {lacks: ALL_LACKS.slice()});
  const kept = {...(mn.beersmith && typeof mn.beersmith === "object" ? mn.beersmith : {})};
  let typed = Array.isArray(mn.typed) ? mn.typed.filter(t => t === "grain" || t === "water") : [];
  const sugg = st.sugg && st.sugg.data && st.sugg.data !== "wait" ? st.sugg.data : null;
  for (const [k, v] of Object.entries(ed.doc.figs || {})) {
    const f = FIG[k], x = F[k], own = x.from === "beersmith" ? num(mn[f.field]) : num(kept[f.field]);
    const lacksNot = () => { mn.lacks = (Array.isArray(mn.lacks) ? mn.lacks : []).filter(n => n !== f.name); };
    if (own != null && roundTo(toShown(k, own, F.mu, F.vu), f.places) === v) {
      if (own != null) mn[f.field] = own;
      delete kept[f.field]; typed = typed.filter(t => t !== f.name);
      continue;
    }
    const si = Math.round(toSi(k, v, F.mu, F.vu) * 1000) / 1000, s = sugg && sugg[f.key];
    if (x.from === "beersmith") kept[f.field] = num(mn[f.field]);
    mn[f.field] = si; lacksNot();
    if (s && s.from === "file" && x.from !== "beersmith" && x.from !== "changed" && roundTo(num(s.value), f.places) === v) typed = typed.filter(t => t !== f.name);
    else typed.push(f.name);
  }
  if (Object.keys(kept).length) mn.beersmith = kept; else delete mn.beersmith;
  mn.typed = [...new Set(typed)].sort();
  return mn;
}
/* a refusal of the figures */
function figWords(d, status) {
  const what = d.what === "grain" ? "The grain weight" : "The mash water", vu = figVolUnit(E()), unit = d.what === "grain" ? massUnit() : vu;
  if (status === 400 && d.error === "out_of_range") return `${what} wasn't saved: it has to be between ${num(d.low)} and ${num(d.high)} ${unit}.`;
  return "";
}
/* on a MashIn that isn't the figures' plate: where they are set, and what they are now */
function figsElsewhereHTML(ed, host) {
  if (!figsTaken() || !host) return "";
  const F = figsOf(ed), i = live(ed).indexOf(host), part = (name, x, u) => `${name}${x.now != null ? ` (${x.now}${NB}${u})` : ""}`;
  return `<p class="foot figelse">${esc(`${part("The grain weight", F.grain, F.mu)} and ${part("the mash water", F.water, F.vu)} are set under ${nameIn(host)}, step ${i + 1}.`)}</p>`;
}
/* ---------- the strike, and what MashIn heats to before the malt ----------
   The strike in a recipe's steps L, as CraftBeerPi's strike water helper finds it (StrikeController._look): the
   dough-in MashIn (mi), the first step on the mash tun where that is a MashIn, whose Temp is the rest; the strike water
   step (si) before it, a MashIn on the HLT, else a BrewStart that heats the HLT, and its setting (prop: Temp or
   Ready_Temp); the recipe file's strike (bs); the strike now (S); the HLT's fill the cut counts on (fill); what the
   HLT heats to for a strike (hlt: the strike less its cut, for the HLT's fill and the mash water in force, as
   CraftBeerPi works it out, cbpi.strike.cut(), for a BrewStart's strike and a MashIn's on the HLT alike); and
   the pre-heat for a strike (pre), worked out from what the HLT heats to, for the mash water in force (waterL, litres;
   else the recipe's, unrounded), as CraftBeerPi works it out (util/strike.js), null where a figure it needs is
   missing. On Brew Steps (theirs: the steps CraftBeerPi has), where the strike, the HLT's fill and the mash water are
   CraftBeerPi's own, its cut and pre-heat (GET /step2/strike's cut and strike.mashin): it knows a strike RAISE or LOWER
   STRIKE set, and keeps the cut the day used once the water has moved */
const toUnit = c => (D.unit === "F" ? c * 1.8 + 32 : c);
const recipeStrike = mn => mn && num(mn.infuse_temp_c) != null ? roundTo(toUnit(num(mn.infuse_temp_c)), 1) : null;
function strikeIn(L, mn, waterL, theirs = false) {
  const m = mn || {}, at = L.findIndex(s => norm((s.props || {}).Kettle) === norm(C("MASH_TUN"))), mi = at >= 0 && L[at].type === "MashInStep" ? L[at] : null;
  const before = mi ? L.slice(0, at) : [], hlt = hltOf(L);
  let si = before.find(s => s.type === "MashInStep" && norm(s.props.Kettle) === hlt) || null, prop = si ? "Temp" : null;
  if (!si) { const b = before.find(s => s.type === "BrewStart"); if (b && norm(b.props.Heat_Kettle) === hlt) { si = b; prop = "Ready_Temp"; } }
  const rest = mi ? num(mi.props.Temp) : null;
  const day = theirs && si && si.id != null ? strikeNow() : null, I = day && day.inputs && typeof day.inputs === "object" ? day.inputs : {};
  const dayU = day && day.vol_unit === "L" ? "L" : "gal", toL = (v, u) => u === "L" ? v : v * L_PER_GAL;
  /* the HLT's fill the cut counts on, whichever step heats the strike water (BrewStart, or a MashIn on the HLT in an
     older recipe), as CraftBeerPi finds it: the water of the first BrewStart before MashIn, else of the first anywhere,
     in its unit, none where it has none (Brew Day's box writes the HLT water into the BrewStart); with no BrewStart, on
     Brew Steps only, the HLT water typed on Brew Day for this brew (the strike state's inputs.vol from "brewday").
     {v, u, by: the BrewStart it is set under, or null for Brew Day's}, or null */
  const by = before.find(s => s.type === "BrewStart") || L.find(s => s.type === "BrewStart") || null;
  const unitOf = b => b.props.Volume_Unit === "L" || b.props.Volume_Unit === "gal" ? b.props.Volume_Unit : volUnit();
  const fill = by ? (num(by.props.Volume) > 0 ? {v: num(by.props.Volume), u: unitOf(by), by} : null)
    : I.vol_from === "brewday" && num(I.vol) > 0 ? {v: num(I.vol), u: dayU, by: null} : null;
  const V = fill ? toL(fill.v, fill.u) : null, M = waterL != null ? waterL : num(m.infuse_l);
  const X = waterL == null ? day : null, c = X && X.cut && typeof X.cut === "object" ? X.cut : null;
  const core = c && String(c.step) === String(si.id) && num(c.heat_to) != null && num(c.hlt) != null && V != null && Math.abs(toL(num(c.hlt), dayU) - V) < 0.02 ? c : null;
  const ours = v => core && Math.abs(v - num(core.strike)) < 0.05;
  const hot = v => ours(v) ? num(core.heat_to) : roundTo(v - strikeCut(v, rest, V, M), 1);
  const mashin = X && X.strike && typeof X.strike === "object" ? num(X.strike.mashin) : null;
  return {mi, si, prop, rest, bs: recipeStrike(m), S: si ? num(si.props[prop]) : null, fill, hlt: v => v != null ? hot(v) : null,
    pre: v => mi && rest != null && v != null ? (ours(v) && mashin != null ? mashin : doughIn(hot(v), m, D.unit, rest, waterL)) : null};
}
/* the same for the recipe being changed: its mash water as typed, or a MashIn's own; else the recipe's own figure,
   unrounded, as CraftBeerPi has it */
const strikeOf = ed => {
  const F = figsOf(ed), w = F.water;
  const waterL = w.edit != null ? toSi("water", w.edit, F.mu, F.vu) : w.from === "step" && w.now != null ? toSi("water", w.now, F.mu, F.vu) : null;
  return {...strikeIn(live(ed), F.numbers, waterL, st.page === "steps"), F};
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
   own, the water the cut counts on and where it is set. None while it is blank; no pre-heat where it can't be
   worked out here: a strike other than the rest on a recipe without its file's mash figures, which Brew Day works out
   from the Hardware page's mash tun */
function strikeRows(ed, s, label) {
  const K = strikeOf(ed), v = num(s.props[label]);
  if (K.si !== s || !K.mi || v == null) return [];
  const h = K.hlt(v), t = K.pre(v), deg = x => `${x}${NB}${U()}`, under = h != null && h < v - 0.05, rows = [];
  if (under) rows.push({k: "HLT heats to", v: deg(h.toFixed(1)), n: `${deg(roundTo(v - h, 1).toFixed(1))} under`});
  if (t != null && t > K.rest + 0.05) rows.push({k: nameIn(K.mi), v: deg(t.toFixed(1)), n: "before the malt"});
  else if (t != null || (K.rest != null && Math.abs(v - K.rest) < 0.05)) rows.push({k: nameIn(K.mi), v: deg(fmt(K.rest)), n: "the rest"});
  if (under) rows.push({k: "Mash rest", v: deg(fmt(K.rest)), n: "the HLT's leftover heat brings it up"});
  // a MashIn on the HLT has no HLT water of its own: the water the cut counts on, and where it is set
  if (under && s.type === "MashInStep" && K.fill) rows.push({k: "HLT water", v: `${fmt(K.fill.v)}${NB}${K.fill.u}`,
    n: K.fill.by ? `set under ${nameIn(K.fill.by)}, step ${live(ed).indexOf(K.fill.by) + 1}` : "typed on Brew Day"});
  return rows;
}
const strikeLineHTML = (ed, s, label) => readoutsHTML(`sl-${esc(s._k)}`, strikeRows(ed, s, label));
/* a setting's help as its row shows it: on the strike water step's strike, where the HLT heats under it (hltIn), the
   words for that (under); with the Recipe Book's own part where it has one (hBook) */
function helpOf(s, label, m, K) {
  if (K && K.si === s && K.prop === label && m.under && hltIn(K)) return m.under.h;
  return m.h && m.hBook && st.page !== "steps" ? `${m.h} ${m.hBook}` : m.h;
}
/* the dough-in MashIn's pre-heat, under its rest, where it is over it */
function preLineHTML(ed, s) {
  const K = strikeOf(ed), p = K.mi === s ? preheatIn(K) : null;
  return readoutsHTML(`pre-${esc(s._k)}`, p ? [{k: "Heats to", v: `${p.t.toFixed(1)}${NB}${U()}`, n: "before the malt"}] : []);
}
/* a box the strike's figures follow (the strike, the HLT's water, MashIn's rest, the mash water), once left after a
   change: a screen reader hears them as they now read, once, rather than at every key */
function sayStrike(f) {
  const ed = E();
  if (!ed || !(f.dataset.fig === "water" || ["Ready_Temp", "Volume", "Temp"].includes(f.dataset.p))) return;
  const K = strikeOf(ed), said = K.si ? readoutsSaid(strikeRows(ed, K.si, K.prop)) : "";
  if (said) say(said);
}
/* the note under a MashIn's grain probe, where its grain weight and mash water are the recipe's: with a pre-heat, the
   pre-heat comes first and the probe isn't used */
function grainNote(ed, s, K) {
  if (s === K.mi && K.S != null && K.pre(K.S) != null) return "While it has a pre-heat, the grain temperature probe isn't used.";
  return `With no grain temperature probe, it heats to the ${s === K.mi ? "rest" : "strike"} temperature only.`;
}
/* BrewStart's HLT water more than the HLT holds, where the Hardware page gives its capacity (kept in the brewery's own
   unit): under it, in the note colour, holding nothing, in Brew Day's words; nothing while CraftBeerPi's liquid level
   warnings are off */
function warnOf(s, label) {
  if (s.type !== "BrewStart" || label !== "Volume" || String(C("WATER_LEVEL_WARNINGS") ?? "Yes") === "No") return "";
  const kid = norm(s.props.Heat_Kettle) || Object.keys(D.roles).find(id => D.roles[id] === "hlt");
  const k = (D.kettleData || []).find(x => x && x.id === kid), cap = k ? num(k.capacity) : null;
  const v = num(s.props.Volume), u = norm(s.props.Volume_Unit), vu = u === "L" || u === "gal" ? u : volUnit(), kept = D.unit === "F" ? "gal" : "L";
  const c = cap == null || !(cap > 0) ? null : kept === vu ? cap : vu === "L" ? cap * L_PER_GAL : cap / L_PER_GAL;
  return v != null && c != null && v > c + 0.005 ? `${+v.toFixed(2)} ${vu} is more than the HLT holds: ${+c.toFixed(2)} ${vu}, on the Hardware page.` : "";
}
const ymd = t => /^\d{4}-\d{2}-\d{2}$/.test(norm(t)) ? norm(t) : "";
const dayAfter = iso => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + 1); return isoOf(d); };
/* a day and a time of it as seconds on one count, as Brew Day counts its BrewStart box's: the day's number, and the
   seconds into it */
const daySecs = (iso, sec) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 1000 + sec;
/* how far off that is, in the words of Brew Day's BrewStart box (live.js inWords): "in 10 h 20 min", kept on one line,
   and on a simulator not at 1x the real time too, ", about 35 real minutes at 30×" */
function awayWords(sec) {
  const w = inWords(sec, brewScale()), i = w.indexOf(",");
  return i < 0 ? w.replace(/ /g, NBSP) : `${w.slice(0, i).replace(/ /g, NBSP)}${w.slice(i)}`;
}
/* the moment a running BrewStart worked out as START was pressed, or as its time was last changed, as it keeps it with
   the step (_brewstart_planned, "<id>|<Mode>|<StartTime>|<StartDate>|<ISO time>"), while the step's When settings are
   still the ones it was worked out from: its day and time on CraftBeerPi's clock ({iso, t}), else null */
function plannedOf(s) {
  const p = s.props || {}, kept = norm(p._brewstart_planned), i = kept.lastIndexOf("|");
  if (!isRunning(s) || i < 0) return null;
  const parts = kept.slice(0, i).split("|"), at = kept.slice(i + 1);
  if (parts.length < 4 || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(at)) return null;
  const [mode, time, date] = parts.slice(-3);
  if (mode !== (norm(p.Mode) || "Today") || time !== norm(p.StartTime) || date !== norm(p.StartDate)) return null;
  return {iso: at.slice(0, 10), t: at.slice(11, 16)};
}
/* what a BrewStart's time means, in the words of Brew Day's box, under its When settings, on CraftBeerPi's clock. With no
   time, or one that has passed when START is pressed (Today and Tomorrow count from it), it heats as soon as the step
   starts, and how to have it later is said; a time still to come is said in words, with how long that is from now, and
   on a running step, whose START has been pressed, as the moment BrewStart worked out then (plannedOf), or from now for
   When settings changed here, as SAVE has BrewStart work them out. On a BrewStart waiting for its time, a change that
   would have it heat at once (no time, a time that has passed, or a ready time too soon for its heating) says so: SAVE
   asks first. In the Recipe Book, which keeps no time, it says so, and where a time is set. Left out until that clock
   is known, for a time */
function whenHTML(ed, s) {
  if (st.page !== "steps") return BOOK_LINE;
  const p = s.props || {}, ready = readyBy(p), cb = cbNow(), o = origOf(ed, s);
  const waits = liveBs(s) && bsDoing(s) === "waiting" && !!o && !!hm((o.props || {}).StartTime) && whenChanged(s, o);
  if (!hm(p.StartTime)) return waits ? `<span class="late">With no time, BrewStart heats now. SAVE asks first.</span>` : NO_TIME_LINE;
  const pl = plannedOf(s), mode = bsDay(p), t = pl ? pl.t : hm(p.StartTime);
  if (!cb || (!pl && mode === "Date" && !ymd(p.StartDate))) return "";
  const now = isoOf(cb), iso = pl ? pl.iso : mode === "Date" ? ymd(p.StartDate) : mode === "Tomorrow" ? dayAfter(now) : now;
  const day = new Date(`${iso}T12:00:00`), dw = `${WEEK[day.getDay()]} ${day.getDate()} ${MON[day.getMonth()]}`, tt = tod(t);
  const rel = iso === now ? "today" : iso === dayAfter(now) ? "tomorrow" : "";
  const left = daySecs(iso, +t.slice(0, 2) * 3600 + +t.slice(3) * 60) - daySecs(now, cb.getHours() * 3600 + cb.getMinutes() * 60 + cb.getSeconds());
  if (left <= 0) {
    if (waits) return `<span class="late">${tt} ${rel || dw} has passed, so BrewStart heats now. SAVE asks first.</span>`;
    if (isRunning(s)) return "";
    return `${tt} ${rel || dw} has passed, so it heats as soon as the step starts. ${ready ? "Choose TOMORROW to have it ready tomorrow." : `Choose TOMORROW to start heating at ${tt} tomorrow.`}`;
  }
  const soon = tooSoon(ed, s);
  if (soon) return `<span class="late">${soon.at} is ${soon.away} away, and heating needs ${soon.need}, so BrewStart heats now. SAVE asks first.</span>`;
  const when = `<b>${tt}</b>${rel ? ` ${rel},` : ""} ${dw}: ${awayWords(left)}.`;
  const what = ready ? `the ${esc(nameOf(D.kettles, p.Heat_Kettle) || "HLT")}'s water is hot by ${when}` : `heating starts at ${when}`;
  return mode === "Date" || isRunning(s) ? `${what[0].toUpperCase()}${what.slice(1)}` : `With START pressed today, ${what}`;
}
/* CraftBeerPi's clock at the top of BrewStart's When settings, where it isn't the screen's (a simulator: another date,
   or a speed other than 1×), as the title bar's tag decides it, in the words of Brew Day's BrewStart box: TODAY,
   TOMORROW and the time in words are all by that clock, and the brewer is looking here, not at the title bar, while he
   sets the time. The screen's own date only decides whether it shows. A screen reader hears it as a sentence. Its band
   (.cbbar) is pinned at the top of When, under the tool row where that sticks (--tool-h, fitPinned) or at the top of the
   pane, so it stays in view while When's rows scroll under it, as Brew Day's box pins its tag */
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function cbClockHTML() {
  const d = cbNow(), sc = brewScale();
  if (!d) return "";
  const other = isoOf(d) !== isoOf(new Date()), fast = sc !== 1;
  if (!other && !fast) return "";
  const t = tod(d);
  // a narrow screen breaks it only after a "·", never inside a part
  const seen = ["CraftBeerPi's clock", `${WEEK[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}, ${t}`, fast ? `${sc}× speed` : ""].filter(Boolean).map(x => x.replace(/ /g, NBSP)).join(`${NBSP}· `);
  const said = `CraftBeerPi's clock: ${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}, ${t}${fast ? `, running ${sc} times as fast` : ""}.`;
  return `<div class="cbbar"><p class="cbclk"><span class="seen" aria-hidden="true">${esc(seen)}</span><span class="sr">${esc(said)}</span></p></div>`;
}
/* what a BrewStart still needs before it can be saved, for a setting (said under it) or for the whole step (said by
   SAVE): a time it can read, where one is typed (with none it heats as soon as the step starts); a date with DATE, where
   there's a time; the vessel, which both timings heat, where its row shows; the element's watts for Ready by with a time
   still to come, which works out from them when to start heating (usesTime). A time typed that can't be read is said
   once its box is left, not while it is being typed */
function needOf(s, label) {
  if (s.type !== "BrewStart" || s._removed) return "";
  const p = s.props || {};
  // the Recipe Book keeps no time, and shows none (shows): nothing there waits on one
  if (st.page !== "steps" && (label === "StartTime" || label === "StartDate")) return "";
  if (label === "StartTime" && !hm(p.StartTime)) return !norm(s._tt ?? p.StartTime) || s._typing ? ""
    : twelve() ? "That isn't a time: type it as 7, 7:30 or 730, and tap AM or PM." : "That isn't a time: type it as 7, 7:30 or 19:30.";
  if (label === "Ready_Temp") return num(p.Ready_Temp) == null ? "Needed: how hot to heat the water." : "";
  if (label === "StartDate" && hm(p.StartTime) && p.Mode === "Date" && !ymd(p.StartDate)) return "Needed with DATE.";
  if (label === "Heat_Kettle" && shows(s, "Heat_Kettle") && !norm(p.Heat_Kettle)) return "Needed: the vessel to heat.";
  if (label === "Heater_Watts" && usesTime(s, "Heater_Watts") && num(p.Heater_Watts) == null) return "Needed for Ready by: it works out when to start heating from the element's watts.";
  return "";
}
/* on Brew Steps, a step that has begun since a new or moved step was put above it, on another screen: CraftBeerPi
   keeps every step up to the last one that has begun in its place, so that one can't go there now */
function blockedOf(ed) {
  if (!ed || st.page !== "steps") return null;
  const L = live(ed), f = firstFree(ed);
  for (let i = 0; i < f; i++) { const s = L[i]; if (!origOf(ed, s) || s._moved) return {s, begun: L[f - 1]}; }
  return null;
}
const blockedWords = x => `${nameIn(x.begun)} has begun, so ${nameIn(x.s)} can't go above it now. MOVE it below ${nameIn(x.begun)}, or remove it.`;
function needsWhy(ed) {
  if (!ed) return "";
  const x = blockedOf(ed);
  if (x) return blockedWords(x);
  for (const s of live(ed)) {
    if (s.type !== "BrewStart" || !stepChange(ed, s).tag) continue;
    if (bsFixed(ed, s)) return "Put BrewStart's name and kind back first: they can't change while it runs.";
    // the step by the name the column shows it by
    const nm = nameIn(s), words = {StartTime: `Set the time for ${nm} first.`, StartDate: `Give ${nm} its date first.`, Heat_Kettle: `Choose the vessel for ${nm} first.`, Heater_Watts: `Give ${nm} the element's watts first.`, Ready_Temp: `Give ${nm} its strike temperature first.`};
    for (const l of Object.keys(words)) if (needOf(s, l)) return words[l];
  }
  return "";
}
/* a tap on SAVE while it waits for a BrewStart's setting: the first one it waits for, in needsWhy's order, its plate
   open and its box ready, its "Needed" line saying why, and a screen reader told the same. False where SAVE waits for
   something else (a step that has to move, a running BrewStart's name), which is said under SAVE */
const NEEDS = ["StartTime", "StartDate", "Heat_Kettle", "Heater_Watts", "Ready_Temp"];
function goToNeed(ed) {
  if (!ed || blockedOf(ed)) return false;
  for (const s of live(ed)) {
    if (s.type !== "BrewStart" || !stepChange(ed, s).tag) continue;
    if (bsFixed(ed, s)) return false;
    const l = NEEDS.find(x => needOf(s, x));
    if (!l) continue;
    say(needsWhy(ed));
    if (l === "StartTime") { showWhen(s._k); return true; }
    jump(s._k);
    const r = $(`#r-${CSS.escape(s._k)}-${l}`), f = $(`#i-${CSS.escape(s._k)}-${l}`) || (r && r.querySelector("input, select, textarea, button"));
    if (r) r.scrollIntoView({block: "center"});
    if (f) f.focus({preventScroll: true});
    return true;
  }
  return false;
}
// SAVE's second line for what it waits for: "set the time for Heat strike water first", "move BrewStart below MashIn first"
function needsSmall(ed) {
  const x = blockedOf(ed);
  if (x) return `move ${nameIn(x.s)} below ${nameIn(x.begun)} first`;
  return needsWhy(ed).replace(/^Set/, "set").replace(/^Give/, "give").replace(/^Choose/, "choose").replace(/^Put/, "put").replace(/:.*$/, "").replace(/\.$/, "");
}
/* what SAVE does to a running BrewStart that the brewer should know before pressing it, said under the setting: a new
   vessel while it heats asks first (saveSteps' question). Ready by or Start at while it heats changes nothing in the
   heating, which carries on (BrewStart 1.3.0.post7) */
function bsSaveSays(ed, s, label) {
  if (!liveBs(s) || bsDoing(s) === "waiting") return "";
  const o = origOf(ed, s), p = s.props || {}, q = (o && o.props) || {}, was = nameOf(D.kettles, q.Heat_Kettle) || "vessel";
  if (label === "Heat_Kettle" && norm(p.Heat_Kettle) !== "" && !same(p.Heat_Kettle, q.Heat_Kettle)) return `BrewStart is heating the ${was}: SAVE asks before the heating moves.`;
  return "";
}
// whether a setting shows: as the plugin's form shows it (its show_if, where CraftBeerPi sends one), any one of the
// conditions being enough; else the catalogue's copy of it, where a blank setting counts as the choice it stands for.
// The Recipe Book keeps no time, so there BrewStart's When has no settings: its line says it heats as soon as the step
// starts
function shows(s, label) {
  if (s.type === "BrewStart" && st.page !== "steps" && ["Timing", "Mode", "StartDate", "StartTime"].includes(label)) return false;
  const p = propOf(s.type, label), r = p && p.show_if;
  const holds = rule => Object.entries(rule).every(([k, allowed]) => (Array.isArray(allowed) ? allowed : [allowed]).some(v => norm(v) === norm((s.props || {})[k])));
  if (Array.isArray(r)) { const rs = r.filter(x => x && typeof x === "object" && !Array.isArray(x)); return !rs.length || rs.some(holds); }
  if (r && typeof r === "object") return holds(r);
  const c = ((CAT.KINDS[s.type] || {}).show || {})[label];
  if (c) return c.some(cond => Object.entries(cond).every(([k, vals]) => vals.includes(norm((s.props || {})[k]))));
  return true;
}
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
      const isCur = b && b.state === "running" && st.loaded && st.loaded.steps[b.cur] && st.loaded.steps[b.cur].id === s.id;
      right = s.status === "D" ? "✓ DONE" : s.status === "A" ? `<span class="run"><i aria-hidden="true"></i>RUNNING</span>${st.loaded && st.loaded.left != null && isCur ? `<span class="left">${mmss(st.loaded.left)} LEFT</span>` : ""}`
        : (s.status === "S" || s.status === "E") ? "STOPPED" : '<i class="todo" aria-hidden="true"></i><span class="sr">to come</span>';
    } else right = esc(kindName(s.type).toUpperCase());
    if (s === mv) right += `<span class="tag">MOVING</span>`;
    else if (ch.tag) right += `<span class="tag${ch.tag === "removed" ? " gone" : ""}">${ch.tag === "new" ? "NEW" : ch.tag === "removed" ? "REMOVED" : ch.tag === "moved" ? "MOVED" : "CHANGED"}</span>`;
    const cur = !mv && o.cur && s._k && o.cur === s._k ? ' aria-current="true"' : "";
    const cls = `step${s.status === "D" && o.run ? " done" : ""}${ch.tag === "removed" ? " removed" : ""}${s === mv ? " moving" : ""}`;
    const inner = `<span class="n">${i + 1}</span><span class="t">${esc(v.n)}</span>${v.p ? `<span class="p">${esc(v.p)}</span>` : ""}${v.note ? `<span class="p">${esc(v.note)}</span>` : ""}<span class="s">${right}</span>${v.adds ? `<span class="adds">${v.adds.map(a => `<span>${typeof a[0] === "number" ? `${fmt(a[0])} min` : esc(a[0])}</span><span>${esc(a[1])}</span><span>${esc(a[2])}</span>`).join("")}</span>` : ""}`;
    const go = s._k || "i" + i, before = mv && !s._removed ? slot(L.indexOf(s)) : "";
    if (mv) return `${before}<li id="c-${esc(go)}"><div class="${cls}">${inner}</div></li>`;
    return `<li id="c-${esc(go)}"><button type="button" class="${cls}" data-go="${esc(go)}"${cur} aria-label="Step ${i + 1}, ${esc(v.n)}${v.sr || v.p ? ", " + esc(v.sr || v.p) : ""}. Open its settings">${inner}</button></li>`;
  }).join("") + slot(L.length);
  const offers = o.bsadd && !mv && hasKind("BrewStart"), bw = offers ? bsWhy() : "", bsWait = bw ? ` aria-disabled="true" data-why="${esc(bw)}"` : "";
  const at = (ed ? firstFree(ed) : 0) + 1;
  // named for the step it adds; each part of its line kept whole, so it breaks only between them and never leaves "1" alone
  const offer = offers ? `<li class="bsrow"><button type="button" class="bsadd" data-bsadd aria-label="Add ${STRIKE_STEP}: a BrewStart that ${START_WORDS}, goes in as step ${at}"${bsWait}><span class="n" aria-hidden="true">+</span><b>${STRIKE_STEP}</b><span class="d">${["BrewStart", START_WORDS, `goes in as step ${at}`].map(x => `<span class="nw">${x}</span>`).join(" · ")}</span></button></li>` : "";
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
  const back = `<a href="#list" class="back" data-back="list">‹ All recipes</a>`;
  if (!st.bookRead) return st.bookFail ? `<h2>Recipe Book</h2><p class="rmeta">Couldn't be read: ${esc(st.bookFail)}.</p>` : `<h2>Recipe Book</h2><p class="rmeta">Reading the Recipe Book…</p>`;
  const r = st.open && book(st.open);
  if (!r) return `<h2>The Recipe Book is empty</h2><p class="rmeta">Import a recipe from BeerSmith or Brewfather, or write one with + NEW.</p>`;
  const ed = st.pane === "edit" && st.ed && st.ed.file === r.file ? st.ed : null;
  if (ed) {
    const d = ed.doc, n = changes(ed);
    return `${back}<h2>${esc(d.name || "No name yet")}</h2>
      <p class="rmeta">Changing the Recipe Book's copy${n ? ` · <b>${n} ${n === 1 ? "change" : "changes"} not saved</b>` : ""}</p>
      <div class="rctl">${cmd("", "+ STEP", "add one", {data: " data-addstep"})}${cmd("", "NAME", "and notes", {data: ' data-go="r"'})}${cmd("", "CLOSE", "back to the book", {data: " data-close"})}</div>
      ${st.ask && st.ask.kind === "leave" && narrow() ? leaveHTML() : ""}
      ${ed.mv ? moveBarHTML(ed) : ""}${d.steps.length ? stepsListHTML(d.steps, {ed, cur: ed.cur, bsadd: wantsStrike(d.steps), ...listFigs(strikeOf(ed))}) : `<p class="empty"><b>No steps yet</b>+ STEP adds the first.</p>`}`;
  }
  const b = brew(), on = isLoaded(r.file) && b.state !== "finished", bad = r.bad ? "CraftBeerPi couldn't read this recipe." : "";
  // Brew Day's copy with the Heat strike water LOAD put first counts one step more than the book's lists, so it says so;
  // each part of Brew Day's status stays whole where the longer line wraps: "step 1 of 8", never "step" and "1 of 8"
  const plus = on && addedOnDay(r) ? `, with ${esc(nameIn(st.loaded.steps[0]))} added` : "";
  const meta = on ? `<span class="on${b.state === "running" ? " run" : ""}">On Brew Day${plus} · ${statusWords(b).toLowerCase().split(" · ").map(x => x.replace(/ /g, NBSP)).join(" · ")}</span>`
    : `Recipe Book${r.imported_from ? ` · imported from ${esc(r.imported_from)}, ${dateWords(r.modified, true)}` : ` · changed ${dateWords(r.modified, true)}`}`;
  const first = on ? cmd("", "BREW DAY", b.state === "running" ? "running there" : b.state === "ready" && !b.begun ? "start it there" : "where it is", {data: " data-tabgo=\"Brew Day\""})
    : bad ? cmd("", "LOAD", "onto Brew Day", {why: bad}) : loadBtn(r.file, "col");
  const ask = st.ask && st.ask.kind === "load" && st.ask.from === "col" ? loadAskHTML(st.ask.file) : "";
  const steps = r.bad ? `<p class="empty"><b>Couldn't be read</b>${esc(bad)}</p>` : !Array.isArray(r.steps) ? `<p class="empty"><b>Reading its steps</b>CraftBeerPi is sending them.</p>` : stepsListHTML(r.steps, {bsadd: wantsStrike(r.steps), ...listFigs(strikeIn(r.steps, mnOf(r), null))});
  const offer = offerHTML(r.file), fly = flySpargeHTML(r);
  const body = (offer || fly) ? `<div class="col-scroll">${offer}${fly}${steps}</div>` : steps;
  return `${back}<h2>${esc(r.name)}</h2>
    <p class="rmeta">${meta}</p>
    ${r.desc ? `<p class="desc">${esc(r.desc)}</p>` : ""}${noFig(r) ? `<p class="nofig">${nofigSays(r)}</p>` : ""}
    <div class="rctl four">${first}${cmd("", "EDIT", "steps and name", {data: " data-edit", why: bad || (Array.isArray(r.steps) ? "" : WAIT)})}${cmd("", "COPY", "as a new recipe", {data: " data-copy", why: bad})}${cmd("", "COMPARE", "with another", {data: " data-compare", why: bad || (st.book.length < 2 ? "There's no other recipe to compare it with." : "")})}</div>
    ${ask}<p class="note" id="col-note" role="status">${esc(st.notes.col || "")}</p>
    ${body}`;
}
const GAL_L_FS = 3.785411784, LB_KG_FS = 0.45359237, QT_LB_TO_L_KG = (GAL_L_FS / 4) / LB_KG_FS;
const FLY_RATIOS = { F: [1.25, 1.5, 1.75], C: [2.6, 3.1, 3.6] };
const SPARGE_NAME_RE = /\b(sparge|lauter|runoff|run-off)\b/i;

function flySpargeInfo(r) {
  if (!flySpargeKnown() || !r || r.bad || !Array.isArray(r.steps)) return null;
  const steps = r.steps;
  const spargeType = norm(C("steps_sparge")) || "SpargeStep";
  const mashType = norm(C("steps_mash")) || "MashStep";
  const mashInType = norm(C("steps_mashin")) || "MashInStep";
  const boilType = norm(C("steps_boil")) || "BoilStep";
  if (spargeType === mashType) return null;
  if (steps.some(s => s.type === spargeType || (SPARGE_NAME_RE.test(s.name || "") && !/sparge water/i.test(s.name || "")))) return null;
  const boilAt = steps.findIndex(s => s.type === boilType);
  if (boilAt < 0) return null;
  if (!steps.slice(0, boilAt).some(s => s.type === mashType || s.type === mashInType)) return null;
  const mn = mnOf(r);
  if (!mn) return null;
  const boilL = num(mn.boil_l), totalL = num(mn.infusions_l) || num(mn.infuse_l), grainKg = num(mn.grain_kg);
  if (!boilL || boilL <= 0 || !totalL || totalL < boilL || !grainKg || grainKg <= 0) return null;
  let restC = num(mn.rest_c);
  if (!restC || restC <= 0) {
    const ms = steps.slice(0, boilAt).find(s => (s.type === mashType || s.type === mashInType) && num((s.props || {}).Temp) > 0);
    if (!ms) return null;
    const t = num(ms.props.Temp);
    restC = D.unit === "F" ? (t - 32) * 5 / 9 : t;
  }
  const grainTempC = num(mn.grain_temp_c) > 0 ? num(mn.grain_temp_c) : 20;
  return { boilL, totalL, grainKg, restC, grainTempC };
}

function flySpargeHTML(r) {
  const info = flySpargeInfo(r);
  if (!info) return "";
  const inF = D.unit === "F", opts = FLY_RATIOS[inF ? "F" : "C"];
  const cur = opts.includes(st.flyRatio) ? st.flyRatio : opts[1];
  const lPerKg = inF ? cur * QT_LB_TO_L_KG : cur;
  const mashL = info.grainKg * lPerKg, spargeL = info.totalL - mashL;
  const valid = spargeL >= 1.0;
  const curVol = inF ? `${(info.totalL / GAL_L_FS).toFixed(1)} gal` : `${info.totalL.toFixed(1)} L`;
  const curRatio = inF ? `${((info.totalL / GAL_L_FS * 4) / (info.grainKg / LB_KG_FS)).toFixed(2)} qt/lb` : `${(info.totalL / info.grainKg).toFixed(2)} L/kg`;
  let prevHTML;
  if (valid) {
    const strikeC = info.restC + ((info.grainKg * 1700) / (mashL * 4186)) * Math.max(0, info.restC - info.grainTempC);
    const strikeTxt = inF ? `${(strikeC * 9 / 5 + 32).toFixed(1)} °F` : `${strikeC.toFixed(1)} °C`;
    const mTxt = inF ? `${(mashL / GAL_L_FS).toFixed(1)} gal` : `${mashL.toFixed(1)} L`;
    const sTxt = inF ? `${(spargeL / GAL_L_FS).toFixed(1)} gal` : `${spargeL.toFixed(1)} L`;
    prevHTML = `<p class="fly-prev">${esc(mTxt)} mash (${esc(strikeTxt)} strike) and ${esc(sTxt)} sparge, with a 40 min Sparge step.</p>`;
  } else {
    prevHTML = `<p class="fly-prev bad">That thickness leaves almost no sparge water from ${esc(curVol)} total. Choose a thicker ratio.</p>`;
  }
  const pend = st.pend.fly === r.file;
  const why = pend ? WAIT : !valid ? "Choose a thicker mash ratio that leaves room for sparge water." : "";
  const seg = opts.map(v => `<button type="button" role="radio" aria-checked="${String(v === cur)}" data-flyratio="${v}">${v} ${inF ? "qt/lb" : "L/kg"}</button>`).join("");
  return `<div class="pnote fly" id="fly-box" role="region" aria-label="Convert to 3-vessel fly sparge">
    <h3 class="fly-h">Full-volume no-sparge recipe</h3>
    <p class="fly-p">All ${esc(curVol)} go into the mash (${esc(curRatio)}), with no Sparge step.</p>
    <div class="fly-row"><span class="fly-lb">Mash thickness</span><div class="seg" role="radiogroup" aria-label="Mash thickness">${seg}</div></div>
    ${prevHTML}
    <div class="acts">${cmd("fly-safe", pend ? "WORKING…" : "SAVE COPY", pend ? "waiting…" : "keeps original", {busy: pend, why, data: ` data-flysparge="copy"`, live: true})}${cmd("fly-mut", pend ? "WORKING…" : "CONVERT HERE", pend ? "waiting…" : "updates recipe", {busy: pend, why, data: ` data-flysparge="inplace"`, live: true})}</div>
    <p class="note" id="fly-note" role="status">${esc(st.notes.fly || "")}</p>
  </div>`;
}
/* after SAVE, re-import, or fly-sparge conversion on the recipe that is on Brew Day: Brew Day keeps the copy it
   loaded, so the page says so, and LOAD AGAIN brings the change across, by LOAD's own rules. Where CraftBeerPi says
   the book copy's time when it was loaded or kept (book_modified), whenever the book's copy is newer than that: both
   are the file's times, so a fast simulator's clock doesn't come into it. Otherwise after every SAVE */
function bookNewerThanDay(file) {
  if (!isLoaded(file)) return false;
  const r = book(file), L = st.loaded;
  return knowsBook() && L.bm != null
    ? !!(r && r.modified != null && r.modified - L.bm > 0.001)
    : st.offer === file;
}
function offerHTML(file) {
  if (!bookNewerThanDay(file)) return "";
  const L = st.loaded, b = brew(), at = atWords(L.at), copy = at ? `the copy loaded${at}` : "the copy it loaded";
  if (b.state === "running" || b.begun) return `<p class="pnote">Brew Day keeps ${copy.replace("the copy loaded", "the copy it loaded")}, without this change, while its brew goes on. The change is for next time.</p>`;
  return `<div class="pnote stale"><b>Brew Day still has ${copy}</b>, without this change. LOAD AGAIN to brew with it.<div class="acts">${loadBtnAgain(file, "col")}</div></div>`;
}
function loadBtnAgain(file, where = "col") {
  const pend = st.pend.load === file, rule = loadRule(), r = book(file);
  const sub = pend ? "waiting for CraftBeerPi" : "updates Brew Day";
  return cmd("again", pend ? "LOADING…" : "LOAD AGAIN", sub, {
    busy: pend, why: pend ? WAIT : rule.why || "",
    data: ` data-load="${esc(file)}" data-from="${where}"`,
    label: pend ? `Loading ${r ? r.name : ""}` : `Load ${r ? r.name : ""} again to update Brew Day`,
  });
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
  ensureBs();
  const ed = st.bs, n = changes(ed);
  if ((!L || b.state === "none") && !ed.doc.steps.length) return `<h2>No recipe loaded</h2><p class="rmeta">Brew Day is brewing by hand.</p>
    <div class="rctl two">${cmd("", "RECIPE BOOK", "choose one", {data: ' data-tabgo="Recipe Book"'})}${cmd("", "+ STEP", "build steps here", {data: " data-addstep"})}</div>
    <p class="note" id="col-note" role="status">${esc(st.notes.col || "")}</p>`;
  const un = unloadRule(), pendU = st.pend.unload, pendB = st.pend.tobook;
  const ask = st.ask && (st.ask.kind === "unload" ? unloadAskHTML() : st.ask.kind === "tobook" ? toBookHTML() : !narrow() ? ""
    : st.ask.kind === "leave" ? leaveHTML() : st.ask.kind === "vessel" && st.view !== "plate" ? vesselHTML() : st.ask.kind === "heatnow" && st.view !== "plate" ? heatNowHTML() : "");
  const meta = L ? `<span class="on${b.state === "running" ? " run" : ""}">On Brew Day · ${statusWords(b).toLowerCase()}</span>` : `<span class="on">Not on Brew Day yet</span>`;
  return `<h2>${esc((L && L.name) || "Steps with no name")}</h2>
    <p class="rmeta">${meta}${n ? ` · <b>${n} ${n === 1 ? "change" : "changes"} not saved</b>` : ""}</p>
    ${L && L.author ? `<p class="by">by ${esc(L.author)}</p>` : ""}${L && L.desc ? `<p class="desc">${esc(L.desc)}</p>` : ""}
    <div class="rctl">${cmd("", "BREW DAY", b.state === "running" ? "running there" : "start it there", {data: ' data-tabgo="Brew Day"'})}${cmd("", pendB ? "SAVING…" : "SAVE TO BOOK", pendB ? "waiting for CraftBeerPi" : "keep for next time", {busy: pendB, data: " data-tobook", why: pendB ? WAIT : n ? "SAVE your changes to the brew steps first, then keep them in the book." : !L ? "SAVE the steps first, then keep them in the book." : "", live: true})}${cmd("", pendU ? "UNLOADING…" : "UNLOAD", pendU ? "waiting for CraftBeerPi" : "brew by hand", {busy: pendU, data: " data-unload", why: pendU ? WAIT : un.why || ""})}</div>
    ${ask || ""}<p class="note" id="col-note" role="status">${esc(st.notes.col || "")}</p>
    ${ed.mv ? moveBarHTML(ed) : ""}${stepsListHTML(ed.doc.steps, {ed, cur: ed.cur, run: true, bsadd: (b.state === "none" || (b.state === "ready" && !b.begun)) && wantsStrike(ed.doc.steps) && !lastOnly(), ...listFigs(strikeOf(ed))})}
    ${ed.mv ? "" : cmd("addstep", "+ STEP", "add one to this brew", {data: " data-addstep"})}`;
}
function unloadRule() {
  if (st.link === "lost") return {why: PAUSED};
  if (!st.loaded) return {why: "Nothing is loaded: Brew Day is brewing by hand."};
  if (st.pend.load || st.pend.unload || !st.bookRead) return {why: WAIT};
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
/* SAVE TO BOOK: replace the book's copy the steps came from, or save them as a new recipe under a name. Where CraftBeerPi
   doesn't say which copy that is, it saves them as a new recipe, named as they are */
function toBookHTML() {
  const L = st.loaded, r = L && L.file ? book(L.file) : null, d = cbNow();
  // a time set for this brew doesn't go into the book (CraftBeerPi's book_data blanks it), so the question says so
  const set = (L ? L.steps : []).find(s => s.type === "BrewStart" && hm((s.props || {}).StartTime));
  const keeps = set ? `<p>In the book, ${esc(nameIn(set))} ${START_WORDS}. ${readyBy(set.props) ? "Ready by" : "Start at"} ${esc(tod(hm(set.props.StartTime)))} is for this brew only.</p>` : "";
  if (!knowsBook()) return `<div class="confirm" role="group" aria-labelledby="ask-t" id="ask"><p id="ask-t">Keep these steps in the Recipe Book, as a new recipe named <b>${esc(L.name || "Brew steps")}</b>?</p>${keeps}
    <div class="acts"><button type="button" class="yes" data-yes="asnew">Save as new</button><button type="button" data-no>Cancel</button></div></div>`;
  const name = L.name ? (d ? `${L.name}, ${d.getDate()} ${MON[d.getMonth()]}` : L.name) : "";
  return `<div class="confirm" role="group" aria-labelledby="ask-t" id="ask"><p id="ask-t">Keep these steps in the Recipe Book. ${r ? `<b>Replace ${esc(r.name)}</b> there, the copy they were loaded from, saved ${dateWords(r.modified, true)}? Or save them as a new recipe:` : "Save them as a new recipe:"}</p>${keeps}
    <input class="fld" id="tb-name" value="${esc(name)}" placeholder="Its name" aria-label="The new recipe's name"><p class="note" id="tb-note" role="status">${esc(st.notes.tb || "")}</p>
    <div class="acts">${r ? `<button type="button" class="yes" data-yes="replace">Replace the book's copy</button>` : ""}<button type="button"${r ? "" : ' class="yes"'} data-yes="asnew">Save as new</button></div>
    <div class="acts three"><button type="button" data-no>Cancel</button></div></div>`;
}
function leaveHTML() {
  const ed = E(), n = changes(ed), to = st.ask.to;
  return `<div class="confirm" role="group" aria-labelledby="lv-t" id="ask"><p id="lv-t"><b>${esc(ed.doc.name || "Steps with no name")}</b> has ${n} ${n === 1 ? "change" : "changes"} not saved. ${to ? `Save ${n === 1 ? "it" : "them"} before opening ${esc(to)}?` : "Save them before closing?"}</p>
    <div class="acts"><button type="button" class="yes" data-yes="save-go">Save and go</button><button type="button" data-yes="drop-go">Go without saving</button></div><div class="acts three"><button type="button" data-no>Stay</button></div></div>`;
}
/* ---------- the tool row ---------- */
function toolHTML() {
  if (st.page === "steps") {
    const ed = st.bs, n = ed ? changes(ed) : 0, L = st.loaded;
    if (!L && !(ed && ed.doc.steps.length)) return `<h1>Brew Steps<small>The steps of the recipe on Brew Day. None is loaded.</small></h1>`;
    if (!L) return `<h1>Brew Steps<small>Steps built here, for Brew Day. Nothing is saved until SAVE.</small></h1>${saveBtns(n, "for this brew")}`;
    return `<h1>Brew Steps<small>Brew Day's copy of ${esc(L.name || "steps with no name")}${L.at != null ? `, loaded${atWords(L.at)}` : ""}. Changes here are for this brew.</small></h1>${saveBtns(n, "for this brew")}`;
  }
  if (comparing()) {
    const A = book(st.cmp.a), B = book(st.cmp.b), only = !!st.cmp.only;
    const seg = `<div class="seg cmpshow" role="radiogroup" aria-label="Show">${[["0", "EVERYTHING"], ["1", "ONLY DIFFERENCES"]].map(([v, t]) => `<button type="button" role="radio" aria-checked="${String((v === "1") === only)}" data-cmponly="${v}">${t}</button>`).join("")}</div>`;
    return `<h1>Comparing two recipes<small>${esc(cmpReady(A, B) ? cmpSays(cmpModel(A, B)) : "")}</small></h1>${seg}<div class="btns ed nb">${cmd("", "CLOSE", "back to the book", {data: " data-cmpclose"})}</div>`;
  }
  if (st.pane === "edit") return `<h1>Changing a recipe<small>The Recipe Book's copy. Brew Day's isn't changed.</small></h1>${saveBtns(changes(st.ed), "in the Recipe Book")}`;
  if (st.pane === "import") return `<h1>Import a recipe<small>It goes into the Recipe Book. Brew Day isn't changed.</small></h1><div class="btns ed nb">${cmd("", "RECIPE BOOK", "back to the list", {data: " data-list"})}</div>`;
  if (st.pane === "copy") return `<h1>Copy a recipe<small>The copy is a new recipe in the book.</small></h1><div class="btns ed nb">${cmd("", "CANCEL", "", {data: " data-list"})}</div>`;
  if (st.pane === "new") return `<h1>A new recipe<small>It starts with no steps.</small></h1><div class="btns ed nb">${cmd("", "CANCEL", "", {data: " data-list"})}</div>`;
  return `<div class="find fi"><label for="q">Find a recipe</label><input id="q" type="search" autocomplete="off" spellcheck="false" value="${esc(st.q)}"><button type="button" class="clr" data-clear aria-label="Clear the search"${st.q ? "" : " hidden"}>CLEAR</button></div>
    <div class="btns">${cmd("", "+ NEW", "write one", {data: " data-new", live: true})}${cmd("", "IMPORT", "from a file or Brewfather", {data: " data-import"})}</div>`;
}
// bar: a phone's save bar, where what SAVE waits for is the bar's own line (saveBarHTML), so SAVE keeps a short one
function saveBtns(n, where, bar) {
  const s = st.pend.save, ed = E(), need = !s && n ? needsWhy(ed) : "", count = `${n} ${n === 1 ? "change" : "changes"}`;
  return `<div class="btns ed sv">${cmd("", "UNDO", n ? `all ${n}` : "nothing yet", {data: " data-undoall", why: s ? WAIT : n ? "" : "Nothing to undo."})}${cmd("go", s ? "SAVING…" : "SAVE", s ? "waiting for CraftBeerPi" : need ? (bar ? count : needsSmall(ed)) : n ? `${count}, ${where}` : "nothing to save yet", {busy: s, data: " data-save", why: s ? WAIT : !n ? "Nothing has changed yet: change a step, then SAVE." : need, live: true})}</div>`;
}
/* a phone's save bar: how many changes aren't saved, or while SAVE waits, what it waits for, in the note colour */
function saveBarHTML(n) {
  const s = st.pend.save, need = !s && n ? needsWhy(E()) : "", said = !s && st.notes.save;
  return `<p${need && !said ? ' class="nd"' : ""}>${s ? "Saving…" : said ? esc(st.notes.save) : need ? esc(need) : `${n} ${n === 1 ? "change" : "changes"} not saved`}</p>${saveBtns(n, st.page === "steps" ? "for this brew" : "in the book", true)}`;
}
/* what SAVE has to say, under it: CraftBeerPi's refusal for six seconds, or that the brew steps were changed elsewhere */
function saveNoteHTML() {
  const t = st.notes.save || (st.elsewhere && dirty() ? "The brew steps were changed on another screen. Your changes are still here." : "");
  return `<p class="note" id="save-note" role="status">${esc(t)}</p>`;
}

/* ---------- the right-hand side ---------- */
function workHTML() {
  if (comparing()) return compareHTML();
  if (st.page === "steps") return platesHTML();
  if (st.pane === "edit") return st.ed ? platesHTML() : `<div class="plates"><section class="plate pick"><div class="phd"><h2>Reading the recipe</h2><p class="sum">CraftBeerPi is sending its steps.</p></div></section></div>`;
  if (st.pane === "import") return importHTML();
  if (st.pane === "copy" || st.pane === "new") return nameHTML();
  return bookHTML();
}
/* the book: a row per recipe, newest first, the numbers that tell recipes apart in fixed columns, LOAD at the end, or
   what the recipe on Brew Day is doing. FIND looks in names, where they came from, step names and additions */
function words() { return st.q.toLowerCase().split(/\s+/).filter(Boolean); }
function hay(r) { const S = stepsOf(r); return [r.name, r.desc, r.imported_from, ...S.map(s => `${s.name} ${kindName(s.type)}`), ...S.flatMap(s => s.type === "BoilStep" ? additionsOf(s.props).map(a => `${a[1]} ${a[2]}`) : [])].join(" \u0001 ").toLowerCase(); }
const hit = r => words().every(w => hay(r).includes(w));
function marked(text) {
  let h = esc(text);
  for (const w of words()) h = h.replace(new RegExp(`(${esc(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi"), "<mark>$1</mark>");
  return h;
}
function hitLine(r) {
  const ws = words();
  if (!ws.length || ws.every(w => `${r.name} ${fromLine(r)}`.toLowerCase().includes(w))) return "";
  for (const s of stepsOf(r)) {
    if (s.type === "BoilStep") for (const a of additionsOf(s.props)) { const t = `${a[2]} ${a[1]}`.trim(); if (ws.some(w => t.toLowerCase().includes(w))) return `<span class="hit">Boil: ${marked(t)} at ${typeof a[0] === "number" ? fmt(a[0]) + " min" : esc(a[0])}</span>`; }
    if (ws.some(w => (s.name || "").toLowerCase().includes(w))) return `<span class="hit">Step: ${marked(s.name)}</span>`;
  }
  return "";
}
function bookRowHTML(r) {
  const b = brew(), on = isLoaded(r.file) && b.state !== "finished", S = stepsOf(r), got = Array.isArray(r.steps), m = mashTemps(S), bm = boilMin(S);
  const staleOnDay = on && bookNewerThanDay(r.file) && b.state !== "running" && !b.begun;
  const pick = picking(), me = pick && st.cmp.a === r.file, line = r.bad ? "Couldn't be read" : got ? bookLine(S) : "";
  /* choosing the recipe to compare with: each row offers COMPARE in LOAD's place, as MOVE offers PUT IT HERE, and the
     recipe being compared says so; one CraftBeerPi couldn't read offers nothing */
  const act = pick ? (me ? `<p class="cmpme">COMPARING<small>this one</small></p>` : r.bad ? ""
      : `<button type="button" class="pk" data-cmppick="${esc(r.file)}" aria-label="Compare ${esc((book(st.cmp.a) || {}).name)} with ${esc(r.name)}">COMPARE<small>with this one</small></button>`)
    : staleOnDay ? loadBtnAgain(r.file, "row") : on ? lampChip(b) : r.bad ? "" : loadBtn(r.file, "row");
  const tap = !pick ? `data-open="${esc(r.file)}" aria-label="${esc(r.name)}${line ? `: ${esc(line)}` : ""}${noFig(r) ? ". No mash figures" : ""}. Open it"`
    : me ? `data-cmpme aria-label="${esc(r.name)}: the recipe being compared"`
    : `data-cmppick="${esc(r.file)}" aria-label="${esc(r.name)}${line ? `: ${esc(line)}` : ""}. Compare with it"${r.bad ? ` aria-disabled="true" data-why="CraftBeerPi couldn't read this recipe."` : ""}`;
  const ask = st.ask && st.ask.kind === "load" && st.ask.from === "row" && st.ask.file === r.file ? loadAskHTML(r.file) : "";
  const note = st.notes.row && st.notes.row.file === r.file ? `<p class="note" role="status">${esc(st.notes.row.text)}</p>` : "";
  return `<li class="bk" data-f="${esc(r.file)}"${st.open === r.file ? ' aria-current="true"' : ""}>
    <button type="button" class="bko" ${tap}>
      <span class="bn">${marked(r.name)}</span><span class="bs">${r.bad ? "Couldn't be read" : marked(fromLine(r))}</span>${noFig(r) ? `<span class="nofig">${nofigSays(r)}</span>` : ""}${hitLine(r)}<span class="sum">${esc(line)}</span>
      <span class="c n">${got ? S.length : ""}</span><span class="c m">${got ? (m.length ? `${m.map(fmt).join(", ")} ${U()}` : "–") : ""}</span><span class="c b">${got ? (bm ? `${fmt(bm)} min` : "–") : ""}</span><span class="c d">${esc(dateWords(r.modified))}</span>
    </button><div class="act">${act}</div>${ask}${note}</li>`;
}
function bookHTML() {
  if (!st.bookRead) return `<div class="nohit"><b>${st.bookFail ? "The Recipe Book couldn't be read" : "Reading the Recipe Book"}</b><p>${st.bookFail ? `CraftBeerPi: ${esc(st.bookFail)}.` : "CraftBeerPi is sending it."}</p></div>`;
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
   saying how much. There is no LOAD or EDIT in it: it is for looking. Its address is #/recipes/<A>/compare/<B>, so the
   browser's Back closes it and a reload keeps it; choosing has no address of its own */
const NB = NBSP;
const cmpKey = s => norm(s).toLowerCase().replace(/\s+/g, " ");
const picking = () => st.page === "book" && !!st.cmp && !st.cmp.b;
const comparing = () => st.page === "book" && st.pane === "compare" && !!st.cmp && !!st.cmp.b;
/* both recipes' steps are here to compare */
const cmpReady = (A, B) => !!A && !!B && !A.bad && !B.bad && Array.isArray(A.steps) && Array.isArray(B.steps);
const mnOf = r => { const mn = r && r.basic && r.basic.mash_numbers; return mn && typeof mn === "object" && !Array.isArray(mn) ? mn : null; };
/* how alike two steps are, for lining them up: only steps of one kind face each other; the same name, a temperature
   within a degree (else five) and the same minutes make them likelier counterparts, so a rest renamed between versions
   still faces its counterpart at the same temperature */
function cmpScore(a, b) {
  if (a.type !== b.type) return 0;
  const p = a.props || {}, q = b.props || {}, tp = s => num(s.type === "BrewStart" ? (s.props || {}).Ready_Temp : (s.props || {}).Temp);
  const ta = tp(a), tb = tp(b);
  let sc = 2;
  if (cmpKey(a.name) === cmpKey(b.name)) sc += 1;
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
/* what a step's box says, part by part, so each part can be marked on its own: its figures, as the column says them;
   the dough-in MashIn with its pre-heat (pre) where it has one over its rest; the strike water step with what the HLT
   heats to (hot) where that is under its strike, how far under said to a screen reader (sr) */
function cmpParts(s, pre, hot) {
  const p = s.props || {}, out = [];
  if (s.type === "BrewStart") {
    const rt = num(p.Ready_Temp), vol = num(p.Volume), tm = hm(p.StartTime);
    if (hot) out.push({k: "temp", t: `${hot.t.toFixed(1)}${NB}${U()}`, sr: underWords(hot)});
    else if (rt != null) out.push({k: "temp", t: `${fmt(rt)}${NB}${U()}`});
    out.push({k: "time", t: heatsAtStart(s) || !tm ? START_WORDS : `${readyBy(p) ? "ready by" : "start at"} ${tod(tm)}`});
    if (vol != null && vol > 0) out.push({k: "vol", t: hltWater(fmt(vol), p.Volume_Unit === "L" ? "L" : "gal")});
    return out;
  }
  const temp = num(p.Temp), t = num(p.Timer);
  if (s.type === "MashInStep" && pre != null) out.push({k: "temp", t: `${pre.toFixed(1)}${NB}${U()}, then malt`});
  else if (hot) out.push({k: "temp", t: `${hot.t.toFixed(1)}${NB}${U()}`, sr: underWords(hot)});
  else if (temp != null) out.push({k: "temp", t: `${s.type === "SpargeStep" ? "water " : ""}${fmt(temp)}${NB}${U()}`});
  if (t) out.push({k: "min", t: `${fmt(t)}${NB}min`});
  return out;
}
/* the settings a step's box doesn't show that differ between the two, each with both recipes' values: so nothing that
   differs is left out. A MashIn's own grain weight and mash water are the recipe's, compared under The water; what a
   step keeps for itself while it runs (_elapsed_seconds and the rest) isn't a setting */
const CMP_SHOWN = {BrewStart: ["Ready_Temp", "StartTime", "Timing", "Volume", "Volume_Unit"], MashInStep: ["Grain_Kg", "Mash_Water"],
  NotificationStep: ["Notification"], BoilStep: ["First_Wort", "First_Wort_text"]};
function cmpOthers(a, b) {
  const p = a.props || {}, q = b.props || {}, skip = new Set(["Temp", "Timer", ...((CAT.KINDS[a.type] || {}).drop || []), ...(CMP_SHOWN[a.type] || [])]);
  return [...new Set([...ownKeys(p), ...ownKeys(q)])].filter(k => !skip.has(k) && !/^Hop_\d/.test(k) && !same(p[k], q[k]))
    .map(k => ({n: meta(a.type, k).n, a: shownValue(a, k, p[k]), b: shownValue(b, k, q[k])}));
}
const cmpStrike = (L, mn) => strikeIn(L, mn, null);
/* the dough-in MashIn's pre-heat where it is over the rest: {mi, t}, or null; and what the HLT heats to, where under the
   strike */
const cmpPreheat = r => preheatIn(cmpStrike(r.steps || [], mnOf(r)));
const cmpHot = r => hltIn(cmpStrike(r.steps || [], mnOf(r)));
/* a recipe's water figures, in the brewery's units: the recipe's from its file's import (mash_numbers), its MashIn's
   own grain weight where it has none, the strike in use (the strike water step's, else the file's) and BrewStart's HLT
   water.
   Each {parts, w: where it comes from}, null where the recipe has none */
const CMP_FIGS = [["grain", "Grain weight"], ["water", "Mash water"], ["strike", "Strike"], ["boil", "Before the boil"], ["hlt", "HLT water"]];
function cmpFigsOf(r) {
  const mn = mnOf(r), L = r.steps || [], vu = volUnit(), mu = massUnit();
  const mi = L.find(s => s.type === "MashInStep"), bs = L.find(s => s.type === "BrewStart");
  const kg = mn && num(mn.grain_kg) > 0 ? num(mn.grain_kg) : null, own = mi && num(mi.props.Grain_Kg) > 0 ? num(mi.props.Grain_Kg) : null;
  const g = roundTo(toShown("grain", kg ?? own, mu, vu), 1), w = roundTo(toShown("water", mn && num(mn.infuse_l) > 0 ? num(mn.infuse_l) : null, mu, vu), 2);
  const fg = mn && num(mn.for_grain_l) > 0 ? toShown("water", num(mn.for_grain_l), mu, vu) : w, q = g != null && fg != null ? waterRatio(fg, vu, g, mu, D.unit) : null;
  const K = cmpStrike(L, mn), S = K.S != null ? K.S : K.bs;
  const boil = mn && num(mn.boil_l) > 0 ? toShown("water", num(mn.boil_l), mu, vu) : null, hlt = bs && num(bs.props.Volume) > 0 ? num(bs.props.Volume) : null;
  return {mn, rows: {
    grain: g == null ? null : {parts: [{k: "v", t: `${g}${NB}${mu}`}], w: kg == null ? `${nameIn(mi)}'s own` : ""},
    water: w == null ? null : {parts: [{k: "v", t: volText(w, vu)}, ...(q != null ? [{k: "q", t: ratioText(q, D.unit)}] : [])], w: ""},
    strike: S == null ? null : {parts: [{k: "v", t: `${fmt(S)}${NB}${U()}`}], w: ""},
    boil: boil == null ? null : {parts: [{k: "v", t: `${boil.toFixed(1)}${NB}${vu}`}], w: ""},
    hlt: hlt == null ? null : {parts: [{k: "v", t: `${fmt(hlt)}${NB}${bs.props.Volume_Unit === "L" ? "L" : "gal"}`}], w: ""}}};
}
/* a recipe's boil additions, from its boil steps, as the column lists them */
function cmpAddsOf(r) {
  const out = [];
  (r.steps || []).forEach(s => { if (s.type === "BoilStep") additionsOf(s.props || {}).forEach(a => out.push({min: a[0], name: a[1], amt: a[2]})); });
  return out;
}
const addAt = x => typeof x.min === "number" ? x.min : 1e9;
/* the two recipes' additions lined up by what is added: the same hop or addition faces itself, the earliest of each
   with the earliest; the earliest in the boil first */
function alignAdds(xa, xb) {
  const by = new Map(), put = (x, side) => { const k = cmpKey(x.name); if (!by.has(k)) by.set(k, {a: [], b: []}); by.get(k)[side].push(x); };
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
  groups.push({id: "water", h: "The water", rows: water, noun: ["figure", "figures"], note: lacksNote([noFig(A) && A, noFig(B) && B].filter(Boolean))});
  const pa = cmpPreheat(A), pb = cmpPreheat(B), ha = cmpHot(A), hb = cmpHot(B);
  groups.push({id: "steps", h: "The steps", noun: ["step", "steps"], rows: alignSteps(A.steps, B.steps).map(([a, b]) => {
    const xa = a ? cmpParts(a, pa && pa.mi === a ? pa.t : null, ha && ha.si === a ? ha : null) : [];
    const xb = b ? cmpParts(b, pb && pb.mi === b ? pb.t : null, hb && hb.si === b ? hb : null) : [];
    const [da, db] = a && b ? partDiffs(xa, xb) : [new Set(), new Set()];
    const name = !!(a && b) && cmpKey(a.name) !== cmpKey(b.name);
    const msg = !!(a && b) && a.type === "NotificationStep" && norm((a.props || {}).Notification) !== norm((b.props || {}).Notification);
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
  const msg = s.type === "NotificationStep" && norm((s.props || {}).Notification) ? unitText(s.props.Notification, U()) : "";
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
  if (!st.bookRead) return `${back}<div class="nohit"><b>${st.bookFail ? "The Recipe Book couldn't be read" : "Reading the Recipe Book"}</b><p>${st.bookFail ? `CraftBeerPi: ${esc(st.bookFail)}.` : "CraftBeerPi is sending it."}</p></div>`;
  if (!A || !B) return `${back}<div class="nohit"><b>One of the two isn't in the Recipe Book any more</b><p>It may have been deleted on another screen.</p></div>`;
  const bad = [A, B].find(r => r.bad);
  if (bad) return `${back}<div class="nohit"><b>Couldn't be read</b><p>CraftBeerPi couldn't read ${esc(bad.name)}.</p></div>`;
  if (!cmpReady(A, B)) return `${back}<div class="nohit"><b>Reading the two recipes</b><p>CraftBeerPi is sending their steps.</p></div>`;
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
/* COMPARE on the other recipe: the two side by side, the open one on the left; its address a history entry, so the
   browser's Back closes it */
function cmpOpen(file) {
  st.cmp.b = file; st.pane = "compare"; st.view = "plate"; st.ask = null;
  render();
  const [path, state] = where(), k = keyOf(path, state);
  if (env.navigate && k !== st.nav) { st.nav = k; st.pushed++; st.cmpPushed = true; env.navigate(path, {state}); }
  $("#pane").scrollTop = 0;
  window.scrollTo(0, 0);
}
/* CLOSE, or ‹ Recipe: the comparison ends and the recipe compared stays open; back through its history entry where the
   page added one */
function cmpLeave(view) {
  const pushed = st.cmpPushed;
  st.cmp = null; st.pane = "list"; st.view = view; st.cmpPushed = false;
  render();
  if (pushed) { st.pushed = Math.max(0, st.pushed - 1); st.backing = true; window.history.back(); }
  else goView(true);
  window.scrollTo(0, 0);
}

/* ---------- plates: the recipe's name and notes, each step, + STEP, delete; on Brew Steps, an overview first ---------- */
function platesHTML() {
  const ed = E();
  if (st.page === "steps" && !st.loaded && !(ed && ed.doc.steps.length)) return `${saveNoteHTML()}<div class="plates" id="plates"><section class="plate pick" id="p-o" data-k="o"><div class="phd"><h2>Nothing is loaded</h2><p class="sum">Brew Day is brewing by hand.</p></div><p class="lead">Choose a recipe in the <b>Recipe Book</b> and LOAD it, and its steps appear here. Or build steps here with + STEP: they run on Brew Day like a recipe's.</p></section>${ed && ed.kinds ? kindsHTML() : ""}</div>`;
  const steps = ed.doc.steps, back = `<a href="#recipe" class="back" data-back="recipe">‹ Steps</a>`;
  let h = "";
  if (st.page === "steps") h += overviewHTML();
  else h += recipePlateHTML();
  h += steps.map((s, i) => stepPlateHTML(ed, s, i)).join("");
  if (ed.kinds) h += kindsHTML();
  if (st.page === "book") h += deletePlateHTML();
  const vessel = st.ask && st.ask.kind === "vessel" && (!narrow() || st.view === "plate") ? vesselHTML() : "";
  const hn = st.ask && st.ask.kind === "heatnow" && (!narrow() || st.view === "plate") ? heatNowHTML() : "";
  return `${back}${st.ask && st.ask.kind === "leave" && !narrow() ? leaveHTML() : ""}${vessel}${hn}${saveNoteHTML()}<div class="plates" id="plates">${h}</div>`;
}
const pickCls = k => E() && E().pick === k ? " pick" : "";
const landCls = k => st.land && st.land.k === k && Date.now() < st.land.until ? " land" : "";
function overviewHTML() {
  const L = st.loaded, b = brew();
  if (!L) return `<section class="plate${pickCls("o")}" id="p-o" data-k="o" aria-labelledby="h-o"><div class="phd"><h2 id="h-o">This brew's steps</h2><p class="sum">Built here, for Brew Day. Nothing is on Brew Day until you SAVE.</p></div>
    <p class="lead">SAVE puts these steps on Brew Day, where START is held for a second. To keep them for next time, <b>SAVE TO BOOK</b> once they are saved.</p></section>`;
  return `<section class="plate${pickCls("o")}" id="p-o" data-k="o" aria-labelledby="h-o"><div class="phd"><h2 id="h-o">This brew's steps</h2><p class="sum">Brew Day's copy of <b>${esc(L.name || "steps with no name")}</b>${L.at != null || loadedInBook() ? `, loaded${atWords(L.at)}${loadedInBook() ? " from the Recipe Book" : ""}` : ""}.</p></div>
    <p class="lead">Change a step here and SAVE: the change is for this brew. To keep it for next time, <b>SAVE TO BOOK</b>. The steps run on <b>Brew Day</b>, where START is held for a second.</p>
    ${b.state === "running" ? `<p class="lead">Step ${b.cur + 1}, ${esc(L.steps[b.cur].name)}, is running: ${liveBs(L.steps[b.cur]) ? "BrewStart takes its own settings while it runs, at SAVE, and the steps still to come can change too." : "CraftBeerPi doesn't change a step while it runs. The steps still to come can change."}</p>` : ""}</section>`;
}
function recipePlateHTML() {
  const ed = st.ed, d = ed.doc;
  const row = (k, n, h) => {
    const ch = norm(d[k]) !== norm(ed.orig[k]);
    return `<div class="row${ch ? " chg" : ""}" id="r-r-${k}" data-s="r" data-p="${k}"><div class="lb"><label class="nm" for="i-r-${k}" id="n-r-${k}">${n}</label>${h ? `<p class="wh">${h}</p>` : ""}<p class="ky">${k}</p></div>
      <div class="ct"><textarea class="fld" id="i-r-${k}" rows="1" data-s="r" data-p="${k}">${esc(d[k])}</textarea>${stHTML(ch, ed.orig[k], "r", k, null, n)}</div></div>`;
  };
  return `<section class="plate${pickCls("r")}${landCls("r")}" id="p-r" data-k="r" aria-labelledby="h-r"><div class="phd"><h2 id="h-r">Name and notes</h2><p class="sum">${d.steps.length} ${d.steps.length === 1 ? "step" : "steps"} · ${esc(bookLine(d.steps.filter(s => !s._removed)).split(" · ").slice(1).join(" · ") || "no mash or boil yet")}</p></div>
    <div class="part">${row("name", "Name", scribeOn() ? "As the Recipe Book, Brew Day and BrewScribe show it." : "As the Recipe Book and Brew Day show it.")}${row("author", "Author", "Put on recipes you write or import: Settings, Recipe author.")}${row("desc", "Description", "A line or two of your own. Shown under the name in the book.")}</div></section>`;
}
// a changed row's status line: what it was, and UNDO, named for the setting (named) and what it goes back to
function stHTML(changed, was, k, label, wasShown, named) {
  if (!changed) return `<p class="st" id="st-${esc(k)}-${label}"></p>`;
  const w = esc(wasShown != null ? wasShown : norm(was) === "" ? "blank" : was);
  return `<p class="st" id="st-${esc(k)}-${label}"><span class="was">was ${w}</span><button type="button" class="lnk" data-undo="${esc(k)}" data-p="${label}" aria-label="Undo ${esc(named || label)}, back to ${w}">UNDO</button></p>`;
}
/* a kind's settings in its parts: the catalogue's, then any CraftBeerPi declares that the catalogue doesn't place, but
   not one the catalogue drops (BrewStart's AutoNext, which an older BrewStart still declares and nothing reads); a kind
   the catalogue doesn't know shows CraftBeerPi's settings for it, under its own words */
function partsOf(s) {
  const kc = CAT.KINDS[s.type];
  if (!kc) { const rows = labelsOf(s.type); return [{rows: rows.length ? rows : ownKeys(s.props)}]; }
  const placed = new Set([...kc.parts.flatMap(p => p.rows || []), ...(kc.drop || [])]);
  ["First_Wort", "First_Wort_text"].forEach(l => placed.add(l));
  for (let i = 1; i <= 6; i++) { placed.add(`Hop_${i}`); placed.add(`Hop_${i}_text`); }
  const rest = ((D.types[s.type] || {}).properties || []).map(p => p && p.label).filter(l => l && !placed.has(l));
  return rest.length ? [...kc.parts, {h: "Other settings", rows: rest}] : kc.parts;
}
function stepPlateHTML(ed, s, i) {
  const kc = CAT.KINDS[s.type], ch = stepChange(ed, s), run = st.page === "steps" && isRunning(s), done = st.page === "steps" && s.status === "D";
  // a running BrewStart takes its settings itself (liveBs): only its name and kind stay locked
  const lv = run && liveBs(s), lock = run && !lv, fixed = l => lock || (lv && (l === "name" || l === "type"));
  const L = live(ed), li = L.indexOf(s), free = firstFree(ed), begun = st.page === "steps" && s.status && s.status !== "I";
  // CraftBeerPi keeps every step up to the last one that has begun in its place, a step still to come among them too
  const held = st.page === "steps" && li >= 0 && li < free && origOf(ed, s) && !s._moved;
  const moveWhy = lastOnly() ? "Needs CraftBeerPi 4.7.7.post58 or later." : st.page === "steps" && orders() == null ? WAIT
    : begun ? "It has begun, so it stays where it ran." : held ? `${nameIn(L[free - 1])} has begun, so the steps above it stay where they are.`
    : L.length - free < 2 ? (free ? "It is the only step still to come." : "It is the only step.") : "";
  const k = esc(s._k), sn = `step ${i + 1}, ${esc(nameIn(s))}`;
  // each named for its step, as a screen reader lists the buttons of every plate together
  const tools = ch.tag === "removed" ? `<button type="button" class="lnk" data-unremove="${k}" aria-label="Undo removing ${sn}">UNDO</button>`
    : run ? "" : ed.mv === s._k ? `<button type="button" class="lnk" data-mvcancel aria-label="Cancel move of ${sn}">Cancel move</button>`
    : `<button type="button" class="lnk" data-move="${k}" aria-label="Move ${sn}"${moveWhy ? ` aria-disabled="true" data-why="${esc(moveWhy)}"` : ""}>Move</button><button type="button" class="lnk" data-remove="${k}" aria-label="${ch.tag === "new" ? `Drop it: new ${sn}` : `Remove ${sn}`}">${ch.tag === "new" ? "Drop it" : "Remove step"}</button>`;
  const head = `<div class="phd"><h2 id="h-${k}"><span class="n">${i + 1}</span>${esc(s.name || kindName(s.type))}</h2><div class="stools">${tools}</div>
    <p class="sum"><b>${esc(kindName(s.type))}</b>${kc ? ` · ${esc(kc.h)}` : " · A kind of step from a plugin."}${ch.moved && origOf(ed, s) ? ` Moved: it was step ${ed.orig.steps.indexOf(origOf(ed, s)) + 1}.` : ""}</p></div>`;
  if (ch.tag === "removed") return `<section class="plate removed${pickCls(s._k)}" id="p-${k}" data-k="${k}" aria-labelledby="h-${k}">${head}<p class="lead">Removed. It goes when you SAVE; UNDO keeps it.</p></section>`;
  const lockNote = lv ? bsRunNote(ed, s)
    : run ? `<p class="pnote"><b>Running now.</b> CraftBeerPi doesn't change a step while it runs. To change it, STOP the brew on Brew Day first; or change the steps still to come.</p>`
    : done ? `<p class="pnote"><b>Done.</b> A change here counts only if the recipe is reset to step 1.</p>` : "";
  const moving = ed.mv === s._k ? `<p class="pnote mv">Moving it: tap <b>PUT IT HERE</b> in the steps where it goes, or FIRST or LAST above them.</p>` : "";
  const bl = blockedOf(ed), blocked = bl && bl.s === s ? `<p class="pnote">${esc(blockedWords(bl))}</p>` : "";
  const placed = ch.tag === "new" && s._where ? `<p class="pnote"><b>Went in as step ${li + 1}, ${esc(s._where)}.</b> MOVE puts it elsewhere.</p>` : "";
  const host = figHost(ed), K = s.type === "MashInStep" ? strikeOf(ed) : null;
  const body = [{rows: ["name", "type"]}, ...partsOf(s)].map(p => {
    // the recipe's grain weight and mash water: under BrewStart's water, beside its HLT water; on a MashIn in place of
    // its own Grain_Kg and Mash_Water, on the figures' plate or saying where they are
    const figPart = figsTaken() && ((s.type === "BrewStart" && p.fill) || (s.type === "MashInStep" && (p.rows || []).includes("Grain_Kg")));
    const labels = (p.rows || []).filter(l => shows(s, l) && !(figPart && s.type === "MashInStep" && (l === "Grain_Kg" || l === "Mash_Water")));
    const rowList = labels.map(l => rowHTML(ed, s, l, fixed(l)));
    if (figPart) {
      const figs = host === s ? figsHTML(ed) : s.type === "MashInStep" ? figsElsewhereHTML(ed, host) : "";
      const at = Math.max(labels.lastIndexOf("Volume"), labels.lastIndexOf("Volume_Unit"));
      rowList.splice(at >= 0 ? at + 1 : rowList.length, 0, figs);
    }
    const rows = p.adds ? addsHTML(ed, s, lock) : rowList.join("");
    const when = p.when ? `<p class="whenl" id="when-${k}">${whenHTML(ed, s)}</p>` : "";
    const fill = p.fill && s._fill && ch.tag === "new" ? `<p class="pnote fill">${esc(s._fill)}</p>` : "";
    const grain = figPart && s.type === "MashInStep", note = grain ? grainNote(ed, s, K) : p.note;
    // BrewStart's When says what CraftBeerPi's clock reads, on Brew Steps (cbClockHTML), and when it heats (whenHTML);
    // with no time still to come it gives no notice, so the last part is the HLT's alone (hBare)
    const ph = s.type === "BrewStart" && p.hBare && !usesTime(s, "NotifyBefore") ? p.hBare : p.h;
    return `<div class="part">${ph ? `<h3>${esc(ph)}</h3>` : ""}${p.when && st.page === "steps" ? cbClockHTML() : ""}${fill}${rows}${when}${note ? `<p class="foot"${grain ? ` id="gn-${k}"` : ""}>${esc(note)}</p>` : ""}</div>`;
  }).join("");
  return `<section class="plate${lock ? " locked" : ""}${pickCls(s._k)}${landCls(s._k)}" id="p-${k}" data-k="${k}" aria-labelledby="h-${k}">${head}${dayBackHTML(s)}${lockNote}${blocked}${moving}${placed}${body}</section>`;
}
/* a running BrewStart's plate says what it is doing and that SAVE gives it the changes at once; its name and kind stay
   as they are while it runs */
function bsRunNote(ed, s) {
  const o = origOf(ed, s), kn = nameOf(D.kettles, ((o || s).props || {}).Heat_Kettle) || "HLT", doing = bsDoing(s);
  const now = doing === "heating" ? `<b>Heating the ${esc(kn)}'s water now.</b> SAVE gives BrewStart the changes at once: a new water temperature is the ${esc(kn)}'s target from then, and a new vessel asks first.`
    : doing === "holding" ? `<b>Holding the ${esc(kn)}'s water now.</b> SAVE gives BrewStart the changes at once: a new water temperature is the ${esc(kn)}'s target from then, and a new vessel asks first.`
    : "<b>Waiting for its time.</b> SAVE gives BrewStart the changes at once, and it plans again from them.";
  return `<p class="pnote">${now} Its name and kind stay as they are while it runs.</p>`;
}
/* BrewStart's plate opened from Brew Day's BrewStart box (ALL SETTINGS, st.fromDay): the way straight back, as BREW
   DAY's tab goes, so changes not saved are asked about first (leaveFor). After SAVE focus comes here */
function dayBackHTML(s) {
  const f = st.page === "steps" && s.type === "BrewStart" ? st.fromDay : null;
  if (!f || !(f === true || f === s._k || f === s.id)) return "";
  return `<div class="pnote day" id="dayback"><b>Opened from Brew Day.</b> Every BrewStart setting is here: change it, SAVE, then go back.<div class="acts">${cmd("", "BACK TO BREW DAY", "", {data: ' data-tabgo="Brew Day"'})}</div></div>`;
}
function rowHTML(ed, s, label, locked) {
  const o = origOf(ed, s), isName = label === "name", isType = label === "type", k = esc(s._k);
  // the dough-in MashIn's temperature is the rest, its pre-heat said under it; under the strike water step's strike,
  // what the HLT and MashIn heat to; under BrewStart's HLT water, where the water goes
  const K = s.type === "BrewStart" || s.type === "MashInStep" ? strikeOf(ed) : null;
  const rest = !!K && s.type === "MashInStep" && label === "Temp" && !!meta(s.type, label).rest && K.mi === s;
  const strike = !!K && K.si === s && K.prop === label, split = s.type === "BrewStart" && label === "Volume";
  const m = isName ? {n: "Name", h: scribeOn() ? "As Brew Day, the event line and BrewScribe show it." : "As Brew Day and the event line show it."} : isType ? {n: "Kind of step", h: "What it does. Changing it keeps the settings the new kind also has."} : rest ? meta(s.type, label).rest : meta(s.type, label);
  const v = isName ? s.name : isType ? s.type : (s.props || {})[label];
  const ov = !o ? undefined : isName ? o.name : isType ? o.type : (o.props || {})[label];
  const changed = !!o && !same(v, ov);
  const key = isName ? "name" : isType ? `type · ${s.type}` : label;
  const was = !changed ? null : isType ? kindName(ov) : isName ? ov : shownValue(s, label, ov);
  // a time box says how to type a time, as it is typed now rather than picked. hBook: help only the Recipe Book needs,
  // where a setting may stay blank that Brew Steps needs; the strike's own words where the HLT heats under it (helpOf)
  const timed = !isName && !isType && typeOf(s.type, label) === "time", mh = isName || isType ? m.h : helpOf(s, label, m, strike ? K : null);
  const help = timed ? [mh, twelve() ? "Type it as 7, 7:30 or 730, and tap AM or PM." : "Type it as 7, 7:30 or 19:30."].filter(Boolean).join(" ") : mh;
  // the box is described by its help and the figures under it
  const desc = strike ? `wh-${k}-${label} sl-${k}` : rest ? `wh-${k}-${label} pre-${k}` : split ? `wh-${k}-${label} ws-${k}` : "";
  // a setting only a time still to come uses is there, hidden, while there's none: typing a time shows it in place
  const hid = s.type === "BrewStart" && TIMED.includes(label) && !usesTime(s, label);
  return `<div class="row${changed ? " chg" : ""}" id="r-${k}-${label}" data-s="${k}" data-p="${label}"${hid ? " hidden" : ""}><div class="lb"><label class="nm" for="i-${k}-${label}" id="n-${k}-${label}">${esc(m.n)}</label>${help ? `<p class="wh" id="wh-${k}-${label}">${esc(help)}</p>` : ""}<p class="ky">${esc(key)}</p></div>
    <div class="ct">${ctlHTML(s, label, v, locked, desc)}${rest ? preLineHTML(ed, s) : ""}${strike ? strikeLineHTML(ed, s, label) : ""}${split ? hltSplitHTML(ed, s) : ""}${stHTML(changed, ov, s._k, label, was, m.n)}<p class="why" id="need-${k}-${label}" role="status">${esc(needOf(s, label) || bsSaveSays(ed, s, label) || warnOf(s, label))}</p></div></div>`;
}
/* the kinds the page offers: the catalogue's that CraftBeerPi has, in its order, then any a plugin adds */
function kindsOffered() {
  const known = Object.keys(CAT.KINDS).filter(hasKind);
  return [...known, ...Object.keys(D.types).filter(t => !CAT.KINDS[t]).sort()];
}
function ctlHTML(s, label, v, locked, desc = "") {
  const k = esc(s._k), id = `i-${k}-${label}`, dis = locked ? " disabled" : "", data = ` data-s="${k}" data-p="${label}"`;
  if (label === "name") return `<textarea class="fld" id="${id}" rows="1"${data}${dis}>${esc(v)}</textarea>`;
  if (label === "type") {
    const known = kindsOffered(), wait = t => t === "BrewStart" && t !== v && bsWhy() ? " disabled" : "";
    return `<select class="fld" id="${id}"${data}${dis}>${(known.includes(v) ? known : [v, ...known]).map(t => `<option value="${esc(t)}"${t === v ? " selected" : ""}${wait(t)}>${esc(kindName(t))}</option>`).join("")}</select>`;
  }
  const t = typeOf(s.type, label), m = meta(s.type, label);
  if (Array.isArray(t)) {
    // a blank setting shows the choice the step takes for it (blankOf): a BrewStart saved with no Timing is Ready by, and
    // one with no day the noon rule's. A value saved that isn't among the choices any more (an older form's) shows as it
    // is, chosen. The group carries the value saved in data-v, blank for none
    const opts0 = m.opts ? Object.keys(m.opts) : t, cur = norm(v) === "" ? blankOf(s, label, m) || "" : norm(v);
    const opts = cur !== "" && !opts0.includes(cur) ? [...opts0, cur] : opts0;
    return `<div class="seg" role="radiogroup" aria-labelledby="n-${k}-${label}" id="${id}" data-v="${esc(norm(v))}">${opts.map(x => `<button type="button" role="radio" aria-checked="${String(cur === x)}" data-set="${esc(x)}"${data}${locked ? ' aria-disabled="true" data-why="Running now: CraftBeerPi doesn\'t change a step while it runs."' : ""}>${esc((m.opts || {})[x] || x)}</button>`).join("")}</div>`;
  }
  if (t === "kettle" || t === "sensor" || t === "actor") {
    const list = t === "kettle" ? D.kettles : t === "sensor" ? D.sensors : D.actors;
    const found = norm(v) === "" || list.some(x => x.id === v);
    return `<select class="fld" id="${id}"${data}${dis}><option value=""${norm(v) === "" ? " selected" : ""}>${esc(m.blank || "None chosen")}</option>${found ? "" : `<option value="${esc(v)}" selected>Not found (${esc(v)})</option>`}${list.map(x => `<option value="${esc(x.id)}"${x.id === v ? " selected" : ""}>${esc(x.name)}</option>`).join("")}</select>`;
  }
  if (t === "number") { const u = unitOf(m, s); return `<span class="numf"><input id="${id}" inputmode="decimal" autocomplete="off" value="${esc(norm(v))}"${data}${dis}${desc ? ` aria-describedby="${desc}"` : ""}${m.blank ? ` placeholder="${esc(m.blank)}"` : ""}>${u ? `<span>${esc(u)}</span>` : ""}</span>`; }
  if (t === "time") return timeCtl(s, label, v, locked);
  // a date an older form saved in its own words, which the browser's picker can't show, stays in view as text
  if (t === "date") return `<input class="fld" type="${norm(v) === "" || /^\d{4}-\d{2}-\d{2}$/.test(norm(v)) ? "date" : "text"}" id="${id}" value="${esc(norm(v))}"${data}${dis}>`;
  return `<textarea class="fld" id="${id}" rows="1"${data}${dis}>${esc(norm(v))}</textarea>`;
}
/* a time of day, typed in a box and read by util/timefmt.js's parseTypedTime: not the browser's time box, whose 12- or
   24-hour look follows the browser's language rather than CLOCK_FORMAT. With 12-hour times, AM and PM are two buttons
   beside it, as a phone's number keys have no letters. A box with no time yet shows AM: BrewStart's water is nearly
   always for the morning. It has no example time in it, which would read as a time set; its help line says how to type
   one, and the box is described by that line and by what's needed under it. What can't be read stays in the box as
   typed (_tt), and the step has no time until it can be read. CLEAR TIME, beside a time or what's typed, empties the
   box: with no time the step heats as soon as it starts */
function timeCtl(s, label, v, locked) {
  const k = esc(s._k), id = `i-${k}-${label}`, t = hm(v), half = t ? halfOfDay(t) : s._half || "am", tw = twelve();
  const shown = (t && formatTimeOfDay(t, {format: clockFmt(), ampm: false})) || norm(s._tt ?? v);
  const box = `<input class="fld tmbox" id="${id}" inputmode="numeric" autocomplete="off" maxlength="8" value="${esc(shown)}" data-s="${k}" data-p="${label}" aria-describedby="wh-${k}-${label} need-${k}-${label}"${locked ? " disabled" : ""}>`;
  const why = locked ? ' aria-disabled="true" data-why="Running now: CraftBeerPi doesn\'t change a step while it runs."' : "";
  const clr = s.type === "BrewStart" && label === "StartTime" ? `<button type="button" class="lnk" id="ct-${k}" data-cleartime="${k}"${t || norm(s._tt) ? "" : " hidden"}${why}>Clear time</button>` : "";
  // the same box in a .tmf either way, so a change of CLOCK_FORMAT while it has the focus keeps it, and what's typed
  if (!tw) return `<div class="tmf" role="group" aria-labelledby="n-${k}-${label}">${box}${clr}</div>`;
  const b = h => `<button type="button" role="radio" aria-checked="${String(half === h)}" data-half="${h}" data-s="${k}" data-p="${label}"${why}>${h.toUpperCase()}</button>`;
  return `<div class="tmf" role="group" aria-labelledby="n-${k}-${label}">${box}<div class="seg ampm" role="radiogroup" aria-label="AM or PM" id="${id}-half">${b("am")}${b("pm")}</div>${clr}</div>`;
}
/* the boil's additions: one line each, minutes before the end and what to add; six at most, as the boil step has six
   reminders; and first wort */
function addsHTML(ed, s, locked) {
  const p = s.props, o = origOf(ed, s), used = [], k = esc(s._k);
  for (let i = 1; i <= 6; i++) if (num(p[`Hop_${i}`]) != null || norm(p[`Hop_${i}_text`]) !== "") used.push(i);
  const dis = locked ? " disabled" : "";
  const line = i => {
    const ch = !!o && (!same(p[`Hop_${i}`], (o.props || {})[`Hop_${i}`]) || !same(p[`Hop_${i}_text`], (o.props || {})[`Hop_${i}_text`]));
    return `<li id="r-${k}-Hop_${i}" class="${ch ? "chg" : ""}"><span class="numf"><input id="i-${k}-Hop_${i}" inputmode="decimal" autocomplete="off" value="${esc(norm(p[`Hop_${i}`]))}" data-s="${k}" data-p="Hop_${i}" aria-label="Addition ${i}, minutes left in the boil"${dis}><span>min</span></span><textarea class="fld" rows="1" id="i-${k}-Hop_${i}_text" data-s="${k}" data-p="Hop_${i}_text" aria-label="Addition ${i}, what to add"${dis}>${esc(norm(p[`Hop_${i}_text`]))}</textarea><button type="button" class="lnk" data-rmadd="${i}" data-s="${k}" aria-label="Remove addition ${i}"${locked ? ' aria-disabled="true" data-why="Running now: CraftBeerPi doesn\'t change a step while it runs."' : ""}>Remove</button></li>`;
  };
  const full = used.length >= 6;
  return `${used.length ? `<div class="addh" aria-hidden="true"><span>Minutes left</span><span>What to add</span><span></span></div><ul class="addl">${used.map(line).join("")}</ul>` : `<p class="foot">No additions yet.</p>`}
    <div class="addf">${cmd("", "+ ADDITION", full ? "six already" : `${6 - used.length} more possible`, {data: ` data-addadd="${k}"`, why: locked ? "Running now: CraftBeerPi doesn't change a step while it runs." : full ? "The boil step has six reminders. For a seventh, set a timer on Brew Day." : ""})}<span class="fx">Six at most: the boil step has six reminders.</span></div>
    ${rowHTML(ed, s, "First_Wort", locked)}${p.First_Wort === "Yes" ? rowHTML(ed, s, "First_Wort_text", locked) : ""}`;
}
function kindsHTML() {
  const ed = E(), all = kindsOffered();
  const groups = CAT.GROUPS.map(([g, name]) => {
    const ks = all.filter(k => ((CAT.KINDS[k] || {}).g || "any") === g);
    if (!ks.length) return "";
    return `<section aria-labelledby="kg-${g}"><h3 id="kg-${g}">${esc(name)}</h3><div class="kl">${ks.map(k => {
      const pl = ed ? naturalPlace(ed, k) : null, kc = CAT.KINDS[k], wait = k === "BrewStart" ? bsWhy() : "";
      return `<button type="button" class="kind" data-kind="${esc(k)}"${wait ? ` aria-disabled="true" data-why="${esc(wait)}"` : ""}><b><span class="sr">Add </span>${esc(kindName(k))}</b><span>${esc(kc ? kc.h : "A kind of step from a plugin.")}</span>${pl ? `<em>${wait ? esc(wait) : `Goes in as step ${pl.at + 1}, ${esc(pl.where)}`}</em>` : ""}<small>${esc(k)}</small></button>`;
    }).join("")}</div></section>`;
  }).join("");
  return `<section class="plate pick${ed && ed.landKinds ? " land" : ""}" id="p-kinds" data-k="kinds" aria-labelledby="h-kinds"><div class="phd"><h2 id="h-kinds">Add a step</h2><p class="sum">Choose what kind. It goes in where that kind belongs in a brew and opens for its settings; MOVE puts it elsewhere. Nothing is saved until SAVE.</p></div>
    <div class="kinds">${groups}</div><p class="addf">${cmd("", "CANCEL", "add nothing", {data: " data-kinds-close"})}</p></section>`;
}
function deletePlateHTML() {
  const r = book(st.ed.file);
  if (!r) return "";
  const asking = st.ask && st.ask.kind === "delete", pend = st.pend.del;
  const on = isLoaded(r.file) ? " Brew Day keeps its own copy until another recipe is loaded." : "";
  return `<section class="plate${pickCls("del")}" id="p-del" data-k="del" aria-labelledby="h-del"><div class="phd"><h2 id="h-del">Delete this recipe</h2><p class="sum">Takes it out of the Recipe Book. It asks first.</p></div>
    ${asking ? `<div class="confirm" role="group" aria-labelledby="del-t" id="ask"><p id="del-t">Delete <b>${esc(r.name)}</b> from the Recipe Book? This can't be undone.${on}</p><div class="acts"><button type="button" class="yes" data-yes="delete"${pend ? ' aria-disabled="true" data-why="Waiting for CraftBeerPi to answer."' : ""}>${pend ? "Deleting…" : "Delete it"}</button><button type="button" data-no>Keep it</button></div><p class="note" id="del-note" role="status">${esc(st.notes.del || "")}</p></div>`
      : `<p class="addf">${cmd("del", "DELETE", "asks first", {data: " data-del", live: true})}</p>`}</section>`;
}

/* ---------- copy and new: a name first ---------- */
function nameHTML() {
  const copy = st.pane === "copy", r = copy && book(st.open), v = copy && r ? `${r.name} copy` : "", pend = st.pend.make;
  return `<a href="#list" class="back" data-back="list">‹ All recipes</a><div class="plates"><section class="plate pick" aria-labelledby="h-nm"><div class="phd"><h2 id="h-nm">${copy && r ? `Copy ${esc(r.name)}` : "A new recipe"}</h2><p class="sum">${copy ? "Every step comes with it. The copy opens so you can change it." : "It opens with no steps; + STEP adds the first."}</p></div>
    <div class="row"><div class="lb"><label class="nm" for="nm-in">Name</label><p class="wh">As the Recipe Book and Brew Day show it.</p></div><div class="ct"><input class="fld" id="nm-in" value="${esc(st.nmValue != null ? st.nmValue : v)}" autocomplete="off"${copy ? "" : ' placeholder="Its name"'}><p class="note" id="nm-note" role="status">${esc(st.notes.nm || "")}</p></div></div>
    <p class="addf">${cmd("go", pend ? "MAKING…" : copy ? "MAKE THE COPY" : "MAKE IT", pend ? "waiting for CraftBeerPi" : copy ? "and open it" : "and add its steps", {busy: pend, why: pend ? WAIT : "", data: " data-make", live: true})}${cmd("", "CANCEL", "", {data: " data-list"})}</p></section></div>`;
}
/* ---------- importing ---------- */
const bfSet = () => norm(C("brewfather_user_id")) !== "" && norm(C("brewfather_api_key")) !== "";
/* the step that's ready is blue: a just-sent file's IMPORT until that recipe is imported from it (I.sent.done), and
   CHOOSE FILE again once none of that file's recipes is left to import */
function importHTML() {
  const I = st.imp;
  const lists = I.lists ? FILES.filter(f => (I.lists[f.kind] || []).length && (!I.sent || I.sent.kind === f.kind)) : [];
  const fileH = lists.map(f => {
    const L = I.lists[f.kind], sent = I.sent && I.sent.kind === f.kind;
    const rows = L.map(x => {
      const busy = I.busy && I.busy.kind === f.kind && I.busy.id === x.value, last = I.result && I.result.ok && I.result.kind === f.kind && I.result.id === x.value ? I.result : null;
      const done = sent && I.sent.done[x.value], got = !!(last || done);
      const asks = f.kind === "xml" && updates(), there = asks && sameNamed(x.label).length, asking = I.ask && I.ask.kind === f.kind && I.ask.id === x.value;
      const is = last ? (last.updated ? "Updated" : "Imported") : done ? done : there ? "In the book: IMPORT asks whether to update it or add a new recipe" : !asks && inBook(x.label) ? "Its earlier import is in the book; importing replaces it" : "Not in the book yet";
      return `<li class="imr${got ? " got" : ""}"><span class="in">${esc(x.label)}</span><span class="is">${is}</span>${cmd(sent && (busy || !got) ? "go" : "", busy ? "IMPORTING…" : got ? "IMPORT AGAIN" : "IMPORT", busy ? "waiting for CraftBeerPi" : there ? "asks first" : "into the book", {busy, why: busy || I.busy ? WAIT : "", data: ` data-imp="${esc(x.value)}" data-ik="${f.kind}"`, live: true, label: `Import ${x.label} into the Recipe Book`})}${asking ? importAskHTML(I.ask) : ""}</li>`;
    }).join("");
    return `<p class="fileh"><b>${esc(sent ? I.sent.name : f.file)}</b><span>${sent ? "just sent" : "the last file sent, kept by CraftBeerPi"} · ${esc(f.label)} · ${L.length} ${L.length === 1 ? "recipe" : "recipes"}</span></p><ul class="iml">${rows}</ul>`;
  }).join("");
  const res = I.result && I.result.from !== "bf" ? resultHTML(I.result) : "";
  const bf = bfSet() ? bfHTML() : `<p class="pnote">Brewfather isn't set up here. To list your Brewfather recipes, add your <b>Brewfather user ID</b> and <b>API key</b> in Settings, under Recipes.<span class="acts">${cmd("", "SETTINGS", "Recipes", {data: ' data-tabgo="Settings"'})}</span></p>`;
  const kettle = id => esc(nameOf(D.kettles, id) || "None chosen"), t = v => num(v) != null ? `${fmt(num(v))} ${U()}` : "Not set";
  const inOut = [C("AddMashInStep") === "Yes" && "Mash in", C("AddMashOutStep") === "Yes" && (C("AddMashInStep") === "Yes" ? "mash out" : "Mash out")].filter(Boolean).join(" and ") || "Neither";
  const sparge = norm(C("steps_sparge"));
  const uses = `<dl class="uses">
      <dt>Mash tun<small>Mash in and the rests heat it.</small></dt><dd>${kettle(C("MASH_TUN"))}<small>MASH_TUN</small></dd>
      <dt>Boil kettle<small>The boil, whirlpool and cooling happen in it.</small></dt><dd>${kettle(C("BoilKettle"))}<small>BoilKettle</small></dd>
      <dt>Boil temperature<small>The recipe file doesn't give one.</small></dt><dd>${t(C("steps_boil_temp"))}<small>steps_boil_temp</small></dd>
      <dt>Whirlpool temperature<small>A BeerXML file never gives one. Set it before importing a recipe that wants another.</small></dt><dd>${t(C("steps_whirlpool_temp"))}<small>steps_whirlpool_temp</small></dd>
      <dt>The sparge<small>Heats the sparge water and leaves the pumps to you.</small></dt><dd>${sparge ? (sparge === "SpargeStep" ? "A sparge step" : esc(kindName(sparge))) : "Not set"}<small>steps_sparge</small></dd>
      <dt>Mash in and mash out<small>Added when the recipe has none.</small></dt><dd>${inOut}<small>AddMashInStep, AddMashOutStep</small></dd>
      ${strikeKnown() ? `<dt>${STRIKE_STEP}<small>${strikeAdds() ? "Added as step 1: a" : "A"} recipe file never has the step that heats the strike water.</small></dt><dd>${strikeAdds() ? `BrewStart, on the ${esc(nameOf(D.kettles, D.hlt) || "HLT")}` : "Not added"}<small>AddStrikeWaterStep</small></dd>` : ""}</dl>
      <p class="addf">${cmd("", "SETTINGS", "change them", {data: ' data-tabgo="Settings"'})}</p>`;
  const over = st.dragOver ? " over" : "", up = st.pend.upload;
  const left = I.sent && I.lists ? (I.lists[I.sent.kind] || []).some(x => !I.sent.done[x.value]) : false;
  return `<a href="#list" class="back" data-back="list">‹ All recipes</a><div class="plates">
    <section class="plate pick" id="p-file" aria-labelledby="h-file"><div class="phd"><h2 id="h-file">From a file</h2><p class="sum">A BeerXML file from BeerSmith or most brewing programs, an MMuM file, or a Kleiner Brauhelfer database.</p></div>
      ${res}
      <div class="drop${over}" id="drop"><p class="big">Drop a recipe file here</p><p class="or">or</p>${cmd(up || !left ? "go" : "", up ? "SENDING…" : "CHOOSE FILE", up ? "waiting for CraftBeerPi" : ".xml, .json or .sqlite", {busy: up, why: up ? WAIT : "", data: " data-choose", live: true})}<p class="note" id="file-note" role="status">${esc(st.notes.file || "")}</p></div>
      <p class="how"><b>From BeerSmith:</b> select the recipe in My Recipes, then File, Export Selected Items, BeerXML. One recipe a file is simplest.</p>
      ${fileH}
      <p class="how">IMPORT puts the recipe in your Recipe Book; Brew Day isn't changed until you LOAD it. ${updates() ? "A BeerXML recipe whose name is in the book already asks first: UPDATE that recipe, which adds the file's mash figures and keeps your steps, or ADD AS A NEW RECIPE. Other files replace an earlier import of the same name, never a recipe you've changed or saved here." : "Importing a recipe again under the same name replaces the earlier import, never a recipe you've changed or saved here."}</p></section>
    <section class="plate pick" id="p-bf" aria-labelledby="h-bf"><div class="phd"><h2 id="h-bf">From Brewfather</h2><p class="sum">Your recipes in Brewfather's web app.</p></div>${I.result && I.result.from === "bf" ? resultHTML(I.result) : ""}${bf}</section>
    <section class="plate pick" id="p-uses" aria-labelledby="h-uses"><div class="phd"><h2 id="h-uses">Imports use these settings</h2><p class="sum">What a recipe file can't say, CraftBeerPi takes from Settings as it imports.</p></div>${uses}</section></div>`;
}
const inBook = name => st.book.some(r => r.name === name && r.imported_from);
/* a recipe's name as CraftBeerPi compares names (beerxml.name_key): its letters without their marks, in any case, with
   single spaces. "Kölsch" is " kolsch " */
const nameKey = s => String(s == null ? "" : s).normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().split(/\s+/).filter(Boolean).join(" ");
/* the book's recipes of a name, newest first: what an import of that name could UPDATE */
const sameNamed = name => sorted().filter(r => !r.bad && nameKey(r.name) === nameKey(name));
/* before a BeerXML recipe of a name the book has is imported: UPDATE that recipe (each, where several share the name),
   or ADD AS A NEW RECIPE, each saying what it does, and neither the default: the question, not an answer, has the focus.
   CANCEL, or Escape, imports nothing */
function importAskHTML(a) {
  const R = sameNamed(a.label), many = R.length > 1;
  const ways = R.map(r => {
    const what = r.imported_from ? "Takes this file's steps, mash figures and file in place of its earlier import: you haven't changed it here."
      : "Adds this file's mash figures and the file to it, and keeps every step as you left it.";
    const day = many ? ` · ${r.imported_from ? "imported" : "changed"} ${dateWords(r.modified)}` : "";
    const on = isLoaded(r.file) ? " It's on Brew Day: its copy there gets the mash figures at once, with its steps as they are." : "";
    return `<button type="button" data-imq="update" data-file="${esc(r.file)}">Update “${esc(r.name)}”${esc(day)}<small>${what}${on}</small></button>`;
  }).join("");
  return `<div class="confirm" role="group" aria-labelledby="imq-t" id="imq"><p id="imq-t" tabindex="-1"><b>${esc(a.label)}</b> is in your Recipe Book already${many ? `, ${R.length} times` : ""}. Nothing changes until you choose.</p>
    <div class="acts ways">${ways}<button type="button" data-imq="new">Add as a new recipe<small>${many ? "They stay" : "It stays"} as ${many ? "they are" : "it is"}, and this file's recipe goes in beside ${many ? "them" : "it"}.</small></button></div>
    <div class="acts three"><button type="button" data-no>Cancel</button></div></div>`;
}
const focusImq = () => requestAnimationFrame(() => { const a = $("#imq"); if (a) a.scrollIntoView({block: "nearest"}); const t = $("#imq-t"); if (t) t.focus({preventScroll: true}); });
function resultHTML(R) {
  if (!R.ok) return `<div class="fail" role="alert"><b>${R.update ? "Not updated" : "Not imported"}</b><p>${esc(R.why)}</p><div class="acts">${cmd("", "SETTINGS", "Brewhouse", {data: ' data-tabgo="Settings"'})}</div></div>`;
  const r = book(R.file);
  if (!r) return `<div class="impok" role="status">${ICON.tick}<p><b>${R.updated ? "Updated" : "Imported"} ${esc(R.name)}.</b> It's in your Recipe Book.</p></div>`;
  /* CraftBeerPi's answer has strike_water, the step's settings, only where the import put Heat strike water first */
  const first = stepsOf(r)[0];
  const added = R.strike ? ` CraftBeerPi added ${esc(first && first.type === "BrewStart" ? nameIn(first) : STRIKE_STEP)} as step 1.` : "";
  const said = R.updated ? `${R.steps === "file" ? "Its steps, mash figures and file are this file's: you hadn't changed it here." : "It has this file's mash figures and the file now, and its steps are as you left them."}${added}${R.loaded ? " Brew Day's copy has the mash figures too, and its steps are as they were." : ""}`
    : `${R.replaced ? "Its earlier import in the Recipe Book was replaced." : "It's in your Recipe Book, at the top."}${added}`;
  return `<div class="impok" role="status">${ICON.tick}<p><b>${R.updated ? "Updated" : "Imported"} ${esc(r.name)}.</b> ${said} ${narrow() ? "Open it to check its steps before you brew it." : "Check its steps on the left before you brew it."}</p><ul class="bkl">${bookRowHTML(r)}</ul></div>
    ${(R.warnings || []).map(w => `<div class="warn" role="note"><b>${esc(w.title)}</b><p>${esc(w.text)}</p></div>`).join("")}`;
}
function bfHTML() {
  const I = st.imp, q = I.bq.toLowerCase(), all = [...D.bf].filter(x => x && x.label != null).sort((a, b) => String(a.label).localeCompare(String(b.label), undefined, {sensitivity: "base"}));
  const list = all.filter(x => String(x.label).toLowerCase().includes(q));
  return `<div class="bff"><div class="find"><label for="bq">Find</label><input id="bq" type="search" autocomplete="off" value="${esc(I.bq)}" style="padding-left:70px"></div>${cmd("", I.bfBusy ? "ASKING…" : "REFRESH LIST", I.bfBusy ? "waiting for Brewfather" : "asks Brewfather again", {busy: I.bfBusy, why: I.bfBusy ? WAIT : "", data: " data-bfre", live: true})}</div>
    <p class="fileh"><b>${all.length} ${all.length === 1 ? "recipe" : "recipes"}</b><span>from Brewfather, A to Z${q ? ` · ${list.length} match` : ""}</span></p>
    <ul class="iml">${list.map(x => {
      const busy = I.busy && I.busy.kind === "bf" && I.busy.id === String(x.value);
      return `<li class="imr"><span class="in">${esc(x.label)}</span><span class="is">${inBook(x.label) || st.book.some(r => r.name === x.label) ? "In the book" : "Not in the book yet"}</span>${cmd("", busy ? "IMPORTING…" : "IMPORT", busy ? "waiting for CraftBeerPi" : "into the book", {busy, why: busy || I.busy ? WAIT : "", data: ` data-bfimp="${esc(x.value)}"`, live: true, label: `Import ${x.label} from Brewfather`})}</li>`;
    }).join("")}</ul>`;
}

/* ---------- patching a region in place ---------- */
// Same result as setting innerHTML, but an element that is still there keeps its identity: its focus, and what is being
// typed into it, as CraftBeerPi's news redraws the page many times a minute
function morph(el, html) {
  if (!el) return;
  const t = document.createElement("template");
  t.innerHTML = html;
  patchChildren(el, t.content);
}
const KEYS = ["id", "data-go", "data-k", "data-f", "data-open", "data-load", "data-put", "data-kind", "data-imp", "data-set"];
const alike = (o, n) => o.nodeType === n.nodeType && o.nodeName === n.nodeName && (o.nodeType !== 1 || KEYS.every(a => o.getAttribute(a) === n.getAttribute(a)));
function patchChildren(from, to) {
  const olds = Array.from(from.childNodes), news = Array.from(to.childNodes);
  news.forEach((n, i) => {
    const o = olds[i];
    if (!o) from.appendChild(n);
    else if (alike(o, n)) patchNode(o, n);
    else from.replaceChild(n, o);
  });
  for (let i = news.length; i < olds.length; i++) olds[i].remove();
}
function patchNode(o, n) {
  if (o.nodeType !== 1) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return; }
  const focused = sr && sr.activeElement === o;
  let want = null;
  if (o.tagName === "SELECT") { const opt = n.querySelector("option[selected]"); want = opt ? opt.getAttribute("value") || "" : ""; }
  for (const {name} of Array.from(o.attributes)) if (!n.hasAttribute(name) && name !== "style") o.removeAttribute(name);
  // a press being held keeps its "holding" (the fill sweeping across it) while the page is drawn again under the finger
  const held = !!hold && hold.el === o;
  for (const {name, value} of Array.from(n.attributes)) { const v = held && name === "class" ? `${value} holding` : value; if (o.getAttribute(name) !== v) o.setAttribute(name, v); }
  if (o.tagName === "INPUT" && !focused) { const v = n.getAttribute("value") ?? ""; if (o.value !== v) o.value = v; }
  if (o.tagName === "TEXTAREA") { const v = n.textContent; if (!focused && o.value !== v) o.value = v; return; }
  patchChildren(o, n);
  if (want !== null && !focused && o.value !== want) o.value = want;
}

/* ---------- drawing it all ---------- */
function render() {
  if (!st || !sr) return;
  // comparing lasts while its pane is open; choosing the other recipe, while the book's list is
  if (st.cmp && (st.page !== "book" || (st.cmp.b ? st.pane !== "compare" : st.pane !== "list"))) st.cmp = null;
  // a comparison ended by another pane: its history entry has been moved on from in place
  if (st.cmpPushed && !comparing()) st.cmpPushed = false;
  refreshLoaded();
  if (st.page === "steps") ensureBs();
  // the vessel question stands while SAVE would still move the heating as it says: UNDO, the vessel chosen back, or
  // CraftBeerPi's own change closes it
  if (st.ask && st.ask.kind === "vessel") { const ed = E(); if (st.page !== "steps" || !ed || !sameMove(st.ask, vesselMove(ed))) st.ask = null; }
  // the question before heating now stands while SAVE would still do what it says (its words kept to the minute): UNDO
  // or another time closes it
  if (st.ask && st.ask.kind === "heatnow") { const ed = E(), hn = st.page === "steps" && ed ? heatNowOf(ed) : null; if (!sameHeat(st.ask, hn)) st.ask = null; else Object.assign(st.ask, {say: hn.say, at: hn.at}); }
  morph($("#tool"), toolHTML());
  morph($("#col"), colHTML());
  morph($("#work"), workHTML());
  $("#pane").setAttribute("aria-label", st.page === "steps" ? "This brew's steps" : st.pane === "edit" ? "The recipe's settings" : st.pane === "import" ? "Import a recipe" : comparing() ? "Two recipes compared" : "Recipe Book");
  const ed = E(), n = ed ? changes(ed) : 0, bar = $("#savebar"), editing = st.page === "steps" ? !!(st.loaded || (ed && ed.doc.steps.length)) : st.pane === "edit";
  bar.hidden = !(editing && (n || st.pend.save));
  morph(bar, bar.hidden ? "" : saveBarHTML(n));
  const app = host && host.closest(".app");
  if (app) app.toggleAttribute("data-dirty", !bar.hidden);
  const m = $("#main");
  m.dataset.link = st.link;
  /* with the save bar up, a phone keeps the time in words clear of it too (recipes.css .main[data-dirty] .whenl) */
  m.toggleAttribute("data-dirty", !bar.hidden);
  applyView();
  grow();
  fitPinned();
}
// the tool row's height where it sticks to the top of the window (701 to 1179 px), else 0
const stickTop = () => { const t = $("#tool"); return t && getComputedStyle(t).position === "sticky" ? t.offsetHeight : 0; };
/* what is pinned over the settings, for what is kept in view under it (recipes.css scroll margins): the tool row where
   it sticks (--tool-h, which When's clock band sticks under too), and a BrewStart's clock band (--band-h, on its part) */
function fitPinned() {
  if (host) host.style.setProperty("--tool-h", stickTop() + "px");
  $$(".cbbar").forEach(b => { if (b.parentElement) b.parentElement.style.setProperty("--band-h", b.offsetHeight + "px"); });
}
function applyView() { const m = $("#main"); if (m) m.dataset.view = narrow() ? st.view : "split"; }
function grow() { $$("textarea.fld").forEach(t => { if (!t.getClientRects().length) return; t.style.height = "auto"; t.style.height = t.scrollHeight + 2 + "px"; }); }
/* CraftBeerPi's word on things arrives many times a second: drawn once a frame */
function schedule() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (st && st.wantBsAdd) tryBsAdd(); render(); }); }

/* ---------- moving about ---------- */
function setCur(k) {
  const ed = E();
  if (!ed || ed.cur === k) return;
  ed.cur = k;
  $$(".col .step").forEach(b => b.dataset.go === k ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
  const c = $(`#c-${CSS.escape(k)}`), sc = $("#steps");
  if (c && sc && wide()) { const top = c.offsetTop - sc.offsetTop; if (top < sc.scrollTop || top + c.offsetHeight > sc.scrollTop + sc.clientHeight) sc.scrollTop = top - 8; }
}
// the plate nearest the top of the pane is the one the column marks as where you are
function spy() {
  const ed = E();
  if (!ed || narrow() || !sr) return;
  const pane = $("#pane"), top = wide() ? pane.getBoundingClientRect().top : 80, plates = $$("#plates > .plate");
  let cur = plates.length ? plates[0].dataset.k : null;
  for (const p of plates) if (p.getBoundingClientRect().top - top < 140) cur = p.dataset.k;
  // the question before heating now sits over the plates: the step it asks about stays marked
  if (st.ask && st.ask.kind === "heatnow") cur = st.ask.k;
  if (cur) setCur(cur);
}
function land(k) {
  st.land = {k, until: Date.now() + 1300};
  const el = $(`#p-${CSS.escape(k)}`);
  if (el) { el.classList.remove("land"); void el.offsetWidth; el.classList.add("land"); }
  later(() => { if (st.land && st.land.k === k) { st.land = null; const p = $(`#p-${CSS.escape(k)}`); if (p) p.classList.remove("land"); } }, 1300);
}
/* a BrewStart opens at its When settings, the focus in its time box: the time is the one thing only the brewer knows,
   and CLEAR TIME is beside one. Where the tool row sticks (701 to 1179 px), When opens below it. The column (or, one
   thing at a time, the way back) still says where it went */
function showWhen(k) {
  jump(k);
  const t = $(`#r-${CSS.escape(k)}-Timing`), part = t && t.closest(".part"), f = $(`#i-${CSS.escape(k)}-StartTime`);
  if (!part) return;
  const put = () => {
    if (wide()) { const pane = $("#pane"); pane.scrollTop += part.getBoundingClientRect().top - pane.getBoundingClientRect().top - 8; }
    else window.scrollTo(0, part.getBoundingClientRect().top + window.scrollY - (stickTop() ? stickTop() + 16 : 8));
  };
  put();
  if (f) { f.focus({preventScroll: true}); put(); }
  keepWhenInView(k);
}
// the top of the part of the screen BrewStart's settings scroll in: the pane's from 1180 px; else under the tool row
// where it sticks, or the window's
const coverTop = () => wide() ? $("#pane").getBoundingClientRect().top : stickTop() ? $("#tool").getBoundingClientRect().bottom : 0;
/* while BrewStart's time is set, its time box (with AM and PM) stays in view, and so does what is said under it: the
   time in words, which shows a slip of twelve hours, or with no time yet what it needs. Where both don't fit, the box
   wins: it has the focus, and it's where the brewer types. The page scrolls as little as it can, clear of the sticky tool
   row and the pinned clock band above, and of a phone's save bar and tabs below (their scroll margins, recipes.css), and
   doesn't leave When's heading cut in two. Called as When opens, with or without a time, and after a key or a tap; never
   as a box is left: a scroll between a finger going down and coming up can put the tap on another control. A phone's
   on-screen keyboard covers the page without making it shorter, so while it is up the page scrolls on by what it
   covers, no further than keeps the box clear of the top (util/keyboard.js, as Brew Day's BrewStart box does), and again
   as it comes up while the time box has focus */
function keepWhenInView(k) {
  const box = $(`#i-${CSS.escape(k)}-StartTime`);
  if (!box) return;
  const ctl = box.closest(".tmf") || box, sc = wide() ? $("#pane") : document.scrollingElement, was = sc ? sc.scrollTop : 0;
  const said = [$(`#when-${CSS.escape(k)}`), $(`#need-${CSS.escape(k)}-StartTime`)].find(e => e && e.textContent.trim());
  if (said) said.scrollIntoView({block: "nearest"});
  ctl.scrollIntoView({block: "nearest"});
  if (!wide()) clearKeyboard(said || ctl, {keep: ctl, gap: 12, top: parseFloat(getComputedStyle(ctl).scrollMarginTop) || 12});
  if (!sc || sc.scrollTop === was) return;
  // When's heading goes out of view whole rather than cut in two; the box is well below it, so stays in view
  const part = ctl.closest(".part"), h = part && part.querySelector(":scope > h3"), top = coverTop(), r = h && h.getBoundingClientRect();
  if (r && r.top < top - 1 && r.bottom > top + 1) sc.scrollTop += r.bottom - top;
}
const onKeyboard = () => { const f = sr && sr.activeElement; if (st && f && f.classList && f.classList.contains("tmbox") && f.dataset.s) keepWhenInView(f.dataset.s); };
/* the focus on a setting's control: a switch's lit choice, else its box; after UNDO, whose button goes with the change,
   after CLEAR TIME, and after the question before heating now, whose buttons go with it. Brought into view only where
   it is out of it; BrewStart's time box with what's said under it, above a phone's save bar (keepWhenInView) */
function focusCtl(k, label) {
  requestAnimationFrame(() => {
    if (!st || !sr) return;
    const c = $(`#i-${CSS.escape(k)}-${label}`), f = !c ? null : c.matches("button, input, select, textarea") ? c : $('[role=radio][aria-checked="true"]', c) || $("button, input, select, textarea", c);
    if (!f) return;
    f.focus({preventScroll: true});
    if (label === "StartTime") return keepWhenInView(k);
    const r = f.getBoundingClientRect();
    if (r.top < coverTop() || r.bottom > window.innerHeight) f.scrollIntoView({block: "center"});
  });
}
function jump(k) {
  const ed = E();
  if (!ed) return;
  if (narrow()) {
    const was = st.view === "plate";
    ed.pick = k; ed.cur = k; st.view = "plate";
    goView(was);
    render(); window.scrollTo(0, 0); return;
  }
  setCur(k);
  const p = $(`#p-${CSS.escape(k)}`);
  if (!p) return;
  if (wide()) { const pane = $("#pane"); pane.scrollTop = p.offsetTop - pane.offsetTop - 8; }
  else window.scrollTo({top: p.getBoundingClientRect().top + window.scrollY - ($("#tool").offsetHeight + 16)});
  land(k);
  ed.cur = k;
  $$(".col .step").forEach(b => b.dataset.go === k ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
}
// a note where a control was pressed, for six seconds: it goes by itself, and only the note, so nothing being typed
// elsewhere loses its place
function sayAt(where, file, text) {
  if (where === "row") st.notes.row = {file, text}; else st.notes[where] = text;
  render();
  const mine = where === "row" ? st.notes.row : text;
  later(() => {
    if (where === "row" ? st.notes.row !== mine : st.notes[where] !== mine) return;
    delete st.notes[where];
    const sel = {row: ".bk .note", col: "#col-note", tb: "#tb-note", nm: "#nm-note", save: "#save-note", file: "#file-note", del: "#del-note"}[where];
    if (sel) $$(sel).forEach(n => { n.textContent = ""; });
    if (where === "save") { const bar = $("#savebar p"); if (bar && !bar.closest("[hidden]")) render(); }
  }, NOTE_MS);
}
/* ---------- the address: the page's view, and each view one at a time a history entry ---------- */
const keyOf = (path, state) => JSON.stringify([path, state || null]);
/* the address and history entry the page's view is at now */
function where() {
  const ed = E(), pick = narrow() && st.view === "plate" && ed ? ed.pick : null;
  if (st.page === "steps") {
    if (pick === "kinds") return ["/step", null];
    if (pick && pick !== "o" && D.steps.some(s => s.id === pick)) return [`/step/${enc(pick)}`, null];
    return [st.base || "/mashprofile", pick ? {pick} : null];
  }
  if (st.pane === "import") return ["/upload", null];
  if (comparing()) return [`/recipes/${enc(st.cmp.a)}/compare/${enc(st.cmp.b)}`, null];
  if (st.pane === "edit" && (st.ed || st.wantEdit)) return [`/recipe/${enc((st.ed || st.wantEdit).file)}`, pick ? {pick} : null];
  if (st.pane === "copy" || st.pane === "new") return [st.open ? `/recipes/${enc(st.open)}` : "/recipes", {pane: st.pane}];
  if (st.open && (!narrow() || st.view !== "list")) return [`/recipes/${enc(st.open)}`, null];
  return ["/recipes", null];
}
/* the address follows the view: one at a time, a move forward is a history entry, so Back goes back one; side by side,
   the address changes in place */
function goView(replace) {
  const [path, state] = where(), k = keyOf(path, state);
  if (k === st.nav || !env.navigate) return;
  const push = narrow() && !replace;
  st.nav = k;
  if (push) st.pushed++;
  env.navigate(path, {replace: !push, state});
}
/* back one view: through the history the page made, else to where that view is, in place */
function goBack() {
  if (narrow() && st.pushed > 0) { st.pushed--; st.backing = true; window.history.back(); return; }
  goView(true);
}
/* the router's address, on opening, Back and Forward, or a link: the view it names */
function route(r) {
  const k = keyOf(r.path, r.state);
  if (st.backing) { st.backing = false; st.nav = k; return; }
  if (k === st.nav) return;
  /* leaving the recipe being changed, with changes not saved: the page stays, and asks */
  if (st.page === "book" && st.ed && dirty() && !(r.kind === "edit" && r.file === st.ed.file)) {
    st.ask = {kind: "leave", to: r.kind === "open" && book(r.file) ? book(r.file).name : r.kind === "upload" ? "Import a recipe" : "the Recipe Book"};
    st.leaveTo = {route: r};
    const [path, state] = where();
    st.nav = keyOf(path, state);
    if (env.navigate) env.navigate(path, {state});
    render();
    return focusAsk();
  }
  st.nav = k;
  apply(r);
}
function apply(r) {
  const s = r.state || {};
  if (st.ask && st.ask.kind === "leave") st.ask = null;
  // the browser's Back or Forward away from a comparison the page opened: its history entry is gone
  if (st.cmpPushed && r.kind !== "compare") { st.cmpPushed = false; st.pushed = Math.max(0, st.pushed - 1); }
  if (st.page === "steps") {
    if (r.path === "/brewsteps" || r.path === "/mashprofile") st.base = r.path;
    ensureBs();
    const ed = st.bs;
    ed.mv = null;
    /* from Brew Day's BrewStart box (ALL SETTINGS): BrewStart's plate offers the way back, and for a new BrewStart
       + BrewStart is pressed here (tryBsAdd) */
    if (s.from === "brewday") { st.fromDay = r.kind === "step" ? r.id : true; st.wantBsAdd = !!s.bsadd; }
    if (r.kind === "add") { ed.kinds = true; ed.from = ed.from || ed.cur; ed.pick = "kinds"; st.view = "plate"; }
    else if (r.kind === "step" || s.pick) { st.wantPick = r.id || s.pick; st.view = "plate"; }
    else { ed.pick = null; st.view = "recipe"; }
    render();
    if (st.wantPick) tryPick();
    else if (st.wantBsAdd) tryBsAdd();
    else if (r.kind === "add" && !narrow()) requestAnimationFrame(() => { const p = $("#p-kinds"); if (p && wide()) $("#pane").scrollTop = p.offsetTop - $("#pane").offsetTop - 8; else if (p) p.scrollIntoView(); });
    return;
  }
  if (r.kind === "upload") { st.ed = null; st.pane = "import"; st.view = "plate"; openImport(); }
  else if (r.kind === "edit") {
    if (!st.ed || st.ed.file !== r.file) startEdit(r.file);
    if (st.ed) { st.ed.pick = s.pick || null; if (s.pick === "kinds") { st.ed.kinds = true; st.ed.from = st.ed.from || st.ed.cur; } }
    st.view = s.pick ? "plate" : "recipe";
  } else if (r.kind === "open") { st.ed = null; st.wantEdit = null; st.pane = s.pane === "copy" || s.pane === "new" ? s.pane : "list"; st.open = r.file; st.autoOpen = false; st.view = st.pane === "list" ? "recipe" : "plate"; }
  else if (r.kind === "compare") { st.ed = null; st.wantEdit = null; st.open = r.file; st.autoOpen = false; st.cmp = {a: r.file, b: r.other, only: !!(st.cmp && st.cmp.only)}; st.pane = "compare"; st.view = "plate"; }
  else { st.ed = null; st.wantEdit = null; st.pane = "list"; st.view = "list"; }
  render();
  if (st.ed && st.ed.pick && !narrow()) { const k = st.ed.pick; requestAnimationFrame(() => jump(k)); }
}
/* a step's settings named by the address, once the brew steps have it; from Brew Day's BrewStart box, with focus on its
   first setting */
function tryPick() {
  const ed = st.bs, k = st.wantPick;
  if (!ed || !k || !ed.doc.steps.some(s => s._k === k)) return;
  st.wantPick = null;
  ed.pick = k; ed.cur = k;
  render();
  const day = st.fromDay === k;
  requestAnimationFrame(() => { if (!narrow()) jump(k); if (day) focusFirst(k); });
}
/* BrewStart's plate opened from Brew Day: focus on its first setting (When's Timing), in view */
function focusFirst(k) {
  const p = $(`#p-${CSS.escape(k)}`);
  if (!p) return;
  const row = $$(".row", p).find(r => !["name", "type"].includes(r.dataset.p));
  const c = row && (row.querySelector('[role=radio][aria-checked="true"]') || row.querySelector("input, select, textarea, button"));
  if (c) { c.focus({preventScroll: true}); c.scrollIntoView({block: "nearest"}); }
}
/* + BrewStart, over step 1 of a recipe without one: added first, filled in, its When settings open with its time box
   ready (showWhen). Its key */
function addBrewStart() {
  if (st.page === "steps") ensureBs();
  const ed = E(), s = newStep("BrewStart");
  insertAt(ed, s, firstFree(ed)); s._where = "before everything else";
  ed.kinds = false; ed.cur = s._k;
  if (narrow()) st.view = "recipe";
  render();
  if (!narrow()) goView(true);
  requestAnimationFrame(() => showWhen(s._k));
  return s._k;
}
/* Brew Day's + BrewStart box's ALL SETTINGS (st.wantBsAdd): + BrewStart pressed here once it can be (bsWhy: CraftBeerPi's
   clock, and where its HLT and element come from), where Brew Steps offers it; a BrewStart already there is shown */
function tryBsAdd() {
  if (!st.wantBsAdd || st.page !== "steps" || !D.loaded || bsWhy()) return;
  st.wantBsAdd = false;
  ensureBs();
  const b = brew(), had = st.bs.doc.steps.find(s => s.type === "BrewStart" && !s._removed);
  if (had) { st.fromDay = had._k; st.wantPick = had._k; return tryPick(); }
  if (!(b.state === "none" || (b.state === "ready" && !b.begun)) || lastOnly()) return;
  st.fromDay = addBrewStart();
}
const focusAsk = () => requestAnimationFrame(() => { const a = $("#ask"); if (a) a.scrollIntoView({block: "nearest"}); const b = a && a.querySelector("button"); if (b) b.focus({preventScroll: true}); });
/* the column's choice when no recipe is named: the recipe on Brew Day, else the newest */
function defaultOpen() {
  const L = st.loaded && st.loaded.file && book(st.loaded.file) ? st.loaded.file : null, first = sorted()[0];
  /* until the brewer opens one, the column follows the recipe on Brew Day, which may come after the book */
  if (st.open && book(st.open) && !(st.autoOpen && L && st.pane === "list")) return;
  st.open = L || (first ? first.file : null);
  st.autoOpen = true;
}

/* ---------- CraftBeerPi's word ---------- */
/* the Recipe Book: the list, shown as soon as it comes, then each recipe's steps as they arrive */
async function readBook() {
  const g = gen, my = (st.bookGen = (st.bookGen || 0) + 1);
  const res = await call("GET", "/recipe/");
  if (g !== gen || !st || my !== st.bookGen) return;
  if (!res.ok || !Array.isArray(res.data)) { if (!st.bookRead) st.bookFail = callWhy(res) || "CraftBeerPi sent no list"; render(); return; }
  const was = new Map(st.book.map(r => [r.file, r]));
  st.book = res.data.filter(x => x && x.file).map(x => {
    const o = was.get(x.file), modified = epoch(x.modified), keep = o && o.modified === modified && Array.isArray(o.steps);
    return {file: x.file, name: x.name || "", author: x.author || "", desc: x.desc || "", imported_from: x.imported_from || "", modified,
      figures: beerSmithFigures(x.mash_numbers), typed: typedFigures(x.mash_numbers), steps: keep ? o.steps : null, basic: keep ? o.basic : null, bad: false};
  });
  st.bookRead = true; st.bookFail = "";
  refreshLoaded();
  defaultOpen();
  render();
  await Promise.all(st.book.filter(r => !Array.isArray(r.steps)).map(async r => {
    const one = await call("GET", `/recipe/${enc(r.file)}`, undefined, 10000);
    if (g !== gen || !st || my !== st.bookGen) return;
    const row = book(r.file);
    if (!row) return;
    const data = one.ok && one.data && typeof one.data === "object" ? one.data : null;
    if (data) { row.basic = data.basic && typeof data.basic === "object" ? data.basic : {}; row.steps = Array.isArray(data.steps) ? data.steps.filter(x => x && typeof x === "object") : []; }
    else row.bad = true;
    if (st.wantEdit && st.wantEdit.file === r.file && data) { const w = st.wantEdit; startEdit(w.file, w.cur); }
    schedule();
  }));
}
const typesOf = list => Object.fromEntries((list || []).filter(t => t && t.name).map(t => [t.name, t]));
const listOf = xs => (xs || []).filter(x => x && x.id).map(x => ({id: x.id, name: String(x.name || x.id)}));
function intake(d) {
  const c = {};
  for (const k of Object.keys(d.config || {})) c[k] = cfgOf(d.config, k);
  // which kettle is the HLT, the mash tun and the boil kettle, as Brew Day works it out: a step's line can depend on it
  const hl = hermsLogics(d.logic), K = kettleRoles(d.kettles, d.config, hl), roles = {};
  for (const v of ROLES) if (K[v]) roles[K[v].id] = v;
  /* a HERMS brewery, as CraftBeerPi decides where it puts Heat strike water first (strike_water_step.herms): the mash
     tun's logic works the HLT (one with an HLT sensor setting, as PID_HERMS has, or one named for it), or the two share
     an element */
  const mt = K.mt, herms = !!(mt && K.hlt && K.hlt !== mt && (hl.has(mt.type) || /herms/i.test(String(mt.type || "")) || (mt.heater && mt.heater === K.hlt.heater)));
  const steps = (Array.isArray(d.steps) ? d.steps : []).filter(x => x && typeof x === "object");
  const basic = d.basic && typeof d.basic === "object" && !Array.isArray(d.basic) ? d.basic : {};
  const bf = Array.isArray(d.bf) && Array.isArray(d.bf[0]) ? d.bf[0] : [];
  // each kettle's water figures from Hardware, which the least an HLT keeps comes from
  const kettleData = (d.kettles || []).filter(x => x && x.id).map(x => ({id: x.id, capacity: x.capacity ?? null, min_water: x.min_water ?? null}));
  const sig = JSON.stringify([c, listOf(d.kettles), listOf(d.sensors), listOf(d.actors), Object.keys(typesOf(d.stepTypes)), d.version, !!d.connected, !!d.loaded, steps, basic, bf, roles, kettleData, herms, scribeOn()]);
  if (sig === st.sig) return;
  st.sig = sig;
  const wasLink = st.link;
  D.config = c;
  D.roles = roles;
  D.herms = herms; D.hlt = K.hlt ? K.hlt.id : "";
  D.unit = String(c.TEMP_UNIT || "C").toUpperCase().startsWith("F") ? "F" : "C";
  D.kettles = listOf(d.kettles); D.sensors = listOf(d.sensors); D.actors = listOf(d.actors); D.kettleData = kettleData;
  D.types = typesOf(d.stepTypes);
  D.version = d.version && d.version !== "---" ? String(d.version) : "";
  D.connected = !!d.connected; D.loaded = !!d.loaded; D.bf = bf;
  st.link = d.connected ? "ok" : "lost";
  const stepsSig = JSON.stringify([steps, basic]);
  D.steps = steps; D.basic = basic;
  if (stepsSig !== st.stepsSig) { st.stepsSig = stepsSig; refreshLoaded(); sayLoaded(); onSteps(); if (st.bookRead && st.page === "book" && st.autoOpen) defaultOpen(); }
  if (wasLink === "lost" && st.link === "ok") readBook();
  if (st.wantPick) tryPick();
  schedule();
}
/* the brew steps changed: on Brew Steps, the page's copy follows, keeping each change not saved by the step's id */
function onSteps() {
  if (st.page !== "steps" || !st.bs) return;
  if (st.pend.save) return;
  const wait = st.hold - Date.now();
  if (wait > 0) { if (!st.holdT) st.holdT = later(() => { st.holdT = 0; rebase(); schedule(); }, wait + 20); return; }
  rebase();
}
function rebase() {
  const ed = st.bs;
  if (!ed || !st) return;
  const S = D.steps, B = D.basic || {};
  const keep = {cur: ed.cur, pick: ed.pick, kinds: ed.kinds, from: ed.from, mv: ed.mv};
  const valid = ed2 => {
    const has = k => k && ed2.doc.steps.some(s => s._k === k);
    Object.assign(ed2, keep);
    if (!has(ed2.mv)) ed2.mv = null;
    if (ed2.cur && !["o", "kinds"].includes(ed2.cur) && !has(ed2.cur)) ed2.cur = "o";
    if (ed2.pick && !["o", "kinds"].includes(ed2.pick) && !has(ed2.pick)) ed2.pick = null;
    if (ed2.from && !has(ed2.from)) ed2.from = null;
  };
  if (!changes(ed)) { st.bs = null; st.elsewhere = false; ensureBs(); valid(st.bs); return; }
  const was = new Map(ed.orig.steps.map(o => [o._k, o])), now = keyedById(S), nowBy = new Map(now.map(s => [s._k, s]));
  const content = list => JSON.stringify(list.map(s => [s._k, norm(s.name), s.type, ownKeys(s.props).sort().map(k => [k, norm(s.props[k])])]));
  if (content(now) !== content(ed.orig.steps)) st.elsewhere = true;
  const sameIds = now.length === ed.orig.steps.length && now.every(s => was.has(s._k));
  const carry = d => {
    const o = was.get(d._k), n = nowBy.get(d._k), x = clone(n);
    if (norm(d.name) !== norm(o.name)) x.name = d.name;
    if (d.type !== o.type) {
      x.type = d.type; x.props = {};
      Object.keys(n.props || {}).filter(k => k.startsWith("_")).forEach(k => (x.props[k] = n.props[k]));
      ownKeys(d.props).forEach(k => (x.props[k] = d.props[k]));
    } else new Set([...ownKeys(d.props), ...ownKeys(o.props)]).forEach(k => { if (!same((d.props || {})[k], (o.props || {})[k])) x.props[k] = (d.props || {})[k]; });
    if (d._removed) x._removed = true;
    if (sameIds && d._moved) x._moved = true;
    // what is being typed in a time box, and the half of the day it is read in, stay with the step
    ["_tt", "_typing", "_half", "_base"].forEach(f => { if (f in d) x[f] = d[f]; });
    return x;
  };
  let doc;
  if (sameIds) doc = ed.doc.steps.map(d => !was.has(d._k) ? d : nowBy.has(d._k) ? carry(d) : null).filter(Boolean);
  else {
    doc = now.map(n => { const d = ed.doc.steps.find(x => x._k === n._k); return d && was.has(n._k) ? carry(d) : clone(n); });
    ed.doc.steps.forEach((d, i) => { if (!was.has(d._k)) doc.splice(Math.min(i, doc.length), 0, d); });
  }
  ed.orig = {name: B.name || "", steps: now, figs: {}};
  ed.doc = {name: B.name || "", steps: doc, figs: ed.doc.figs || {}};
  settleMoves(ed);
  valid(ed);
  if (!changes(ed)) st.elsewhere = false;
}
/* ---------- commands ---------- */
const failWords = res => res.error === "timeout" ? "CraftBeerPi didn't answer, so it may not have them all" : res.error === "network" ? "no connection, so CraftBeerPi may not have them all" : `CraftBeerPi said no (${res.status})`;
const detailOf = res => (res && res.data && typeof res.data === "object" && typeof res.data.detail === "string" && res.data.detail) || "";
function pressLoad(file, from) {
  const rule = loadRule();
  if (rule.why) return sayAt(from, file, rule.why);
  if (rule.ask) { st.ask = {kind: "load", file, from}; render(); return focusAsk(); }
  doLoad(file, from);
}
async function doLoad(file, from) {
  const r = book(file);
  if (!r || st.pend.load) return;
  const was = st.loaded ? {file: st.loaded.file, at: st.loaded.at} : null;
  st.ask = null; st.pend.load = file; render();
  const g = gen, res = await call("POST", `/recipe/${enc(file)}/brew`);
  if (g !== gen || !st) return;
  delete st.pend.load;
  if (res.ok) {
    st.offer = null; st.bs = null;
    /* said once the steps CraftBeerPi loaded have come, so it can say when it put Heat strike water first; at most
       LOAD_SAY_MS later, as loaded */
    st.loadSay = {file, name: r.name, was, until: Date.now() + LOAD_SAY_MS};
    later(sayLoaded, LOAD_SAY_MS + 20);
    sayLoaded();
    render();
    return;
  }
  const d = detailOf(res);
  if (res.status === 409 && d) return sayAt(from || "col", file, d);
  log(`Loading ${r.name}`, `failed: ${callWhy(res)}`, "bad");
  sayAt(from || "col", file, `Not loaded: ${callWhy(res)}.`);
}
/* LOAD's event line and what a screen reader hears: "Craftbeerpi Test Recipe v4 loaded, with Heat strike water added as
   step 1" where Brew Day's copy starts with the BrewStart LOAD put first and the book's copy has none (addedOnDay).
   Waits for the brew steps of this LOAD: the recipe's, loaded at another time than before (loaded_at), or, from a
   CraftBeerPi that doesn't say when, any change of the steps */
const LOAD_SAY_MS = 3000;
function sayLoaded() {
  const w = st && st.loadSay;
  if (!w) return;
  const L = st.loaded, fresh = !!L && L.file === w.file && (!w.was || w.was.file !== L.file || L.at == null || L.at !== w.was.at);
  if (!fresh && Date.now() < w.until) return;
  st.loadSay = null;
  const added = fresh && addedOnDay(book(w.file)) ? `, with ${nameIn(L.steps[0])} added as step 1` : "";
  log(`${w.name} loaded${added}`, "confirmed", "ok");
  say(`${w.name} loaded onto Brew Day${added}, ready to start.`);
}
function pressUnload() {
  const rule = unloadRule();
  if (rule.why) return sayAt("col", null, rule.why);
  if (rule.ask) { st.ask = {kind: "unload"}; render(); return focusAsk(); }
  doUnload();
}
async function doUnload() {
  if (st.pend.unload) return;
  const n = (st.loaded && st.loaded.name) || "The steps";
  st.ask = null; st.pend.unload = true; render();
  const g = gen, res = await call("POST", "/step2/clear");
  if (g !== gen || !st) return;
  delete st.pend.unload;
  if (res.ok) { st.bs = null; log(`${n} unloaded: Brew Day is brewing by hand`, "confirmed", "ok"); say(`${n} unloaded: Brew Day is brewing by hand.`); render(); return; }
  const d = detailOf(res);
  if (res.status === 409 && d) return sayAt("col", null, d);
  log(`Unloading ${n}`, `failed: ${callWhy(res)}`, "bad");
  sayAt("col", null, `Not unloaded: ${callWhy(res)}.`);
}
/* asked: the question SAVE asked first, answered (the vessel question's MOVE THE HEATING, the held HEAT NOW); SAVE goes
   on only while it still says what SAVE would do */
function save(then, asked) {
  const ed = E();
  if (!ed || !changes(ed) || st.pend.save) return;
  if (st.link === "lost") return toast(PAUSED);
  // a time still being typed counts as left: what can't be read stops SAVE, and is said
  ed.doc.steps.forEach(s => { s._typing = false; });
  const need = needsWhy(ed);
  // waiting for a BrewStart's setting, SAVE goes to it, where its "Needed" line says why; anything else is said under SAVE
  if (need) { render(); return goToNeed(ed) || sayAt("save", null, need); }
  if (st.page === "steps") {
    // a waiting BrewStart that would heat at once: SAVE asks first, naming what happens and why now
    const hn = heatNowOf(ed);
    if (hn && !sameHeat(asked, hn)) { st.hnNote = ""; st.ask = {kind: "heatnow", ...hn, then}; render(); return focusHeatNow(); }
    if (hn) { const was = then; then = () => { focusCtl(hn.k, "StartTime"); if (was) was(); }; }
    const v = vesselMove(ed);
    if (v && !sameMove(asked, v)) { st.ask = {kind: "vessel", ...v, then}; render(); return focusVessel(); }
  }
  return st.page === "steps" ? saveSteps(then) : saveBook(then);
}
/* what SAVE would have a running BrewStart do at once while it waits for its time: heat the HLT now. No time in place
   of its time (CLEAR TIME), a time that has passed, or with Ready by a new time too soon for its heating (tooSoon). SAVE
   asks first, as heat only comes on with a held press (Brew Day's Held Heat Rule): what it heats, and why now (say).
   For a time too soon BrewStart also says why once it heats (its notify_ready_late). With no time it says nothing of
   its own, as at START: the plate says it heats (bsRunNote). Not once it heats or holds the water, which a new time
   doesn't change */
function heatNowOf(ed) {
  for (const s of live(ed)) {
    const o = origOf(ed, s);
    if (!liveBs(s) || !o || !hm((o.props || {}).StartTime) || bsDoing(s) !== "waiting" || !whenChanged(s, o)) continue;
    const at = tod(hm(o.props.StartTime)), by = readyBy(o.props) ? "by" : "at", kettle = nameOf(D.kettles, s.props.Heat_Kettle) || "HLT", w = bsLeft(s.props);
    if (!hm(s.props.StartTime) || (w && w.left <= 0)) return {k: s._k, at, by, say: `BrewStart heats the ${kettle} now, not ${by} ${at}.`};
    const soon = tooSoon(ed, s);
    if (soon) return {k: s._k, at, by, soon: true, say: `BrewStart heats the ${kettle} now: it needs ${soon.need.replace(/\u00a0/g, " ")}, and ${soon.at} is ${soon.away.replace(/\u00a0/g, " ")} away.`};
  }
  return null;
}
// the question before heating now still says what SAVE would do: the same step, for the same reason
const sameHeat = (a, hn) => !!a && !!hn && a.kind === "heatnow" && a.k === hn.k && !!a.soon === !!hn.soon;
/* the question, in Brew Day's words for its HEAT NOW: what happens and why now. HEAT NOW is held for a second, with
   "hold to start" under it, as every press that switches heat on is; KEEP is a tap. Neither has the focus, which goes to
   the words, and a press let go too early is said under them */
function heatNowHTML() {
  const a = st.ask;
  return `<div class="confirm" role="group" aria-labelledby="hn-t" id="ask"><p id="hn-t" tabindex="-1">${esc(a.say)}</p>
    <div class="acts"><button type="button" class="yes hold" data-hold="heatnow"><span class="fill"></span><span class="lb">HEAT NOW</span><small>hold to start</small></button><button type="button" data-yes="keeptime">KEEP ${esc(a.at.toUpperCase())}</button></div>
    <p class="note" id="hn-note" aria-live="polite">${esc(st.hnNote || "")}</p></div>`;
}
// the question in view, the focus on its words rather than on an answer
const focusHeatNow = () => requestAnimationFrame(() => { const a = $("#ask"), p = $("#hn-t"); if (a) a.scrollIntoView({block: "nearest"}); if (p) { p.focus({preventScroll: true}); say(p.textContent); } });
/* KEEP puts Ready by or Start at, the day and the time back as saved, says BrewStart keeps waiting, and saves anything
   else changed, as SAVE was pressed */
function keepTime() {
  const a = st.ask, ed = E(), s = a && stepByKey(a.k), o = s && origOf(ed, s);
  st.ask = null;
  if (!a || !ed) return render();
  if (s && o) { for (const x of ["Timing", "Mode", "StartDate", "StartTime"]) s.props[x] = (o.props || {})[x]; delete s._tt; delete s._typing; }
  toast(`BrewStart keeps waiting: ${a.by === "by" ? "ready by" : "start at"} ${a.at}.`);
  if (changes(ed)) { render(); return save(() => focusCtl(a.k, "StartTime")); }
  render();
  focusCtl(a.k, "StartTime");
}
/* a new vessel for a BrewStart heating (or holding) the water: the one change SAVE asks about first, once, naming what
   happens, as the heating moves from one element to another. Neither answer is the default; MOVE THE HEATING saves
   it with the rest, KEEP THE HLT (its vessel's name) puts the vessel back and saves the rest */
function vesselMove(ed) {
  for (const s of live(ed)) {
    if (!liveBs(s) || bsDoing(s) === "waiting") continue;
    const o = origOf(ed, s), p = s.props || {}, q = (o && o.props) || {};
    if (o && norm(p.Heat_Kettle) !== "" && !same(p.Heat_Kettle, q.Heat_Kettle)) return {k: s._k, from: nameOf(D.kettles, q.Heat_Kettle) || "vessel", to: nameOf(D.kettles, p.Heat_Kettle) || "new vessel"};
  }
  return null;
}
// the vessel question still says what SAVE would do: the same step, from the same vessel to the same one
const sameMove = (a, v) => !!a && !!v && a.kind === "vessel" && a.k === v.k && a.from === v.from && a.to === v.to;
function vesselHTML() {
  const a = st.ask;
  return `<div class="confirm" role="group" aria-labelledby="vs-t" id="ask"><p id="vs-t" tabindex="-1">Heating moves from the ${esc(a.from)} to the ${esc(a.to)}: the ${esc(a.from)}'s element stops and the ${esc(a.to)}'s starts.</p>
    <div class="acts"><button type="button" data-yes="vessel-move">Move the heating</button><button type="button" data-yes="vessel-keep">Keep the ${esc(a.from)}</button></div></div>`;
}
/* the question in view, and focus on its words, not on an answer, as neither is the default */
const focusVessel = () => requestAnimationFrame(() => { const a = $("#ask"), p = $("#vs-t"); if (a) a.scrollIntoView({block: "nearest"}); if (p) p.focus({preventScroll: true}); if (p) say(p.textContent); });
function vesselAnswer(move) {
  const a = st.ask, ed = E();
  st.ask = null;
  if (!a || a.kind !== "vessel" || !ed) return render();
  if (move) { render(); return save(a.then, a); }
  const s = stepByKey(a.k), o = s && origOf(ed, s);
  if (s && o) s.props.Heat_Kettle = (o.props || {}).Heat_Kettle;
  if (changes(ed)) { render(); return save(a.then); }
  render();
  say(`BrewStart keeps heating the ${a.from}.`);
}
const tidy = steps => steps.filter(s => !s._removed).map(s => { const c = {...s, props: clone(s.props || {})}; delete c._moved; delete c._where; delete c._fill; return c; });
/* a removed step has no plate once SAVE has saved the removal: a phone showing it goes back to the steps, where + Heat
   strike water shows where it was the BrewStart */
function leaveGone(ed) {
  const k = ed.pick;
  if (!k || ["o", "r", "kinds", "del"].includes(k) || ed.doc.steps.some(s => s._k === k)) return;
  ed.pick = null;
  if (ed.cur === k) ed.cur = st.page === "steps" ? "o" : "r";
  if (narrow() && st.view === "plate") { st.view = "recipe"; goBack(); }
}
async function saveBook(then) {
  const ed = st.ed, r = book(ed.file);
  if (!r) return;
  const basic = {...(r.basic || {}), name: ed.doc.name, author: ed.doc.author, desc: ed.doc.desc};
  const steps = live(ed).map(s => ({name: s.name, type: s.type, props: clone(s.props || {})}));
  if (figChanges(ed)) {
    basic.mash_numbers = figNumbersSaved(ed);
    /* a MashIn's own copy of a figure changed goes: it reads the recipe's */
    for (const k of Object.keys(ed.doc.figs)) steps.forEach(s => { if (s.type === "MashInStep" && norm(s.props[FIG[k].prop]) !== "") s.props[FIG[k].prop] = ""; });
  }
  st.pend.save = true; render();
  const g = gen, res = await call("PUT", `/recipe/${enc(ed.file)}`, {basic, steps});
  if (g !== gen || !st) return;
  delete st.pend.save;
  const name = ed.doc.name || r.name;
  if (!res.ok) {
    log(`${name}: saving in the Recipe Book`, `failed: ${callWhy(res)}`, "bad");
    sayAt("save", null, `Not saved: ${failWords(res)}.`);
    return;
  }
  ed.doc.steps = tidy(ed.doc.steps);
  leaveGone(ed);
  ed.doc.figs = {}; st.figTxt = null;
  steps.forEach((s, i) => { if (ed.doc.steps[i]) ed.doc.steps[i].props = clone(s.props); });
  ed.orig = clone(ed.doc);
  Object.assign(r, {name: ed.doc.name, author: ed.doc.author, desc: ed.doc.desc, steps: steps.map(s => clone(s)), basic, imported_from: ""});
  log(`${name} saved in the Recipe Book`, "confirmed", "ok");
  say(`${name} saved in the Recipe Book.`);
  st.offer = ed.file;
  render();
  readBook();
  if (then) then();
}
/* SAVE on Brew Steps: each changed step, each removed one, the new order of the steps that were there, then each new
   step at its place, lowest first; so after every call the steps are in a right order, and a refusal partway leaves
   nothing out of place. It stops at the first refusal: what was sent before it stands */
async function saveSteps(then) {
  const ed = st.bs, L = st.loaded, name = (L && L.name) || "Brew Steps";
  /* a BrewStart's day goes with its time (sendDay): a new one, or one whose time or day changed here. One whose When
     settings are as CraftBeerPi has them keeps its day as it is, so a running BrewStart isn't sent a day it didn't have */
  for (const s of live(ed)) {
    const o = origOf(ed, s);
    if (s.type === "BrewStart" && s.props && (!o || ["Mode", "StartDate", "StartTime"].some(k => !same(s.props[k], (o.props || {})[k])))) sendDay(s.props);
  }
  const ops = [];
  /* a running BrewStart's changes go to it through its change_settings (liveBs), only the settings changed: CraftBeerPi
     refuses PUT on a running step */
  for (const s of ed.doc.steps) { const o = origOf(ed, s); if (o && !s._removed) { const c = stepChange(ed, s); if (c.keys.length) ops.push(liveBs(s) ? {kind: "act", s, n: c.keys.length, params: Object.fromEntries(c.keys.map(k => [k, s.props[k] ?? ""]))} : {kind: "put", s, n: c.keys.length}); } }
  for (const s of ed.doc.steps) if (s._removed && origOf(ed, s)) ops.push({kind: "del", s, n: 1});
  const ids = ed.doc.steps.filter(s => origOf(ed, s) && !s._removed).map(s => s._k), was = ed.orig.steps.map(s => s._k).filter(k => ids.includes(k));
  if (ids.join() !== was.join()) ops.push({kind: "order", ids, n: ed.doc.steps.filter(s => s._moved && !s._removed).length || 1});
  live(ed).forEach((s, i) => { if (!origOf(ed, s)) ops.push({kind: "add", s, index: i, n: 1}); });
  /* the recipe's figures last, so mash water is held to the HLT's water as saved with them */
  if (figChanges(ed)) ops.push({kind: "figs", n: figChanges(ed), body: figBody(ed)});
  const total = ops.reduce((n, o) => n + o.n, 0);
  st.pend.save = true; st.elsewhere = false; render();
  const g = gen, body = s => ({name: s.name, type: s.type, props: clone(s.props || {})});
  let done = 0, failed = null;
  for (const op of ops) {
    const res = op.kind === "put" ? await call("PUT", `/step2/${enc(op.s._k)}`, body(op.s))
      : op.kind === "act" ? await call("POST", `/step2/action/${enc(op.s._k)}`, {action: "change_settings", parameter: op.params})
      : op.kind === "del" ? await call("DELETE", `/step2/${enc(op.s._k)}`)
      : op.kind === "order" ? await call("PUT", "/step2/order", {ids: op.ids})
      : op.kind === "figs" ? await call("POST", "/step2/strike/recipe", {...op.body, steps: ed.orig.steps.map(o => o._k)})
      : await call("POST", "/step2/", {...body(op.s), index: op.index});
    if (g !== gen || !st) return;
    if (!res.ok) { failed = {op, res}; break; }
    if (op.kind === "put" || op.kind === "act") { const o = origOf(ed, op.s); o.name = op.s.name; o.type = op.s.type; o.props = clone(op.s.props || {}); }
    else if (op.kind === "del") { ed.doc.steps = ed.doc.steps.filter(x => x !== op.s); ed.orig.steps = ed.orig.steps.filter(x => x._k !== op.s._k); }
    else if (op.kind === "order") { ed.orig.steps = op.ids.map(k => ed.orig.steps.find(o => o._k === k)).filter(Boolean); ed.doc.steps.forEach(x => delete x._moved); }
    else if (op.kind === "figs") { ed.doc.figs = {}; st.figTxt = null; }
    else {
      const saved = res.data && typeof res.data === "object" ? res.data : {}, old = op.s._k, id = saved.id || old;
      op.s._k = id; op.s.id = saved.id; op.s.status = saved.status || "I";
      delete op.s._where; delete op.s._fill;
      ["cur", "pick", "from", "mv"].forEach(f => { if (ed[f] === old) ed[f] = id; });
      ed.orig.steps.splice(op.index, 0, {...clone(op.s)});
    }
    done += op.n;
  }
  delete st.pend.save;
  st.hold = Date.now() + SETTLE_MS;
  later(() => { rebase(); schedule(); }, SETTLE_MS + 20);
  if (!failed) {
    log(`${name}: brew steps saved for this brew`, "confirmed", "ok");
    say(`${name}: brew steps saved for this brew.`);
    leaveGone(ed);
    render();
    /* from Brew Day's BrewStart box: the way back next, in view and focused */
    if (!then && st.fromDay) requestAnimationFrame(() => { const d = $("#dayback"), x = d && d.querySelector("button"); if (d) d.scrollIntoView({block: "nearest"}); if (x) x.focus({preventScroll: true}); });
    if (then) then();
    return;
  }
  const {op, res} = failed, data = res.data && typeof res.data === "object" ? res.data : {};
  let words;
  if (op.kind === "figs" && figWords(data, res.status)) words = figWords(data, res.status);
  else if (op.kind === "put" && res.status === 409 && typeof data.error === "string" && data.error.includes(" ")) words = data.error;
  else if (res.status === 409 && data.error === "steps_changed") { words = "The brew steps were changed on another screen, so the new order wasn't saved. Your changes are still here."; st.elsewhere = true; }
  else if (res.status === 409 && detailOf(res)) words = detailOf(res);
  else if (res.status === 400 && detailOf(res)) { words = detailOf(res); log(`${name}: saving the brew steps`, "failed", "bad"); }
  else { words = `Not saved: ${failWords(res)}.`; log(`${name}: saving the brew steps`, `failed: ${callWhy(res)}`, "bad"); }
  if (done && (res.status === 409 || (res.status === 400 && detailOf(res)))) log(`${name}: ${done} of ${total} changes to the brew steps saved for this brew`, "the rest refused", "bad");
  sayAt("save", null, words);
}
function closeEdit(to) {
  if (dirty()) { st.ask = {kind: "leave", to: to && to.name}; st.leaveTo = to || null; render(); return focusAsk(); }
  leaveEditor(to);
}
function leaveEditor(to) {
  st.ed = null; st.pane = "list"; st.ask = null; st.leaveTo = null;
  if (to && to.file) st.open = to.file;
  if (to && to.route) return apply(to.route);
  if (to && to.href) return goTo(to.href);
  st.view = narrow() ? "recipe" : st.view;
  render();
  goView(true);
}
/* a tab, MORE's list or a button that opens another page: with changes not saved, it asks first */
function goTo(href) {
  const path = String(href || "#/").replace(/^#/, "") || "/";
  if (env.navigate) env.navigate(path);
}
function leaveFor(label, href) {
  st.ask = {kind: "leave", to: label};
  st.leaveTo = {href};
  if (narrow() && st.page === "steps") st.view = "recipe";
  render();
  focusAsk();
}
function setProp(k, label, value) {
  const ed = E();
  if (k === "r") ed.doc[label] = value;
  else {
    const s = stepByKey(k);
    if (!s) return;
    if (label === "name") s.name = value;
    else if (label === "type") {
      // a new kind keeps the settings it shares with the old one: its vessel, probe, temperature, minutes
      const props = value === "BrewStart" ? brewStartProps(E()).props : {...(CAT.START[value] || {})};
      labelsOf(value).forEach(l => { if (norm(s.props[l]) !== "") props[l] = s.props[l]; });
      Object.keys(s.props || {}).filter(x => x.startsWith("_")).forEach(x => (props[x] = s.props[x]));
      s.type = value; s.props = props;
    } else s.props[label] = value;
  }
}
async function readLists() {
  const out = {}, g = gen;
  await Promise.all(FILES.map(async f => {
    const r = await call("GET", `/upload/${f.kind}`, undefined, 10000);
    out[f.kind] = r.ok && Array.isArray(r.data) ? r.data.filter(x => x && x.value != null).map(x => ({value: String(x.value), label: String(x.label ?? x.value)})) : [];
  }));
  if (g !== gen || !st) return;
  st.imp.lists = out;
}
function openImport() {
  if (st.imp.asked) return;
  st.imp.asked = true;
  const g = gen;
  readLists().then(() => { if (g === gen && st) render(); });
  call("GET", "/upload/getpath").then(r => { if (g === gen && st && r.ok && r.data && r.data.path) st.imp.path = String(r.data.path); });
}
/* a file sent as CHOOSE FILE or a drop sends it: kept (200) or not (400, and CraftBeerPi says why in its message) */
async function sendFile(f) {
  if (!f || st.pend.upload) return;
  if (st.link === "lost") return toast(PAUSED);
  st.pend.upload = true; render();
  const fd = new FormData();
  fd.append("File", f);
  let ok = false, why = "";
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 30000);
  try { const res = await fetch("/upload/", {method: "POST", body: fd, cache: "no-store", signal: ctl.signal}); ok = res.ok; if (!ok) why = `CraftBeerPi said no (${res.status})`; }
  catch (e) { why = e && e.name === "AbortError" ? "no answer in 30 s" : "no connection"; }
  finally { clearTimeout(t); }
  if (!st) return;
  delete st.pend.upload;
  if (!ok) { render(); return sayAt("file", null, why.startsWith("CraftBeerPi said no") ? `${f.name} wasn't kept: CraftBeerPi says why in the title bar.` : `${f.name} wasn't sent: ${why}.`); }
  const kind = FILES.find(x => x.ext.test(f.name));
  st.imp.sent = {kind: kind ? kind.kind : "", name: f.name, done: {}};
  st.imp.result = null;
  await readLists();
  if (st) render();
}
/* IMPORT: the recipe goes into the Recipe Book, and the result shows in place, over the list, with its row and LOAD. A
   BeerXML recipe of a name the book has asks first, in its row, before anything changes (importAskHTML): `how` is the
   answer, {update: the book file} or {new: true}, sent with it */
async function doImport(kind, id, label, how) {
  const I = st.imp;
  if (I.busy) return;
  if (!how && kind === "xml" && updates() && sameNamed(label).length) { I.ask = {kind, id, label}; I.result = null; render(); return focusImq(); }
  const before = st.book.some(r => r.name === label && r.imported_from), sent = I.sent && I.sent.kind === kind ? I.sent : null;
  I.busy = {kind, id}; I.result = null; I.ask = null; render();
  const g = gen, res = await call("POST", `/${I.path}/${kind}`, how ? {id, ...how} : {id}, 30000);
  if (g !== gen || !st) return;
  const from = kind === "bf" ? "bf" : "file";
  if (!res.ok) {
    I.busy = null;
    I.result = {ok: false, from, update: !!(how && how.update), why: detailOf(res) || (res.error === "http" ? `CraftBeerPi said no (${res.status}).` : `CraftBeerPi didn't answer: ${callWhy(res)}.`)};
    render();
    return;
  }
  const R = res.data && typeof res.data === "object" ? res.data : {}, name = R.name || label;
  await readBook();
  if (!st) return;
  I.busy = null;
  let file = R.file && book(R.file) ? R.file : null;
  if (!file) { const r = sorted().find(x => x.name === name && x.imported_from) || sorted().find(x => x.name === name); file = r ? r.file : null; }
  I.result = {ok: true, from, kind, id, file, name, replaced: "replaced" in R ? !!R.replaced : before,
    updated: !!R.updated, steps: R.steps === "file" ? "file" : "kept", loaded: !!R.loaded, strike: !!R.strike_water,
    warnings: Array.isArray(R.warnings) ? R.warnings.filter(w => w && (w.title || w.text)) : []};
  if (sent) sent.done[id] = R.updated ? "Updated" : "Imported";
  if (file) st.open = file;
  // the recipe on Brew Day imported again with the file's steps: Brew Day keeps the copy it loaded, so its column
  // offers LOAD AGAIN, as after SAVE (offerHTML; where CraftBeerPi says when it was loaded, by the file's time)
  if (file && isLoaded(file) && (!R.updated || R.steps === "file")) st.offer = file;
  render();
}
async function refreshBf() {
  if (st.imp.bfBusy) return;
  st.imp.bfBusy = true; render();
  const g = gen, res = await call("GET", "/upload/bfupdate/", undefined, 30000);
  if (g !== gen || !st) return;
  st.imp.bfBusy = false;
  if (!res.ok) log("Brewfather's list", `failed: ${callWhy(res)}`, "bad");
  render();
}
/* COPY and + NEW: a name, then the recipe made, and opened for changing */
async function make() {
  const f = $("#nm-in"), nm = norm(f && f.value), copy = st.pane === "copy", from = copy ? book(st.open) : null;
  st.nmValue = f ? f.value : null;
  if (!nm) { sayAt("nm", null, "Give it a name first: the book lists recipes by name."); const n = $("#nm-in"); return n && n.focus(); }
  if (st.pend.make) return;
  st.pend.make = true; render();
  const g = gen, res = copy ? await call("POST", `/recipe/${enc(from.file)}/clone`, {name: nm}) : await call("POST", "/recipe/create", {name: nm});
  if (g !== gen || !st) return;
  delete st.pend.make;
  const id = res.ok && res.data && res.data.id;
  if (!id) { log(copy ? `Copying ${from.name}` : `Adding ${nm}`, `failed: ${callWhy(res) || "no id"}`, "bad"); return sayAt("nm", null, `Not made: ${callWhy(res) || "CraftBeerPi gave no id"}.`); }
  st.nmValue = null;
  log(`${nm} ${copy ? "copied" : "added"} to the Recipe Book`, "confirmed", "ok");
  await readBook();
  if (!st) return;
  st.open = id;
  startEdit(id, copy ? null : "kinds");
  st.view = narrow() ? (copy ? "recipe" : "plate") : st.view;
  render();
  goView(true);
}
async function convertFlySparge(saveAsCopy) {
  const r = st.open && book(st.open);
  if (!r || st.pend.fly) return;
  const inF = D.unit === "F", opts = FLY_RATIOS[inF ? "F" : "C"];
  const cur = opts.includes(st.flyRatio) ? st.flyRatio : opts[1];
  const body = inF
    ? { ratio_qt_lb: cur, save_as_copy: !!saveAsCopy }
    : { ratio_l_kg: cur, save_as_copy: !!saveAsCopy };
  st.pend.fly = r.file;
  render();
  const g = gen, res = await call("POST", `/recipe/${enc(r.file)}/convert-fly-sparge`, body);
  if (g !== gen || !st) return;
  delete st.pend.fly;
  if (!res.ok || !res.data) {
    const why = (res.data && res.data.detail) || callWhy(res);
    log(`Converting ${r.name} to fly sparge`, `failed: ${why}`, "bad");
    return sayAt("fly", null, `Not converted: ${why}`);
  }
  const d = res.data;
  const split = inF ? `${d.mash_gal} gal mash, ${d.sparge_gal} gal sparge` : `${d.mash_l} L mash, ${d.sparge_l} L sparge`;
  log(`${d.name}: converted to fly sparge (${split})`, "confirmed", "ok");
  if (!saveAsCopy && isLoaded(r.file)) st.offer = r.file;
  await readBook();
  if (g !== gen || !st) return;
  if (d.file) st.open = d.file;
  render();
  goView(true);
}
async function delRecipe() {
  const r = st.ed && book(st.ed.file);
  if (!r || st.pend.del) return;
  st.pend.del = true; render();
  const g = gen, res = await call("DELETE", `/recipe/${enc(r.file)}`);
  if (g !== gen || !st) return;
  delete st.pend.del;
  if (!res.ok) { log(`Deleting ${r.name}`, `failed: ${callWhy(res)}`, "bad"); return sayAt("del", null, `Not deleted: ${callWhy(res)}.`); }
  log(`${r.name} deleted from the Recipe Book`, "confirmed", "ok");
  st.book = st.book.filter(x => x !== r);
  st.ask = null; st.ed = null; st.pane = "list"; st.open = null; st.view = "list";
  defaultOpen();
  render();
  goView(true);
  readBook();
}
/* SAVE TO BOOK: CraftBeerPi keeps the steps as a book recipe (replacing the copy they came from, or as a new one) and,
   where it records it, as where the steps on Brew Day came from, so LOAD and UNLOAD know they can be loaded again */
async function toBook(how) {
  const L = st.loaded, r = L && L.file ? book(L.file) : null, c4 = knowsBook();
  let body, nm = L ? L.name : "";
  if (c4) {
    if (how === "replace" && r) body = {file: r.file};
    else {
      nm = norm(($("#tb-name") || {}).value);
      if (!nm) { sayAt("tb", null, "Give it a name first: the Recipe Book lists recipes by name."); const f = $("#tb-name"); return f && f.focus(); }
      body = {name: nm};
    }
  }
  st.ask = null; st.pend.tobook = true; render();
  const g = gen, res = await call("POST", "/step2/savetobook", body);
  if (g !== gen || !st) return;
  delete st.pend.tobook;
  if (!res.ok) { log(`Keeping ${nm || "the steps"} in the Recipe Book`, `failed: ${callWhy(res)}`, "bad"); return sayAt("col", null, `Not kept: ${callWhy(res)}.`); }
  log(how === "replace" && r ? `${r.name} replaced in the Recipe Book` : `${nm || "Brew steps"} saved in the Recipe Book`, "confirmed", "ok");
  render();
  readBook();
}
/* ---------- input ---------- */
function onClick(e) {
  const b = e.target.closest("button, a");
  if (!b || !sr.contains(b)) return;
  const ds = b.dataset;
  // a held press acts once held (holdStart), never on a click
  if ("hold" in ds) return;
  if (b.getAttribute("aria-disabled") === "true") {
    e.preventDefault();
    if (ds.load) return sayAt(ds.from, ds.load, ds.why);
    if ("unload" in ds || "tobook" in ds) return sayAt("col", null, ds.why);
    if ("save" in ds) {
      // SAVE waiting for a BrewStart's setting goes to it, where its "Needed" line says why
      if (!st.pend.save && st.link !== "lost" && needsWhy(E()) && goToNeed(E())) return;
      return sayAt("save", null, ds.why);
    }
    return toast(ds.why || "Not now.");
  }
  // moving a step lasts for one placing: any other command ends it first, as CANCEL would
  const em = E();
  if (em && em.mv && ds.put === undefined && !("mvcancel" in ds) && !ds.move) em.mv = null;
  // choosing the recipe to compare with lasts for one choice, as a move does: any other command ends it
  // (a command that draws nothing new still takes the bar away)
  if (picking() && !ds.cmppick && !("cmpme" in ds) && !("cmpcancel" in ds) && !("clear" in ds) && !("compare" in ds)) {
    st.cmp = null;
    queueMicrotask(() => { if (st && !st.cmp && $("#cmpbar")) render(); });
  }
  if (ds.tabgo) {
    e.preventDefault();
    const href = "#" + (TAB_PATH[ds.tabgo] || "/");
    if (dirty() && !st.pend.save) return leaveFor(ds.tabgo, href);
    return goTo(href);
  }
  if (ds.back) {
    e.preventDefault();
    if (comparing()) return cmpLeave("recipe");
    if (ds.back === "list") { if (st.pane === "edit" && st.ed) return closeEdit(); st.view = "list"; st.pane = "list"; render(); return goBack(); }
    st.view = "recipe"; if (E()) E().pick = null; render(); goBack(); return window.scrollTo(0, 0);
  }
  // COMPARE in the column: the book, to choose the other recipe from, with the bar over it; on a phone, the book's view
  if (ds.flyratio !== undefined) {
    const val = num(ds.flyratio);
    if (val != null) { st.flyRatio = val; render(); }
    return;
  }
  if (ds.flysparge) return convertFlySparge(ds.flysparge === "copy");
  if ("compare" in ds) {
    if (!book(st.open)) return render();
    const was = comparing();
    if (st.cmpPushed) { st.cmpPushed = false; st.pushed = Math.max(0, st.pushed - 1); st.backing = true; window.history.back(); }
    st.cmp = {a: st.open, b: null, only: !!(st.cmp && st.cmp.only)}; st.pane = "list"; st.view = "list"; st.ask = null;
    render();
    if (was && !st.backing) goView(true);
    say(`Comparing ${book(st.open).name} with another recipe: tap COMPARE on the other one.`);
    return requestAnimationFrame(() => { const p = $("#cmpbar .cmd"); if (p) p.focus({preventScroll: true}); if (narrow()) window.scrollTo(0, 0); });
  }
  if (ds.cmppick) { if (!picking() || !book(ds.cmppick)) return render(); return cmpOpen(ds.cmppick); }
  if ("cmpme" in ds) return picking() ? toast("That's the recipe you're comparing. Tap COMPARE on the other one.") : render();
  if ("cmpcancel" in ds) { st.cmp = null; if (narrow()) st.view = "recipe"; return render(); }
  if ("cmpclose" in ds) return cmpLeave(narrow() ? "recipe" : "list");
  if (ds.cmponly !== undefined) {
    if (!st.cmp) return render();
    st.cmp.only = ds.cmponly === "1";
    render();
    const nb = $(`.cmpshow [data-cmponly="${ds.cmponly}"]`);
    if (nb) nb.focus({preventScroll: true});
    return;
  }
  if (ds.open) {
    if (st.pane === "edit" && st.ed && st.ed.file !== ds.open) return closeEdit({file: ds.open, name: (book(ds.open) || {}).name});
    st.open = ds.open; st.autoOpen = false; st.ask = null; st.notes = {}; st.offer = st.offer === ds.open ? st.offer : null;
    if (st.pane !== "edit") st.pane = "list";
    if (narrow()) st.view = "recipe";
    render();
    goView(false);
    if (!narrow()) { const c = $("#col"); c.scrollTop = 0; const sc = $("#steps"); if (sc) sc.scrollTop = 0; }
    return window.scrollTo(0, narrow() ? 0 : window.scrollY);
  }
  if (ds.load) return pressLoad(ds.load, ds.from);
  if (ds.yes) {
    const a = st.ask || {};
    if (ds.yes === "vessel-move" || ds.yes === "vessel-keep") return vesselAnswer(ds.yes === "vessel-move");
    // KEEP on the question before heating now; its HEAT NOW is held (held())
    if (ds.yes === "keeptime") return keepTime();
    if (ds.yes === "load") return doLoad(a.file, a.from);
    if (ds.yes === "unload") return doUnload();
    if (ds.yes === "delete") return delRecipe();
    if (ds.yes === "replace" || ds.yes === "asnew") return toBook(ds.yes);
    if (ds.yes === "save-go" || ds.yes === "drop-go") {
      const to = st.leaveTo, onward = () => (st.page === "book" ? leaveEditor(to) : (st.ask = null, st.leaveTo = null, to && to.href ? goTo(to.href) : render()));
      st.ask = null;
      if (ds.yes === "save-go") { render(); return save(onward); }
      const ed = E();
      if (ed) { ed.doc = clone(ed.orig); ed.mv = null; ed.kinds = false; }
      st.elsewhere = false;
      return onward();
    }
  }
  if ("no" in ds) { st.ask = null; st.leaveTo = null; st.imp.ask = null; return render(); }
  if ("edit" in ds) { if (!startEdit(st.open)) return render(); if (narrow()) st.view = "recipe"; render(); return goView(false); }
  if (ds.go) {
    if (st.page === "book" && st.pane !== "edit") {
      const i = +String(ds.go).replace("i", "");
      if (!startEdit(st.open, ds.go === "r" ? "r" : null)) return render();
      const k = ds.go === "r" ? "r" : st.ed.doc.steps[i] ? st.ed.doc.steps[i]._k : "r";
      if (narrow()) st.view = "recipe";
      render();
      if (!narrow()) goView(true);
      return requestAnimationFrame(() => jump(k));
    }
    if (st.page === "steps") ensureBs();
    // on Brew Steps, a BrewStart still to come or running opens at When, the focus in its time box
    const gs = st.page === "steps" ? stepByKey(ds.go) : null;
    if (gs && gs.type === "BrewStart" && !gs._removed && (!gs.status || gs.status === "I" || gs.status === "A")) return showWhen(ds.go);
    return jump(ds.go);
  }
  if ("close" in ds) return closeEdit();
  if ("copy" in ds) { st.pane = "copy"; st.view = "plate"; st.nmValue = null; render(); goView(false); const f = $("#nm-in"); if (f) { f.focus(); f.select(); } return; }
  if ("new" in ds) { st.pane = "new"; st.view = "plate"; st.nmValue = null; render(); goView(false); const f = $("#nm-in"); if (f) f.focus(); return; }
  if ("list" in ds) { st.pane = "list"; st.view = "list"; st.ed = null; render(); return goBack(); }
  if ("make" in ds) return make();
  if ("addstep" in ds) {
    ensureBs();
    const ed = E();
    if (!ed) return;
    ed.kinds = true; ed.from = ed.cur; ed.pick = "kinds"; ed.landKinds = true;
    if (narrow()) st.view = "plate";
    render(); ed.landKinds = false;
    goView(false);
    const p = $("#p-kinds");
    if (p && !narrow()) { if (wide()) $("#pane").scrollTop = p.offsetTop - $("#pane").offsetTop - 8; else p.scrollIntoView(); }
    return;
  }
  if ("kindsClose" in ds) { const ed = E(); ed.kinds = false; ed.from = null; ed.pick = null; if (narrow()) { st.view = "recipe"; render(); return goBack(); } return render(); }
  if (ds.kind) {
    const ed = E(), pl = naturalPlace(ed, ds.kind), s = newStep(ds.kind);
    insertAt(ed, s, pl.at); s._where = pl.where;
    ed.kinds = false; ed.from = null; ed.cur = s._k;
    render();
    return requestAnimationFrame(() => jump(s._k));
  }
  // + BrewStart, over step 1 of a recipe without one: added first, filled in, its time to set
  if ("bsadd" in ds) {
    if (st.page === "book" && st.pane !== "edit" && !startEdit(st.open)) return render();
    addBrewStart();
    return;
  }
  // MOVE: the step is marked, and PUT IT HERE shows between the steps; one tap there puts it, however far
  if (ds.move) {
    const ed = E(), s = stepByKey(ds.move), wasPlate = narrow() && st.view === "plate";
    ed.mv = ds.move; ed.kinds = false; ed.cur = ds.move;
    if (narrow()) { st.view = "recipe"; ed.pick = null; }
    render();
    if (wasPlate) goBack();
    say(`Moving ${nameIn(s)}. PUT IT HERE is between the steps, with FIRST and LAST above them. CANCEL leaves it where it is.`);
    return requestAnimationFrame(() => { const c = $(`#c-${CSS.escape(ds.move)}`); if (c) c.scrollIntoView({block: narrow() ? "center" : "nearest"}); });
  }
  if (ds.put !== undefined) {
    const ed = E(), s = ed && ed.mv ? stepByKey(ed.mv) : null;
    if (!s) return;
    moveTo(ed, s, +ds.put);
    if (origOf(ed, s)) s._moved = true;
    delete s._where;
    settleMoves(ed); ed.mv = null; ed.cur = s._k;
    render();
    say(`${nameIn(s)} moved: it is step ${live(ed).indexOf(s) + 1} now.`);
    return requestAnimationFrame(() => { if (!narrow()) return jump(s._k); const c = $(`#c-${CSS.escape(s._k)}`); if (c) c.scrollIntoView({block: "center"}); });
  }
  if ("mvcancel" in ds) { const ed = E(), k = ed.mv; ed.mv = null; render(); return k && !narrow() ? requestAnimationFrame(() => jump(k)) : undefined; }
  if (ds.remove) {
    const ed = E(), s = stepByKey(ds.remove);
    if (!origOf(ed, s)) ed.doc.steps = ed.doc.steps.filter(x => x !== s); else s._removed = true;
    return render();
  }
  if (ds.unremove) { const s = stepByKey(ds.unremove); delete s._removed; return render(); }
  // CLEAR TIME: no time, so the step heats as soon as it starts; a change like any other, which SAVE sends and UNDO
  // puts back. The focus goes to the emptied box, as the button goes with the time
  if (ds.cleartime) {
    const k = ds.cleartime, s = stepByKey(k);
    if (!s) return;
    setProp(k, "StartTime", ""); delete s._tt; delete s._typing;
    render(); return focusCtl(k, "StartTime");
  }
  // AM or PM: the time moves to that half of the day, and a time typed next without one is read in it
  if (ds.half) {
    const s = stepByKey(ds.s);
    if (!s) return;
    const t = hm(s.props[ds.p]);
    s._half = s._base = ds.half;
    if (t) setProp(ds.s, ds.p, `${pad2(+t.slice(0, 2) % 12 + (ds.half === "pm" ? 12 : 0))}${t.slice(2)}`);
    else if (norm(s._tt)) { const r = parseTypedTime(s._tt, ds.half, {format: clockFmt()}); if (r) setProp(ds.s, ds.p, r); }
    render();
    const nb = $(`#${CSS.escape(`i-${ds.s}-${ds.p}-half`)} [data-half="${ds.half}"]`);
    if (nb) nb.focus({preventScroll: true});
    return keepWhenInView(ds.s);
  }
  if (ds.set !== undefined && b.closest(".seg")) {
    // BrewStart's lit day, where it has none, is the day it takes already (bsDay): a tap on it changes nothing
    if (ds.p === "Mode" && b.getAttribute("aria-checked") === "true") return;
    setProp(ds.s, ds.p, ds.set); const id = b.closest(".seg").id; render(); const nb = $(`#${CSS.escape(id)} [data-set="${CSS.escape(ds.set)}"]`); if (nb) nb.focus({preventScroll: true});
    /* READY BY or START AT, TODAY, TOMORROW or DATE change the time in words: it stays in view */
    const sk = ds.s && ds.s !== "r" ? stepByKey(ds.s) : null;
    if (sk && sk.type === "BrewStart" && (ds.p === "Timing" || ds.p === "Mode")) keepWhenInView(ds.s);
    return;
  }
  if (ds.figundo) { st.figTxt = null; setFig(E(), ds.figundo, null); return render(); }
  if (ds.figuse) { st.figTxt = null; setFig(E(), ds.figuse, num(ds.v)); render(); const n = $(`#fig-${CSS.escape(ds.figuse)}`); if (n) n.focus({preventScroll: true}); return; }
  if (ds.undo) {
    const ed = E(), k = ds.undo, label = ds.p;
    if (k === "r") ed.doc[label] = ed.orig[label];
    else { const s = stepByKey(k), o = origOf(ed, s); delete s._tt; delete s._typing; if (label === "name") s.name = o.name; else if (label === "type") { s.type = o.type; s.props = clone(o.props); } else s.props[label] = (o.props || {})[label]; }
    render();
    return focusCtl(k, label);
  }
  if ("undoall" in ds) { st.figTxt = null; const ed = E(); ed.doc = clone(ed.orig); ed.kinds = false; ed.mv = null; st.elsewhere = false; log(st.page === "steps" ? "Brew Steps: changes put back" : `${ed.doc.name}: changes put back`, "done", "ok"); return render(); }
  if ("save" in ds) return save();
  if (ds.rmadd) { const s = stepByKey(ds.s), i = +ds.rmadd; s.props[`Hop_${i}`] = null; s.props[`Hop_${i}_text`] = null; return render(); }
  if (ds.addadd) {
    const s = stepByKey(ds.addadd);
    for (let i = 1; i <= 6; i++) if (num(s.props[`Hop_${i}`]) == null && norm(s.props[`Hop_${i}_text`]) === "") { s.props[`Hop_${i}`] = 0; s.props[`Hop_${i}_text`] = ""; render(); const f = $(`#i-${CSS.escape(s._k)}-Hop_${i}`); if (f) { f.focus(); f.select(); } return; }
    return;
  }
  if ("del" in ds) { st.ask = {kind: "delete"}; render(); return focusAsk(); }
  if ("unload" in ds) return pressUnload();
  if ("tobook" in ds) { st.ask = {kind: "tobook"}; render(); const f = $("#tb-name"); if (f) { f.focus({preventScroll: true}); f.select(); } else focusAsk(); return; }
  if ("import" in ds) { st.pane = "import"; st.view = "plate"; st.imp.result = null; openImport(); render(); return goView(false); }
  if ("choose" in ds) { if (fileIn) { fileIn.value = ""; fileIn.click(); } return; }
  if (ds.imp) { const x = ((st.imp.lists || {})[ds.ik] || []).find(r => r.value === ds.imp); return doImport(ds.ik, ds.imp, x ? x.label : ""); }
  if (ds.imq) { const a = st.imp.ask; st.imp.ask = null; if (!a) return render(); return doImport(a.kind, a.id, a.label, ds.imq === "new" ? {new: true} : {update: ds.file}); }
  if ("bfre" in ds) return refreshBf();
  if (ds.bfimp) { const x = D.bf.find(r => String(r.value) === ds.bfimp); return doImport("bf", ds.bfimp, x ? String(x.label) : ""); }
  if ("clear" in ds) { st.q = ""; render(); const q = $("#q"); return q && q.focus(); }
}
// a tab or MORE's list in the frame: the capture phase, so the frame's own handling and the link wait for the answer
function onFrameClick(e) {
  if (!st || !host || !e.target.closest) return;
  /* choosing the recipe to compare with ends at any command in the frame too, as at any other on the page; a tab
     already open draws nothing new, but still takes the bar away */
  const any = e.target.closest("button, a");
  if (picking() && any && !host.contains(any)) { st.cmp = null; schedule(); }
  const a = e.target.closest(".tabs a, #bd-more a");
  if (!a || a.getAttribute("aria-current") === "page" || ["More", "BrewScribe"].includes(a.dataset.tab)) return;
  if (!dirty() || st.pend.save) return;
  e.preventDefault();
  e.stopPropagation();
  if (env.frame && a.closest("#bd-more")) env.frame.closeMore();
  const label = (a.querySelector(".long") || a).textContent.trim();
  leaveFor(label.replace(/\b\w/g, c => c.toUpperCase()), a.getAttribute("href"));
}
function onUnload(e) {
  if (!st || !dirty()) return;
  e.preventDefault();
  e.returnValue = "";
}
function onInput(e) {
  const f = e.target;
  if (f.id === "q") { st.q = f.value; return render(); }
  if (f.id === "bq") { st.imp.bq = f.value; return render(); }
  if (f.id === "nm-in") { st.nmValue = f.value; return; }
  if (f.id === "tb-name" || f === fileIn) return;
  if (f.dataset.fig) return figInput(f);
  const k = f.dataset.s, label = f.dataset.p;
  if (!k || !label || f.tagName === "SELECT") return;
  if (f.classList.contains("tmbox")) {
    // read as it's typed, in the half of the day the box showed as typing began (_base); AM and PM follow the time
    const s = stepByKey(k);
    if (!s) return;
    const base = s._base || (hm(s.props[label]) ? halfOfDay(hm(s.props[label])) : s._half || "am");
    const r = norm(f.value) === "" ? "" : parseTypedTime(f.value, base, {format: clockFmt()});
    s._tt = f.value; s._typing = true;
    setProp(k, label, r || "");
    if (r) s._half = halfOfDay(r);
    render();
    return keepWhenInView(k);
  }
  if (f.tagName === "TEXTAREA") {
    const v = f.value.replace(/(\r\n|\r|\n)+/g, " ");
    if (v !== f.value) f.value = v;
    f.style.height = "auto"; f.style.height = f.scrollHeight + 2 + "px";
  }
  setProp(k, label, f.value);
  render();
  if (label === "StartDate") keepWhenInView(k);
}
/* a figure's box typed in: the mash water or the grain weight. What is typed stays in its box as typed until it is left
   (figTxt); blank or not a number more than 0 is no change */
function figInput(f) {
  const ed = E(), k = f.dataset.fig, v = num(f.value);
  st.figTxt = {[k]: f.value};
  setFig(ed, k, v != null && v > 0 ? v : null);
  render();
}
function onChange(e) {
  const f = e.target;
  if (f === fileIn) { const file = f.files && f.files[0]; if (file) sendFile(file); return; }
  if (f.classList && f.classList.contains("tmbox")) return settleTime(f);
  if (f.dataset) sayStrike(f);
  if (f.tagName !== "SELECT" || !f.dataset.s) return;
  setProp(f.dataset.s, f.dataset.p, f.value);
  const id = f.id;
  render();
  const n = $("#" + CSS.escape(id));
  if (n) n.focus({preventScroll: true});
}
/* a time box once left, or on Enter: a time it read shows as it reads it ("7" becomes "7:00"); what it couldn't read
   stays as typed, and is said */
function settleTime(f) {
  const s = stepByKey(f.dataset.s);
  if (!s || !s._typing) return;
  s._typing = false;
  const t = hm(s.props[f.dataset.p]);
  if (t) { f.value = formatTimeOfDay(t, {format: clockFmt(), ampm: false}); s._tt = f.value; }
  render();
}
// a time typed next is read in the half of the day the box shows as typing begins
function onFocusIn(e) {
  const f = e.target;
  if (!f || !f.classList || !f.classList.contains("tmbox")) return;
  const s = stepByKey(f.dataset.s), t = s && hm(s.props[f.dataset.p]);
  if (s) s._base = t ? halfOfDay(t) : s._half || "am";
}
function onFocusOut(e) {
  const f = e.target;
  if (f && f.dataset && f.dataset.fig && st.figTxt) { st.figTxt = null; render(); return; }
  if (f && f.classList && f.classList.contains("tmbox")) settleTime(f);
}
function onKey(e) {
  const t = (e.composedPath && e.composedPath()[0]) || e.target;
  if (!t || (t !== document.body && t !== document.documentElement && !sr.contains(t) && t !== host)) return;
  // HEAT NOW held with Space or Enter, as by pointer
  const hl = t.closest ? t.closest("[data-hold]") : null;
  if (hl && (e.key === " " || e.key === "Enter")) { e.preventDefault(); if (!e.repeat) { holdKey = true; holdStart(hl); } return; }
  if (t.tagName === "TEXTAREA" && e.key === "Enter" && !e.isComposing) e.preventDefault();
  if (e.key === "Escape") {
    holdEnd(false);
    if (t.id === "q" && st.q) { st.q = ""; t.value = ""; return render(); }
    if (E() && E().mv) { E().mv = null; return render(); }
    if (picking()) { st.cmp = null; if (narrow()) st.view = "recipe"; return render(); }
    // the question before heating now closes, sending nothing, the focus back in the time box
    if (st.ask) { const a = st.ask; st.ask = null; st.leaveTo = null; render(); if (a.kind === "heatnow") focusCtl(a.k, "StartTime"); }
    if (st.imp.ask) { st.imp.ask = null; render(); }
  }
  if (t.getAttribute && t.getAttribute("role") === "radio" && /^Arrow(Left|Right|Up|Down)$/.test(e.key)) {
    e.preventDefault();
    const rs = $$("[role=radio]", t.closest(".seg")), i = rs.indexOf(t), nx = rs[(i + (/Right|Down/.test(e.key) ? 1 : rs.length - 1)) % rs.length];
    nx.focus(); nx.click();
  }
}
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
    if (!hold) return;
    const what = hold.el.dataset.hold;
    swallow = !hold.key; el.classList.remove("holding"); hold = null;
    held(what);
  }, HOLD_MS)};
}
function holdEnd(early) {
  if (!hold) return;
  const el = hold.el;
  clearTimeout(hold.timer); el.classList.remove("holding"); hold = null;
  const n = early && st && sr ? $("#hn-note") : null;
  if (n) { st.hnNote = "Keep holding for one second. Heat only comes on with a held press."; n.textContent = st.hnNote; }
}
// HEAT NOW held: SAVE goes on with the question it answers
function held(what) {
  if (!st || what !== "heatnow" || !st.ask || st.ask.kind !== "heatnow") return;
  const a = st.ask;
  st.ask = null;
  save(a.then, a);
}
function onPointerDown(e) {
  const el = e.target.closest ? e.target.closest("[data-hold]") : null;
  if (!el || e.button !== 0) return;
  // no focus on a pointer press: the focus ring is for the keyboard
  e.preventDefault();
  try { el.setPointerCapture(e.pointerId); } catch (_) { /* a pointer already gone */ }
  holdKey = false; holdStart(el);
}
function onPointerUp() { holdEnd(true); if (swallow) setTimeout(() => { swallow = false; }, 0); }
const onPointerCancel = () => holdEnd(false);
function onSwallow(e) { if (swallow) { e.stopPropagation(); e.preventDefault(); } }
function onContext(e) { if (e.target.closest && e.target.closest("[data-hold]")) e.preventDefault(); }
function onKeyUp(e) { if (holdKey && (e.key === " " || e.key === "Enter")) { e.preventDefault(); holdKey = false; holdEnd(true); } }
/* a file dropped on the drop area is sent as CHOOSE FILE sends one */
const dropOf = e => e.target && e.target.closest && e.target.closest("#drop");
function onDragOver(e) { const d = dropOf(e); if (!d) return; e.preventDefault(); d.classList.add("over"); }
function onDragLeave(e) { const d = dropOf(e); if (d) d.classList.remove("over"); }
function onDrop(e) { const d = dropOf(e); if (!d) return; e.preventDefault(); d.classList.remove("over"); const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) sendFile(f); }
let lastNarrow = null;
function onResize() { if (!st) return; const n = narrow(); if (n !== lastNarrow) { lastNarrow = n; render(); } else { applyView(); grow(); fitPinned(); } }
const onScroll = () => requestAnimationFrame(spy);

/* ---------- the page ---------- */
// el: the frame's host for the page (screen.js, page "recipes" or "brewsteps"). o.frame: the frame (log, say, toast,
// closeMore). o.navigate(path, options): open a page, or change the address. o.mode: "book" or "steps"
export function createRecipes(el, o = {}) {
  if (st) teardown();
  const myGen = ++gen;
  host = el; env = o; timers = [];
  // the frame's rules go in once and stay: they are scoped to html[data-page=recipes] and [data-page=brewsteps], so they
  // rest while neither is on
  if (!document.getElementById("rc-style")) {
    const s = document.createElement("style");
    s.id = "rc-style";
    s.textContent = FRAME_CSS;
    document.head.appendChild(s);
  }
  fresh();
  sr = host.shadowRoot || host.attachShadow({mode: "open"});
  sr.innerHTML = `<style>${RECIPES_CSS}${OWN_CSS}</style><main class="main" id="main" data-view="list">
    <div class="tool" id="tool"></div>
    <aside class="col" id="col" aria-label="Recipe"></aside>
    <section class="pane" id="pane" aria-label="Recipe Book"><div id="work"></div></section>
  </main><div class="savebar" id="savebar" hidden></div><input type="file" id="file-input" accept=".xml,.json,.sqlite" hidden>`;
  fileIn = $("#file-input");
  const on = (t, k, f, x) => { t.addEventListener(k, f, x); off.push(() => t.removeEventListener(k, f, x)); };
  on(sr, "click", onSwallow, true);
  on(sr, "click", onClick);
  on(sr, "input", onInput);
  on(sr, "change", onChange);
  on(sr, "focusin", onFocusIn);
  on(sr, "focusout", onFocusOut);
  on(document, "keydown", onKey);
  on(document, "keyup", onKeyUp);
  on(sr, "pointerdown", onPointerDown);
  on(document, "pointerup", onPointerUp);
  on(document, "pointercancel", onPointerCancel);
  on(sr, "contextmenu", onContext);
  on(sr, "dragover", onDragOver);
  on(sr, "dragleave", onDragLeave);
  on(sr, "drop", onDrop);
  on($("#pane"), "scroll", onScroll, {passive: true});
  on(window, "scroll", onScroll, {passive: true});
  on(window, "resize", onResize);
  if (window.visualViewport) on(window.visualViewport, "resize", onKeyboard);
  on(document, "click", onFrameClick, true);
  on(window, "beforeunload", onUnload);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (gen === myGen && st) grow(); });
  // CraftBeerPi's clock: drawn again as it becomes known, as its minute turns and as its speed changes (+ BrewStart, the
  // time in words, the clock in BrewStart's When settings)
  let clockKey = null;
  const clockTick = setInterval(() => {
    if (gen !== myGen || !st) return;
    const d = cbNow(), key = d ? `${isoOf(d)} ${hhmmOf(d)} ${brewScale()}` : "";
    if (key !== clockKey) { clockKey = key; schedule(); }
  }, 1000);
  off.push(() => clearInterval(clockTick));
  lastNarrow = narrow();
  render();
  readBook();
  return {
    update(d) { if (gen === myGen && st && d) intake(d); },
    route(r) { if (gen === myGen && st && r) route(r); },
    // how many changes aren't saved yet, for a test or a question before leaving
    unsaved() { return gen === myGen && st ? changes(E()) : 0; },
    destroy() { if (gen === myGen) teardown(); }
  };
}
function teardown() {
  off.forEach(f => f());
  off = [];
  timers.forEach(clearTimeout);
  timers = [];
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
  const app = host && host.closest(".app");
  if (app) app.removeAttribute("data-dirty");
  if (sr) sr.innerHTML = "";
  host = null; sr = null; fileIn = null; st = null; env = {}; D = null;
  gen++;
}
