// The brew-day screen.
//
// It must look identical to the brew-day mockup, not a rough likeness, so this is the mockup's own code
// (design/brewday/brew-day.js, layout B): the same functions write the same markup, styled by the mockup's
// own stylesheet (brewday.css, generated from it) and drawn by its own rig drawing (rig.js). cbpi-testbench's
// test_ui_brewday_identity.py compares the two pictures, moment by moment and screen size by size.
//
// What is different from the mockup:
// - The drawing code reads M (what stays put through a brew day: the recipe, which switch is which) and st
//   (this moment) where the mockup reads its globals. With ?demo=<moment> (demo.js lists them) both come from the
//   mockup's demo data (demo.js) and commands are simulated exactly as in the mockup. Otherwise they come from
//   CraftBeerPi (live.js), and commands go to it (api.js).
// - The boil kettle is the mockup's proposed one (?bk=power) while it runs the new BoilPower (M.BKNEW: it declares
//   set_boil_at, from 0.0.3.post7), and the mockup's today's one (?bk=today) with an older BoilPower, whose target
//   is where its boil starts. The demo always shows the proposed one.
// - Its MANUAL is the mockup's (BOIL-MANUAL.md: by hand at the boil power, HAND in the window, the steps kept, MAN
//   boxed where AUTO is usual) while BoilPower declares heat_by_hand_at_boil_power (M.BKHAND, from 0.0.3.post13); with
//   an older one, which heats by hand at the element's own level, MANUAL stays as before (?bkman=today).
// - From the boil's start the drawing is the mockup's ?wp=chill: the wort pump at the
//   boil kettle, on a short loop through the chiller. The mockup's other options for it aren't offered.
// - A command says at its own button whether it worked. One that fails, or gets no answer in 5 s, turns its
//   button red and raises an alarm in the title bar; it is never silently dropped.
// - The regions are patched in place, not rewritten (morph), so readings that change every second do not
//   take a button's focus, a held press or a half-typed target with them.
// - Text from CraftBeerPi (step, hop and recipe names, prompts) is escaped, and the degree sign follows
//   TEMP_UNIT.
// - Heat still needs a held press when a failed "on" is tried again, and a held press is not sent if the
//   button changed under the finger.
// - The timers are CraftBeerPi's, up to four, kept on
//   its brewing clock so every screen shows the same ones (M.TIMERS: it has them; with an older CraftBeerPi the screen
//   keeps its one rest timer). The names to pick for a timer are its BREWDAY_TIMER_NAMES setting, read from the settings so
//   a new list shows at once. A timer's own time is minutes and seconds, from a second to 300 minutes. A timer's alarm is
//   CraftBeerPi's kept prompt, which the title bar shows with its one button, OK. SOUND is this browser's own, kept on this
//   device. Pressing SOUND while it says TAP TO ALLOW allows it and leaves it on; on a phone a finger counts as it lifts.
// - A question's line in the event log says "waiting for you", in amber, only while CraftBeerPi waits for its answer; then
//   the same line says "answered", "no longer needed" or, where the page can't tell which (opened later, or after the
//   connection came back), "no longer waiting". Live, the line
//   keeps the question's CraftBeerPi id to find it by; the mockup's lines have none, so it finds them by their words.
// - What arrives together is logged in the order it happened: questions gone, a step's last words, the steps' lines, then
//   the rest of what CraftBeerPi said, so the event line ends on what it led to. A warning's line is amber only while the
//   warning waits in the title bar for OK. The mockup has
//   neither: its presses log in that order themselves, and it has no warnings without buttons. Live, what a step's
//   change set going can also reach the screen just before the change itself; its line goes before that (logStep).
// - A question answered on another screen gets one short line, in the words an answer here logs, "from another
//   screen", as its own line says "answered": the question isn't logged again. It names the button pressed when
//   CraftBeerPi says which; a SpargeStep's question gets
//   none, as its step's "sparge started" line is its answer. The mockup has no other screen, so this is live only.
// - A reset on another screen (the Brew Steps page's, or another Brew Day's) gets one line, "Recipe reset to step 1",
//   "from another screen". Live only, as above.
// - The versions' line says what is really running: this bundle's release number, commit and build time, stamped in
//   as it is built (config-overrides.js), and CraftBeerPi's from GET /system/. The demo shows the mockup's made-up ones.
// - The title bar shows the most urgent thing waiting, then "· N more waiting": no connection, a command that failed
//   and CraftBeerPi's errors; a timer that has run out; what the brew
//   needs (a question CraftBeerPi sends as a warning or an error, or the current step's own); warnings without buttons;
//   then everything else, which holds nothing up (BrewScribe's reminders, Check mash pH, Brewing Complete). Oldest first
//   within each. It beeps twice only when something that has just arrived takes the title bar: not when one moves up
//   after an answer, nor for one arriving behind another, nor for the questions already waiting as a page opens. A
//   question already waiting as the screen opens inside the app gets its line, as on a page loaded afresh. The demo's
//   moments have one alert at a time and beep as the mockup does, so this is live only.
// - The mash pH's RECORD pH (design/brewday/PH-ENTRY.md) asks the real BrewScribe, on CraftBeerPi's own address. Its OK
//   is the reminder's own CraftBeerPi button; one that fails turns OK red, "tap to try again", under the reminder,
//   rather than raising the title bar's alarm, which would take the reminder's place. While the connection is lost the
//   title bar says so in the reminder's place: what was typed in the pH box stays, and comes back with the reminder.
// - The boil kettle's steam condenser (design/brewday STEAM-SLAYER.md) is drawn where the Hardware page has one fitted on
//   the boil kettle, its mister set by hand, or switched where steps_boil_actor names its actor; the drawing's name is the
//   kettle's condenser_name. A mister set by hand is shown from what the boil step keeps (the lid reminder's DONE, the
//   turn-off reminder's DONE), and CraftBeerPi's two reminders are told by their kind, not their words. ALL OFF switches
//   a switched mister off too, as CraftBeerPi keeps it on after the boil until the wort has cooled.
// - The liquid in each vessel (design/brewday LEVELS.md) shows while CraftBeerPi's BREWDAY_LEVELS isn't No (Yes is its
//   default), where the mockup has it behind ?levels=tint; off, nothing is drawn and BrewScribe is asked only for a
//   reminder, as before. Its figures are CraftBeerPi's: BrewStart's water, the mash water and the grain from the strike
//   water helper, the sparge water and the boil volume from the recipe's mash numbers, each kettle's capacity and least
//   water from the Hardware page; where one is missing, the vessel it decides shows nothing rather than a guess.
//   CraftBeerPi has no volume after the boil yet, so from the boil's start the boil kettle keeps the boil volume, said
//   as before the boil-off. Once the strike water has moved, the HLT is CraftBeerPi's own figure, the water it was
//   given less the strike water, not a strike water volume read in BrewScribe worked forward, as the mockup has it.
//   There are no level sensors yet.
// - The warnings about liquid levels are said while CraftBeerPi's WATER_LEVEL_WARNINGS isn't No (Yes is its default):
//   with the recipe's strike Brew Day's is MIN in the drawing alone, the lines on the HLT's water being said on Brew
//   Steps, where the water is changed. No, for a brew day where the
//   brewer watches the vessels himself, shows none of them; nothing else changes, and nothing was ever refused.
// - The mash tun's probes (design/brewday BUILD-NOTES, "The mash tun's probes") are the mash tun's kettle fields, where
//   the mockup has ?probes=: where its control probe sits (probe_at, the HERMS outlet when blank) and an info-only probe
//   (info_sensor), drawn as a tag at the other place, a fourth row in COMPARE PROBES and a line on a phone, with its
//   sensor's reading. Nothing here reads it for anything but showing it. The demo takes ?probes= as the mockup does.
import { rigSVG, RIG_H, RIG_ST, rigGeom, r1 } from "./rig";
import * as DEMO from "./demo";
import * as SWD from "./strike-demo";
import { api, why as failWhy } from "./api";
import { model, num, parseLeft, bookLine, isHerms, unitText, ROLES, cfg, timerNames, recipeWater, waterLacks, pastWater, brewWords, bsHoldWords, inWords, durWords, GAL_L, hltWater, HSW, BS_NOWATTS_SAVED, BS_NOWATTS_ASK, bsNoWattsWhere } from "./live";
import { play as playSound, playChime, soundOf, DEFAULT_SOUND, SOUNDS } from "./alarm";
import { GSPANS, GSAY, graphHTML, graphSVG, graphETA } from "./graphs";
import { createHistory } from "./history";
import { settingsClockFormat, formatTimeOfDay, timeParts, parseTypedTime, TWELVE_HOUR, TWENTY_FOUR_HOUR } from "../util/timefmt";
import { clearKeyboard } from "../util/keyboard";
import { leastWater, volText, KG_PER_LB, hltFill, leastFrom } from "../util/mashwater";
import { strikeCut } from "../util/strike";
// As text, exactly as written (config-overrides.js): the CSS pipeline would rewrite the mockup's colours.
import BREWDAY_CSS from "./brewday.css";
import EXTRA_CSS from "./brewday-extra.css";

/* ---------- helpers ---------- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
/* CraftBeerPi's messages that have several facts or steps come as a list (core 4.7.7.post110): lines joined by "\n", the
   first the lead and each later one an item, with no bullet in the words. Brew Day draws the lead, then the items as a
   bulleted list (msgHTML, its escaping e); a message of one line is drawn as it always was. On one line, in the event
   line and what a screen reader hears, the lines run on (msgFlat) */
const msgLines = t => String(t).split("\n");
/* in the title bar a number keeps its unit on its line where a message wraps: "168 °F", "60 min", "7:00 AM" */
const keepUnits = t => String(t).replace(/(\d) (?=(?:°[FC]|%|gal|qt|L|oz|lb|g|min|AM|PM)(?![A-Za-z]))/g, "$1\u00a0");
const msgFlat = t => String(t).replace(/\n/g, " ");
const msgHTML = (t, cls, e = x => x) => { const [lead, ...items] = msgLines(t); return items.length ? `${e(lead)}<ul class="${cls}">${items.map(i => `<li>${e(i)}</li>`).join("")}</ul>` : e(lead); };
const f1 = n => n == null ? "– –" : n.toFixed(1);
const pad = n => String(n).padStart(2, "0");
const mmss = s => `${Math.floor(s / 60)}:${pad(s % 60)}`;
const hhmm = t => `${pad(Math.floor(t / 3600) % 24)}:${pad(Math.floor(t / 60) % 60)}`;
/* a time of day as CraftBeerPi or a plugin writes it, in minutes from midnight: "05:53" or "17:53", or on CraftBeerPi's
   12-hour clock (CLOCK_FORMAT) "5:53 AM" or "5:53 PM", 12 AM being midnight; null for anything else */
function clockMin(x) {
  const m = /^\s*(\d{1,2}):(\d{2})(?:\s?([AP])M)?\s*$/i.exec(String(x ?? ""));
  if (!m) return null;
  const h = +m[1], mi = +m[2], ap = m[3] ? m[3].toUpperCase() : "";
  if (mi > 59 || (ap ? h < 1 || h > 12 : h > 23)) return null;
  return ((ap ? h % 12 + (ap === "P" ? 12 : 0) : h) * 60) + mi;
}
const hhmmss = t => `${hhmm(t)}:${pad(t % 60)}`;
const PAUSED = "No connection. Controls are paused.";
const WAIT = "Waiting for CraftBeerPi to answer.";
/* held before the boil, CraftBeerPi takes NEXT as "start the boil" (StepController.next, with nothing active), which would
   put heat on with two taps, so NEXT STEP is greyed and says how to start it */
const HELD_NEXT = "The boil is waiting. Hold START here, or START THE BOIL at the top.";
/* a recipe with nothing running and nothing stopped: CraftBeerPi takes NEXT as START (StepController.next), which would put
   heat on with two taps, and the screen would say "Skipped to …" untruly. So NEXT STEP is greyed, as before a held boil */
const NOT_BEGUN = "Not started yet. Hold START to begin.";
const LONG_Q = 140; // characters: longer questions are the sparge's (about 200) and the boil's (300); the rest are 125 or under
/* the title bar's name: the BREWERY_NAME setting, at every width, so the rig and a simulator can't be taken for each other.
   Blank shows CraftBeerPi. Two lines at most, then an ellipsis (the CSS); a name of more than LONG_NAME characters is drawn
   smaller, with its title giving it whole. The page's title starts with it, as a browser's tab shows the start of it */
const LONG_NAME = 24;
const NO_NAME = "CraftBeerPi";
/* BREWSCRIBE, the last tab: BrewScribe
   in a browser tab of its own, named "brewscribe" so every press goes back to that one, at #now so going back doesn't
   reload it and loses nothing typed. Not rel="noopener": with it, every press opens another. Shown only where BrewScribe
   is installed: CraftBeerPi says whether its plugin loaded (core 4.7.7.post108's brewscribe, in GET /system/ and as a
   page connects, so again when the connection comes back), and the device remembers the answer, so the tabs don't move
   each time the screen opens; CraftBeerPi's answer replaces it whenever it comes, and nothing else changes it */
const BS_KEY = "cbpi.brewday.brewscribe";
const bsTab = demo => `<a href="${demo ? "#tab" : "/brewscribe/#now"}"${demo ? "" : ' target="brewscribe"'} data-tab="BrewScribe" class="ext"><span class="lbl">Brew<wbr><span class="nw">Scribe<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M5 1.8H2.4a.6.6 0 0 0-.6.6v7.2c0 .3.3.6.6.6h7.2c.3 0 .6-.3.6-.6V7M7.2 1.8h3v3M10.2 1.8 5.6 6.4"/></svg></span></span><span class="sr"> (opens in its own tab)</span></a>`;
const ICON = {
  ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="currentColor"/><path d="M6.5 12.5l3.5 3.5 7-8" fill="none" stroke="#0a1016" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bell: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a6 6 0 0 0-6 6v4.5L4 16v1.5h16V16l-2-3.5V8a6 6 0 0 0-6-6zm-2.5 17a2.5 2.5 0 0 0 5 0z"/></svg>',
  warn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.8 23 21.5H1z"/><path d="M12 8.5v6M12 17.5v.5" stroke="#6e1414" stroke-width="2.6" stroke-linecap="round"/></svg>',
  wait: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-dasharray="4.2 3.2"/></svg>'
};
const LAYOUT = "b"; // the mockup's layout B (D3)
const ACTS = ["hltEl", "hltPump", "wortPump", "bkEl"];
/* a moment's seconds since its local midnight, and its local date: always of a time given, CraftBeerPi's (brewNow), so
   nothing on Brew Day reads the PC's clock for a time it shows (DESIGN.md, The One Clock Rule) */
const daySeconds = d => d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
const ymdOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pctOf = (left, min) => Math.max(0, Math.min(100, Math.round(100 * (1 - left / (min * 60)))));
const EVENTS_KEY = "cbpi.brewday.events";
const EVENTS_KEEP_MS = 12 * 3600 * 1000;
const LOST = "Connection to CraftBeerPi lost";
const EXPECT_MS = 3000;
// The websocket's own "server down" and "connected" messages (data/websocket.js): the screen shows the
// connection itself.
const OWN_ALERTS = new Set(["1", "2"]);
// How long the screen says "Connecting…" calmly before a page that has never connected turns red.
const CONNECTING_MS = 5000;
// CraftBeerPi's routine step notices: the event line already says these in its own words.
const ROUTINE = /^(?:timer started|step finished|boiling completed)$/i;
/* BrewStart's words for water that will be ready later than the time set (notify_ready_late, 1.3.0.post18) */
const BS_LATE = /^Heating now\. The water will be ready about .+, later than the .+ you set\.$/;
const WAITING_FOR_YOU = "WAITING FOR YOU";
/* the timers: four at most, as the server keeps them. TPRE: the editor's minutes; TMINS the most minutes a timer's own
   time has, and TSECS what its seconds' − and + take off or add. The names to pick are CraftBeerPi's
   BREWDAY_TIMER_NAMES, sent with the timers as `names`. TNAMES is its default, which the demo offers; TNLEN a name's
   length; TNMAX how many buttons the editor has room for: two rows of three */
const TMAX = 4, TPRE = [5, 10, 15, 20, 30, 60], TMINS = 300, TSECS = 5;
/* a removed timer can be put back for TUNDO real seconds, as CraftBeerPi offers it (TimersController.UNDO_FOR); CraftBeerPi
   keeps it 2 s more for an UNDO still on its way (UNDO_GRACE) */
const TUNDO = 5;
const TNAMES = ["Hop stand", "Yeast", "Vorlauf"], TNLEN = 24, TNMAX = 6;
const tfmt = DEMO.tfmt;
// SOUND, for the timers and CraftBeerPi's alerts, on this device only: the phone can stay quiet while the monitor beeps
const SOUND_KEY = "cbpi.brewday.sound";
const SOUND_INFO_KEY = "cbpi.brewday.sound.info";
// how CraftBeerPi words a timer's alarm (TimersController._ring), to know it before the timers' own message names it:
// "15:00 timer done" from core 4.7.7.post108, "The 15:00 timer has run out." before it
const TIMER_RAN_OUT = /^(?:\d+(?::\d\d){1,2} timer done|The \d+(?::\d\d){1,2} timer has run out\.)$/;

/* ---------- the screen's markup: the mockup's page, after layout B's moves ---------- */
const MORE = [["#/dashboard", "Dashboard"], ["#/fermenterprofile", "Fermenter profile"], ["#/plugins", "Plugins"], ["#/system", "System"], ["#/about", "About"]];
/* page: "" the brew-day screen; "settings", "hardware", "recipes", "brewsteps" or "figures", its frame (title bar, last
   event, tabs) round the Settings, Hardware, Recipe Book, Brew Steps or Figures page, whose host (#sp) takes the
   brewhouse's place and which draws itself (settings/page.js, hardware/page.js, recipes/page.js, figures/page.js) */
const PAGE_TAB = {settings: "Settings", hardware: "Hardware", recipes: "Recipe Book", brewsteps: "Brew Steps", figures: "Figures"};
function skeleton(demo, page) {
  const h = p => demo ? "#tab" : p;
  const cur = t => (PAGE_TAB[page] || "") === t ? ' aria-current="page"' : "";
  return `<div class="app" id="app" data-link="ok">
  <header class="topbar">
    <p class="brand"><span class="bname">CraftBeerPi Brewery</span></p>
    <div class="banner" id="banner" data-tone="ok"></div>
    <section class="phbox" id="ph-box" aria-labelledby="ph-t" hidden></section>
    <p class="link" id="link" data-link="ok"><i aria-hidden="true"></i><span id="link-t">Connected</span></p>
    <button class="alloff" id="alloff" data-cmd="alloff" type="button">ALL OFF</button>
    <p class="clock" id="clock">14:32</p>
    <section class="spdbox" id="spd-box" role="dialog" aria-labelledby="spd-t" hidden></section>
  </header>

  <section class="status" aria-label="Alarms and the last event">
    <div class="event" id="event"></div>
  </section>

  <nav class="tabs" aria-label="Screens">
    <a href="${h("#/")}" data-tab=""${cur("")}>Brew day</a>
    <a href="${h("#/mashprofile")}" data-tab="Brew Steps"${cur("Brew Steps")}><span class="long">Brew steps</span><span class="short">Steps</span></a>
    <a href="${h("#/recipes")}" data-tab="Recipe Book"${cur("Recipe Book")}><span class="long">Recipe book</span><span class="short">Recipes</span></a>
    <a href="${h("#/figures")}" data-tab="Figures"${cur("Figures")}>Figures</a>
    <a href="${h("#/hardware")}" data-tab="Hardware"${cur("Hardware")}>Hardware</a>
    <a href="${h("#/settings/All")}" data-tab="Settings"${cur("Settings")}>Settings</a>
    <a href="${h("#/more")}" data-tab="More"${demo ? "" : ' aria-haspopup="true" aria-expanded="false" aria-controls="bd-more"'}>More</a>
  </nav>

  ${page ? `<div class="sp-host" id="sp"></div>` : `<main class="main">
    <aside class="recipe" id="recipe" aria-label="Recipe"></aside>
    <section class="brewhouse" aria-label="Brewhouse">
      <div class="now" id="now"></div>
      <div class="plates" id="plates"></div>
      <div class="rig" id="rig"></div>
    </section>
  </main>`}
</div>
${demo ? "" : `<ul class="moremenu" id="bd-more" aria-label="More screens" hidden>${MORE.map(([href, label]) => `<li><a href="${href}">${label}</a></li>`).join("")}</ul>\n`}<div class="toast" id="toast" role="status" hidden></div>
<p class="sr" id="sr" aria-live="polite"></p>
<p class="sr" id="sr-alert" role="alert"></p>`;
}

/* ---------- patching a region in place ---------- */
// Same result as setting innerHTML, but an element that is still there keeps its identity: its focus, the
// "holding" class of a press in progress, and what is being typed into it.
function morph(el, html) {
  const t = document.createElement("template");
  t.innerHTML = html;
  patchChildren(el, t.content);
}
function patchChildren(from, to) {
  const olds = Array.from(from.childNodes), news = Array.from(to.childNodes);
  news.forEach((n, i) => {
    const o = olds[i];
    if (!o) from.appendChild(n);
    else if (o.nodeType === n.nodeType && o.nodeName === n.nodeName && (o.nodeType !== 1 || (o.id === n.id && o.getAttribute("data-cmd") === n.getAttribute("data-cmd")))) patchNode(o, n);
    else from.replaceChild(n, o);
  });
  for (let i = news.length; i < olds.length; i++) olds[i].remove();
}
function patchNode(o, n) {
  if (o.nodeType !== 1) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return; }
  const held = hold && hold.el === o;
  for (const {name} of Array.from(o.attributes)) if (!n.hasAttribute(name) && !(held && name === "class")) o.removeAttribute(name);
  for (const {name, value} of Array.from(n.attributes)) {
    const v = held && name === "class" ? `${value} holding` : value;
    if (o.getAttribute(name) !== v) o.setAttribute(name, v);
  }
  if (held && !n.hasAttribute("class")) o.setAttribute("class", "holding");
  if (o.tagName === "INPUT" && o !== document.activeElement) { const v = n.getAttribute("value") ?? ""; if (o.value !== v) o.value = v; }
  patchChildren(o, n);
}
const setText = (el, s) => { if (el && el.textContent !== s) el.textContent = s; };

/* ---------- state ---------- */
// One screen at a time, as in the mockup: its state lives here. gen tells a command that finishes after the
// screen has gone (or been opened again) to keep its answer to itself.
let root = null, DEMO_MODE = false, opts = {}, gen = 0, PAGE = "";
let st, M, timers = [], noteTimers = {}, hold = null, toastT = 0, raf = 0, rigW = 0, rigRs = 1, rigSs = "", rigLv = "", rigIn = "", teardown = () => {};
// heldOn: the recipe the hold that is running its command now began on (holdStart, recipeOn)
let heldOn = null;
let last = null, everConnected = false, book = [], bookBusy = false, bookAgain = false, bookShown = false;
/* every recipe name the Recipe Book has, for UNLOAD (inBook): null until it has been read, or when its read failed.
   bookFor: the loaded recipe (its steps) it was last read for */
let bookNames = null, bookFor = null;
/* the timers: tAns, a command's answer, newer than the websocket's last word until that catches up; tMsg, the word the
   screen counts from; lastBannerKey, the title bar's last alert, so a new one beeps once; actx, the page's sound; rangAt,
   when a timer's alarm last played (Date.now()) */
let tAns = null, tMsg = null, lastBannerKey = null, actx = null, rangAt = 0;
/* the title bar's beep: newIds, CraftBeerPi's messages that have just
   arrived, until the next render; openIds, the questions it was waiting on as this page first connected, which it sends
   the page then (kept for every page) and which haven't just arrived */
let newIds = new Set(), openIds = null;
/* the temperature graphs in the faceplates, always showing (the mockup's option A); ?graphs=none leaves
   them out. gSpan: the span the three show, kept on each device. H: the live history. */
let GRAPHS = "face", gSpan = "30", H = null;
const GSPAN_KEY = "cbpi.brewday.graphspan";
// the faceplates as last drawn: tight (platesTight), and the page scrolling under them (mainStacked)
let TIGHT = false, STACKED = false;
// the name in the title bar now (LONG_NAME): set again only when the setting changes; null as the screen opens
let brewery = null;
/* retick: the demo's tick started again at a new speed (createBrewDay). clockSeen: the topic "clock" as last seen */
let retick = () => {}, clockSeen = null;
const answered = new Set(), own = {};
const $ = s => root.querySelector(s);
function setBrewery(raw) {
  const name = String(raw ?? "").trim() || NO_NAME;
  const el = root && root.querySelector(".brand"), nm = el && el.querySelector(".bname");
  if (!nm || name === brewery) return;
  brewery = name;
  nm.textContent = name;
  el.toggleAttribute("data-long", name.length > LONG_NAME);
  if (name.length > LONG_NAME) el.title = name; else el.removeAttribute("title");
  document.title = `${name} · ${PAGE_TAB[PAGE] || "Brew day"}`;
}
function showBrewScribe(on) {
  const nav = root && root.querySelector(".tabs"), tab = nav && nav.querySelector('a[data-tab="BrewScribe"]');
  if (!nav || !!tab === !!on) return;
  if (on) nav.insertAdjacentHTML("beforeend", bsTab(DEMO_MODE)); else tab.remove();
}
/* whether BrewScribe is there: live, CraftBeerPi's answer, else as this device last had it; in the demo, unless
   ?brewscribe=none. Where it isn't, there is no tab, Brew Day never asks /brewscribe/api/ (phAsk, phPoll and the levels'
   15 s ask), so there is no RECORD and nothing is marked READ, and the recipe pages and Settings don't name it */
let scribeIs = false;
const scribeOn = () => DEMO_MODE ? opts.brewscribe !== "none" : scribeIs;
function scribeAnswer(on) {
  if (typeof on !== "boolean") return;
  try { if (localStorage.getItem(BS_KEY) !== (on ? "1" : "0")) localStorage.setItem(BS_KEY, on ? "1" : "0"); } catch (e) { /* private mode: CraftBeerPi says it again next time */ }
  if (on === scribeIs) return;
  scribeIs = on;
  showBrewScribe(on);
}
// Temperatures in CraftBeerPi's own words follow its unit's sign: "170 F" -> "170 °F".
const ut = s => unitText(s, M.U);
const connecting = () => !DEMO_MODE && !everConnected && Date.now() - st.openedAt < CONNECTING_MS;
const hermsOn = () => M.HERMS !== false && st.v.mt.mode === "auto";
const noVessel = v => `CraftBeerPi has no ${M.VNAME[v].toLowerCase()} set up.`;

/* a running kettle logic owns its actors; the mash tun's PID_HERMS owns the HLT element and the wort pump */
function applyLocks() {
  const {a, v} = st;
  a.hltEl.by = v.mt.mode === "auto" ? "mt" : v.hlt.mode === "auto" ? "hlt" : null;
  a.wortPump.by = v.mt.mode === "auto" ? "mt" : null;
  a.bkEl.by = v.bk.mode === "auto" ? "bk" : null;
  a.hltPump.by = null;
}
function lockWhy(id) {
  return st.a[id].by === "mt"
    ? "Run by the mash tun's AUTO for the HERMS. Set the mash tun to MANUAL to take over."
    : "AUTO runs this element. Set this vessel to MANUAL to run it by hand.";
}
function b(cls, label, small, o = {}) {
  const dis = !!o.why, h = o.hold && !dis;
  return `<button type="button" class="${cls}"${o.label ? ` aria-label="${esc(o.label)}"` : ""}${o.pressed != null ? ` aria-pressed="${o.pressed}"` : ""}${o.expanded != null ? ` aria-expanded="${o.expanded}"` : ""}${o.controls ? ` aria-controls="${o.controls}"` : ""}${o.cmd ? ` data-cmd="${esc(o.cmd)}"` : ""}${h ? " data-hold" : ""}${dis ? ` aria-disabled="true" data-why="${esc(o.why)}"` : ""}>${h ? '<span class="fill"></span>' : ""}<span class="lb">${label}</span>${small ? `<small>${small}</small>` : ""}</button>`;
}

/* ---------- faceplates ---------- */
function lampHTML(id) {
  const A = M.ACT[id], a = st.a[id], pend = st.pend["a:" + id], lost = st.link === "lost";
  const locked = !!a.by && !a.failed;
  let s, t, n, h = false;
  if (pend) { s = "pending"; t = pend === "on" ? "SWITCHING ON…" : "SWITCHING OFF…"; n = A.name + " · waiting for CraftBeerPi"; }
  /* trying a failed "on" again is still a held press for heat */
  else if (a.failed) { h = a.failed === "on" && A.kind === "heat"; s = "failed"; t = a.on ? "DID NOT STOP" : "DID NOT START"; n = `${A.name} · still ${a.on ? (A.kind === "pump" ? "running" : "heating") : "off"} · ${h ? "hold" : "tap"} to try again`; }
  /* HEATING, without the element's power, which the graph and the faceplate's OUT already show. Layout A has no OUT and
     no graphs, so there the button is the only place the power shows, and it keeps it */
  else if (a.on) { s = A.kind === "heat" ? "heating" : "running"; t = A.kind === "heat" ? (LAYOUT === "a" && !(id === "bkEl" && M.BKNEW) ? `HEATING ${a.pct} %` : "HEATING") : "RUNNING"; n = A.name + (locked ? ` · run by ${a.by === "mt" ? "mash tun" : "AUTO"}` : A.kind === "heat" ? " · tap to turn off" : " · tap to stop"); }
  else { s = "off"; t = "OFF"; if (A.kind === "heat" && !locked) { h = true; n = A.name + " · hold to turn on"; } else n = A.name + (locked ? ` · run by ${a.by === "mt" ? "mash tun" : "AUTO"}` : " · tap to start"); }
  const why = lost ? PAUSED : pend ? WAIT : locked ? lockWhy(id) : "";
  const hh = h && !why;
  return `<button type="button" class="lamp${locked ? " locked" : ""}" data-state="${s}" data-cmd="act:${id}"${hh ? " data-hold" : ""}${why ? ` aria-disabled="true" data-why="${esc(why)}"` : ""}>${hh ? '<span class="fill"></span>' : ""}<span class="st">${t}</span><span class="nm">${n}</span></button>`;
}
function modeHTML(v) {
  const V = st.v[v], pend = st.pend["m:" + v], auto = V.mode === "auto";
  const off = st.link === "lost" ? PAUSED : pend ? WAIT : V.missing ? noVessel(v) : "";
  const lockA = v === "hlt" && hermsOn() ? "The mash tun's AUTO drives the HLT element. The HLT's own AUTO would fight it." : "";
  const aBtn = auto
    ? b("", "AUTO", pend ? "" : "", {pressed: true, cmd: "noop", why: off})
    : b("", "AUTO", pend === "auto" ? "switching…" : lockA ? "mash tun in charge" : "hold to start", {pressed: false, cmd: `mode:${v}:auto`, hold: true, why: off || lockA});
  const mBtn = auto
    ? b("", "MANUAL", pend === "manual" ? "switching…" : "tap to stop AUTO", {pressed: false, cmd: `mode:${v}:manual`, why: off})
    : b("", "MANUAL", "", {pressed: true, cmd: "noop", why: off});
  return `<div class="seg" role="group" aria-label="${M.VNAME[v]} mode">${aBtn}${mBtn}</div>`;
}
/* the HERMS sets the HLT's target anywhere up to the mash target plus DeltaTemp (PIDHerms), not always to it. AUTO with no
   target (unset, 0 or below) runs but holds nothing, so TARGET's hint says "set SV" in Prompt Amber, as the line does */
function tgtHTML(v) {
  const by = v === "hlt" && hermsOn(), pend = st.pend["t:" + v], none = !by && !bkNew(v) && noTarget(v);
  const why = st.link === "lost" ? PAUSED : by ? `The mash tun's AUTO sets this, up to its own target +${M.HERMS_DELTA} ${M.U}.` : pend ? WAIT : st.v[v].missing ? noVessel(v) : "";
  return b(none ? "tgtbtn notgt" : "tgtbtn", "TARGET", by ? "set by mash tun" : pend ? "sending…" : none ? "set SV" : bkNew(v) ? "change" : "change SV", {cmd: `tgt:${v}`, why});
}
const noTarget = v => st.v[v].mode === "auto" && st.v[v].sv == null;
/* The boil power button: the boil element's power can be changed at any time, even while a recipe runs.
   Only for a boil kettle whose logic declares set_boil_power (live.js BOILPOWER; on the rig, the boil kettle). It
   sits beside the element it governs and works at any time: no step locks it. In AUTO it sets the logic's Boil_Power,
   used from the boil threshold up; in MANUAL it sets the element's own level, used when it is on by hand.
   Changing it is a tap on SET, like a target: it changes a level, it never switches heat on. */
// Where BoilPower starts using the boil power. The new BoilPower (0.0.3.post7 on; M.BKNEW, as it declares set_boil_at) keeps
// it apart, in its Boil_Threshold setting (BOIL AT; st.v.bk.boilAt), and the kettle's target is an ordinary target, BOIL or
// a temperature to hold. An older one counts from the kettle's target when it has one, else from Boil_Threshold
// (M.BOIL_TH; live.js boilThreshold). The mockup's boilFrom, with BK === "power" for M.BKNEW.
const boilFrom = () => M.BKNEW ? st.v.bk.boilAt ?? M.BOIL_TH : st.v.bk.sv > 0 ? st.v.bk.sv : M.BOIL_TH;
const boilTh = () => +boilFrom().toFixed(1);
/* ---------- the boil kettle with the new BoilPower (the mockup's ?bk=power; design/brewday/BUILD-NOTES.md, "The boil
   kettle's target, KEEP BOILING and a forgotten pause"). It works
   like the HLT, plus BOIL: TARGET beside AUTO/MANUAL, and its box has a BOIL key. While the target is BOIL the green number
   is the boil power, and the number is its button; a target below the boil is a temperature to hold, and reads like the
   HLT's. In AUTO the element button pauses the heat for a boil-over, −5 % and +5 % sit either side of it, and KEEP
   BOILING says whether full power comes back if the wort falls below a boil. ---------- */
const bkNew = v => v === "bk" && !!M.BKNEW;
/* BoilPower lets go of a boil 2 °C / 3.6 °F below the boil point (BOIL_EXIT_DROP_C), with Keep_Boiling "Yes"; the same
   margin is where its targets stop being BOIL (bkHoldT). The mockup's BOIL_MARGIN, in the unit's degrees. */
const margin = () => M.U === "°C" ? 2 : 3.6;
const bkLetGo = () => +(boilFrom() - margin()).toFixed(1);
/* the temperature the boil kettle holds, or null while its target is BOIL: its own target when that is set and below BOIL */
const bkHoldT = () => { const V = st.v.bk; return M.BKNEW && V.sv > 0 && V.sv < bkLetGo() ? V.sv : null; };
const bkHolding = () => st.v.bk.mode === "auto" && bkHoldT() != null;
/* BoilPower's boil latch: set when the wort reaches the boil point; from then on the element runs at the boil power. The
   screen can't read it: live, it tells from the element running below full power while the wort is below the boil point
   (applyLive), as design/brewday/BUILD-NOTES.md says */
const bkLatched = () => { const V = st.v.bk; return V.mode === "auto" && bkHoldT() == null && (V.latched ?? V.pv >= boilFrom()); };
/* CraftBeerPi's clock (cbpi.api.clock), in its own seconds: the wall clock on the rig, SIM_TIME_SCALE times as fast on a
   simulator. Every time Brew Day shows is on it (DESIGN.md, The One Clock Rule): the title bar, LOG, the boil's pause,
   which BoilPower stamps on it (Paused_At), so every screen counts the same pause. A log window that reads no logs says
   where it is and how fast it runs: asked as the page opens, once a minute and again as the connection comes back, and
   counted on from the last answer at its speed. Null until the first answer: no other clock stands in for it. */
let bclk = null, bclkAt = 0, bclkBusy = false;
const BCLK_MS = 60000;
// until the first answer, asked again every 5 s while connected: one that failed (CraftBeerPi starting) leaves no clock
const BCLK_RETRY_MS = 5000;
export function brewNow() {
  return bclk ? bclk.srv + (Date.now() - bclk.at) / 1000 * bclk.scale : null;
}
/* how many of CraftBeerPi's seconds go by in a real second, as its clock last said: SIM_TIME_SCALE on a simulator, 1 on
   the rig and until it has said */
export const brewScale = () => bclk ? bclk.scale : 1;
/* CraftBeerPi's strike water helper's state as the screen last heard it (GET /step2/strike, the topic "strike"), for
   Brew Steps, whose strike rows take its cut: null without one, and in the demo */
export const strikeNow = () => !DEMO_MODE && st && st.sw && typeof st.sw === "object" ? st.sw : null;
async function syncBrewClock(now = false) {
  if (DEMO_MODE || bclkBusy || (!now && Date.now() - bclkAt < (bclk ? BCLK_MS : BCLK_RETRY_MS))) return;
  bclkAt = Date.now(); bclkBusy = true;
  const g = gen;
  let res = null;
  try { res = await api.logWindow([], null, null); } catch (e) { res = null; }
  if (g !== gen) return;
  bclkBusy = false;
  const d = res && res.ok && res.data;
  if (!d || typeof d !== "object" || !(num(d.now) > 0)) return;
  const first = !bclk;
  bclk = {srv: num(d.now), at: Date.now(), scale: num(d.scale) > 0 ? num(d.scale) : 1};
  if (first) clockKnown();
  schedule();
}
/* lines this page logged before CraftBeerPi first said where its clock is take their time from that answer, counted back
   by the real time since each (e[5]). "Connecting to CraftBeerPi" (e[5] 0) has none, and neither has a line kept from
   an earlier page that never had one: CraftBeerPi may have restarted since */
function clockKnown() {
  let changed = false;
  for (const e of st.events) {
    if (e[0] !== "" || !(e[5] >= st.openedAt)) continue;
    const d = new Date((bclk.srv + (e[5] - bclk.at) / 1000 * bclk.scale) * 1000);
    e[0] = hhmmss(daySeconds(d)); e[8] = ymdOf(d); changed = true;
  }
  if (changed) saveEvents();
}
/* the title bar's clock: CraftBeerPi's time of day (t), its date (day: weekday, day and month; ymd) and its speed,
   whether that date isn't the screen's own (other), and whether it is the real time (real: at 1× and within a minute of
   this computer's clock); null while it isn't known. The demo's is a moment's st.t; a simulator's moment (st.sim) has
   its speed and a date of its own: day0 its date at st.t 0, pc the screen's, and pcT the screen's time of day where the
   moment gives one */
const DOW = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"], MON3 = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const DOW_SAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], MON_SAY = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const NO_TIME = "– –:– –";
/* every time of day the screen and its frame show (the title bar, LOG, the graphs, STARTS, BrewStart's box and words) by
   CLOCK_FORMAT (util/timefmt.js), as CraftBeerPi's settings last said it (applyLive): "7:00 AM", or "07:00" in 24-hour,
   as on a CraftBeerPi without the setting.
   The demo draws its mockup's: Brew Day's 12-hour unless ?clock=24, and the Settings mockup's 24-hour */
let clockFmt = settingsClockFormat(null);
const fmtNow = () => !DEMO_MODE ? clockFmt : PAGE === "settings" || opts.clock === "24" || opts.clock === TWENTY_FOUR_HOUR ? TWENTY_FOUR_HOUR : TWELVE_HOUR;
const is12 = () => fmtNow() === TWELVE_HOUR;
/* a time kept as CraftBeerPi keeps it, 24-hour ("07:00", "23:15:40"), shown by the setting, with its seconds where it
   has them; what isn't a time stays as it is */
const todS = x => { const s = String(x ?? ""); return formatTimeOfDay(s, {seconds: /^\s*\d{1,2}:\d{2}:\d{2}\s*$/.test(s), format: fmtNow()}) || s; };
/* a time on the screen's count of seconds (only the time of day counts), shown by the setting */
const daySec = t => ((Math.floor(t) % 86400) + 86400) % 86400;
const tod = (t, seconds = false) => todS(seconds ? hhmmss(daySec(t)) : hhmm(daySec(t)));
/* a length of time keeps to one line: its spaces are no-break spaces ("9 h 48 min") */
const nb = s => String(s).replace(/ /g, "\u00a0");
/* the title bar's time: the digits, then AM or PM at about half their size after a thin space (brewday.css .clock .ap);
   in 24-hour the digits alone */
const clockHTML = hm => { const p = timeParts(hm, {format: fmtNow()}); return !p ? NO_TIME : p.half ? `${p.digits}\u2009<span class="ap">${p.half}</span>` : p.digits; };
/* how many of CraftBeerPi's seconds go by in a real second: SIM_TIME_SCALE on a simulator, else 1 */
const SC = () => DEMO_MODE ? (st && st.sim ? st.sim.scale : 1) : bclk ? bclk.scale : 1;
/* the demo's date on CraftBeerPi's clock: a simulator's moment's own (sim.day0), else the mockup's, Friday 20 Nov 2026
   (DAY0), each at st.t 0 */
function demoDay(t) { const d = new Date(((st.sim && st.sim.day0) || DAY0) + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + Math.floor(t / 86400)); return d; }
function clockNow() {
  if (DEMO_MODE) {
    const s = st.sim, d = demoDay(st.t), ymd = d.toISOString().slice(0, 10), day = {w: d.getUTCDay(), d: d.getUTCDate(), m: d.getUTCMonth()};
    if (!s) return {t: st.t, day, ymd, other: false, scale: 1, real: true};
    const off = (Date.parse(ymd + "T00:00:00Z") - Date.parse(s.pc + "T00:00:00Z")) / 1000 + (s.pcT != null ? daySec(st.t) - s.pcT : 0);
    return {t: st.t, day, ymd, other: ymd !== s.pc, scale: s.scale, real: s.scale === 1 && Math.abs(off) <= 60};
  }
  const e = brewNow();
  if (e == null) return null;
  const d = new Date(e * 1000), ymd = ymdOf(d);
  return {t: daySeconds(d), day: {w: d.getDay(), d: d.getDate(), m: d.getMonth()}, ymd, other: ymd !== ymdOf(new Date()), scale: bclk.scale,
    real: bclk.scale === 1 && Math.abs(e - Date.now() / 1000) <= 60};
}
/* the clock where it isn't the screen's, or null: on another date than the screen's, or at another speed than 1×.
   LOG's lines say their date only then (logDate), and BrewStart's box has its tag only then (bsClockHTML) */
function clockTag() {
  const c = clockNow();
  return c && (c.other || c.scale !== 1) ? c : null;
}
/* a simulator: a CraftBeerPi running the cbpi4-simvessel plugin, with its SIM_TIME_SCALE in the settings (st.simCfg).
   The setting alone isn't enough: the rig's saved settings can keep it from when it ran the simulator plugin. Whether
   the plugin runs is asked once a page has loaded, as it first connects, and again when the connection comes back, as a
   plugin comes or goes with a restart (GET /plugin/list). Until it says so, and where it fails, is slow or doesn't list
   the plugin, there is no SIMULATOR button. simv: null until it has answered. The demo's simulator is a moment's st.sim */
let simv = null, simvBusy = false;
const SIMVESSEL = /^cbpi4[-_]simvessel$/i;
const isSim = () => DEMO_MODE ? !!(st && st.sim) : simv === true && !!st.simCfg;
function simvAsk() {
  if (DEMO_MODE || simvBusy) return;
  const g = gen;
  simvBusy = true;
  api.plugins().then(res => {
    simvBusy = false;
    if (!res.ok || !Array.isArray(res.data)) return;
    const on = res.data.some(p => p && SIMVESSEL.test(String(p.Name || "").trim()));
    if (on === simv) return;
    simv = on;
    if (g === gen && root && st) renderAll();
  });
}
/* CLOCK SPEED in the simulator's settings: SIM_TIME_SCALE's usual speeds, with the one the clock runs at where that is another */
const SPEEDS = [1, 10, 30, 60];
const spdList = n => SPEEDS.includes(n) ? SPEEDS : [...SPEEDS, n].sort((x, y) => x - y);
/* this computer's date and time now, in the core's words for a moment on its clock (clock_controller.clock_time), "Sun
   22 Nov 9:02 PM", its time of day by CLOCK_FORMAT (todS): where a new speed starts CraftBeerPi's clock again
   (cbpi.api.clock.reset, core post63). The demo's is its moment's: sim.pc, at sim.pcT or 21:02:40 */
const spdPcT = () => st.sim.pcT != null ? st.sim.pcT : 21 * 3600 + 2 * 60 + 40;
function spdPc() {
  const day = (w, d, m) => `${tcase(DOW[w])} ${d} ${tcase(MON3[m])}`;
  if (DEMO_MODE) { const d = new Date(st.sim.pc + "T00:00:00Z"); return `${day(d.getUTCDay(), d.getUTCDate(), d.getUTCMonth())} ${tod(spdPcT())}`; }
  const d = new Date();
  return `${day(d.getDay(), d.getDate(), d.getMonth())} ${todS(`${pad(d.getHours())}:${pad(d.getMinutes())}`)}`;
}
const spdSay = () => `A new speed restarts CraftBeerPi's clock from this computer's time, ${spdPc()}.`;
const CHEV = '<svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>';
/* the title bar's clock. CraftBeerPi's date always stands just left of the time, on its line, on every CraftBeerPi and at
   every speed, a quiet line with no box, so nothing about it looks pressable, and said to a screen reader; on a
   simulator the SIMULATOR button, "SIMULATOR · 60×", which opens the simulator's settings (spdDraw), stands left of them,
   there at 1× too, so the speed can always be changed. A clock at another speed on a CraftBeerPi that isn't a simulator has its speed on the date line.
   Where the clock isn't the real time (clockNow's real), the time and the date are in italics and Note Amber
   (data-real), and a screen reader hears "CraftBeerPi's clock, not the real time: …" with the date and the time. .cdl is
   the date itself, beside the time or above it (clockRoom). The clock keeps one width all day and every day, so a
   message's place doesn't move: .cdz, unseen, holds the room of the widest date beside the time (every weekday, day and
   month stacked in place, the widest of each counting), and on a monitor .ctz, unseen too, the room of the widest time,
   12:59, after the time. On a phone the date and the button, SIMULATOR on a small line over the speed, go under the time. Until CraftBeerPi has said where its
   clock is, the time's dashes alone. Drawn again only where they change, keeping the focus in them, as the time
   changes every second */
const CDZ_WIDE = [DOW, Array.from({length: 31}, (_, i) => i + 1), MON3].map(a => `<span class="zs">${a.map(v => `<span>${v}</span>`).join("")}</span>`).join(" ");
function clockSet() {
  const el = $("#clock");
  if (!el) return;
  const c = clockNow(), sim = !!c && isSim();
  if (!c) {
    if (el.dataset.sim) { el.removeAttribute("data-sim"); el._ct = el._cs = null; }
    el.removeAttribute("data-real"); el.removeAttribute("data-over");
    if (el.innerHTML !== NO_TIME) el.innerHTML = NO_TIME;
    return;
  }
  const {day, scale: n, real} = c, fast = n === 1 ? "" : `, running ${n} times as fast`;
  const speed = !sim && n !== 1 ? `${n}× SPEED` : "", words = [`${DOW[day.w]} ${day.d} ${MON3[day.m]}`, speed].filter(Boolean).join(" · ");
  const when = `${DOW_SAY[day.w]} ${day.d} ${MON_SAY[day.m]}`;
  const said = (real ? `CraftBeerPi's clock, ${when}` : `CraftBeerPi's clock, not the real time: ${when}, ${todS(hhmm(c.t))}`) + (sim ? "" : fast);
  const date = `<span class="cdr"><span class="cdz" aria-hidden="true">${[CDZ_WIDE, speed].filter(Boolean).join(" · ")}</span><span class="cdl" aria-hidden="true">${words}</span><span class="sr">${said}</span></span>`;
  const sp = sim ? b("spd", `<span class="spdw">SIMULATOR</span><span class="spdn"><span class="spdd">· </span>${n}×</span>${CHEV}`, "", {cmd: "spd:open", expanded: !!st.spdOpen, controls: "spd-box",
    label: `Simulator settings, ${n}×${fast}. Open them`, why: st.link === "lost" ? PAUSED : ""}).replace("<button ", '<button aria-haspopup="dialog" ') : "";
  const ct = clockHTML(hhmm(c.t)), cs = date + sp, ctz = clockHTML("12:59");
  if (el.dataset.sim !== "spd") { el.innerHTML = '<span class="ct"></span><span class="ctz" aria-hidden="true"></span><span class="cs"></span>'; el.dataset.sim = "spd"; el._ct = el._cs = el._ctz = null; }
  if (el._ct !== ct) { el.querySelector(".ct").innerHTML = ct; el._ct = ct; }
  if (el._ctz !== ctz) { el.querySelector(".ctz").innerHTML = ctz; el._ctz = ctz; }
  if (real !== !el.hasAttribute("data-real")) {
    if (real) { el.removeAttribute("data-real"); el.querySelector(".ct").removeAttribute("aria-hidden"); }
    else { el.dataset.real = "no"; el.querySelector(".ct").setAttribute("aria-hidden", "true"); }
  }
  if (el._cs !== cs) {
    const w = el.querySelector(".cs"), a = document.activeElement, f = w.contains(a) ? a.dataset.cmd : null;
    w.innerHTML = cs; el._cs = cs;
    if (f) w.querySelector(`[data-cmd="${f}"]`)?.focus({preventScroll: true});
    clockWatch();
  }
}
/* the date beside the time while its room (.cdr) holds its words (.cdz), above the time once something longer in the
   title bar has taken the room (data-over: the clock gives way first, brewday.css), or the bar has made room (data-cdate,
   barFit); the time's width (--ctw) lines the date up with it there. Measured whenever the room, the words or the time
   change size */
let clockRO = null;
function clockRoom() {
  const el = root && $("#clock"), r = el && el.querySelector(".cdr"), z = el && el.querySelector(".cdz"), t = el && el.querySelector(".ct");
  if (!r || !z || !t) return;
  const cs = getComputedStyle(r);
  const over = cs.display !== "contents" && r.getBoundingClientRect().width + .5 < z.getBoundingClientRect().width + (parseFloat(cs.paddingRight) || 0);
  if (el.hasAttribute("data-over") !== over) el.toggleAttribute("data-over", over);
  const w = `${t.getBoundingClientRect().width}px`;
  if (el.style.getPropertyValue("--ctw") !== w) el.style.setProperty("--ctw", w);
}
function clockWatch() {
  if (typeof ResizeObserver !== "function") return;
  clockRO = clockRO || new ResizeObserver(clockRoom);
  clockRO.disconnect();
  ["#clock", "#clock .cdr", "#clock .cdz", "#clock .ct"].forEach(s => { const n = $(s); if (n) clockRO.observe(n); });
}
/* SIMULATOR SETTINGS, the box the SIMULATOR button opens: its title set into its top edge; CLOCK SPEED, the speeds in
   the pressed look's row, the one CraftBeerPi runs at pressed, what a new one does to its clock; VESSELS (svHTML); then
   RESET ALL and CLOSE (nothing in the box waits to be applied, so there is nothing to cancel); under the title bar at
   its right. Each part keeps its own height, so a short window scrolls the box rather than squashing the speeds. Patched in place, so a temperature being typed keeps its caret; the vessels'
   temperatures follow the readings in place (svTemps) */
function spdDraw() {
  const box = root && $("#spd-box");
  if (!box) return;
  const c = st.spdOpen && isSim() ? clockNow() : null;
  if (!c) { if (!box.hidden) { box.hidden = true; box.innerHTML = ""; box._h = null; } return; }
  const n = c.scale, P = st.spdPend, why = st.link === "lost" ? PAUSED : P ? WAIT : "", sv = svHTML();
  const html = '<h3 class="spdt" id="spd-t">SIMULATOR SETTINGS</h3><div class="spdin">'
    + '<h4 class="svh spdh" id="spd-h">CLOCK SPEED</h4>'
    + `<div class="seg spdsel" role="group" aria-labelledby="spd-h">${spdList(n).map(v => b("", `${v}×`, "", {cmd: `spd:set:${v}`, pressed: v === (P || n), why: v === P ? "" : why})).join("")}</div>`
    + `<p class="spdsay">${P ? `Setting ${P}×: waiting for CraftBeerPi.` : esc(spdSay())}</p>`
    + sv + (st.svAsk && sv ? "" : `<div class="spdact">${sv ? b("cmdbtn svall", "RESET ALL", "", {cmd: "spd:vall", why: st.link === "lost" ? PAUSED : svBusy() ? WAIT : ""}) : ""}${b("cmdbtn", "CLOSE", "", {cmd: "spd:x", why: P ? WAIT : ""})}</div>`) + "</div>";
  if (box._h !== html) {
    const a = document.activeElement, f = box.contains(a) ? a.dataset.cmd : null;
    morph(box, html); box._h = html; box.hidden = false;
    if (f && !box.contains(document.activeElement)) box.querySelector(`[data-cmd="${f}"]`)?.focus({preventScroll: true});
  }
  spdFit(box);
  svTemps();
}
/* the chooser kept inside the window: what is under its title scrolls inside it where the window is too short for all
   of it (a phone with RESET ALL's question open). Its height is what the window has below where it starts on the page,
   so scrolling the page never makes it taller. Set on the box itself, which is never redrawn, so a redraw keeps where
   it is scrolled to */
function spdFit(box) {
  const inner = box.querySelector(".spdin");
  if (!inner) return;
  const h = `${Math.max(160, Math.floor(window.innerHeight - inner.getBoundingClientRect().top - window.scrollY - 24))}px`;
  if (box.style.getPropertyValue("--spd-max") !== h) box.style.setProperty("--spd-max", h);
}
const spdFocus = sel => setTimeout(() => { if (root && st) $(sel)?.focus({preventScroll: true}); }, 0);
/* the SIMULATOR button opens and closes the box, LOG's list closing (one at a time), focus on the speed pressed; CLOSE,
   Escape and a press outside close it, focus back on the button. A speed pressed is saved as SIM_TIME_SCALE (spdSetLive), its button
   pressed while it goes; once CraftBeerPi has set its clock back to this computer's time at that speed, the box closes
   (clockReset). The speed it runs at already changes nothing, and closes the box */
function spdCmd(x, y) {
  if (!isSim()) return;
  if (x === "open") { st.spdOpen = !st.spdOpen; if (st.spdOpen) st.logOpen = false; renderAll(); spdFocus(st.spdOpen ? '#spd-box [aria-pressed="true"]' : '#clock [data-cmd="spd:open"]'); return; }
  if (x === "x") return spdClose();
  if (x.startsWith("v")) return svCmd(x, y);
  const c = clockNow();
  if (x !== "set" || !c || st.spdPend != null || st.link === "lost") return;
  const v = +y;
  if (!(v > 0)) return;
  if (v === c.scale) return spdClose();
  if (!DEMO_MODE) return spdSetLive(v);
  /* the demo: CraftBeerPi's answer a moment later. Its clock starts again from the moment's computer time on the
     computer's date; LOG's earlier lines keep the dates they were logged on, and the graphs keep their readings, moved
     with the clock, as the core moves its sensor logs' readings, and carry on from them */
  st.spdPend = v; renderAll();
  timers.push(setTimeout(() => {
    if (!st || !st.sim) return;
    const was = st.sim.scale, wasT = st.t;
    st.events.forEach(e => { if (!e[8]) e[8] = st.sim.day0; });
    st.spdPend = null;
    st.sim = Object.assign({}, st.sim, {scale: v, day0: st.sim.pc});
    st.t = spdPcT();
    /* a row's time counts from its day's midnight, so it moves as far as the clock did from one day to the other */
    if (st.hist) { const by = Math.round((st.t - wasT) / 10) * 10; ["hlt", "mt", "bk"].forEach(k => { st.hist.v[k] = st.hist.v[k].map(r => [r[0] + by, ...r.slice(1)]); }); st.hist.start += by; st.hist.steps = st.hist.steps.map(([t, n]) => [t + by, n]); }
    const said = `CraftBeerPi's clock is back to this computer's time, ${spdPc()}, now running ${v}× (was ${was}×).`;
    logEvent(`Clock: ${said}`, "from CraftBeerPi", "");
    say(said);
    spdDone();
    retick();
  }, 700));
}
function spdClose() {
  if (st.spdPend != null || !st.spdOpen) return;
  st.spdOpen = false; st.svAsk = false; renderAll();
  spdFocus('#clock [data-cmd="spd:open"]');
}
/* the speed set: the box closes, and focus goes back to the SIMULATOR button where it was in the box */
function spdDone() {
  const was = st.spdOpen;
  st.spdOpen = false; st.svAsk = false; renderAll();
  if (was) spdFocus('#clock [data-cmd="spd:open"]');
}
/* VESSELS, the simulator settings' second part: Brew Day's vessels whose probe is a simulated vessel (cbpi4-simvessel's
   SimVessel sensors), named as their kettles are in CraftBeerPi. Each has the temperature Brew Day reads for it, RESET,
   and a small box for a temperature in the brewery's unit with SET TEMPERATURE; RESET ALL is beside CANCEL. RESET sends
   the vessel's "Reset to room" (cbpi4-simvessel 0.0.18): room temperature (its Ambient), the probe with it at once,
   water refilled, a strike water move and dough-in cleared. SET TEMPERATURE sends "Set Temperature", for a hot start.
   RESET ALL asks first, naming each vessel's room temperature; neither answer is the default, and RESET THE VESSELS
   sends every vessel's RESET at once. Neither RESET nor SET TEMPERATURE asks: each is quick to do again. Commands go
   only to SimVessel sensors; with none (the rig, which has no chooser either) the part isn't drawn. A vessel's buttons
   wait while its command does; the plugin's notice says what each did, in LOG; one that fails or gets no answer in 5 s
   has a line of its own there, and is said aloud */
const SIMVESSEL_TYPE = "SimVessel";
const SV_NAME = {hlt: "HLT", mt: "Mash Tun", bk: "Boil Kettle"};
/* the demo's vessels' water once refilled, in litres, as the simulator keeps it: the HLT BrewStart's 25.4 gal, the mash
   tun's and the boil kettle's Volume */
const SV_WATER = {hlt: 96.1, mt: 30.0, bk: 40.0};
/* that water as the simulator's notice says it (cbpi4-simvessel 0.0.21): one figure, one decimal, in the strike water
   box's unit, else gal on a °F brewery and L on a °C one: "25.4 gal", "96.1 L" */
function svWater(v) {
  const vu = (st.sw && st.sw.vol_unit) || (M.U === "°C" ? "L" : "gal"), L = SV_WATER[v];
  return `${(vu === "L" ? L : L / GAL_L).toFixed(1)} ${vu}`;
}
/* a vessel's room temperature as cbpi4-simvessel reads its Ambient: blank, 68 °F or 20 °C; on a °F brewery a 20, an
   older plugin's Celsius default, is 68 °F */
function svRoom(p) {
  const F = M.U !== "°C", raw = p ? p.Ambient : null, x = raw == null || String(raw).trim() === "" ? NaN : Number(raw);
  if (!Number.isFinite(x)) return F ? 68 : 20;
  return F && x === 20 ? 68 : x;
}
function svList() {
  if (DEMO_MODE) return ROLES.map(v => ({v, name: DEMO.KNAME[v], probe: DEMO.PROBE[v], room: M.U === "°C" ? 20 : 68}));
  const S = last && Array.isArray(last.sensors) ? last.sensors : [];
  return ROLES.map(v => {
    const k = M.K && M.K[v], s = k && k.sensor ? S.find(x => x && x.id === k.sensor) : null;
    return s && s.type === SIMVESSEL_TYPE ? {v, name: String(k.name || SV_NAME[v]), probe: String(s.name || ""), sid: s.id, room: svRoom(s.props)} : null;
  }).filter(Boolean);
}
const svBusy = () => Object.keys(st.svPend || {}).length > 0;
/* a temperature as the question says it, "68 °F" or "168.8 °F" */
const svT = x => `${+(+x).toFixed(1)}&nbsp;${M.U}`;
/* what SET TEMPERATURE takes: a number from freezing to boiling, in the brewery's unit */
const svLim = () => M.U === "°C" ? [0, 100] : [32, 212];
const svNum = t => { const s = String(t ?? "").trim(), x = s === "" ? NaN : Number(s); return Number.isFinite(x) ? Math.round(x * 10) / 10 : null; };
const svWhy = t => { const [lo, hi] = svLim(), x = svNum(t); return x != null && x >= lo && x <= hi ? "" : `Type a temperature from ${lo} to ${hi} ${M.U} first.`; };
function svHTML() {
  const V = svList();
  if (!V.length) return "";
  const lost = st.link === "lost", P = st.svPend || {}, busy = svBusy() ? WAIT : "";
  const rows = V.map(x => {
    const why = lost ? PAUSED : P[x.v] ? WAIT : "", t = (st.svIn || {})[x.v] || "", room = `${+(+x.room).toFixed(1)} ${M.U}`;
    return `<div class="svrow" role="group" aria-labelledby="sv-n-${x.v}"><p class="svn"><span id="sv-n-${x.v}">${esc(x.name)}</span><span class="svt" id="sv-t-${x.v}"></span></p>`
      + b("cmdbtn svr", "RESET", "", {cmd: `spd:vreset:${x.v}`, label: `Reset the ${x.name} to room temperature, ${room}`, why})
      + `<div class="svset"><span class="svin"><input id="sv-in-${x.v}" data-v="${x.v}" inputmode="decimal" autocomplete="off" maxlength="5" value="${esc(t)}" aria-label="New temperature for the ${esc(x.name)}, in ${M.U}"><span aria-hidden="true">${M.U}</span></span>`
      + b("cmdbtn svs", "SET TEMPERATURE", "", {cmd: `spd:vset:${x.v}`, label: `Set temperature of the ${x.name}`, why: why || svWhy(t)}) + "</div></div>";
  }).join("");
  const ask = st.svAsk ? `<div class="confirm svask" role="group" aria-labelledby="sv-q"><p id="sv-q" tabindex="-1">Put every simulated vessel back at room temperature: ${V.map(x => `${esc(x.name)} ${svT(x.room)}`).join(", ")}, water refilled? A running recipe keeps running.</p>`
    + `<div>${b("yes", "RESET THE VESSELS", "", {cmd: "spd:vall-yes", why: lost ? PAUSED : busy})}${b("", "CANCEL", "", {cmd: "spd:vall-no", why: busy})}</div></div>` : "";
  return `<h4 class="svh" id="sv-h">VESSELS</h4><div class="svl" role="group" aria-labelledby="sv-h">${rows}</div>${ask}`;
}
/* each vessel's temperature as Brew Day reads it, in place, as the readings come */
function svTemps() {
  svList().forEach(x => { const el = $(`#sv-t-${x.v}`); if (el) setText(el, `${f1(st.v[x.v].pv)} ${M.U}`); });
}
/* RESET ALL (vall) opens its question, focus on its words; CANCEL (vall-no) closes it, focus back on RESET ALL; RESET THE
   VESSELS (vall-yes) resets each; RESET (vreset) one; SET TEMPERATURE (vset) one, to the figure typed in its box */
function svCmd(x, y) {
  const lost = st.link === "lost";
  if (x === "vall") { if (lost || svBusy()) return; st.svAsk = true; renderAll(); timers.push(setTimeout(() => { const q = root && st && $("#sv-q"); if (q) { q.focus({preventScroll: true}); const i = q.closest(".spdin"); if (i) i.scrollTop = i.scrollHeight; } }, 0)); return; }
  if (x === "vall-no") { st.svAsk = false; renderAll(); spdFocus('#spd-box [data-cmd="spd:vall"]'); return; }
  if (lost) return;
  if (x === "vall-yes") return svGo(svList(), "reset_to_room");
  if (x === "vreset") return svGo(svList().filter(s => s.v === y), "reset_to_room");
  if (x === "vset") {
    const t = (st.svIn || {})[y] || "";
    if (svWhy(t)) return;
    return svGo(svList().filter(s => s.v === y), "set_temperature", svNum(t));
  }
}
/* the vessels' command, to each SimVessel in `list`: "reset_to_room", or "set_temperature" to `temp`. The demo has
   CraftBeerPi's answer a moment later: the vessel there, and the plugin's own notice in LOG */
function svGo(list, action, temp) {
  if (!list.length || list.some(x => st.svPend[x.v])) return;
  const reset = action === "reset_to_room", what = reset ? "reset to room temperature" : `set to ${temp.toFixed(1)} ${M.U}`;
  list.forEach(x => { st.svPend[x.v] = action; });
  renderAll();
  if (DEMO_MODE) {
    timers.push(setTimeout(() => {
      if (!st) return;
      list.forEach(x => {
        st.v[x.v].pv = reset ? x.room : temp;
        logEvent(reset ? `SimVessel: ${x.name} back at room temperature, ${(+x.room).toFixed(1)} ${M.U}, full of water: ${svWater(x.v)}.`
          : `SimVessel: ${x.probe} set to ${temp.toFixed(1)}`, "from CraftBeerPi", "");
      });
      svDone(list, list.map(() => ({ok: true})), what);
    }, 700));
    return;
  }
  const g = gen;
  Promise.all(list.map(x => api.sensorAction(x.sid, action, reset ? {} : {Temperature: temp}))).then(res => {
    if (g !== gen || !st) return;
    svDone(list, res, what);
  });
}
/* answered: each that failed says so in LOG and aloud. RESET ALL's question closes, focus back on RESET ALL */
function svDone(list, res, what) {
  list.forEach(x => { delete st.svPend[x.v]; });
  list.forEach((x, i) => {
    if (res[i] && res[i].ok) return;
    const w = failWhy(res[i]);
    logEvent(`${x.name} ${what}`, "failed: " + w, "bad");
    say(`${x.name} ${what}: failed, ${w}.`, true);
  });
  const asked = st.svAsk;
  st.svAsk = false;
  renderAll();
  if (asked) spdFocus('#spd-box [data-cmd="spd:vall"]');
}
/* a speed pressed, live: saved as SIM_TIME_SCALE as the Settings page saves it. cbpi4-simvessel then has CraftBeerPi
   set its clock back to this computer's time at the new speed, which tells every screen (the topic "clock",
   clockReset) and says so in a notice LOG shows as any other. No answer in 5 s, or a refusal: as any command, LOG says
   it failed, and the box stays. A CraftBeerPi that saves the speed without setting its clock back tells no screen: after
   SPD_WAIT_MS the clock is asked for again and the box closes, LOG saying the speed was set */
const SPD_WAIT_MS = 5000;
let spdWaitT = 0;
async function spdSetLive(v) {
  const g = gen;
  st.spdPend = v; renderAll();
  const res = await api.setting("SIM_TIME_SCALE", v);
  if (g !== gen || !st || st.spdPend !== v) return;
  if (!res.ok) {
    const w = failWhy(res);
    st.spdPend = null;
    logEvent(`Simulator speed ${v}×`, "failed: " + w, "bad");
    say(`Simulator speed ${v}×: failed, ${w}.`, true);
    renderAll();
    return;
  }
  clearTimeout(spdWaitT);
  spdWaitT = setTimeout(() => {
    if (g !== gen || !st || st.spdPend !== v) return;
    st.spdPend = null;
    logEvent(`Simulator speed ${v}×`, "confirmed", "ok");
    say(`Simulator speed ${v}×: confirmed`);
    syncBrewClock(true);
    spdDone();
  }, SPD_WAIT_MS);
  timers.push(spdWaitT);
}
/* CraftBeerPi's clock set back to the computer's time (the topic "clock"): where it is and how fast it runs from now
   on, the graphs' rows moved with it (history.js moved), and a speed pressed here is done */
function clockReset(c) {
  sAns = null; tAns = null; swSeq++;
  const now = num(c.now), sc = num(c.scale);
  if (now > 0) {
    const first = !bclk;
    bclk = {srv: now, at: c.received || Date.now(), scale: sc > 0 ? sc : 1}; bclkAt = Date.now();
    if (first) clockKnown();
  }
  if (!PAGE) swFetch();
  if (H && H.moved(c)) loadHistory();
  if (st.spdPend != null) { clearTimeout(spdWaitT); st.spdPend = null; spdDone(); } else renderAll();
}
/* while the title bar adds a date or a speed, a LOG line from another of CraftBeerPi's days says its date, as
   "26 Nov 11:58:40 PM" (e[8]: CraftBeerPi's date as the line was logged). A line kept from a build before has none, and
   shows none; the demo's own lines are on its moment's first day. On the rig LOG shows times alone */
function logDate(e) {
  const g = clockTag(), on = e[8] || (DEMO_MODE && st.sim ? st.sim.day0 : null);
  if (!g || !on || on === g.ymd) return "";
  const [, m, d] = on.split("-").map(Number);
  return `${d} ${MON_SAY[m - 1].slice(0, 3)} `;
}
function pausedFor() {
  const el = st.a.bkEl, now = DEMO_MODE ? st.t : brewNow();
  return now == null || el.pausedAt == null ? 0 : Math.max(0, Math.floor(now - el.pausedAt));
}
/* the new MANUAL (M.BKHAND: BoilPower 0.0.3.post13 on): by hand the boil element heats at the boil power. The level it
   heats at by hand: the element's own (manual_power), which BoilPower keeps at the boil power while AUTO isn't running,
   so the screen never shows a level it won't heat at; the demo's element runs at its boil power */
const bkHand = () => !!M.BKHAND && st.v.bk.mode !== "auto";
const handLvl = () => DEMO_MODE ? st.v.bk.bp : st.a.bkEl.lvl;
/* the line under the boil kettle's window */
function bkLine() {
  const V = st.v.bk, el = st.a.bkEl, ho = bkHoldT(), U = M.U;
  if (V.mode !== "auto") {
    const w = byHand("bk");
    if (w) return byHandLine("bk", w);
    /* the new MANUAL: by hand the element runs at the boil power, so the line says at what. A boil kettle boiling by
       hand needs no caution (The By Hand Rule) */
    if (M.BKHAND) return el.on ? `Heating by hand at ${handLvl()} %` : `MANUAL · heats at ${handLvl()} % by hand`;
    return "MANUAL · element by hand";
  }
  /* a forgotten pause would quietly stop the boil, so the line counts it, in Prompt Amber like the button */
  if (el.paused) return `<span class="warn">Heat paused for <span id="pz">${mmss(pausedFor())}</span></span>`;
  /* a hold is a target like the HLT's, and from BoilPower 0.0.3.post8 a PID holds it as the HLT's PID holds its own, so
     its line reads exactly like the HLT's. The element can be off just below the target while the wort still rises, and
     comes back on as the rise slows, so the line doesn't say where it heats again */
  if (ho != null) {
    const d = ho - V.pv;
    if (Math.abs(d) < 0.3) return "At target";
    const eta = GRAPHS ? graphETA(G(), "bk") : "";
    return (d > 0 ? `${d.toFixed(1)} ${U} below target` : `${(-d).toFixed(1)} ${U} above target`) + (eta ? ` · ${eta}` : "");
  }
  if (V.pv >= boilFrom()) return "Boiling";
  /* still at the boil power below the boil point: say what happens next, or that it won't */
  if (bkLatched()) return V.keep !== false ? `Below a boil · full power at ${bkLetGo()} ${U}`
    : `Not boiling · ${(boilFrom() - V.pv).toFixed(1)} ${U} below ${boilTh()} ${U}`;
  const eta = GRAPHS ? graphETA(G(), "bk") : "";
  return "Full power until it boils" + (eta ? ` · ${eta}` : "");
}
/* BoilPower's output in a hold. From 0.0.3.post8 (M.BKNEW) a PID sets it: 14 % for each °F short, up to 100 %, plus
   what its integral has built up
   near the target, less a brake on the wort's rise. For the demo, the first moment: a hold just begun has built up
   nothing, so it starts at 14 % a °F short (52 % at 3.7 °F, the plugin's first pass on the simulators' kettle). One
   already running (running) has built up about what the kettle loses where it holds, 21 % at 150 °F and 26 % at 170 °F
   on the simulators' kettle, so it carries on from that, a little past the target too. An older BoilPower
   (_hold_climb_power): full power from 7.2 °F below, easing to Hold_Power (30 %) at the hold, off at or above it; inside
   3.6 °F it only carries on heating (running: it was heating), so a fresh start there rests. For the demo, in °F. */
function holdOut(T, pv, running) {
  const below = T - pv;
  if (M.BKNEW) return Math.round(Math.min(100, Math.max(0, 14 * below + (running ? Math.max(0, 21 + (T - 150) / 4) : 0))));
  if (below >= 7.2) return 100;
  if (below <= 0 || (below <= 3.6 && !running)) return 0;
  return Math.trunc(30 + 70 * below / 7.2);
}
/* ending a pause (carrying on, MANUAL, ALL OFF) also takes CraftBeerPi's forgotten-pause warning down (demo) */
function endPause() {
  const el = st.a.bkEl;
  el.paused = false; el.pauseWarned = false;
  if (st.banner && st.banner.pausegt) st.banner = null;
  questionGone(DEMO.pauseBanner().title, "no longer needed");
}
function powerHTML() {
  const V = st.v.bk, el = st.a.bkEl, auto = V.mode === "auto", pend = st.pend["p:bk"];
  const why = st.link === "lost" ? PAUSED : pend ? WAIT : !auto && el.missing ? "CraftBeerPi has no boil element set up." : "";
  return b("tgtbtn pwrbtn", auto ? `BOIL POWER ${V.bp} %` : `POWER ${el.lvl} %`,
    pend ? "sending…" : auto ? `used from ${boilTh()} ${M.U} · change` : "used by hand · change",
    {cmd: "pwr:bk", why, expanded: !!st.edit && st.edit.kind === "pwr"});
}
/* the new boil kettle's boil power, in its window while the target is BOIL: the green number is the setting, so it is the
   button that opens the power box (TARGET sits beside AUTO/MANUAL). Framed like the graph's chosen span, with a
   small "change" like every other button's, so it reads as a control. Its tap area is at least 44 px tall. In the new
   MANUAL it is the level the element heats at by hand, the boil power, read as HAND (svCell) */
function boilReadHTML() {
  const V = st.v.bk, pend = st.pend["p:bk"], why = st.link === "lost" ? PAUSED : pend ? WAIT : "", hand = bkHand(), p = hand ? handLvl() : V.bp;
  return `<button type="button" class="svbtn" data-cmd="pwr:bk" aria-expanded="${!!st.edit && st.edit.kind === "pwr"}" aria-label="${hand ? `Power by hand ${p} percent, the boil power` : `Boil power ${p} percent`}: change"${why ? ` aria-disabled="true" data-why="${esc(why)}"` : ""}><span class="svv">${p}<span class="u">%</span></span><small>${pend === "set" ? "sending…" : "change"}</small></button>`;
}
/* the new boil kettle's TARGET box: the HLT's, plus BOIL, so a target of 170 °F holds there, as on the HLT. Anything
   from the boil point less the margin up is BOIL, so the steps run …205.6, 206.5, BOIL, and a
   typed 212 is BOIL too; BOIL is the top, so + is refused there. SET BOIL sends the boil point as the target. The third
   row: BOIL, pressed while the box says BOIL, and BOIL POWER, the second way to the power box. */
function bkTgtEditorHTML() {
  const val = st.edit.val, boil = val >= bkLetGo(), x = boil ? "BOIL" : val.toFixed(1);
  const top = boil ? "BOIL is the top. BOIL AT, under BOIL POWER, sets where the boil starts." : "";
  const key = (d, l) => `<button type="button" data-cmd="tstep:${d}" aria-label="${l}"${d > 0 && top ? ` aria-disabled="true" data-why="${esc(top)}"` : ""}>${d < 0 ? "−" : "+"}${Math.abs(d) === 1 ? "1" : ".1"}</button>`;
  return `<div class="editor bktgt" role="group" aria-label="New target for the boil kettle">
    ${key(-1, "Down 1 degree")}${key(-0.1, "Down 0.1 degree")}
    <input id="tin" inputmode="decimal" value="${x}" aria-label="New target in ${M.U}, or BOIL">
    ${key(0.1, "Up 0.1 degree")}${key(1, "Up 1 degree")}
    <button type="button" class="ok" data-cmd="tset">SET <span id="tok">${boil ? "BOIL" : `${x} ${M.U}`}</span></button><button type="button" class="no" data-cmd="tcancel">CANCEL</button>
    <button type="button" class="tboil" data-cmd="tboil" aria-pressed="${boil}">BOIL<small>full power to ${boilTh()} ${M.U}</small></button><button type="button" class="tpwr" data-cmd="pwr:bk">BOIL POWER<small>change</small></button></div>`;
}
/* the boil power's one-tap steps either side of the element button while AUTO boils, in the power
   box's order, −5 −1 … +1 +5. One tap sends set_boil_power; a step that would pass 0 or 100 % stops there, and only at the
   end itself is the button refused. */
function nudgeHTML(d) {
  const V = st.v.bk, pend = st.pend["p:bk"], p = bkHand() ? handLvl() : V.bp;
  const why = st.link === "lost" ? PAUSED : pend ? WAIT : d < 0 && p <= 0 ? "The boil power is already 0 %." : d > 0 && p >= 100 ? "The boil power is already 100 %." : "";
  /* waiting for CraftBeerPi, all four are greyed and the one pressed shows the lamps' marching stripes; the wait is kept
     under the step itself, so −5 and −1 can't both look pressed. The spoken name says "percent" */
  return b(`cmdbtn nudge${pend === String(d) ? " sending" : ""}`, `${d < 0 ? "−" : "+"}${Math.abs(d)} %`, "",
    {cmd: `pnudge:${d}`, why, label: `Boil power ${d < 0 ? "down" : "up"} ${Math.abs(d)} percent`});
}
/* the element button in AUTO: not locked, a tap pauses the heat (set_paused) and keeps AUTO, the recipe and the boil power;
   PAUSED, in Prompt Amber, heats again with a held press, like any heat. In MANUAL it is the usual element button; in the
   new MANUAL, between the steps, narrow as in AUTO (bkHandLampHTML) */
function bkLampHTML() {
  const a = st.a.bkEl, V = st.v.bk, pend = st.pend["a:bkEl"], name = M.ACT.bkEl.name;
  if (V.mode !== "auto" && M.BKHAND && bkNudges() && !TIGHT && !a.failed) return bkHandLampHTML();
  if (V.mode !== "auto" || (a.failed && !pend)) return lampHTML("bkEl");
  /* between the boil power's four steps the button is narrow, so its name is left to the faceplate's title (it is the
     boil kettle's only element) and kept for screen readers; the line says only what a press does. Waiting for
     CraftBeerPi there, it keeps its state word, as the steps keep theirs, and the line says what is on its way:
     PAUSING… needs 75 px and the button has 63 at 1366 px, and a word that wrapped would make all three faceplates'
     rows taller for that moment. With the steps in a row of their own (TIGHT) it has the row to itself, as in MANUAL */
  const narrow = bkNudges() && !TIGHT, nm = narrow ? `<span class="sr">${name} · </span>` : `${name} · `;
  let s, t, n, cmd, h = false;
  if (pend && narrow) { s = "pending"; t = a.paused ? "PAUSED" : a.on ? "HEATING" : "OFF"; n = nm + ({pause: "pausing…", resume: "heating…"}[pend] || "waiting…"); cmd = "noop"; }
  else if (pend) { s = "pending"; t = pend === "pause" ? "PAUSING…" : pend === "resume" ? "CARRYING ON…" : pend === "on" ? "SWITCHING ON…" : "SWITCHING OFF…"; n = nm + "waiting for CraftBeerPi"; cmd = "noop"; }
  else if (a.paused) { s = "paused"; t = "PAUSED"; n = nm + "hold to heat"; cmd = "pause:off"; h = true; }
  else { s = a.on ? "heating" : "off"; t = a.on ? "HEATING" : "OFF"; n = nm + "tap to pause"; cmd = "pause:on"; }
  const why = st.link === "lost" ? PAUSED : pend ? WAIT : "", hh = h && !why;
  return `<button type="button" class="lamp" data-state="${s}" data-cmd="${cmd}"${hh ? " data-hold" : ""}${why ? ` aria-disabled="true" data-why="${esc(why)}"` : ""}>${hh ? '<span class="fill"></span>' : ""}<span class="st">${t}</span><span class="nm">${n}</span></button>`;
}
/* the element in the new MANUAL, narrow between the steps as in AUTO: its name left to the faceplate's title and kept for
   screen readers, the line saying only what a press does. Switching it on by hand is heat, so held */
function bkHandLampHTML() {
  const a = st.a.bkEl, pend = st.pend["a:bkEl"], nm = `<span class="sr">${esc(M.ACT.bkEl.name)} · </span>`;
  let s, t, n, h = false;
  if (pend) { s = "pending"; t = a.on ? "HEATING" : "OFF"; n = nm + (pend === "on" ? "heating…" : "stopping…"); }
  else if (a.on) { s = "heating"; t = "HEATING"; n = nm + "tap to turn off"; }
  else { s = "off"; t = "OFF"; n = nm + "hold to turn on"; h = true; }
  const why = st.link === "lost" ? PAUSED : pend ? WAIT : "", hh = h && !why;
  return `<button type="button" class="lamp" data-state="${s}" data-cmd="act:bkEl"${hh ? " data-hold" : ""}${why ? ` aria-disabled="true" data-why="${esc(why)}"` : ""}>${hh ? '<span class="fill"></span>' : ""}<span class="st">${t}</span><span class="nm">${n}</span></button>`;
}
/* the steps show while the boil power is what the element heats at: in AUTO, not while it holds a temperature, and in the
   new MANUAL, where the element runs at the boil power by hand too, with a target to hold as well (MANUAL doesn't use the
   target, and the line, element off, or OUT, heating, shows the level they change). Not in MANUAL with an older
   BoilPower, where they would seem to set the element's own level, nor while the boil kettle's box is open, which has
   steps of its own */
const bkNudges = () => !!M.BKNEW && (st.v.bk.mode === "auto" ? !bkHolding() : !!M.BKHAND) && !(st.edit && st.edit.v === "bk");
/* KEEP BOILING, which chooses between keeping the boil and letting the boil power alone drive the temperature: at the end
   of the nameplate row, the box is the LED, lit Setpoint Green with a tick while ticked. One tap
   sets Keep_Boiling (set_keep_boiling), in any mode. Shown only while the target is BOIL: a hold never uses it. */
function keepHTML() {
  const V = st.v.bk, on = V.keep !== false, pend = st.pend["k:bk"], lost = st.link === "lost";
  const why = lost ? PAUSED : pend ? WAIT : "";
  return `<button type="button" class="keep${lost ? " stale" : ""}" role="checkbox" aria-checked="${on}" data-cmd="keep:bk"${pend ? ' data-state="pending"' : ""}${why ? ` aria-disabled="true" data-why="${esc(why)}"` : ""}><span class="box" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3.2 8.4l3 3 6.6-7"/></svg></span><span class="kl">KEEP BOILING</span><span class="sr">: full power again if the wort falls ${margin()} ${M.U} below a boil</span></button>`;
}
/* the usual boil power (Usual_Boil_Power), a reading in the power box: blank in Hardware, each recipe keeps the last. The
   number and its % stay on one line: where the box is narrow, USUAL goes over them */
const usualHTML = () => st.v.bk.usual == null ? `USUAL <span class="nw">– –</span><small>none · set one in Hardware</small>`
  : `USUAL <span class="nw">${st.v.bk.usual} %</span><small>starts each recipe · set in Hardware</small>`;
function editorHTML(v) {
  if (st.edit.kind === "pwr") {
    const p = st.edit.val;
    return `<div class="editor pwr" role="group" aria-label="${st.edit.what === "boil" ? "New boil power for the boil kettle" : "New power for the boil element by hand"}">
    <button type="button" data-cmd="pstep:-5" aria-label="Down 5 percent">−5</button><button type="button" data-cmd="pstep:-1" aria-label="Down 1 percent">−1</button>
    <input id="tin" inputmode="numeric" value="${p}" aria-label="${st.edit.what === "boil" ? "New boil power in percent" : "New power by hand in percent"}">
    <button type="button" data-cmd="pstep:1" aria-label="Up 1 percent">+1</button><button type="button" data-cmd="pstep:5" aria-label="Up 5 percent">+5</button>
    <button type="button" class="ok" data-cmd="pset">SET <span id="tok">${p}</span> %</button><button type="button" class="no" data-cmd="tcancel">CANCEL</button>${M.BKNEW ? `
    <button type="button" class="bkat" data-cmd="bat">BOIL AT ${boilTh()} ${M.U}<small>full power until then · change</small></button><p class="usual">${usualHTML()}</p>` : ""}</div>`;
  }
  if (bkNew(v) && st.edit.kind === "tgt") return bkTgtEditorHTML();
  /* the HLT's and the mash tun's target, the boil kettle's with an older BoilPower, or the new one's boil point (BOIL AT) */
  const x = st.edit.val.toFixed(1), at = st.edit.kind === "bat";
  return `<div class="editor" role="group" aria-label="${at ? "New boil temperature for the boil kettle" : `New target for the ${M.VNAME[v].toLowerCase()}`}">
    <button type="button" data-cmd="tstep:-1" aria-label="Down 1 degree">−1</button><button type="button" data-cmd="tstep:-0.1" aria-label="Down 0.1 degree">−.1</button>
    <input id="tin" inputmode="decimal" value="${x}" aria-label="${at ? `New boil temperature in ${M.U}` : `New target in ${M.U}`}">
    <button type="button" data-cmd="tstep:0.1" aria-label="Up 0.1 degree">+.1</button><button type="button" data-cmd="tstep:1" aria-label="Up 1 degree">+1</button>
    <button type="button" class="ok" data-cmd="tset">SET <span id="tok">${x}</span> ${M.U}</button><button type="button" class="no" data-cmd="tcancel">CANCEL</button></div>`;
}
/* an element on by hand: its vessel in MANUAL, and no AUTO running it, neither its own nor the mash tun's HERMS. In MANUAL
   nothing compares the temperature with the target, so the element runs until someone turns it off. t: the target it
   won't stop at (the HLT's SV; the proposed boil kettle's, when it is below where BOIL starts), or null: none, or one
   at or past where BOIL starts, which the wort or water boils before it reaches. over: "boil" from where BOIL starts,
   else "target" from 2 °F (1 °C) past the target, else "". The boil kettle with its target at BOIL, or none, boils by
   hand as a boil kettle should: not this. CraftBeerPi raises its alarm for the same (cbpi/extension/byhand) */
const byOver = () => M.U === "°C" ? 1 : 2;
function byHand(v) {
  const el = v === "hlt" ? st.a.hltEl : v === "bk" ? st.a.bkEl : null, V = st.v[v];
  if (!el || !el.on || el.by || V.mode === "auto" || (v === "hlt" && st.v.mt.mode === "auto")) return null;
  if (v === "bk" && !(M.BKNEW && bkHoldT() != null)) return null;
  const raw = v === "bk" ? bkHoldT() : V.sv, t = raw != null && raw < bkLetGo() ? raw : null;
  return {t, over: V.pv >= bkLetGo() ? "boil" : t != null && V.pv >= t + byOver() ? "target" : ""};
}
/* while it heats by hand, the line under the window says nothing will stop it, in Prompt Amber, in the words of the
   lines it stands in for ("below target") and of the element's button ("tap to turn off"); past its target, or near the
   boil, in light red, with CraftBeerPi's alarm in the title bar. Each fits one line at the narrowest faceplate, 229 px at
   1180 px wide, so the buttons under it don't move as it changes */
function byHandLine(v, w) {
  if (w.over === "target") return `<span class="alarm">${(st.v[v].pv - w.t).toFixed(1)} ${M.U} above target · heating by hand</span>`;
  if (w.over === "boil") return `<span class="alarm">Near the boil · heating by hand</span>`;
  return `<span class="warn">Heating by hand · ${w.t != null ? "won't stop at target" : "until you turn it off"}</span>`;
}
/* the line under the window. From 900 px wide the three faceplates share their rows, so a line on two lines would move
   every AUTO/MANUAL under it: each line here, and in bkLine and byHandLine, fits on one line with at least 8 px to spare
   at the narrowest faceplate (229 px inside, at 1180 px wide), with three-digit numbers */
function devHTML(v) {
  const stale = s => `<span class="stale">${s}</span>`;
  if (st.link === "lost") return st.age == null ? stale("No reading yet") : `<span class="age">Last reading ${st.age} s ago</span>`;
  const V = st.v[v];
  if (V.missing) return stale("Not set up");
  /* live, a probe that hasn't given a reading since the page opened; the demo's moments with a silent probe
     (#probes-none, #check-probe) keep the mockup's line, which goes by the vessel's mode */
  if (V.pv == null && !DEMO_MODE) return stale("No reading yet");
  if (bkNew(v)) return bkLine();
  const herms = v === "hlt" && hermsOn(), driven = V.mode === "auto" || herms;
  /* AUTO with no target (unset, 0 or below) runs but holds nothing, so nothing heats. The line says so at once, in Prompt
     Amber, and never calls it MANUAL; CraftBeerPi's own warning follows in the title bar after 5 s */
  if (herms && st.v.mt.sv == null) return `<span class="warn">No mash tun target, so it won't heat</span>`;
  if (noTarget(v)) return `<span class="warn">${v === "mt" && M.HERMS !== false ? "No target, so the HLT won't heat" : "No target, so it won't heat"}</span>`;
  const w = byHand(v);
  if (w) return byHandLine(v, w);
  /* the control probe at the HERMS outlet with the pump stopped for the dough-in reads the water standing in the HLT's
     coil, not the mash (coilStill): said where the number is, in place of how far it is from target */
  if (v === "mt" && coilStill()) return `<span class="warn">Pump off: tun temp unknown</span>`;
  if (!driven || V.sv == null) return v === "mt" ? "MANUAL · wort pump by hand" : "MANUAL · element by hand";
  if (v === "bk" && V.pv >= V.sv - 0.5) return "Boiling";
  const d = V.sv - V.pv;
  if (Math.abs(d) < 0.3) return "At target";
  const eta = GRAPHS ? graphETA(G(), v) : "";
  return (d > 0 ? `${d.toFixed(1)} ${M.U} below target` : `${(-d).toFixed(1)} ${M.U} above target`) + (eta ? ` · ${eta}` : "");
}
/* layout B's faceplate also shows output and mode, like a hardware PID controller. OUT is the element's power now, on
   every vessel and in every state: on the boil kettle 100 % while it heats to the boil, the boil power once it boils,
   0 while paused, and the hand level in MANUAL. The green BOIL number is the setting; OUT is what the element is doing */
function auxHTML(v) {
  const e = v === "hlt" ? st.a.hltEl : v === "bk" ? st.a.bkEl : null, el = e && !e.missing ? e : null;
  const mode = v === "hlt" && hermsOn() ? "HERMS" : st.v[v].mode === "auto" ? "AUTO" : "MAN";
  const pct = el && el.on ? el.pct : 0;
  const md = v === "bk" && bkManCue() ? `<span class="mc" title="${esc(MAN_CUE)}">MAN</span><span class="sr">. ${MAN_CUE}</span>` : mode;
  return `<dl class="aux"><dt>OUT</dt><dd>${el ? pct + " %" : "– –"}<span class="outbar"${el ? "" : ' style="visibility:hidden"'} aria-hidden="true"><i style="width:${pct}%"></i></span></dd><dt>MODE</dt><dd>${md}</dd></dl>`;
}
/* MANUAL where AUTO is usual (the new MANUAL, The Usual Mode Rule): the boil kettle in MANUAL with a reading AUTO could
   work from, while its element heats by hand or a step that boils or holds a temperature in it runs. Its MODE then says
   MAN boxed in Prompt Amber, so that heating by hand isn't taken for BoilPower's boil. Not while the boil waits for the
   brewer (the recipe ready, held), when nothing heats in either mode, nor with no connection, when nothing on the window
   is current. No sound, no alarm and no line of its own */
const MAN_CUE = "In MANUAL, BoilPower isn't running the boil kettle, as it does in AUTO.";
function bkManCue() {
  const V = st.v.bk, r = st.recipe, s = r && M.RECIPE.steps[r.cur];
  if (!M.BKHAND || st.link === "lost" || V.mode === "auto" || V.pv == null) return false;
  return st.a.bkEl.on || !!(s && s.k === "bk" && s.temp > 0 && r.state === "running");
}
function hermsRowHTML() {
  const why = st.link === "lost" ? PAUSED : `The mash tun's AUTO sets this, up to its own target +${M.HERMS_DELTA} ${M.U}. Set the mash tun to MANUAL to take over.`;
  return `<div class="moderow"><button type="button" class="tgtbtn herms" data-cmd="noop" aria-disabled="true" data-why="${esc(why)}"><span class="lb">HERMS</span><small>run by the mash tun · switch it to MANUAL to take over</small></button></div>`;
}
/* the faceplate's second readout: the SV; the new boil kettle's is its hold, read like the HLT's target, or while its target
   is BOIL, the boil power, and its button. In the new MANUAL that green number is the power the element runs at by hand,
   so it reads HAND, not BOIL, which is AUTO's */
function svCell(v) {
  const V = st.v[v], u = `<span class="u">${M.U}</span>`;
  if (!bkNew(v)) return ["SV", V.sv == null ? "– –" : f1(V.sv) + u];
  const ho = bkHoldT();
  return ho != null ? ["SV", f1(ho) + u] : [bkHand() ? "HAND" : "BOIL", boilReadHTML()];
}
function plateHTML(v) {
  const V = st.v[v], [svT, svV] = svCell(v);
  /* the new boil kettle has TARGET beside AUTO/MANUAL, as the HLT does, and its element button between the boil power's
     steps, −5 −1 … +1 +5, where four 44 px steps and HEATING fit in one row. On tight faceplates (TIGHT) the steps have
     a row of their own under AUTO/MANUAL and TARGET, so that, as they come and go with AUTO, a hold or the power box,
     nothing above them moves. Where the page scrolls (STACKED), the row keeps its place while the steps are away, so
     the page's height doesn't change and nothing below moves either */
  const pw = bkNew(v) && M.VACT.bk.includes("bkEl"), nudge = pw && bkNudges(), own = nudge && TIGHT, keep = pw && TIGHT && STACKED && !own;
  const lamps = pw ? (nudge && !own ? nudgeHTML(-5) + nudgeHTML(-1) + bkLampHTML() + nudgeHTML(1) + nudgeHTML(5) : bkLampHTML())
    : M.VACT[v].map(lampHTML).join("") + (v === "bk" && M.BOILPOWER && !M.BKNEW ? powerHTML() : "");
  const mode = `<div class="moderow">${modeHTML(v)}${tgtHTML(v)}</div>`;
  const steps = own ? `<div class="bksteps" role="group" aria-label="Boil power steps">${nudgeHTML(-5) + nudgeHTML(-1) + nudgeHTML(1) + nudgeHTML(5)}</div>`
    : keep ? `<div class="bkspace"></div>` : "";
  return `<section class="plate" id="pl-${v}" aria-labelledby="h-${v}">
    ${bkNew(v) ? `<div class="phead"><h2 id="h-${v}">${M.VNAME[v]}</h2>${bkHoldT() == null ? keepHTML() : ""}</div>` : `<h2 id="h-${v}">${M.VNAME[v]}</h2>`}
    <div class="face${st.link === "lost" ? " stale" : ""}">
      <dl class="pvsv"><dt>PV</dt><dd class="pv">${f1(V.pv)}<span class="u">${M.U}</span></dd>
      <dt>${svT}</dt><dd class="sv">${svV}</dd></dl>
      ${LAYOUT === "b" ? auxHTML(v) : ""}
      ${GRAPHS ? graphHTML(G(), v, "f") : ""}
    </div>
    <p class="dev">${devHTML(v)}</p>${v === "mt" && infoAt() ? `<p class="ssline ipline" data-s="${infoState()}">${infoLine()}</p>` : ""}${v === "bk" && slayer() ? `<p class="ssline">${slayerLine()}</p>` : ""}${lvMode() ? `<p class="ssline lvline">${esc(lvLine(v))}</p>` : ""}
    <div class="ctrls${nudge && !own ? " bkpow" : ""}">${lamps}</div>
    ${st.edit && st.edit.v === v ? editorHTML(v) : v === "hlt" && hermsOn() ? hermsRowHTML() : steps ? `<div class="mstack">${mode}${steps}</div>` : mode}
    <p class="note">${esc(st.notes[v] || "")}</p>
  </section>`;
}
/* tight faceplates: three side by side, each under 276 px inside, where four 44 px keys, their gaps and HEATING (or a
   box's number) don't fit in one row. There the boil power's steps get a row of their own (plateHTML), and so do a
   box's keys, under its number (.plates[data-tight], brewday.css). Measured from the faceplates' own width, so it holds
   at any window size: windows about 900 to 970 px wide, and 1180 to 1320 beside the recipe column */
const TIGHT_IN = 276;
function platesTight() {
  const P = $("#plates"), s = getComputedStyle(P);
  if (s.gridTemplateColumns.split(" ").length < 3) return false;
  const pl = P.querySelector(".plate"), ps = pl && getComputedStyle(pl);
  const inner = pl ? pl.clientWidth - parseFloat(ps.paddingLeft) - parseFloat(ps.paddingRight) : (P.clientWidth - 2 * parseFloat(s.columnGap)) / 3 - 26;
  return inner < TIGHT_IN;
}
// the recipe column under the brewhouse, not beside it: the page scrolls, rather than the drawing giving up height
const mainStacked = () => getComputedStyle($(".main")).gridTemplateColumns.split(" ").length < 2;

/* ---------- recipe column ---------- */
function recipeHTML() {
  const r = st.recipe;
  if (!r) return handHTML();
  const S = M.RECIPE.steps, run = r.state === "running", off = st.link === "lost" ? PAUSED : "";
  const pS = st.pend["r:start"], pX = st.pend["r:stop"], pN = st.pend["r:next"], pC = st.pend["r:check"], pU = st.pend["r:unload"], pB = st.pend.bs;
  /* while UNLOADING… or BrewStart's SETTING… waits, the recipe's own commands wait with it, greyed */
  const sOff = off || (pU || pB ? WAIT : "");
  /* with Heat strike water as step 1, START NOW or HEAT NOW sits under the three (bsGo). While START NOW's check or
     start waits, START NOW says so and START is greyed */
  const G = bsGo(), nowing = !!st.pbNow && !!(pC || pS), sWhy = sOff || (nowing ? WAIT : "");
  const start = pC && !nowing ? `<button type="button" class="lamp" data-state="pending" data-cmd="noop" aria-disabled="true" data-why="${PB_WAIT}"><span class="st">CHECKING…</span><span class="nm">before it starts</span></button>`
    : pS && !nowing ? `<button type="button" class="lamp" data-state="pending" data-cmd="noop" aria-disabled="true" data-why="${WAIT}"><span class="st">STARTING…</span><span class="nm">recipe</span></button>`
    : run ? `<button type="button" class="lamp" data-state="running" data-cmd="noop" aria-disabled="true" data-why="The recipe is already running."><span class="st">RUNNING</span><span class="nm">step ${r.cur + 1} of ${S.length}</span></button>`
    : `<button type="button" class="lamp" data-state="off" data-cmd="r:start"${sWhy ? ` aria-disabled="true" data-why="${sWhy}"` : " data-hold"}>${sWhy ? "" : '<span class="fill"></span>'}<span class="st">START</span><span class="nm">${esc(G.hint || "hold to start")}</span></button>`;
  /* the middle button: STOP while a step runs; RESET, to reset the brew day's progress after a stop, while nothing
     runs and some step has begun (stopped, failed, done, or the boil held for you), as a stopwatch's Reset shows once
     it is stopped. CraftBeerPi refuses a reset while a step runs. On a recipe not begun, STOP is greyed. RESET asks
     first (resetConfirmHTML) */
  const pR = st.pend["r:reset"], begun = r.state === "stopped" || r.cur > 0;
  const stop = !run && (begun || pR) ? b("cmdbtn", pR ? "RESETTING…" : "RESET", "back to step 1", {cmd: "r:reset", why: off || (pR || pU || pB ? WAIT : "")})
    : b("cmdbtn", pX ? "STOPPING…" : "STOP", run ? "tap to stop" : "not running", {cmd: "r:stop", why: off || (pX ? WAIT : "") || (!run ? "The recipe is not running." : "")});
  const last = r.cur >= S.length - 1, notBegun = r.state === "ready" && !r.held;
  /* held before the boil, NEXT STEP is greyed and says how to start it (HELD_NEXT): CraftBeerPi would take it as "start the
     boil". The same on a recipe loaded or reset and not begun, where NEXT would start its first step (NOT_BEGUN) */
  const next = b("cmdbtn", pN ? "MOVING ON…" : "NEXT STEP", last ? "last step" : notBegun ? "not started" : `to ${esc(S[r.cur + 1].n)}`, {cmd: "r:next", why: off || (pN || pU || pB ? WAIT : "") || (r.held ? HELD_NEXT : "") || (notBegun ? NOT_BEGUN : "") || (last ? "This is the last step." : "")});
  const unl = b("unl", pU ? "UNLOADING…" : "UNLOAD", "", {cmd: "r:unload", label: pU ? "" : "Unload the recipe", why: unloadRule().why || ""});
  const eta = brewDayEta();
  return `<h2>${esc(M.RECIPE.name)}</h2>
    <div class="rstat"><p class="rmeta">${run ? "Running" : r.state === "ready" ? "Ready to start" : "Stopped"} · step ${r.cur + 1} of ${S.length}</p>${unl}</div>
    ${eta ? `<p class="reta" id="brew-eta">${eta}</p>` : ""}
    <div class="rctl">${start}${stop}${next}</div>${G.now ? bsNowHTML(G, pC, pS, sOff) : ""}
    ${st.confirmNext ? confirmHTML() : st.confirmReset && !run && begun ? resetConfirmHTML() : st.confirmUnload && !run && unloadAsks(r) ? unloadAskHTML() : st.pbOpen ? pbHTML() : pbFresh() ? nbHTML() : ""}
    ${swHTML()}${gfixHTML(st.gravityCheck, true)}
    ${st.bsOpen ? bsHTML() : `<p class="note">${esc(st.notes.r || "")}</p>`}
    <ol class="steps" aria-label="Recipe steps">${bsAddHTML()}${S.map(stepHTML).join("")}</ol>${M.TIMERS ? timersHTML() : ""}`;
}
function gfixHTML(g, dismissible) {
  if (!g || !g.summary) return "";
  const stt = g.status === "on_target" ? "on_target" : g.status === "high" ? "high" : "low";
  const head = stt === "on_target" ? "Pre-boil gravity on target" : "Pre-boil gravity adjustment";
  const btn = dismissible ? `<button type="button" class="gfix-x" data-cmd="gfix:x" aria-label="Dismiss pre-boil gravity adjustment">OK</button>` : "";
  const parts = String(g.summary).split(/\s+-\s+/);
  const body = parts.length >= 2
    ? `${esc(parts[0])}<span class="gfix-act">${esc(parts.slice(1).join(" - ").replace(/^[a-z]/, c => c.toUpperCase()))}</span>`
    : esc(g.summary);
  return `<div class="gfix" id="${dismissible ? "gfix-card" : "ph-gfix"}" data-gstatus="${stt}" role="status"><p class="gfix-p"><b>${head}</b>${body}</p>${btn}</div>`;
}
function brewDayEta() {
  const r = st && st.recipe, S = M && M.RECIPE && Array.isArray(M.RECIPE.steps) ? M.RECIPE.steps : [];
  if (!r || !S.length || r.state === "done" || S.every(s => s.state === "done")) return "";
  const now = graphNow();
  if (now == null || !Number.isFinite(now)) return "";
  const rate = M.U === "°C" ? 0.85 : 1.5;
  let total = 0, prevTarget = null;
  const stepTarget = s => {
    const t = num(s && (s.target ?? (s.props && s.props.Temp)));
    return t != null && t > 0 ? t : null;
  };
  const stepMins = s => {
    const m = num(s && (s.mins ?? (s.props && s.props.Timer)));
    return m != null && m > 0 ? m : 0;
  };
  for (let i = Math.max(0, r.cur); i < S.length; i++) {
    const s = S[i], tp = String(s.type || ""), tgt = stepTarget(s), mins = stepMins(s);
    if (i === r.cur) {
      if (s.left != null && Number.isFinite(s.left) && s.left > 0) {
        total += s.left;
      } else if (tp === "BrewStart") {
        const at = bsAhead(s) ? bsAt(s) : null;
        if (at != null && at > st.t) total += Math.min(86400, at - st.t);
        else {
          const hlt = st.v && st.v.hlt && num(st.v.hlt.pv);
          const diff = tgt != null && hlt != null ? Math.max(0, tgt - hlt) : 60;
          total += Math.max(300, Math.min(3600, Math.round((diff / rate) * 60)));
        }
      } else if (tp === "MashInStep") {
        total += 600;
      } else if (tp === "BoilStep") {
        const bk = st.v && st.v.bk && num(st.v.bk.pv), boilT = tgt ?? (M.U === "°C" ? 99 : 210);
        const ramp = bk != null && bk < boilT - 2 ? Math.min(2400, Math.max(300, Math.round(((boilT - bk) / rate) * 60))) : 0;
        total += ramp + (mins || 60) * 60;
      } else if (tp === "SpargeStep") {
        total += (mins || 45) * 60;
      } else if (tp === "CooldownStep") {
        total += 1200;
      } else {
        const mt = st.v && st.v.mt && num(st.v.mt.pv);
        const ramp = tgt != null && mt != null && mt < tgt - 1 ? Math.min(1800, Math.max(180, Math.round(((tgt - mt) / (rate * 0.6)) * 60))) : 0;
        total += ramp + mins * 60;
      }
    } else {
      if (tp === "BrewStart") total += 1800;
      else if (tp === "MashInStep") total += 600;
      else if (tp === "MashStep") total += mins * 60 + (tgt != null && prevTarget != null && tgt > prevTarget + 2 ? 600 : 0);
      else if (tp === "SpargeStep") total += (mins || 45) * 60;
      else if (tp === "BoilStep") total += (mins || 60) * 60 + 1200;
      else if (tp === "CooldownStep") total += 1200;
      else if (mins > 0) total += mins * 60;
    }
    if (tgt != null) prevTarget = tgt;
  }
  if (total < 60) return "";
  const finishSec = ((Math.round(now + total) % 86400) + 86400) % 86400;
  const finishStr = formatTimeOfDay(hhmm(finishSec), {format: fmtNow()});
  const minsLeft = Math.round(total / 60), h = Math.floor(minsLeft / 60), m = minsLeft % 60;
  const dur = h > 0 ? (m > 0 ? `${h} h ${m} min left` : `${h} h left`) : `${m} min left`;
  return `Est. finish <strong>~${esc(finishStr)}</strong> (${esc(dur)})`;
}
/* Heat strike water as step 1 on a recipe not begun: START's small line is "hold to start" in every case, so START,
   STOP and NEXT STEP stay one height; when the water will be hot is on step 1's row. With a time to come, START NOW starts the brew
   with that time dropped for this brew, so the water heats now. Once started, while BrewStart waits for its time, or
   runs neither heating nor asking anything (bsIdle), HEAT NOW in the same place heats it now, so there is always a way
   to heat. START NOW and HEAT NOW only where CraftBeerPi and BrewStart can do them (bsStartsNow, bsHeatsOnAsk).
   {hint, now: "start" or "heat"} */
function bsGo() {
  const r = st.recipe, s = M.RECIPE.steps[0];
  if (!r || !s || s.type !== "BrewStart") return {};
  if (pbFresh()) return bsAhead(s) ? {hint: "hold to start", now: bsStartsNow() ? "start" : ""} : {hint: "hold to start"};
  return r.cur === 0 && (bsWaits() || bsIdle()) && bsHeatsOnAsk() ? {now: "heat"} : {};
}
/* START NOW, or HEAT NOW once started, across the column under START, STOP and NEXT STEP. Both switch the element on,
   so both are held for one second, as START is (The Held Heat Rule), and under them, until one has been held in this
   session (the browser tab), a line says so */
const BS_NOW_HOLD = "One press: hold it for a second, like START, because it switches the element on.";
let bsNowHeld = false;
const bsNowTold = () => { if (bsNowHeld) return true; try { return window.sessionStorage.getItem("bd-now-held") === "1"; } catch (_) { return false; } };
function bsNowTell() { bsNowHeld = true; try { window.sessionStorage.setItem("bd-now-held", "1"); } catch (_) { /* private window: this page only */ } }
function bsNowHTML(G, pC, pS, sOff) {
  const heat = G.now === "heat", nowing = !heat && !!st.pbNow && !!(pC || pS);
  const why = heat ? (st.link === "lost" ? PAUSED : st.pend.bs || st.pend.b ? WAIT : "") : sOff || (pC || pS ? WAIT : "");
  const lamp = nowing ? `<button type="button" class="lamp" data-state="pending" data-cmd="noop" aria-disabled="true" data-why="${pC ? PB_WAIT : WAIT}"><span class="st">${pC ? "CHECKING…" : "STARTING…"}</span><span class="nm">${pC ? "before it starts" : "recipe"}</span></button>`
    : `<button type="button" class="lamp" data-state="off" data-cmd="${heat ? "r:heatnow" : "r:now"}"${why ? ` aria-disabled="true" data-why="${why}"` : " data-hold"}>${why ? "" : '<span class="fill"></span>'}<span class="st">${heat ? "HEAT NOW" : "START NOW"}</span><span class="nm">heats immediately</span></button>`;
  return `<div class="rnow">${lamp}${bsNowTold() ? "" : `<p class="rnowh">${BS_NOW_HOLD}</p>`}</div>`;
}
/* HEAT NOW in the recipe column, held, while BrewStart waits for its time or runs neither heating nor asking (bsIdle):
   BrewStart's own heat-now action (HeatNow, POST /step2/action/{id}), which heats as if its time had come, the time
   dropped for this run. Also HEAT NOW on Brew Day's own question for BrewStart's element power (banner) */
function bsHeatNowCmd(banner = false) {
  const r = st.recipe, s = r && M.RECIPE.steps[r.cur];
  if (!s || s.type !== "BrewStart" || st.pend.bs || st.pend.b) return renderAll();
  if (!banner && !(bsWaits() || bsIdle())) return renderAll();
  if (DEMO_MODE) return banner ? send("b", "heatnow", `${s.n} answered: Heat now`, () => { questionGone(s.n); st.banner = null; bsGoHot(s); })
    : send("bs", "heatnow", `${s.n}: heat now`, () => bsGoHot(s));
  exec(banner ? "b" : "bs", "heatnow", banner ? `${s.n} answered: Heat now` : `${s.n}: heat now`, () => api.stepAction(s.id, "HeatNow", {}), {
    refused: res => {
      const d = res.data && typeof res.data === "object" ? res.data : null, why = d && (d.detail || d.error) ? String(d.detail || d.error) : "";
      if (res.status !== 400 || !why) return false;
      note("r", `${s.n} didn't heat: ${why}`);
      return true;
    },
    fail: () => alarm(`${s.n} did not start heating. Hold HEAT NOW to try again.`, "OK", "b:ok")
  });
}
/* NEXT STEP's question. Skipping BrewStart as the strike water step before it holds the water (while it waits or heats)
   starts MashIn on the Mash Tun with the tun still empty, so it says so; once BrewStart holds the water, the answer moves
   it on as its own question's does */
function confirmHTML() {
  const r = st.recipe, cur = M.RECIPE.steps[r.cur], nx = M.RECIPE.steps[r.cur + 1];
  const dry = cur.type === "BrewStart" && bsStrike() && r.bsHeat !== "holding" && nx.k === "mt"
    ? ` The strike water isn't in the ${esc(DEMO_MODE ? DEMO.KNAME.mt : (M.K && M.K.mt && M.K.mt.name) || "Mash Tun")} yet, so its pump would start with the tun empty.` : "";
  return `<div class="confirm" role="group" aria-labelledby="cf-t"><p id="cf-t">Skip the rest of <b>${esc(cur.n)}</b>${cur.min ? ` (${mmss(r.left)} left)` : ""} and start <b>${esc(nx.n)}</b>${nx.temp ? ` at ${cutsOn() && swCutStep(nx) ? bsTo(nx).toFixed(1) : nx.temp} ${M.U}` : ""}?${dry}</p><div><button type="button" class="yes" data-cmd="r:next-yes">SKIP TO ${esc(nx.n.toUpperCase())}</button><button type="button" data-cmd="r:next-no">KEEP GOING</button></div></div>`;
}
/* a confirm box's rows under its question, each led by a small label: what it forgets, loses, clears and keeps. A
   list, so a screen reader hears each label with its row */
const cfRows = R => `<dl class="cfl">${R.filter(Boolean).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>`;
/* RESET's question, as NEXT STEP's: a reset can't be undone, so its rows say what CraftBeerPi forgets (the steps done,
   and the minutes the stopped step had run: a 40 min rest stopped at 16 runs all 40 again), what goes with it (the
   questions about the brew), and what it leaves alone. Its answers say what each does; neither is the default */
function resetConfirmHTML() {
  const r = st.recipe, S = M.RECIPE.steps, cur = S[r.cur], n = r.cur, lost = [];
  if (n) lost.push(n === 1 ? "step 1 done" : `steps 1–${n} done`);
  const ran = r.state === "stopped" && cur.min ? cur.min * 60 - r.left : 0;
  if (ran > 0) lost.push(`${esc(cur.n)} ${ran < 60 ? "under 1" : Math.floor(ran / 60)} of ${cur.min} min`);
  const rows = cfRows([["Forgets", lost.length ? lost.join(" · ") : "nothing yet"],
    brewQuestions().length ? ["Clears", "its questions waiting for you"] : null,
    ["Keeps", `kettles, pumps, ${M.TIMERS ? "timers" : "the rest timer"} as they are`]]);
  return `<div class="confirm" role="group" aria-labelledby="cf-t"><p id="cf-t">Reset to step 1, <b>${esc(S[0].n)}</b>?</p>${rows}<div><button type="button" class="yes" data-cmd="r:reset-yes">RESET TO STEP 1</button><button type="button" data-cmd="r:reset-no">${n ? `STAY AT STEP ${n + 1}` : "STAY STOPPED"}</button></div></div>`;
}
/* UNLOAD, at the end of the status line: the recipe off Brew Day, back to brewing by hand (POST /step2/clear). The recipe
   pages' rules, for LOAD and UNLOAD alike: one tap on a recipe not begun, which the Recipe Book still has as it was
   saved; a question once a brew has begun and nothing runs (unloadAskHTML), as RESET asks; greyed while a step runs,
   BrewStart waiting for its time included, saying what runs. CraftBeerPi refuses it then (409 step_running). A recipe
   the Recipe Book doesn't have (steps built on Brew Steps and never saved there) can't be loaded again, so UNLOAD asks
   for it even before it begins. The screen finds it in the book by its name: true, false, or null while it can't tell
   (the book not read yet, or its read failed), when UNLOAD asks too */
const inBook = () => DEMO_MODE ? M.BOOK.some(x => x.n === M.RECIPE.name) : bookNames ? bookNames.has(M.RECIPE.name) : null;
function unloadRule() {
  const r = st.recipe, P = st.pend;
  if (st.link === "lost") return {why: PAUSED};
  if (P["r:check"]) return {why: PB_WAIT};
  if (["r:unload", "r:start", "r:stop", "r:next", "r:reset", "r:load", "sw", "swv", "swg", "bs"].some(k => P[k])) return {why: WAIT};
  if (r.state === "running") return {why: unloadRunWhy(r)};
  return unloadAsks(r) ? {ask: true} : {};
}
const unloadAsks = r => r.state === "stopped" || r.cur > 0 || inBook() !== true;
/* what runs, in brewing words, as the recipe pages' greyed LOAD says it: the step and what it waits for, as its row
   says it, or its time left. BrewStart planning Ready by names its kettle (its Heat_Kettle), the HLT's figure and the
   time; once it heats (bsHeat), the water it heats, and holding it, that it waits for you. The HLT's figure for
   BrewStart and the strike water step is what the HLT heats to (bsTo), the strike less the cut, to 0.1; BrewStart
   waiting has the HLT at what the strike water step heats it to, itself or the MashIn on the HLT it hands over to.
   BrewStart waiting for the brewer (its time blank, or no element power) says so */
function unloadRunWhy(r) {
  const s = M.RECIPE.steps[r.cur], U = M.U, si = strikeIdx(), sw = s.type === "BrewStart" || swCutStep(s);
  const T = s.temp == null ? null : sw && typeof s.temp === "number" && cutsOn() ? bsTo(s).toFixed(1) : s.temp;
  const at = T == null ? "" : s.type === "SpargeStep" ? ` the water to ${T} ${U}` : ` to ${T} ${U}`;
  const S = si >= 0 ? M.RECIPE.steps[si] : null, hot = S && typeof S.temp === "number" && cutsOn() ? bsTo(S).toFixed(1) : T;
  const starts = typeof r.wait === "string" && r.wait.startsWith("STARTS ") ? r.wait.slice(7) : "";
  const what = s.type === "BrewStart" && !r.bsHeat && r.wait !== WAITING_FOR_YOU ? (s.ready ? `${s.n}, waiting to have the ${s.kn || (DEMO_MODE ? DEMO.KNAME[s.k] : "kettle")} at ${hot} ${U} by ${todS(s.ready)}` : `${s.n}, waiting to start${starts ? ` at ${starts}` : ""}`)
    : r.wait === WAITING_FOR_YOU ? `${s.n}, waiting for you`
    : r.wait === true || r.wait === "HEATING" ? `${s.n}, heating${s.type === "BrewStart" ? ` the water to ${T} ${U}` : at}` : r.wait === "COOLING" ? `${s.n}, cooling${at}`
    : r.wait ? `${s.n}, ${String(r.wait).toLowerCase()}` : s.min ? `${s.n}, ${mmss(r.left)} left` : s.n;
  return `Recipe running: ${what}. STOP it first.`;
}
/* UNLOAD's question, with rows as RESET's: what CraftBeerPi forgets (how far the brew got), whether the Recipe Book
   keeps the recipe or it is lost, and what stays as it is. Its answers say what each does; neither is the default */
function unloadAskHTML() {
  const r = st.recipe, s = M.RECIPE.steps[r.cur], n = r.cur + 1, begun = r.state === "stopped" || r.cur > 0, kept = inBook();
  const ran = r.state === "stopped" && s.min ? s.min * 60 - r.left : 0;
  const after = ran >= 60 ? `, ${Math.floor(ran / 60)} of ${s.min} min` : ran > 0 ? `, under 1 of ${s.min} min` : "";
  const at = `step ${n} ${esc(s.n)}${r.state === "stopped" ? after : r.held || r.wait === WAITING_FOR_YOU ? ", waiting for you" : ""}`;
  const keeps = `kettles, pumps, ${M.TIMERS ? "timers" : "the rest timer"} as they are`;
  // live, a Recipe Book that can't be read now can't say whether it has the recipe
  const rows = cfRows([begun ? ["Forgets", at] : null,
    kept ? ["Keeps", `the recipe in the Recipe Book · ${keeps}`] : kept === false ? ["Loses", "the recipe: not in the Recipe Book"] : ["May lose", "the recipe: the Recipe Book can't be checked right now"],
    kept ? null : ["Keeps", keeps]]);
  return `<div class="confirm" role="group" aria-labelledby="cf-t"><p id="cf-t">Unload, brew by hand?</p>${rows}<div><button type="button" class="yes" data-cmd="r:unload-yes">UNLOAD</button><button type="button" data-cmd="r:unload-no">${begun ? `STAY AT STEP ${n}` : "DON'T UNLOAD"}</button></div></div>`;
}
/* LOAD over a recipe the Recipe Book doesn't have asks first, by the recipe pages' rule, as UNLOAD does: a finished one,
   whose steps stay loaded, all done, until another is loaded, under the by-hand list; or one not begun, under OTHER
   RECIPE. One the book has, or none at all, loads with one tap. Its question takes the list's place, and names SAVE
   TO BOOK, on Brew Steps, in the recipe pages' words. Live, a finished recipe is steps loaded that show no recipe
   in the column */
const finishedLoaded = () => !st.recipe && (DEMO_MODE ? !!st.finished : M.RECIPE.steps.length > 0);
const loadAsks = () => (finishedLoaded() || (!!st.recipe && pbFresh())) && inBook() !== true;
function loadAskHTML() {
  const x = M.BOOK[st.confirmLoad], to = esc(x ? x.n : ""), name = esc(M.RECIPE.given ?? M.RECIPE.name), kept = inBook();
  const rows = cfRows([!name ? ["Loses", "the steps on Brew Day: not in the Recipe Book (SAVE TO BOOK on Brew Steps keeps them)"]
    : kept === false ? ["Loses", `${name}: not in the Recipe Book (SAVE TO BOOK on Brew Steps keeps it)`]
    : ["May lose", `${name}: the Recipe Book can't be checked right now (SAVE TO BOOK on Brew Steps keeps it)`],
    ["Keeps", `kettles, pumps, ${M.TIMERS ? "timers" : "the rest timer"} as they are`]]);
  return `<div class="confirm" role="group" aria-labelledby="ld-t"><p id="ld-t">Load ${to} in place of ${name || "the steps on Brew Day"}?</p>${rows}<div><button type="button" class="yes" data-cmd="r:load-yes">LOAD INSTEAD</button><button type="button" data-cmd="r:load-no">DON'T LOAD</button></div></div>`;
}
/* LOAD in the by-hand list or in OTHER RECIPE's book: one tap, unless it would replace a recipe the Recipe Book doesn't
   have, when it asks first (loadAskHTML); LOAD INSTEAD comes back here */
function loadPress(i, asked) {
  if (!asked && loadAsks()) { st.confirmLoad = i; return renderAll(); }
  st.confirmLoad = null;
  if (st.rbOpen && st.recipe) return DEMO_MODE ? cmdLoad2(i) : liveLoad(i, true);
  renderAll();
  return DEMO_MODE ? cmdLoad(i) : liveLoad(i);
}
/* ---------- the pre-brew check (design/brewday/PRE-BREW-CHECK.md) ----------
   START on a recipe not begun checks three things first, as a brewhouse's start conditions: every probe gives a reading,
   the clock is set, and every boil addition has a reminder. CraftBeerPi answers (GET /step2/precheck, core 4.7.7.post45).
   All passed, the recipe starts at once, with a line in LOG; otherwise the recipe column says, under START, which didn't
   pass and what to do, and offers START ANYWAY (held, as START is) or DON'T START. It never blocks, and it says no more
   than it checked: a probe "gives a reading", which one stuck on an old reading also does. It is a notice, not an alarm:
   no sound, nothing in the title bar. The box follows CraftBeerPi while it is open, so a clock set a minute after the Pi
   starts turns its line to passed and START ANYWAY to START, in their places. The switches are the brewer's to check */
const PB_WAIT = "Checking the probes, clock and reminders. It starts when they pass.";
// a recipe none of whose steps has begun: loaded, or after RESET TO STEP 1; not START carrying on after a STOP or a power cut
const pbFresh = () => { const r = st.recipe; return !!r && r.state === "ready" && !r.held && r.cur === 0; };
/* the recipe a START was held on, as the hold began: its steps, by CraftBeerPi's ids (the demo's have none, so their
   names stand in), its name, and whether it was waiting to start. The check, CHECKING… and the check's box belong to it
   (st.pbFor), and START sends its ids, so CraftBeerPi starts only those steps (core 4.7.7.post46) */
const recipeKey = () => M.RECIPE.steps.map(s => s.id ?? s.n).join("|");
const recipeOn = () => ({key: recipeKey(), ids: M.RECIPE.steps.map(s => s.id).filter(x => x != null), name: M.RECIPE.name, fresh: pbFresh()});
/* what has become of that recipe on another screen: started, unloaded ("cleared": its steps emptied), or another loaded
   in its place (other steps, another recipe's or the same recipe's edited on the Brew Steps page). Nothing while it is
   still the one shown */
function recipeLost(on = {key: recipeKey(), name: M.RECIPE.name, fresh: true}) {
  if (!st.recipe) return "cleared";
  if (recipeKey() !== on.key) return "loaded";
  return on.fresh && !pbFresh() ? "started" : null;
}
/* said once, as another screen's change ends a START. The screen itself shows a recipe started (RUNNING) or unloaded (no
   recipe); another in its place looks just like the one START was held on but for its name and steps, so that is also
   said under START, for the note line's 6 s. name: the recipe now loaded, which CraftBeerPi's refusal names before this
   screen has heard of it */
function lostSay(why, on, name = M.RECIPE.name) {
  const words = why === "started" ? "The recipe was started on another screen." : why === "cleared" ? "The recipe was unloaded on another screen."
    : `Not started: ${on && on.name === name ? "the recipe was changed" : "another recipe was loaded"} on another screen.`;
  say(words);
  if (why === "loaded") timers.push(setTimeout(() => note("r", words), 0));
}
/* the check ended by another screen: CHECKING… gives way at once, the box closes, nothing starts, and the check's answer,
   when it comes, decides nothing (pbDecide) */
function pbEnd(why) {
  delete st.pend["r:check"]; st.pbOpen = false;
  lostSay(why, st.pbFor);
}
/* the check's box and the probes' panel keep, as they are drawn again, the tallest their contents have needed since
   they opened at this column width, with the box's answers at its foot, so a line that gets shorter as
   CraftBeerPi's answers change (the clock set, a probe back, the grain a degree warmer) moves no button under a reaching
   hand. pbKeep: {cls, w, h}, the box's class, the recipe column's width and that height. Every height is measured
   without the one kept, so the box is never taller than its contents have needed; none is kept across a change of the
   column's width, where the lines wrap anew, nor of the box's class, nor measured while the fonts are still loading,
   which the lines lose once they come */
let pbKeep = null;
// the box on screen as it is about to be drawn again: the height its contents need now, at the column's width now
function pbMeasure() {
  const kp = $("#recipe .pbc, #recipe .cmp");
  if (!kp || (document.fonts && document.fonts.status === "loading")) return null;
  const kept = kp.style.minHeight;
  kp.style.minHeight = "";
  const m = {cls: kp.className, w: $("#recipe").clientWidth, h: kp.getBoundingClientRect().height};
  kp.style.minHeight = kept;
  return m;
}
// after it is drawn again (before: pbMeasure's, from just before): the tallest of what its contents need, at this width
function pbFit(before = null) {
  const kp = $("#recipe .pbc, #recipe .cmp");
  if (!kp) { pbKeep = null; return; }
  kp.style.minHeight = "";
  if (document.fonts && document.fonts.status === "loading") { pbKeep = null; return; }
  const w = $("#recipe").clientWidth, need = kp.getBoundingClientRect().height;
  const at = m => (m && m.cls === kp.className && m.w === w ? m.h : 0);
  const h = Math.max(need, at(pbKeep), at(before));
  if (h > need) kp.style.minHeight = `${h}px`;
  pbKeep = {cls: kp.className, w, h};
}
const VWHOSE = {hlt: "the hot liquor tank's", mt: "the mash tun's", bk: "the boil kettle's"};
const VTHE = v => VWHOSE[v].slice(0, -2);
/* a part of the check CraftBeerPi couldn't work out (its "error"): that part says so, and the other two still answer */
const PB_ERR = {probes: {title: "The probes weren't checked.", more: ["CraftBeerPi ran into a problem."]}, clock: {title: "The clock wasn't checked.", more: ["CraftBeerPi ran into a problem."]}, adds: {title: "The reminders weren't checked.", more: ["CraftBeerPi ran into a problem."]}};
const cap = s => s[0].toUpperCase() + s.slice(1);
const andList = a => (a.length < 3 ? a.join(" and ") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);
const pbFor = s => s >= 60 ? `${Math.round(s / 60)}&nbsp;min` : `${Math.round(s)}&nbsp;s`;
/* the marks beside each check, drawn like the title bar's NO ALARMS tick: a green ring and tick where it passed, a
   Prompt Amber disc with a dark "!" where it didn't, and a plain ring with an "i" for a note that asks nothing of the
   brewer (probes a few degrees apart) */
const MK = {
  note: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.6" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 11v6.3" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><circle cx="12" cy="7.3" r="1.6" fill="currentColor"/></svg>',
  ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.6" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M7.3 12.4l3.2 3.2 6.3-6.9" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  no: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11.5" fill="currentColor"/><path d="M12 6.3v7.4" stroke="#241800" stroke-width="2.9" stroke-linecap="round"/><circle cx="12" cy="17.6" r="1.7" fill="#241800"/></svg>'
};
/* each check in the place it has whatever CraftBeerPi answers, saying it wasn't checked where there is no answer for it */
const PB_PARTS = {probes: "The probes weren't checked.", clock: "The clock wasn't checked.", adds: "The reminders weren't checked."};
const pbNoAnswer = () => !!(st.pb && st.pb.noAnswer);
/* CraftBeerPi's answer as the checks need it: {noAnswer}, or {probes, clock, adds} with {error} for a part it couldn't
   work out. Live, st.pb is pbNorm's; the demo's is the mockup's own (the clock set or not and why, how long each silent
   probe has given no reading, a kettle with no probe in Hardware, the boil's additions), its probes read from the
   faceplates */
function pbAnswer() {
  const P = st.pb;
  if (!P || P.noAnswer || !DEMO_MODE) return P;
  const E = P.error || {}, why = P.why || {}, unset = v => why[v] === "no_probe" || why[v] === "missing";
  return {probes: E.probes ? {error: true} : {kettles: ["hlt", "mt", "bk"].map(v => ({v, probe: unset(v) ? "" : DEMO.PROBE[v], ok: st.v[v].pv != null, why: why[v] || null, for: P.none[v] ?? null}))},
    clock: E.clock ? {error: true} : {ok: !!P.clock, why: P.clockWhy || null},
    adds: E.adds ? {error: true} : {n: P.adds.n, missed: P.adds.missed, holds: 6, steps: 1}};
}
/* GET /step2/precheck's answer (cbpi/http_endpoints/http_step.py, cbpi/controller/precheck_controller.py). Each kettle
   is matched to its vessel on this screen by its id; one the screen doesn't show is named by its name in CraftBeerPi.
   Each kettle keeps its reason (why): no_probe, none chosen in Hardware, and missing, a probe CraftBeerPi no longer has,
   are settings to put right there; never, stale, not_a_number and out_of_range give no reading, with how long where
   CraftBeerPi knows it, and unreadable without. The clock counts as set by CraftBeerPi's rule (synchronized, or
   no_timedatectl on a computer with its own clock); not set, its why says which: nothing for not_synchronized,
   timedatectl's plain no; "unsure" for unconfirmed, timedatectl failing or answering neither yes nor no (system_clock.
   clock_answer); "slow" for no_answer_yet, timedatectl not answering the first time it was asked, within CraftBeerPi's
   2 s wait. A part CraftBeerPi couldn't work out has an error, kept apart from those */
function pbNorm(d) {
  const P = d.probes, C = d.clock, R = d.reminders, bad = x => !x || typeof x !== "object" || x.error != null;
  const vOf = k => ["hlt", "mt", "bk"].find(v => M.K && M.K[v] && M.K[v].id === k.kettle_id) || null;
  return {
    probes: bad(P) || !Array.isArray(P.kettles) ? {error: true}
      : {kettles: P.kettles.filter(k => k && typeof k === "object").map(k => ({v: vOf(k), name: String(k.kettle ?? ""), probe: k.probe == null ? "" : String(k.probe), ok: k.ok === true, why: k.ok === true || k.reason == null ? null : String(k.reason), for: num(k.no_reading_for)}))},
    clock: bad(C) ? {error: true} : {ok: C.ok === true, why: C.ok === true ? null : C.reason === "no_answer_yet" ? "slow" : C.reason === "unconfirmed" ? "unsure" : null},
    adds: bad(R) ? {error: true} : {n: num(R.additions) ?? 0, missed: (Array.isArray(R.without_reminder) ? R.without_reminder : []).filter(x => x && typeof x === "object").map(x => [String(x.name ?? ""), num(x.minutes)]),
      holds: num(R.per_boil_step) ?? 6, steps: num(R.boil_steps) ?? 1}
  };
}
const pbWhose = k => k.v ? VWHOSE[k.v] : `${esc(k.name)}'s`;
const pbThe = k => k.v ? VTHE(k.v) : esc(k.name);
const pbUnset = why => why === "no_probe" || why === "missing";
const pbMin = x => x == null ? "– –" : String(+x.toFixed(1));
/* an addition's name as the import's warning gives it ("1.50 oz Citra"), listed name first where the amount has a unit
   ("Citra 1.50 oz"), else amount first: the amount's number and unit stay together on a line */
const pbAmount = n => {
  const m = String(n).match(/^([\d.,/]+) (oz|lb|lbs|g|kg|tsp|tbsp|ml|l|items?|each) (.+)$/i);
  return m ? `${esc(m[3])} ${esc(m[1])}&nbsp;${esc(m[2])}` : esc(n).replace(/^([\d.,/]+) /, "$1&nbsp;");
};
const pbShort = k => k.v ? cap(KSHORT[k.v]) : esc(k.name);
/* each check is a line with a short sentence for its title; one that didn't pass has a list under it, the facts first,
   then what to do (more), and its words for LOG's started-anyway line (cav) */
function pbItems() {
  const A = pbAnswer();
  /* no answer within PB_ASK: nothing was checked, so each check says so in its own place, and an answer that comes
     later fills them in where they are */
  if (!A || A.noAnswer) return Object.keys(PB_PARTS).map(key => ({key, title: PB_PARTS[key]}));
  /* the probes. A kettle with no probe in Hardware (no_probe: none chosen; missing: one CraftBeerPi no longer has) is a
     setting to put right there, said in the Hardware page's own words. Any other probe without a reading is a plug or a
     cable to check, with how long it has given none where CraftBeerPi knows it. Where more than one thing is wrong, the
     first is the title and the others follow in its list */
  let probes;
  if (A.probes.error) probes = Object.assign({cav: "the probes weren't checked"}, PB_ERR.probes);
  else {
    const K = A.probes.kettles, dead = K.filter(k => !k.ok), n = K.length;
    const unset = dead.filter(k => pbUnset(k.why)), silent = dead.filter(k => !pbUnset(k.why)), said = [], cavs = [];
    if (unset.length === 1) {
      const k = unset[0], none = k.why === "no_probe";
      said.push(none ? {title: `No probe is chosen for ${pbThe(k)}.`, more: ["Choose one in Hardware."]}
        : {title: `${cap(pbWhose(k))} probe isn't found.`, more: ["CraftBeerPi no longer has it.", "Choose one in Hardware."]});
      cavs.push(none ? `no probe was chosen for ${pbThe(k)}` : `${pbWhose(k)} probe wasn't found`);
    } else if (unset.length) {
      said.push({title: `${unset.length} kettles need a probe chosen in Hardware.`, more: unset.map(k => `${pbShort(k)} (${k.why === "no_probe" ? "none chosen" : "not found"})`)});
      cavs.push(`${unset.length} kettles had no probe chosen`);
    }
    if (silent.length === 1) {
      const k = silent[0], name = k.probe ? `, ${esc(k.probe)},` : "";
      said.push({title: `${cap(pbWhose(k))} probe${name} gives no reading.`, more: [...(k.for != null ? [`It hasn't for ${pbFor(k.for)}.`] : []), "Check its plug and cable."]});
      cavs.push(`${pbWhose(k)} probe gave no reading`);
    } else if (silent.length) {
      said.push({title: `${silent.length} probes give no reading.`, more: [...silent.map(k => `${pbShort(k)}${k.probe ? ` (${esc(k.probe)})` : ""}`), "Check their plugs and cables."]});
      cavs.push(`${silent.length} probes gave no reading`);
    }
    probes = !dead.length ? {ok: true, title: n > 2 ? `All ${n} probes give a reading.` : n === 2 ? "Both probes give a reading." : n ? "The probe gives a reading." : "There are no kettles to check."}
      : {title: said[0].title, more: said.flatMap((x, i) => i ? [x.title, ...x.more] : x.more), cav: cavs.join(", ")};
  }
  /* the clock: core post44's rule (cbpi/api/system_clock.py). The rig's Pi has no clock board yet, so its time is only
     trusted once timedatectl says it was set from the internet; Windows, as on the simulators, always counts as set. A
     step's timer counts on that clock, so a clock set while a rest's timer runs moves the rest's end. Not set, by its
     why (pbNorm): timedatectl's plain no, as just after the Pi starts, which a minute's wait puts right; "unsure", which
     waiting may not change; "slow", timedatectl not answering yet, which the next ask fills in. The title bar's clock is
     this screen's own, so it can't show whether the Pi's is right */
  const C = A.clock;
  const clock = C.error ? Object.assign({cav: "the clock wasn't checked"}, PB_ERR.clock) : C.ok ? {ok: true, title: "The clock is set."}
    : C.why === "slow" ? {title: "The clock hasn't been checked yet.", more: ["The Pi is slow to answer."], cav: "the clock wasn't checked"}
    : C.why === "unsure" ? {title: "The Pi didn't say whether its clock is set.", more: ["If it has been on and online for a few minutes, you can start anyway.", "Set during a rest, it cuts the rest short."], cav: "the Pi's clock wasn't confirmed"}
    : {title: "The Pi's clock isn't set.", more: ["It's normally set from the internet a minute after the Pi starts.", "If not, check the Pi's network.", "Set during a rest, it cuts the rest short."], cav: "the Pi's clock wasn't set"};
  /* the reminders: the boil step holds six (Hop_1 to Hop_6), longest first, and an import names any it had to leave out
     (core post38) as its warning named them; CraftBeerPi keeps those with the recipe for this check. Minutes as the step
     list gives them: before the end of the boil */
  const R = A.adds, miss = R.missed || [];
  const adds = R.error ? Object.assign({cav: "the reminders weren't checked"}, PB_ERR.adds)
    : !miss.length ? {ok: true, title: R.n > 2 ? `All ${R.n} boil additions have a reminder.` : R.n === 2 ? "Both boil additions have a reminder." : R.n ? "The boil addition has a reminder." : "The boil has no additions to remind you of."}
    : {title: `${miss.length} of ${R.n} boil additions ${miss.length === 1 ? "has" : "have"} no reminder.`, aside: `(${R.steps > 1 ? "Each" : "The"} boil step holds ${R.holds}.)`,
      more: [...miss.map(([n, m]) => `${pbAmount(n)} at ${pbMin(m)}&nbsp;min`), `Watch the clock for ${miss.length === 1 ? "it, or set a timer" : "them, or set timers"}.`],
      cav: `${miss.length} addition${miss.length === 1 ? " had" : "s had"} no reminder`};
  return [Object.assign({key: "probes"}, probes), Object.assign({key: "clock"}, clock), Object.assign({key: "adds"}, adds)];
}
/* the answer box, in the recipe column under START, like NEXT STEP's and RESET's questions: the three checks always in
   the same order (the brewer's: probes, clock, reminders), each marked passed or not in its place, so nothing moves as
   CraftBeerPi's answers change; one that didn't pass has its title in bold and its list under it. Neither answer is
   the default */
const PB_NONE = "<b>Not started yet:</b> CraftBeerPi didn't answer the check, so nothing was checked. Hold START to try again.";
function pbHTML() {
  const items = pbItems(), bad = items.filter(i => !i.ok).length, off = st.link === "lost" ? PAUSED : "";
  const head = pbNoAnswer() ? PB_NONE : bad ? `<b>Not started yet:</b> ${bad} check${bad > 1 ? "s" : ""} didn't pass.` : "<b>Not started yet:</b> every check passes.";
  const li = i => `<li class="${i.ok ? "ok" : "no"}"><span class="mk">${i.ok ? MK.ok : MK.no}</span><div class="pbt"><p><span class="sr">${i.ok ? "Passed: " : pbNoAnswer() ? "" : "Didn't pass: "}</span>${i.more ? `<b>${i.title}</b>` : i.title}${i.aside ? ` ${i.aside}` : ""}</p>`
    + `${i.more ? `<ul class="pbm">${i.more.map(m => `<li>${m}</li>`).join("")}</ul>` : ""}</div></li>`;
  return `<div class="confirm pbc" role="group" aria-labelledby="pb-t"><p id="pb-t">${head}</p><ul class="pbl">${items.map(li).join("")}</ul>
    <div>${b("yes", `${st.pbNow ? "START NOW" : "START"}${bad ? " ANYWAY" : ""}`, off ? "" : "hold to start", {cmd: "pb:go", hold: true, why: off})}${b("", "DON'T START", "", {cmd: "pb:no", why: off})}</div></div>`;
}
/* START on a recipe not begun: the check first, while START says CHECKING…. CraftBeerPi answers in under a second; with
   no answer in PB_ASK the box says so and offers the same two answers. An older CraftBeerPi without the check (any answer
   but 200: core 4.7.7.post44 answers 405) starts at once, as before it.
   The clock's first answer since CraftBeerPi started can be slow: CraftBeerPi asks timedatectl, which can take a few
   seconds the first time after the Pi starts, and until it answers the check's clock says no_answer_yet ("slow"). START
   keeps CHECKING… and asks again while it does, for up to PB_CLOCK from the hold, so the box opens with the clock's
   answer, not with a short line that grows when the answer comes and moves the box's buttons down. CraftBeerPi's own
   wait for that answer (CLOCK_WAIT, 2 s) spaces the asks, and timedatectl gives up after 5 s. pbHeld: when it began */
const PB_ASK = 5000, PB_POLL = 5000, PB_CLOCK = 6000;
let pbHeld = 0;
function pbRun(now) {
  if (st.pend["r:check"] || st.pend["r:start"]) return;
  /* START NOW's check: its START, and the start, drop step 1's time (liveStart, cmdStart) */
  st.pbNow = !!now;
  cmpDone(true);
  // the recipe the check is for: the one START's hold began on, or, without a hold, the one shown
  st.pbFor = heldOn || recipeOn();
  st.pbOpen = false; st.pend["r:check"] = "check"; pbHeld = Date.now(); renderAll();
  if (!DEMO_MODE) { pbAsk(); return; }
  const answered = () => {
    // CHECKING… already ended: a recipe started, cleared or loaded on another screen ends it as soon as it is seen (renderAll, pbEnd)
    if (!st.pend["r:check"]) return;
    // the demo's slow clock answers at clockAt, set
    if (st.pb.clockWhy === "slow" && st.pb.clockAt && st.t >= st.pb.clockAt) { st.pb.clock = true; st.pb.clockWhy = null; }
    if (!st.pb.noAnswer && st.pb.clockWhy === "slow" && Date.now() - pbHeld < PB_CLOCK) { timers.push(setTimeout(answered, 1000)); return; }
    pbDecide();
  };
  timers.push(setTimeout(answered, st.pb.noAnswer ? PB_ASK : 500 + Math.random() * 300));
}
const pbPlain = s => s.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
/* a check's line as a screen reader hears it: its title, then its list, each part a sentence */
const pbSaid = i => [i.title, i.aside, ...(i.more || [])].filter(Boolean).map(pbPlain).map(s => /[.!?)]$/.test(s) ? s : `${s}.`).join(" ");
/* the check's answer, or none: the recipe starts, or the box says what didn't pass. Only for the recipe START was held
   on: started, cleared or replaced on another screen meanwhile, the check ends there (renderAll, pbEnd), CHECKING… still
   pending until then so that it is said */
function pbDecide() {
  if (recipeLost(st.pbFor)) return renderAll();
  delete st.pend["r:check"];
  const bad = pbItems().filter(i => !i.ok);
  if (!bad.length) { logEvent("Checked before starting: probes, clock, reminders", "all passed", "ok"); return DEMO_MODE ? cmdStart(true) : liveStart(true); }
  st.pbOpen = true;
  const words = pbNoAnswer() ? pbPlain(PB_NONE) : `Not started yet: ${bad.length} check${bad.length > 1 ? "s" : ""} didn't pass. ${bad.map(pbSaid).join(" ")}`;
  say(`${words} START ANYWAY or DON'T START, under START.`);
  return renderAll();
}
/* the check, live: one request at a time. Each asked while START says CHECKING… may answer after PB_ASK: the box then
   already says nothing was checked, and the answer fills it in. While the box or COMPARE PROBES is open it is asked
   again every PB_POLL. pbBusy: a request on its way; pbAt: when the last was sent; pbNone: CraftBeerPi answered without
   a check */
let pbBusy = false, pbAt = 0, pbNone = false;
async function pbAsk() {
  if (pbBusy) return;
  pbBusy = true; pbAt = Date.now();
  const g = gen;
  const late = st.pend["r:check"] ? setTimeout(() => {
    if (g !== gen || !st.pend["r:check"]) return;
    st.pb = {noAnswer: true}; pbDecide();
  }, PB_ASK) : 0;
  const res = await api.precheck();
  if (g !== gen) return;
  pbBusy = false; clearTimeout(late);
  const checking = !!st.pend["r:check"];
  if (res.ok && res.data && typeof res.data === "object" && !Array.isArray(res.data)) {
    pbNone = false;
    st.pb = pbNorm(res.data);
    if (checking) {
      // the clock not answered yet: START keeps CHECKING… and asks again, a second at least after the last ask
      if (st.pb.clock.why === "slow" && Date.now() - pbHeld < PB_CLOCK) {
        timers.push(setTimeout(() => { if (g === gen && st.pend["r:check"]) pbAsk(); }, Math.max(0, 1000 - (Date.now() - pbAt))));
        return;
      }
      pbDecide(); return;
    }
    if (st.pbOpen || st.cmpOpen) renderAll();
    return;
  }
  if (res.error === "http" || res.ok) {
    pbNone = true;
    if (checking) {
      if (recipeLost(st.pbFor)) return renderAll();
      delete st.pend["r:check"]; liveStart(true);
    }
    return;
  }
  // no connection, or no answer at all
  if (checking) { st.pb = {noAnswer: true}; pbDecide(); }
}
/* START ANYWAY: the recipe's line in LOG says what didn't pass, as a start that went past them. Only while its box is
   open, for the recipe START was held on */
function pbGo() {
  if (!st.pbOpen || recipeLost(st.pbFor)) return renderAll();
  const bad = pbItems().filter(i => !i.ok);
  st.pbOpen = false;
  const cav = pbNoAnswer() ? "started anyway: the check got no answer" : bad.length ? `started anyway: ${bad.map(i => i.cav).join(", ")}` : "";
  return DEMO_MODE ? cmdStart(true, cav) : liveStart(true, cav);
}
/* COMPARE PROBES: the probes side by side, for before filling, while every vessel is empty and has stood at room
   temperature, when they should read nearly alike. Under START on a recipe not begun, and at the end of the column when
   brewing by hand. It follows the readings while open; DONE puts what they read in LOG.
   It compares each probe's own reading: what it shows, less the offset set for it in Hardware (its sensor's `offset`,
   which CraftBeerPi adds in the brewery's unit). An offset can be set for brewing rather than for the probe (a mash probe
   at the HERMS coil's outlet, say), and with it a good probe would read off at room temperature on every brew day.
   It judges how far apart they read, highest to lowest, at three levels (pbLim; °F, or the same in °C):
   - within tol they agree: a DS18B20 is accurate to ±0.5 °C (±0.9 °F), so two good ones can be 1.8 °F apart, and its
     readings move in steps of about 0.1 °F;
   - up to room apart is likely where the vessels sit, not their probes: a door, an outside wall or a cold floor can keep
     one vessel a few degrees cooler than the rest. It says so in the plain colour and points to ice water for certainty;
   - further apart than any spot explains, a probe looks off, in amber.
   A reading no room has, below lo or above hi, is a probe looking off whatever the others read: a fault they share can
   make every probe read the same wrong number, 32 °F from a part that doesn't answer or 185 °F from one that has just
   restarted, and alike they would otherwise agree.
   Which probe gives no reading comes from CraftBeerPi's check, asked as it opens and every PB_POLL while open; the demo's
   are the ones whose faceplate has none. It learns nothing from earlier comparisons: LOG keeps only eight lines, on the
   screen that wrote them, and a gap learned over weeks would also learn a probe slowly going wrong */
const pbLim = () => M.U === "°C" ? {tol: 1.1, room: 5.5, each: 0.5, lo: 1.5, hi: 49, ice: 0} : {tol: 2.0, room: 10.0, each: 0.9, lo: 35, hi: 120, ice: 32};
const KSHORT = {hlt: "HLT", mt: "mash tun", bk: "boil kettle"};
const pbSensor = v => { const k = M.K && M.K[v], S = last && last.sensors; return k && k.sensor && Array.isArray(S) ? S.find(x => x && x.id === k.sensor) || null : null; };
/* the mash tun's info-only probe's sensor, live (M.INFO_ID, the kettle's info_sensor) */
const infoSensor = () => { const S = last && last.sensors; return M.INFO_ID && Array.isArray(S) ? S.find(x => x && x.id === M.INFO_ID) || null : null; };
const probeName = v => v === "info" ? (DEMO_MODE ? INFO_ROW().probe : String((infoSensor() || {}).name || "")) : DEMO_MODE ? DEMO.PROBE[v] : String((pbSensor(v) || {}).name || "");
const probeOff = v => DEMO_MODE ? (st.poff || {})[v] || 0 : num(((pbSensor(v) || {}).props || {}).offset) || 0;
/* the mash tun's info-only probe is COMPARE PROBES' fourth row: it hangs in the same room, so it should read like the
   others, and a probe that's off is worth knowing about even if nothing reads it. The pre-brew check leaves it out
   (pbItems), as a missing or wrong info-only probe changes nothing CraftBeerPi does. Its row goes by where it sits, its
   probe's name beside "info only", its reading in Panel White as its tag on the drawing: red is for the probes AUTO
   reads */
const INFO_ROW = () => (infoAt() === "coil" ? {name: "HERMS outlet", whose: "the HERMS outlet's", the: "the HERMS outlet", short: "HERMS out", probe: "HERMS Outlet"}
  : {name: "Tun's outlet", whose: "the tun outlet's", the: "the tun's outlet", short: "tun out", probe: "Mash Outlet"});
const cmpN = (v, k) => (v === "info" ? (k === "probe" ? probeName(v) : INFO_ROW()[k]) : k === "the" ? VTHE(v) : k === "probe" ? probeName(v) : {name: M.VNAME, whose: VWHOSE, short: KSHORT}[k][v]);
/* the info-only probe's own reading, less its offset where it has one (live: its sensor's). In the demo its reading
   follows PV, which carries the control probe's offset, so that comes off; a moment's own reading (v.mt.info) is its own
   already */
const infoOff = () => DEMO_MODE ? 0 : num(((infoSensor() || {}).props || {}).offset) || 0;
const infoOwn = () => { const x = infoRead(); if (x == null) return null; if (!DEMO_MODE) return x - infoOff(); return st.v.mt.info !== undefined ? x : +(x - ((st.poff || {}).mt || 0)).toFixed(1); };
/* a vessel's kettle in CraftBeerPi's check, live: whether its probe gives a reading, and why not (pbNorm) */
const pbKettle = v => { const A = !DEMO_MODE && st.pb && !st.pb.noAnswer && !st.pb.probes.error && st.pb.probes; return A ? A.kettles.find(k => k.v === v) || null : null; };
const pbDead = v => { const k = pbKettle(v); return !!(k && !k.ok); };
const pbWhy = v => DEMO_MODE ? ((st.pb || {}).why || {})[v] || null : (k => k && !k.ok ? k.why : null)(pbKettle(v));
/* each probe's own reading; a kettle with no probe in Hardware (why: the check's no_probe or missing) has neither a
   reading nor an offset */
const cmpRead = () => ["hlt", "mt", "bk"].filter(v => DEMO_MODE || (M.K && M.K[v])).map(v => { const pv = st.v[v].pv, why = pbWhy(v), unset = pbUnset(why), off = unset ? 0 : probeOff(v); return {v, why: unset ? why : null, off, val: pv == null || unset || pbDead(v) ? null : pv - off}; })
  .concat(infoAt() ? [{v: "info", why: null, off: infoOff(), val: infoOwn()}] : []);
const fOff = x => `${x > 0 ? "+" : "−"}${Math.abs(x).toFixed(Math.abs(x * 10 - Math.round(x * 10)) < 1e-6 ? 1 : 2)}&nbsp;${M.U}`;
/* a vessel in the verdict's words: "HLT", "mash tun", "boil kettle", or where the info-only probe sits */
const cmpW = v => (v === "info" ? INFO_ROW().the.replace(/^the /, "") : KSHORT[v]);
function cmpVerdict(R) {
  const L = pbLim(), U = M.U, got = R.filter(r => r.val != null), dead = R.filter(r => r.val == null), f = x => `${x.toFixed(1)}&nbsp;${U}`;
  /* the verdict is a lead and a list of short sentences under it (its text the lines joined by "\n", as msgHTML draws
     them). What can't be compared comes first, each with what to do: a kettle with no probe in Hardware, in the
     check's words, then a probe with no reading. Then what the readings show, whose lead is then one of the items */
  const unset = dead.filter(r => r.why), silent = dead.filter(r => !r.why), faults = [];
  if (unset.length === 1) faults.push(unset[0].why === "no_probe" ? [`No probe is chosen for ${cmpN(unset[0].v, "the")}.`, "Choose one in Hardware."] : [`${cap(cmpN(unset[0].v, "whose"))} probe isn't found.`, "Choose one in Hardware."]);
  else if (unset.length) faults.push([`${unset.length} kettles need a probe chosen in Hardware.`]);
  if (silent.length) faults.push([`${cap(andList(silent.map(r => cmpW(r.v))))} probe${silent.length > 1 ? "s give" : " gives"} no reading.`, `Check ${silent.length > 1 ? "their plugs and cables" : "its plug and cable"}.`]);
  const text = (...p) => [...faults.flat(), ...p].join("\n");
  const nr = dead.length ? "no reading" : "";
  if (got.length < 2) return {tone: "no", dead: dead.length, log: nr, text: text("Not enough readings to compare.")};
  /* in ice water a probe's window shows the ice's temperature plus its offset */
  const ice0 = `${+L.ice.toFixed(1)}&nbsp;${U}`;
  const iceOne = r => `In ice water it should read ${(L.ice + r.off).toFixed(1)}&nbsp;±&nbsp;${L.each}&nbsp;${U}${r.off ? ` (${ice0} ${r.off > 0 ? "plus" : "with"} its ${fOff(r.off)} offset)` : ""}.`;
  const ice = got.some(r => r.off) ? `In ice water each should read ${ice0} plus its offset, ±&nbsp;${L.each}&nbsp;${U}.` : `In ice water each should read ${L.ice.toFixed(1)}&nbsp;±&nbsp;${L.each}&nbsp;${U}.`;
  const fix = "If not, change that probe's offset on the Hardware tab.";
  /* a reading no room has */
  const wild = got.filter(r => r.val < L.lo || r.val > L.hi);
  if (wild.length) {
    const lo = Math.min(...wild.map(r => r.val)), hi = Math.max(...wild.map(r => r.val)), many = wild.length > 1;
    const at = f(lo) === f(hi) ? f(lo) : `${f(lo)} to ${f(hi)}`, than = hi < L.lo ? "colder than" : lo > L.hi ? "hotter than" : "unlike";
    const V = {tone: "no", dead: dead.length, wild: wild.map(r => r.v)};
    if (wild.length === got.length) return Object.assign(V, {log: nr || "every probe looks off",
      text: text(`${dead.length ? `The other ${got.length === 2 ? "two" : got.length}` : `All ${R.length === 4 ? "four" : "three"} probes`} read ${at}, ${than} any room.`, "When every probe is wrong at once, one bad probe or plug on their shared cable can do it.", "Unplug them one at a time to find it.")});
    return Object.assign(V, {log: nr || "a probe looks off",
      text: text(`${cap(andList(wild.map(r => cmpW(r.v))))} probe${many ? "s read" : " reads"} ${at}, ${than} any room.`, `Check ${many ? "their plugs and cables" : "its plug and cable"}.`, many ? ice : iceOne(wild[0]))});
  }
  const vals = got.map(r => r.val), spread = Math.max(...vals) - Math.min(...vals);
  if (spread <= L.tol + 1e-9) {
    const who = dead.length ? `The other ${got.length === 2 ? "two" : got.length}` : got.length === 2 ? "Both" : `All ${got.length}`;
    return {tone: dead.length ? "no" : "ok", dead: dead.length, log: nr || "agree", text: text(`${who} ${f(spread) === f(0) ? "read the same" : `agree within ${f(spread)}`}.`)};
  }
  const room = spread <= L.room + 1e-9;
  const V = {tone: room && !dead.length ? "near" : "no", dead: dead.length, room, log: nr || (room ? `${spread.toFixed(1)} ${U} apart` : "a probe looks off")};
  /* the odd one: the only probe the other two agree without */
  const without = got.length < 3 ? [] : got.filter(r => { const o = got.filter(x => x !== r).map(x => x.val); return Math.max(...o) - Math.min(...o) <= L.tol + 1e-9; });
  if (without.length === 1) {
    const r = without[0], warm = r.val > Math.max(...got.filter(x => x !== r).map(x => x.val)), side = `${cap(cmpW(r.v))} reads ${f(spread)} ${warm ? "above" : "below"} the others`;
    return Object.assign(V, {odd: r.v, warm, text: room
      ? text(`${side}.`, "Likely from where it sits.", iceOne(r), "If not, change its offset on the Hardware tab.")
      : text(`${side}: too far for where it sits.`, "Check its plug and cable.", iceOne(r))});
  }
  if (got.length === 2) {
    const pair = `${cap(cmpW(got[0].v))} and ${cmpW(got[1].v)} read ${f(spread)} apart`;
    return Object.assign(V, {text: room
      ? text(`${pair}.`, "Likely from where they sit.", ice, fix)
      : text(`${pair}: too far for where they sit.`, "Check their plugs and cables.", ice)});
  }
  return Object.assign(V, {text: room
    ? text(`They read up to ${f(spread)} apart.`, "Likely from where the vessels sit.", ice, fix)
    : text(`No two agree: they read up to ${f(spread)} apart, too far for where they sit.`, "Are the vessels all empty?", `If so, ${ice[0].toLowerCase()}${ice.slice(1)}`)});
}
/* the panel: DONE beside its title, so the rows and the verdict keep their room on a laptop's column. Brewing by hand,
   COMPARE PROBES sits with RECIPE BOOK and BREW STEPS at the end of the column, out of the way while a brew runs, and
   the panel opens in their place */
/* a recipe not begun has OTHER RECIPE beside COMPARE PROBES, in the row COMPARE PROBES had to itself, so choosing another
   recipe costs the column no room; each opens its box in that place (RECIPE-COLUMN.md) */
function nbHTML() {
  if (st.cmpOpen) return cmpHTML();
  if (st.rbOpen) return rbHTML();
  const off = st.link === "lost" ? PAUSED : st.pend["r:check"] ? PB_WAIT : st.pend["r:unload"] ? WAIT : "";
  return `<div class="nbrow">${b("cmdbtn", "OTHER RECIPE", "from the recipe book", {cmd: "rb:open", why: off})}${cmpHTML()}</div>`;
}
/* the recipe book in the recipe column, opened by OTHER RECIPE, as agreed with the recipe pages: the newest five, each with
   LOAD, the loaded one saying what it is doing in the recipe column's own words instead; then ALL RECIPES (the Recipe
   Book tab) and CLOSE. LOAD is one tap here, as it replaces only a recipe not begun, which stays in the book; over one the
   book doesn't have, it asks first (loadAskHTML). On one screen the box takes the step list's room, as the other boxes
   do */
function rbHTML() {
  const off = st.link === "lost" ? PAUSED : "", p = st.pend["r:load"], cur = st.recipe ? M.BOOK.findIndex(x => x.n === M.RECIPE.name) : -1;
  if (st.confirmLoad != null) return `<section class="rbox" aria-labelledby="rb-h"><h3 id="rb-h">Recipe book</h3>${loadAskHTML()}</section>`;
  const rows = M.BOOK.slice(0, 5).map((x, i) => {
    const right = i === cur ? `<span class="rbst">${rbState()}</span>`
      : b("cmdbtn", p === String(i) ? "LOADING…" : "LOAD", "", {cmd: "load:" + i, label: p === String(i) ? "" : `Load ${x.n}`, why: off || (p ? WAIT : "")});
    return `<li${i === cur ? ' class="cur"' : ""}><span class="bn">${esc(x.n)}</span><span class="bd">${esc(x.d)}</span>${right}</li>`;
  }).join("");
  return `<section class="rbox" aria-labelledby="rb-h"><h3 id="rb-h">Recipe book</h3><ul>${rows}</ul><div class="rbf">${b("cmdbtn", "ALL RECIPES", "the Recipe Book", {cmd: "tab:Recipe Book"})}${b("cmdbtn", "CLOSE", "", {cmd: "rb:x"})}</div></section>`;
}
/* the loaded recipe's line in the book: the recipe column's status line, in capitals */
function rbState() {
  const r = st.recipe, at = `STEP ${r.cur + 1} OF ${M.RECIPE.steps.length}`;
  return `<span>${r.state === "running" ? "RUNNING" : r.state === "ready" ? "READY TO START" : "STOPPED"}</span><span>${at}</span>`;
}
function cmpHTML(byHand) {
  const off = st.link === "lost" ? PAUSED : st.pend["r:check"] ? PB_WAIT : "";
  if (!st.cmpOpen) return b("cmdbtn cpbtn", "COMPARE PROBES", "before you fill", {cmd: "cmp:open", why: off});
  const R = cmpRead(), V = cmpVerdict(R), offs = R.some(r => r.off), L = pbLim(), U = M.U;
  const row = r => {
    const dead = r.val == null, wild = (V.wild || []).includes(r.v), odd = V.odd === r.v, amber = dead || wild || (odd && !V.room);
    const tag = r.why ? (r.why === "no_probe" ? "no probe chosen" : "probe not found") : dead ? "no reading" : wild ? "looks off" : odd ? (V.room ? (V.warm ? "warmer" : "cooler") : "looks off") : "";
    // a kettle with no probe in Hardware: no probe's name, no offset, only what is wrong. The info-only probe's says so
    const sub = (r.why ? [] : [esc(cmpN(r.v, "probe"))].filter(Boolean).concat(r.v === "info" ? ["info only"] : [], r.off ? [`offset ${fOff(r.off)}`] : [])).concat(tag ? [`<span class="ct${amber ? "" : " near"}">${tag}</span>`] : []).join(" · ");
    const cls = [amber ? "odd" : "", r.v === "info" ? "info" : ""].filter(Boolean).join(" ");
    return `<li${cls ? ` class="${cls}"` : ""}><span class="cn">${cmpN(r.v, "name")}</span><span class="cp">${sub}</span><span class="cr">${dead ? "– –" : r.val.toFixed(1)}<span class="u">${U}</span></span></li>`;
  };
  return `<section class="cmp${byHand ? " byh" : ""}" aria-labelledby="cp-h"><div class="cph"><h3 id="cp-h">Compare probes</h3>${b("cmdbtn cpdone", "DONE", "adds them to LOG", {cmd: "cmp:done"})}</div>
    <p class="cpi">For empty vessels at room temperature.${offs ? " Readings are without offsets." : ""}</p>
    <ul class="cpl">${R.map(row).join("")}</ul>
    <div class="cpv ${V.tone}"><span class="mk">${V.tone === "ok" ? MK.ok : V.tone === "near" ? MK.note : MK.no}</span><div aria-live="polite">${msgHTML(V.text, "cpb")}</div></div>
    <ul class="cpn"><li>Within ${L.tol.toFixed(1)}&nbsp;${U}: they agree (each probe is ±${L.each}&nbsp;${U}).</li><li>Up to ${+L.room.toFixed(1)}&nbsp;${U} apart: likely where a vessel sits.</li><li>More than ${+L.room.toFixed(1)}&nbsp;${U}: a probe looks off.</li></ul></section>`;
}
/* DONE, or START while it is open: what they read goes in LOG, so the brew day keeps a record of it */
function cmpDone(log) {
  if (!st.cmpOpen) return;
  st.cmpOpen = false;
  if (log) {
    const R = cmpRead(), V = cmpVerdict(R);
    logEvent(`Probes compared${R.some(r => r.off) ? ", without offsets" : ""}: ${R.map(r => `${cmpN(r.v, "short")} ${r.val == null ? "no reading" : r.val.toFixed(1)}`).join(", ")} ${M.U}`, V.log, V.tone === "ok" ? "ok" : V.tone === "near" ? "" : "bad");
  }
  renderAll();
}
/* COMPARE PROBES opened: live, CraftBeerPi's check says which probe gives no reading, so it is asked at once, and an
   earlier answer isn't used meanwhile */
function cmpOpen() {
  st.pbOpen = false; st.rbOpen = false; st.cmpOpen = true;
  if (!DEMO_MODE) { st.pb = null; if (!pbNone) pbAsk(); }
  renderAll();
}
/* the questions about the brew that wait for you, which a reset takes down (StepController.reset_all; BrewScribe its own):
   those under a step's name, the hop alerts, Brewing Complete, Resume brew? and BrewScribe's; not a timer's alarm, nor a
   warning, nor another plugin's question. Live, the ones CraftBeerPi waits on; in the demo, as the mockup finds them, by
   their lines in LOG */
function brewQuestions() {
  const names = new Set([...M.RECIPE.steps.map(s => s.n), "Hop Alert", "Brewing Complete", "Resume brew?", "BrewScribe", DEMO.PH_Q[0].title]);
  if (!DEMO_MODE) return st.prompts.map(p => ut(String(p.title || ""))).filter(t => names.has(t) || t.startsWith("BrewScribe: "));
  return st.events.filter(e => e[2] === "waiting for you" && names.has(e[1].split(":")[0])).map(e => e[1].split(":")[0]);
}
/* the title bar's question is one of them: BrewScribe's are titled "BrewScribe: …", so they go by its name */
const brewAsks = (q, x) => q.has(x.title) || (x.title.startsWith("BrewScribe: ") && q.has("BrewScribe"));
/* ---------- the strike water (design/brewday/STRIKE-WATER.md, STRIKE-CARD.md) ----------
   Under START, STOP and NEXT STEP (and COMPARE PROBES), from the recipe's loading until the malt goes in, the strike
   water card (cardHTML): the mash water, the strike and the HLT's water, and CraftBeerPi's check of where the mash
   lands. It never changes anything by itself. It gives way to a question or a panel in the same place, as they give
   way to each other.
   CraftBeerPi works its figures out (core's strike water helper: GET /step2/strike, and the topic "strike", whose state
   is st.sw), and each figure set on the card is its call. The demo makes the same state from the mockup's numbers
   (strike-demo.js). The strike water step is a MashInStep on the HLT where the recipe has one; without one it is a
   Ready by BrewStart, which heats the HLT itself and holds the water (BrewStart 1.3.0). Its phases, by the recipe's
   place: "plan" while BrewStart is next or waits, "heat" while BrewStart or the strike water step heats and holds the
   water, "moved" while MashIn on the Mash Tun brings the water to the rest before the malt. A recipe without the
   brewer's flow in front (no strike water step) has the card only while it waits to start and the HLT heats the
   strike water by hand; there the strike sets the HLT's target */
/* the limits, in the brewery's unit: a room's reading is 35-120 °F; a strike more than 27 °F above the rest is more
   than CraftBeerPi takes, and so is one over MashInStep's ceiling; with the pump stopped, a Mash Tun reading 3 °F over
   where the mash lands isn't the mash */
const swC = () => M.U === "°C";
const swRise = () => swC() ? 15 : 27;
/* the ceiling, as CraftBeerPi sends it in its state; one that doesn't send it has MashInStep's own, 179.6 °F (82 °C).
   A temperature is over it as CraftBeerPi counts it, to 0.1, the figure its button shows */
const swCeil = () => num(st.sw && st.sw.ceiling) ?? (swC() ? 82 : 179.6);
const swDough = () => swC() ? 1.7 : 3;
const swVU = () => (st.sw && st.sw.vol_unit) || "gal";
const swMU = () => (st.sw && st.sw.mass_unit) || "lb";
/* the brewery's temperature unit as the strike water state gives it, "F" or "C" */
const swCU = () => (st.sw && st.sw.unit) || (M.U === "°C" ? "C" : "F");
/* the least water the HLT keeps over its element and coil (util/mashwater.js): CraftBeerPi's (inputs.least and
   least_from), with the HLT's capacity from the Hardware page for its words; from a CraftBeerPi that doesn't send it,
   the same rule here on the HLT's own figures. The demo's are in st.vessels, in gallons */
function swLeast() {
  const I = (st.sw && st.sw.inputs) || {}, mine = leastWater(DEMO_MODE ? (st.vessels || {}).hlt : M.K && M.K.hlt, DEMO_MODE ? "F" : swCU(), swVU());
  const v = num(I.least);
  return v != null && I.least_from ? {value: v, from: I.least_from, capacity: mine.capacity} : mine;
}
/* whether the warnings about liquid levels are said (CraftBeerPi's WATER_LEVEL_WARNINGS, M.WARN, Yes by default): on
   Brew Day, MIN in the drawing (the lines on the HLT's water are said on Brew Steps, where the water is changed). No, for a brew day where the brewer watches the vessels himself, shows none of them; the figures
   and everything else are as they are with Yes */
const lvWarn = () => !M || M.WARN !== false;
/* the recipe's step ids, as START sends them, so CraftBeerPi changes only the recipe this screen shows */
const swIds = () => M.RECIPE.steps.map(s => s.id).filter(x => x != null);
/* the state belongs to the recipe this screen shows: one that hasn't caught up with it shows no box */
function swSameRecipe(S) {
  if (DEMO_MODE) return true;
  const a = (S.recipe && Array.isArray(S.recipe.steps)) ? S.recipe.steps.map(String) : [], b2 = swIds().map(String);
  return a.length === b2.length && a.every((x, i) => x === b2[i]);
}
/* the box's phase, CraftBeerPi's; brewing by hand only while the recipe waits to start and the mash tun isn't in AUTO */
function swPhase() {
  const S = st.sw, r = st.recipe;
  if (!S || !S.applies || !S.phase || !r || !swSameRecipe(S)) return null;
  if (S.by === "hand" && (r.cur !== 0 || r.state !== "ready" || r.held || st.v.mt.mode === "auto")) return null;
  return S.phase;
}
/* the box's numbers (N, the mockup's names), from CraftBeerPi's state: what USE is worked out from, and its answer, the
   last it worked out (with the numbers it came from, A). While it works USE out again (work: since, why) that answer is
   still shown, for the numbers it came from (stale); with none yet (wait), there is nothing to show but that it is
   working. Failed: it couldn't work one out for these numbers, and nothing is coming until a number changes. A forecast
   is found by its strike, to 0.1 (fc); one CraftBeerPi hasn't sent yet is none. A USE over the ceiling is too far even
   where CraftBeerPi doesn't say so, as with an answer it kept from an older version: it is never offered. For the
   words when the recipe lacks what USE is worked out from: which of BeerSmith's mash figures it lacks (lacks), which
   the brewer gave on Brew Day (recTyped) and the mash step's name. Every number CraftBeerPi finds missing (misses), the
   first of them its miss; from a core that sends only that one, that one. Whether CraftBeerPi takes the recipe's
   figures and the room given here (canRec, canRoom: a core that sends recipe.typed and inputs.room_from). The room: the
   boil kettle's probe's, or the one given on Brew Day while the probe gives no reading a room can have (roomFrom
   "you"); the one given, kept aside while the probe reads a room again (roomGiven); the probe's own reading
   (roomProbe). The sparge water, CraftBeerPi's inputs.sparge: the water left in the HLT less the least it keeps (sparge) */
function swNumbers() {
  const S = st.sw, R = S.recipe || {}, I = S.inputs || {}, A = S.answer;
  const N = {plan: I.planned ?? null, rest: I.rest, room: I.room ?? null, typed: I.typed ?? null, grain: I.grain ?? null, vol: I.vol ?? null,
    left: I.left ?? null, sparge: num(I.sparge), step: S.by === "step", gal: R.strike_vol ?? null, probe: I.probe || "coil", interval: S.sample_time ?? null, R,
    lacks: Array.isArray(R.lacks) ? R.lacks : [], recTyped: Array.isArray(R.typed) ? R.typed : [], mashName: swMashName(S),
    misses: Array.isArray(S.misses) ? S.misses : S.miss ? [S.miss] : [],
    roomFrom: I.room_from === "you" ? "you" : "probe", roomGiven: num(I.room_given), roomProbe: I.room_probe === undefined ? I.room ?? null : num(I.room_probe),
    canRec: Array.isArray(R.typed), canRoom: "room_from" in I};
  if (S.miss && S.miss !== "far") return Object.assign(N, {miss: S.miss});
  N.work = S.working || null;
  if (!A) return Object.assign(N, S.failed && !N.work ? {failed: S.failed} : {wait: true});
  return Object.assign(N, {ok: true, stale: !!N.work, A: A.numbers || {}, strike: A.use, restPeak: A.rest_peak, fc: T => swFc(A, T)});
}
const swFc = (A, T) => T == null ? null : (A.forecasts || []).find(f => f && Math.round(f.strike * 10) === Math.round(T * 10)) || null;
/* the mash step's name: the step CraftBeerPi takes the rest from (step_ids.mash_in), else the first on the mash tun */
function swMashName(S) {
  const id = S.step_ids && S.step_ids.mash_in, steps = M.RECIPE.steps;
  const s = (id != null && steps.find(x => String(x.id ?? x.n) === String(id))) || steps.find(x => x.k === "mt");
  return s ? s.n : "The mash step";
}
/* ---------- the strike water with the recipe's strike, no card (design/brewday STRIKE-CARD.md) ----------
   The recipe's figures are the plan: the mash water, and the strike temperature, which CraftBeerPi heats the HLT a
   little under (its cut), so the mash lands a little low and the HLT's leftover heat brings it up to its rest rather
   than past it. MashIn then heats the moved water to a little less before it asks for the malt (its pre-heat): the
   strike already pays for warming the tun's steel, which the HERMS warms again. Nothing is typed on Brew Day: the
   figures are on the step rows, what the HLT heats to ("132.0 °F · ready by 7:00 AM Sat · HLT 15 gal", "130.4 °F, then
   malt · 8.26 gal"), and are changed on Brew Steps.
   Under BrewStart's row (the strike water step's), before the water moves and only when there is something to say, one
   line (grainLineHTML): the grain at the boil kettle's probe and where the mash lands, with RAISE or LOWER STRIKE,
   where CraftBeerPi's check on the grain (the state's grain_check) puts the mash more than 0.5 °F over the rest or 2 °F
   under it; or why there is no grain check. Under MashIn's row, a pre-heat stuck short, with ADD THE MALT NOW
   (stallLineHTML). Nothing above the step list */
function swHTML() {
  return "";
}
const BSS_FROM = {beersmith: "bs", yours: "you", check: "check", adjusted: "adj", rest: "rest"};
/* CraftBeerPi's strike: {value, from, beersmith, stale, mashin, asked, stall, range, balance}; null from an older one */
const bssX = () => st.sw && st.sw.strike && typeof st.sw.strike === "object" ? st.sw.strike : null;
/* the strike water's numbers: the box's (swNumbers), with the strike in use CraftBeerPi's where it gives it */
function cardIn() {
  const N = swNumbers(), X = bssX();
  if (X && num(X.value) != null) N.plan = num(X.value);
  return N;
}
/* the recipe's figures (K): its strike (bs) and the rest (R); the highest strike MashIn heats to (top); MashIn's
   pre-heat for a strike (pre): CraftBeerPi's own for the strike in use, else where the moved water settles once it has
   warmed the tun's steel counted, never under the rest nor over the top, and the rest where no steel is counted; where
   the heat balance lands the mash for a strike and a grain temperature (land) */
function cardK(N) {
  const X = bssX(), B = X && X.balance && typeof X.balance === "object" ? X.balance : {}, R = N.rest ?? null;
  const bs = X ? num(X.beersmith) : num(((N.R || {}).beersmith || {}).strike);
  const top = (X && Array.isArray(X.range) ? num(X.range[1]) : null) ?? (R == null ? null : Math.min(R + swRise(), swCeil()));
  const W = num(B.water), Cs = num(B.steel), Tt = num(B.tun), G = num(B.grain);
  /* the pre-heat for a strike: a CraftBeerPi that says so (balance.preheat "allowance") takes the strike less its
     allowance for the steel the moved water warms (balance.steel), and the dough-in mixes the water and the grain; an
     older one's, and the demo's, as the mockup works it out, is where the strike water settles once it has warmed that
     steel, which then mixes in too */
  const less = B.preheat === "allowance";
  const settle = (s, c) => R == null || W == null || Tt == null || !(W + c > 0) ? R
    : +Math.min(top, Math.max(R, less ? s - c * Math.max(0, R - Tt) / W : (W * s + c * Tt) / (W + c))).toFixed(1);
  const pre = s => {
    if (s == null) return null;
    if (X && X.mashin !== undefined && N.plan != null && Math.abs(s - N.plan) < 0.05) return num(X.mashin) ?? R;
    return Cs == null ? R : settle(s, Cs);
  };
  const c = Cs ?? 0, mixed = less ? 0 : c;
  const land = (s, tg, g = G) => R == null || W == null || g == null || s == null || tg == null ? null : ((W + mixed) * settle(s, c) + g * tg) / (W + mixed + g);
  return {bs, R, top, pre, land};
}
/* ---------- the HLT heated a little under the strike (design/brewday "The HLT heated under the strike, and no jug") ----------
   CraftBeerPi heats the strike water a little under the strike in use (core 4.7.7.post104, the strike state's cut), so
   the mash lands a little low and the water the strike leaves in the HLT brings it up through the HERMS to the rest
   rather than past it: d = 0.65 (S − R)(V − M) / V (CUT_SHARE), up to the 0.1 above, S the strike, R MashIn's rest, V the HLT's fill
   and M the mash water. The strike stays the step's temperature, which the grain check and RAISE or LOWER STRIKE work
   on; only what the HLT heats to and MashIn's pre-heat are cut. A CraftBeerPi that cuts says so with a cut in its
   state, null where there is none; an older one, without it, heats to the strike */
const cutsOn = () => !!st.sw && swSameRecipe(st.sw) && Object.prototype.hasOwnProperty.call(st.sw, "cut");
/* CraftBeerPi's cut, where it has one: {value, heat_to, strike, rest, hlt, mash, ...} */
const cutOf = () => { if (!cutsOn()) return null; const c = st.sw.cut; return c && typeof c === "object" && num(c.value) > 0 && num(c.heat_to) != null ? c : null; };
/* the cut for strike S, the HLT's fill V where it isn't the step's (a new BrewStart's): CraftBeerPi's own for its strike
   and fill; for another strike (RAISE or LOWER STRIKE's) or another fill, worked out as it works it out (util/strike.js
   strikeCut) from its rest and mash water; none where CraftBeerPi has none for the strike in use and the step's own
   fill. {d, heat} */
function heatOf(S, V = null) {
  if (S == null) return {d: 0, heat: null};
  if (!cutsOn()) return {d: 0, heat: S};
  const c = cutOf(), X = st.sw, I = X.inputs || {}, inUse = num((bssX() || {}).value) ?? num(I.planned);
  if (V == null && !c) {
    /* CraftBeerPi has none for the strike in use; for another, none either where the strike water is heated in the
       Mash Tun (a BrewStart there and no strike water step), as it leaves no HLT water at the strike, or where its rule
       would cut the strike in use and it doesn't: it has its reason (no HLT water of its own, say) */
    const si = strikeIdx(), bs = M.RECIPE.steps.find(s => s.type === "BrewStart");
    if (inUse == null || Math.abs(S - inUse) < 0.05 || (si < 0 && bs && bs.k === "mt")) return {d: 0, heat: S};
  }
  if (c && V == null && Math.abs(S - num(c.strike)) < 0.05) return {d: num(c.value), heat: num(c.heat_to)};
  const B = (bssX() || {}).balance || {}, W = num(B.water);
  const vol = V ?? (c ? num(c.hlt) : num(I.vol)), mash = c ? num(c.mash) : W == null ? null : X.vol_unit === "L" ? W : W / GAL_L;
  const rest = c ? num(c.rest) : num(I.rest);
  if (V == null && !c && strikeCut(inUse, rest, vol, mash) > 0) return {d: 0, heat: S};
  const d = strikeCut(S, rest, vol, mash);
  return {d, heat: +(S - d).toFixed(1)};
}
/* the step the cut is for (the cut's step, the strike state's step_ids.strike): the strike water step, which heats the
   HLT: BrewStart heating it itself, or a MashIn on the HLT, as an older recipe has, its fill BrewStart's water or, with
   no BrewStart, the HLT water typed on Brew Day. A BrewStart that hands over to that MashIn heats nothing, so it isn't
   cut (design/brewday "Strike follow-ups", 3) */
const swCutStep = s => !!s && (s.type === "BrewStart" || (s.type === "MashInStep" && s.k === "hlt")) && strikeIdx() >= 0 && M.RECIPE.steps[strikeIdx()] === s;
/* what a step heats the HLT to: the strike water step its temperature less the cut, any other its own */
const bsTo = s => s && swCutStep(s) && typeof s.temp === "number" ? heatOf(s.temp).heat : s ? s.temp : null;
/* the strike water step heated under its strike */
const bsUnder = s => s && swCutStep(s) && typeof s.temp === "number" && heatOf(s.temp).d > 0;
/* where the strike in use comes from: CraftBeerPi's word for it (adjusted where RAISE or LOWER STRIKE wrote it); from an older
   one, the recipe's where it is the recipe's to 0.1, the rest on a recipe without the recipe's strike, else another
   figure from Brew Steps */
function bssFrom(S, K) {
  const X = bssX();
  if (X && BSS_FROM[X.from]) return BSS_FROM[X.from];
  if (S == null) return "you";
  if (K.bs != null && Math.abs(S - K.bs) < 0.05) return "bs";
  if (K.bs == null && K.R != null && Math.abs(S - K.R) < 0.05) return "rest";
  return "you";
}
/* MashIn's pre-heat where it differs from the rest: the dough-in MashIn's figure on its row ("132.5 °F, then malt") */
function bssPreheat(i) {
  if (!st.sw || !swSameRecipe(st.sw) || i !== mwIdx() || (st.sw.applies === false && st.sw.off !== "malt_in")) return null;
  const N = cardIn(), K = cardK(N), t = N.plan == null ? null : K.pre(N.plan);
  return t == null || K.R == null || t < K.R + 0.05 ? null : t;
}
/* a pre-heat stalled short of its figure (CraftBeerPi: within 1 °F under it, not climbing, for 10 min,
   strike.stall): {short, min}, or null */
function bssStall(i) {
  const X = bssX(), x = X && X.stall && typeof X.stall === "object" ? X.stall : null, t = bssPreheat(i);
  return x && num(x.short) != null && t != null ? {short: num(x.short), min: num(x.min) ?? 10} : null;
}
/* why the grain line's and the stall line's buttons can't be pressed now: no connection, or CraftBeerPi still answering */
function strikeWhy() {
  if (st.link === "lost") return PAUSED;
  return st.pend.strk || st.pend.sw || st.pend["r:unload"] || st.pend.bs ? WAIT : "";
}
/* CraftBeerPi's check on the grain (the state's grain_check, core 4.7.7.post98): the recipe's own strike sum with the
   grain at the boil kettle's probe less its offset, against the rest. It needs the strike, and the figures the strike
   water helper works from (the state's misses, the first said); with them, where the mash lands, noted more than
   0.5 °F over the rest or 2 °F under it (note), and before the water moves the strike for this grain (adjust). From a
   CraftBeerPi without it, or while it has none for these figures, nothing; with the forecast failed for them, that */
function grainCheck(N) {
  const S = st.sw, G = S.grain_check && typeof S.grain_check === "object" ? S.grain_check : null;
  if (N.plan == null) return {st: "miss", m: "strike"};
  if (N.miss && N.miss !== "far") return {st: "miss", m: N.miss};
  const gm = G && Array.isArray(G.misses) ? G.misses : [];
  if (gm.length) return {st: "miss", m: gm[0] === "strike" || gm[0] === "probe" || gm[0] === "room" ? gm[0] : "recipe"};
  if (!G || num(G.landing) == null || num(G.grain) == null) return S.failed && !S.working ? {st: "failed"} : {st: "wait"};
  const u = num(G.adjust);
  return {st: "ok", G, land: num(G.landing), off: !!G.note, use: u != null && Math.abs(u - N.plan) >= 0.05 && swPhase() !== "moved" ? u : null};
}
/* why there is no grain check, the first thing missing only, saying where to put it right. The probe's two are said
   quietly as no check, as nothing is missing from the recipe */
function grainNeeds(N, m) {
  const U = M.U;
  if (m === "strike") return "Needs the strike: set it on Brew Steps.";
  if (m === "probe") return "No reading from the boil kettle's probe, so no grain check.";
  if (m === "room") return `The boil kettle's probe reads ${f1(N.roomProbe)}&nbsp;${U}, not a garage's temperature, so no grain check.`;
  if (m === "vol") return N.vol == null ? "Needs the HLT water: set it on Brew Steps." : "Needs more HLT water: set it on Brew Steps.";
  if (m === "sample_time") return "Needs the mash tun's control interval at 2 or 5 s: set it on the Hardware page.";
  if (m === "recipe") return N.rest == null ? `Needs ${esc(N.mashName)}'s temperature: set it on Brew Steps.` : N.gal == null ? "Needs the mash water: set it on Brew Steps." : "Needs the grain weight: set it on Brew Steps.";
  return "No grain check yet.";
}
/* a grain temperature as the line says it: to the whole degree, as the probe and the recipe's figure are no finer */
const gDeg = x => `${Math.round(x)}&nbsp;${M.U}`;
/* the strike water step's row: the step CraftBeerPi heats the strike water with (step_ids.strike: BrewStart, or a MashIn
   on the HLT), or -1 */
function strikeIdx() {
  const S = M.RECIPE.steps, id = st.sw && st.sw.step_ids && st.sw.step_ids.strike;
  return id != null ? S.findIndex(x => String(x.id ?? x.n) === String(id)) : -1;
}
/* the row the grain line goes under: the strike water step's (BrewStart's), else MashIn's */
const grainLineAt = () => { const si = strikeIdx(); return si >= 0 ? si : mwIdx(); };
/* the grain line, under that row, before the water moves and only when there is something to say: within 0.5 °F over
   the rest or 2 °F under it, and while CraftBeerPi works the check out, nothing. Further off, the grain and where the
   mash lands, and RAISE or LOWER STRIKE across the column; under or over follows the way the mash
   would miss, so where the recipe's grain figure would say the other, where there is none, or where the strike isn't
   the recipe's (adjusted, the rest, or another figure from Brew Steps), the line compares the grain with what the
   strike allows for instead (grain_check.against). Further off, as labelled figures (the bsFigs grid): GRAIN with the
   recipe's grain figure where it is the comparison, and MASH LANDS, where the mash would end up, against the rest, in
   Note Amber. The button says what it changes, in the row's and the faceplate's figure: RAISE or LOWER HLT TARGET
   152.0 → 160.5 °F, the HLT's target from the row's to its new one, the strike less its cut. It is offered only where
   that changes, and greyed while the HLT holds water hotter than its new figure, which the HLT can't cool. Quiet (Soft
   Steel), why there is no grain check. Gone once the strike water step is done or MashIn has begun, whatever the phase
   says: CraftBeerPi's phase can arrive a moment after the step's status */
function grainLineHTML() {
  const ph = swPhase(), si = strikeIdx(), mi = mwIdx();
  if (!ph || ph === "moved" || (si >= 0 && stepStatus(si) === "D") || (mi >= 0 && stepStatus(mi) !== "I")) return "";
  const N = cardIn(), C = grainCheck(N), U = M.U;
  let says = "", cls = " quiet", use = "", figs = "";
  if (C.st === "ok" && C.off) {
    const G = C.G, rg = num(G.recipe_grain), g = num(G.grain), cold = G.way ? G.way === "under" : C.land < N.rest;
    const recipe = G.against === "recipe" && rg != null;
    const row = (k, v, n, off) => `<dt>${k}</dt><dd${off ? ' class="off"' : ""}>${v}</dd><dd class="nt${off ? " off" : ""}">${n}</dd>`;
    figs = `<dl class="bsfig gfig">${row("Grain", gDeg(g), recipe ? `recipe ${gDeg(rg)}` : "")}${row("Mash lands", `${C.land.toFixed(1)}&nbsp;${U}`, `${cold ? "under" : "over"} the ${+(+N.rest).toFixed(1)}&nbsp;${U} rest`, true)}</dl>`;
    if (C.use != null) {
      /* lowering it while the HLT already holds hotter water: the HLT can't cool it */
      const H = st.v.hlt, to = heatOf(C.use).heat, cool = ph === "heat" && H.pv != null && to < H.pv - 0.5 ? `The HLT is already at ${f1(H.pv)} ${U} and can't cool.` : "";
      const now = heatOf(N.plan).heat, up = to > now;
      if (Math.abs(to - now) >= 0.05) use = b("cmdbtn cuse", st.pend.strk === "adjust" ? (up ? "RAISING…" : "LOWERING…") : `${up ? "RAISE" : "LOWER"} HLT TARGET ${now.toFixed(1)} → ${to.toFixed(1)}&nbsp;${U}`, "",
        {cmd: "strk:adjust", why: strikeWhy() || cool, label: `${up ? "Raise" : "Lower"} the HLT target from ${now.toFixed(1)} to ${to.toFixed(1)} ${U} for ${Math.round(g)} ${U} grain`});
    }
  }
  else if (C.st === "miss") says = grainNeeds(N, C.m);
  else if (C.st === "failed") says = "No grain check for these figures: LOG says why.";
  if (!says && !figs) return "";
  return `<div class="sline" id="grain-line">${figs || `<p class="cchk${cls}"><span class="ck">GRAIN</span> <span class="cw">${says}</span></p>`}${use}</div>`;
}
/* the strike step's figure was written by RAISE or LOWER STRIKE: its row says "adjusted" after it */
function strikeAdjusted(i) {
  if (!st.sw || !swSameRecipe(st.sw) || i < 0 || i !== strikeIdx()) return false;
  const N = cardIn();
  return N.plan != null && bssFrom(N.plan, cardK(N)) === "adj";
}
/* the grain RAISE or LOWER STRIKE was for, while its strike is in use (grain_check.adjusted_for), or null */
const strikeAdjustedFor = () => { const G = st.sw && st.sw.grain_check; return G && typeof G === "object" ? num(G.adjusted_for) : null; };
/* a strike call refused by CraftBeerPi, said once under the column: the figures moved since the line showed its own
   (adjust_changed), the malt asked for, MashIn not heating to its pre-heat now, or the screen behind CraftBeerPi */
function strikeRefusedSays(what) {
  return d => {
    if (d.error === "adjust_changed") return `${what} wasn't set: the figures have changed since.`;
    if (d.error === "asked") return "The malt has been asked for: the strike is done.";
    if (d.error === "not_preheating") return `${what} wasn't sent: MashIn isn't heating to its pre-heat now.`;
    const why = swWhyNot(d);
    return why ? `${what} wasn't set: ${why}.` : "";
  };
}
/* RAISE or LOWER HLT TARGET: the strike set to the check's figure for the grain at the boil kettle's probe
   (POST /step2/strike, do "adjust"), written as the strike water step's temperature, BrewStart's while it hasn't handed
   on, and the HLT's target, that less its cut, while it heats, LOG saying the HLT's target with the grain it was for:
   "HLT target 132.0 → 134.0 °F for 40 °F grain", CraftBeerPi's figure from its answer. Focus goes to BrewStart's row,
   as the button goes */
function strikeAdjust() {
  const N = cardIn(), C = grainCheck(N), U = M.U;
  if (C.st !== "ok" || C.use == null || strikeWhy()) return;
  const v = C.use, was = N.plan, g = num(C.G.grain);
  const now = was != null ? heatOf(was).heat : null, to = heatOf(v).heat;
  const line = h => `HLT target ${now != null ? `${now.toFixed(1)} → ` : ""}${h.toFixed(1)} ${U} for ${Math.round(g)} ${U} grain`;
  const label = line(to);
  const focus = () => setTimeout(() => { const r = root && $(`#recipe .step.bs`); if (r) r.focus({preventScroll: true}); }, 0);
  if (DEMO_MODE) return send("strk", "adjust", label, () => { st.bss = Object.assign({}, st.bss, {from: "adjusted", grain: g}); swSet(v); focus(); });
  return swExec("strk", "adjust", label, () => api.strikeAdjust(v, g, swIds()), {
    ok: d => { focus(); const c = d && d.strike && d.strike.cut; return c && typeof c === "object" && num(c.heat_to) != null ? line(num(c.heat_to)) : label; },
    refused: strikeRefusedSays(`${now != null && to < now ? "LOWER" : "RAISE"} HLT TARGET ${now != null ? `${now.toFixed(1)} → ` : ""}${to.toFixed(1)} ${U}`),
    fail: `The HLT target did not change.${now != null ? ` It is still ${now.toFixed(1)} ${U}.` : ""}`
  });
}
/* the stall line, under MashIn's row: the pre-heat stuck short (CraftBeerPi's strike.stall), in Note Amber, and ADD THE
   MALT NOW, which ends the pre-heat where the water is: the water is over the rest, so MashIn stops the pump and asks
   for the malt at its next reading, as it would have at its figure. NEXT STEP would end MashIn without that question or
   the pump stop, so it isn't offered */
function stallLineHTML(i) {
  const x = bssStall(i), t = bssPreheat(i), pv = st.v.mt.pv, U = M.U;
  if (!x) return "";
  const btn = b("cmdbtn cuse", st.pend.strk === "malt" ? "SENDING…" : "ADD THE MALT NOW", pv != null ? `at ${f1(pv)}&nbsp;${U}` : "",
    {cmd: "strk:malt", why: strikeWhy(), label: `Add the malt now${pv != null ? `, at ${f1(pv)} ${U}` : ""}: MashIn stops the pump and asks for it`});
  return `<div class="sline"><p class="cchk off"><span class="cw">Stuck ${x.short.toFixed(1)}&nbsp;${U} short of ${f1(t)}&nbsp;${U} for ${x.min}&nbsp;min.</span></p>${btn}</div>`;
}
/* ADD THE MALT NOW (POST /step2/strike/malt, core 4.7.7.post100): MashIn's pre-heat ended where the water is, LOG saying
   so; then, as at its figure, the pump stopped for the dough-in and the question for the malt, which come from
   CraftBeerPi as they would have */
function stallMalt() {
  const i = mwIdx(), s = M.RECIPE.steps[i], mt = st.v.mt, x = bssStall(i), U = M.U;
  if (!x || !s || strikeWhy()) return;
  const label = `${s.n}: pre-heat ended at ${f1(mt.pv)} ${U}, ${x.short.toFixed(1)} ${U} short`;
  if (DEMO_MODE) return send("strk", "malt", label, () => {
    st.bss = Object.assign({}, st.bss, {stall: null});
    mt.sv = mt.own = s.temp;
    st.recipe.wait = WAITING_FOR_YOU; setActor("wortPump", false); wortAskGone("no longer needed"); hermsHeat();
    soon(() => { st.banner = {tone: "prompt", title: s.n, text: DEMO.MALT_ASK, act: "NEXT STEP", cmd: "b:done"}; logEvent(`${s.n}: ${DEMO.MALT_ASK}`, "waiting for you", "wait"); });
  });
  return swExec("strk", "malt", label, () => api.strikeMalt(swIds()), {
    ok: d => { const a = d.applied || {}, at = num(a.at), sh = num(a.short); return at == null ? label : `${s.n}: pre-heat ended at ${f1(at)} ${U}${sh != null ? `, ${sh.toFixed(1)} ${U} short` : ""}`; },
    refused: strikeRefusedSays("ADD THE MALT NOW"),
    fail: `${s.n} is still heating to ${f1(bssPreheat(i))} ${U}.`
  });
}
/* on MashIn's row while it asks for the malt, however it is asked for (ADD THE MALT NOW included), with a cut: where the
   mash lands once the malt is in, CraftBeerPi's figure for the water as heated and the grain at the boil kettle's probe
   (grain_check.heated_landing, core 4.7.7.post105; 3 to 7 °F under the rest in its model), and that it comes up to the
   rest once the pump runs, on the HLT's leftover heat. Said then, so the low reading isn't taken for a fault. Without
   CraftBeerPi's figure, "low" */
function doughNote(i) {
  if (!cutOf() || i !== mwIdx() || swPhase() !== "moved" || st.recipe.wait !== WAITING_FOR_YOU) return "";
  const s = M.RECIPE.steps[i], G = st.sw.grain_check, L = G && typeof G === "object" ? num(G.heated_landing) : null;
  return `<span class="pk">After malt</span> ${L != null ? `≈${Math.round(L)}&nbsp;${M.U} · ` : "low · "}up to ${esc(String(s.temp))}&nbsp;${M.U} once the pump runs`;
}
/* the dough-in, on the Mash Tun's window: with the pump stopped, a Mash Tun reading more than 3 °F over where the mash
   lands is the water standing in the HLT's coil, where its probe sits, not the mash (devHTML). Not with the control
   probe at the tun's outlet (mtAt) */
function coilStill() {
  if (mtAt() !== "coil" || !st.sw || !swSameRecipe(st.sw) || mwIdx() < 0 || swPhase() !== "moved") return false;
  const N = cardIn(), mt = st.v.mt, G = st.sw.grain_check, g = G && typeof G === "object" ? G : {};
  const L = num(g.heated_landing) ?? num(g.landing) ?? cardK(N).land(heatOf(N.plan).heat, N.grain);
  return N.probe === "coil" && !st.a.wortPump.on && mt.pv != null && L != null && mt.pv > L + swDough();
}
function strikeCmd(x) {
  if (x === "adjust") return strikeAdjust();
  if (x === "malt") return stallMalt();
}
/* why CraftBeerPi refused a strike water call (409) from a screen that hadn't caught up with it, as START's refusal says
   it: the water already in the mash tun (moved), the card no longer applying (off, why), or the recipe changed on
   another screen (recipe_changed, decided from its name and steps as START's is: none, unloaded; the same name,
   changed; another, another loaded). None for an answer that isn't one of these: the call has failed */
const SW_OFF = {no_recipe: "no recipe is loaded now", malt_in: "the malt is already in", not_herms: "the mash tun no longer runs PID_HERMS",
  no_mash_in: "the recipe's first mash tun step isn't MashIn now",
  no_mash_tun: "CraftBeerPi doesn't find the mash tun now", no_hlt: "CraftBeerPi doesn't find the HLT now"};
function swWhyNot(d) {
  if (d.error === "moved") return "the strike water is already in the mash tun";
  if (d.error === "off") return SW_OFF[d.why] || "the strike water helper doesn't apply now";
  if (d.error !== "recipe_changed") return "";
  const steps = Array.isArray(d.steps) ? d.steps : [];
  if (!steps.length) return "the recipe was unloaded on another screen";
  return (String(d.name || "") || "Brew steps") === M.RECIPE.name ? "the recipe was changed on another screen" : "another recipe was loaded on another screen";
}
/* a strike water call to CraftBeerPi, as exec sends a command: its button says SENDING… or SETTING… until CraftBeerPi
   answers. label: the LOG line if it goes through as sent; o.ok(answer) gives the line in CraftBeerPi's own figures. A
   refusal the call knows (o.refused(answer, status) gives its words) logs nothing and is said under the box for 6 s;
   the box then follows the state that comes with it, or, where none does, the state asked for afresh after
   recipe_changed; too_hot changes nothing, so the box stays as it is. Anything else (no answer, an error that isn't
   one of its refusals) has failed: LOG says so, in light red, and the title bar's alarm says what is still in force
   (o.fail) */
function swExec(key, dir, label, request, o) {
  return exec(key, dir, label, request, {
    quiet: true,
    refused: res => {
      const d = res && res.data && typeof res.data === "object" ? res.data : null;
      if (!d || (res.status !== 409 && res.status !== 400)) return false;
      const words = o.refused(d, res.status);
      if (!words) return false;
      if (d.strike && typeof d.strike === "object") swTake(d.strike);
      else if (d.error === "recipe_changed") swFetch();
      note("r", words); say(words);
      return true;
    },
    ok: res => {
      const d = res.data && typeof res.data === "object" ? res.data : {};
      if (d.strike) swTake(d.strike);
      const line = (o.ok ? o.ok(d) : "") || label;
      logEvent(line, "confirmed", "ok");
      say(`${line}: confirmed`);
    },
    fail: () => alarm(o.fail, "OK", "b:ok")
  });
}
/* CraftBeerPi's state asked for afresh, where its refusal brought none or the clock stepped */
let swSeq = 0;
function swFetch() {
  const g = gen, seq = ++swSeq;
  api.strikeState().then(r => {
    if (g !== gen || seq !== swSeq || !r.ok || !r.data || typeof r.data !== "object") return;
    swTake(r.data);
    renderAll();
  });
}
/* a command's own answer carries the whole state: shown at once, until the websocket's word catches up with it */
let sAns = null;
function swTake(x) {
  if (!x || typeof x !== "object") return;
  sAns = {...x, received: Date.now()};
  st.sw = sAns;
}
function strikeMsg(snap) {
  const w = snap && snap.strike;
  if (sAns && !(w && num(w.now) >= num(sAns.now))) return sAns;
  sAns = null;
  return w && typeof w === "object" ? w : null;
}
/* the forecast failing for these numbers: one LOG line, once, in light red as a failed command's; nothing in the title
   bar and no sound, as nothing waits for the brewer */
let swFailedAt = null;
function swFailLog() {
  const f = st.sw && st.sw.failed;
  if (!f || f.at == null || f.at === swFailedAt) return;
  const line = `Strike water forecast failed: ${String(f.detail || "no reason given")}`;
  /* the first look after the page opened: kept from before, it was logged then */
  const first = swFailedAt === null;
  swFailedAt = f.at;
  if (first && st.events.some(e => e[1] === line)) return;
  logEvent(line, "failed", "bad");
}
/* r.wait: a running step whose timer has not started yet says what it is waiting for (HEATING, COOLING, WAITING,
   WAITING FOR YOU, or a BrewStart's STARTS 5:30 AM, its time by the clock's setting, which in 12-hour can go under the
   word (bsFit); the demo's true is HEATING); a step held for the brewer says WAITING FOR YOU. A SpargeStep's
   temperature is the HLT's water, not the mash, so it says so; once started with no timer it is SPARGING rather than
   NOW */
const waitHTML = w => w === true ? "HEATING" : w === WAITING_FOR_YOU ? `<span class="wfy">${w}</span>` : is12() && typeof w === "string" && w.startsWith("STARTS ") ? `STARTS <span class="wt">${w.slice(7)}</span>` : w;
/* the same in the phone's now line, in lower case, a time in it keeping its AM or PM: "starts 5:53 AM" */
const waitLow = w => typeof w === "string" && w.startsWith("STARTS ") ? `starts ${w.slice(7)}` : waitHTML(w).toLowerCase();
/* a step's temperature as its row says it; where CraftBeerPi cuts, BrewStart's and the strike water step's always to 0.1
   as the recipe's sheet gives a strike ("160.6"), the strike water step's what the HLT heats to, its strike less the cut
   (bsTo) */
const stepTemp = s => (s.type === "SpargeStep" ? "water " : "") + (cutsOn() && typeof s.temp === "number" && (s.type === "BrewStart" || swCutStep(s)) ? bsTo(s).toFixed(1) : s.temp);
/* a MashIn on the HLT with no question of its own: what it does, from the figure its row shows, so with the cut what the
   HLT heats to ("Heats the water to 160.6 °F"), as live.js stepModel and the recipe pages say it. One with its own
   question keeps the question */
const hltLine = s => s.type !== "MashInStep" || s.k !== "hlt" ? "" : s.temp != null ? `Heats the water to ${stepTemp(s)} ${M.U}` : "Heats the water";
const runWord = s => s.type === "SpargeStep" ? "SPARGING" : "NOW";
/* ---------- BrewStart's box (design/brewday BREWSTART-EDIT.md; BUILD-NOTES "BrewStart on Brew Day") ----------
   BrewStart's time is set on Brew Day the night before, from its row in the step list: Ready by first (the water hot by
   a time, BrewStart working out when heating must start), Start at the second choice (heating starts at the time).
   Either way BrewStart heats the water and holds it until the brewer's NEXT (1.3.0.post7); the day as TODAY or TOMORROW on
   CraftBeerPi's clock, which the step keeps as a date; and where the grain spent the night, asked once a brew as USE
   depends on it: in the garage, where the boil kettle's probe stands for it, or indoors, at a figure. BrewStart's water
   is a fact here: the strike water box (USE, HLT WATER) and Brew Steps (ALL SETTINGS) change it. Every other setting
   BrewStart has is on Brew Steps, one press away (ALL SETTINGS), so there is one editor for them. The row opens the box
   until BrewStart has finished: on a recipe not begun, while it waits for its time, while it heats or holds the water,
   and stopped. A recipe without BrewStart has + Heat strike water
   above its first step, which opens the box for a new one. On one screen the box takes the step list's room, as the
   pre-brew check's box does; where the page scrolls it sits where the list is */
/* a day on CraftBeerPi's clock as a number, and its time counted the same way, in seconds (bsNow): the demo's days from
   its moment's first day (a simulator's own date, else Friday 20 Nov 2026, the night before brew day in the strike
   water moments), as st.t counts them; live, from 1 Jan 1970 by CraftBeerPi's own date and time of day (The One Clock
   Rule), and none until CraftBeerPi has said where its clock is */
const DAY0 = "2026-11-20";
const bsEpoch = () => Date.parse(`${DEMO_MODE ? (st && st.sim && st.sim.day0) || DAY0 : "1970-01-01"}T00:00:00Z`);
const dayOf = t => Math.floor(t / 86400);
const dayDate = i => new Date(bsEpoch() + i * 86400000);
const dateOf = i => dayDate(i).toISOString().slice(0, 10);
const dayIdx = iso => Math.round((Date.parse(iso + "T00:00:00Z") - bsEpoch()) / 86400000);
function bsNow() {
  if (DEMO_MODE) return st.t;
  const e = brewNow();
  if (e == null) return null;
  const d = new Date(e * 1000);
  return dayIdx(ymdOf(d)) * 86400 + daySeconds(d);
}
/* a day in words: "Sat" (dShort), "Sat 21 Nov" (dMid), "Saturday 21 November" (dLong), "SAT 21" (dKey) */
const tcase = w => w[0] + w.slice(1).toLowerCase();
const dShort = i => tcase(DOW[dayDate(i).getUTCDay()]);
const dMid = i => { const d = dayDate(i); return `${tcase(DOW[d.getUTCDay()])} ${d.getUTCDate()} ${tcase(MON3[d.getUTCMonth()])}`; };
const dLong = i => { const d = dayDate(i); return `${DOW_SAY[d.getUTCDay()]} ${d.getUTCDate()} ${MON_SAY[d.getUTCMonth()]}`; };
const dKey = i => { const d = dayDate(i); return `${DOW[d.getUTCDay()]} ${d.getUTCDate()}`; };
/* the recipe pages' words for a wait on CraftBeerPi's clock (its day) */
const CLOCK_WAIT = "Waiting for CraftBeerPi's clock.";
/* BrewStart in the recipe: the first one, which the box changes */
const bsIdx = () => M.RECIPE.steps.findIndex(s => s.type === "BrewStart");
const bsKind = s => s.kind || (s.start ? "start" : "ready");
const bsTime = s => s.start || s.ready || null;
const bsWaits = () => { const r = st.recipe, s = r && M.RECIPE.steps[r.cur]; return !!s && s.type === "BrewStart" && r.state === "running" && typeof r.wait === "string" && r.wait.startsWith("STARTS "); };
/* BrewStart running but not heating and asking nothing, as after OK on its question that it didn't heat by itself
   (bsLateOk): HEAT NOW in the recipe column is then the way to heat. Live, also no question of its own behind another
   one, and only once CraftBeerPi has said what the step is doing (r.wait), so a BrewStart just started, before its
   heating shows, has none */
const bsIdle = () => {
  const r = st.recipe, s = r && M.RECIPE.steps[r.cur];
  if (!s || s.type !== "BrewStart" || r.state !== "running" || r.bsHeat || r.nowatts || (st.banner && st.banner.title === s.n)) return false;
  return DEMO_MODE || (!!r.wait && !st.prompts.some(q => String(q.title || "") === s.n));
};
/* OK on BrewStart's question that it didn't heat by itself (back long after its time: its only answer is Heat now)
   only closes the question: nothing heats, and HEAT NOW stays in the recipe column (bsIdle). CraftBeerPi keeps the
   question until Heat now, so this tab keeps the ones it closed (sessionStorage) and leaves them out of the title bar;
   the step still says WAITING FOR YOU (liveRecipe), and the question's line in LOG says "answered" */
const BS_SHUT_KEY = "bd-bs-shut";
let bsShut = null;
function bsShutIds() {
  if (!bsShut) { try { bsShut = new Set((JSON.parse(window.sessionStorage.getItem(BS_SHUT_KEY) || "[]") || []).map(String)); } catch (_) { bsShut = new Set(); } }
  return bsShut;
}
function bsLateOk(id) {
  const k = String(id ?? "");
  if (!k) return renderAll();
  const ids = bsShutIds();
  ids.add(k);
  try { window.sessionStorage.setItem(BS_SHUT_KEY, JSON.stringify([...ids].slice(-20))); } catch (_) { /* private window: this page only */ }
  const p = st.prompts.find(x => String(x.id) === k);
  if (p) st.bsShutNames = [...(st.bsShutNames || []), String(p.title || "")];
  st.prompts = st.prompts.filter(x => String(x.id) !== k);
  questionGone(k);
  renderAll();
}
/* BrewStart as the strike water step (BrewStart 1.3.0; BUILD-NOTES "BrewStart heats the HLT itself"): on the HLT, in a
   recipe with no MashInStep on the HLT, it heats the HLT itself at its heating start, Ready by's or Start at's (1.3.0.post7),
   then holds the water until it has been moved to the Mash Tun and Next pressed. The recipe's shape says so, as the strike water box finds
   its steps (swSteps). A recipe with a strike water step on the HLT keeps that step, which BrewStart hands over to as
   heating is due */
const bsStrike = () => {
  const S = M.RECIPE.steps, i = bsIdx();
  return i >= 0 && S[i].k === "hlt" && !S.some(s => s.k === "hlt" && s.type === "MashInStep");
};
/* BrewStart's question while it holds the water, for the row's note line: always in the short words (bsHoldWords), for
   the Mash Tun by its name, whatever words BrewStart's own question has, so the row stays short. The title bar shows
   BrewStart's question as CraftBeerPi asked it */
function bsAsk(s) {
  return bsHoldWords(bsTo(s), M.U, DEMO_MODE ? DEMO.KNAME.mt : (M.K && M.K.mt && M.K.mt.name) || "Mash Tun");
}
/* BrewStart before its heating has begun: on a recipe not begun, and while it waits. Its row then gives its day, and
   USE waiting for the grain opens its box (after that, the strike water box's GRAIN) */
function bsLive(i) {
  const r = st.recipe, s = M.RECIPE.steps[i];
  if (!r || !s || s.type !== "BrewStart" || i !== bsIdx()) return false;
  return pbFresh() ? i >= r.cur : i === r.cur && bsWaits();
}
/* BrewStart running as the current step: waiting for its time, heating the water or holding it */
const bsRuns = () => { const r = st.recipe, bi = bsIdx(); return !!r && bi >= 0 && bi === r.cur && r.state === "running"; };
/* BrewStart stopped as the current step, after START: not done, and START carries it on */
const bsStopped = () => { const r = st.recipe, bi = bsIdx(); return !!r && bi >= 0 && bi === r.cur && r.state === "stopped"; };
/* BrewStart's row opens its box until BrewStart has finished: where bsLive has it, and while it heats or holds the water
   or is stopped as the current step. There the box changes its time and the grain, and ALL SETTINGS opens every
   setting it has on Brew Steps */
function bsOpens(i) {
  if (bsLive(i)) return true;
  return i === bsIdx() && (bsRuns() || bsStopped());
}
/* Brew Steps changes a running BrewStart's settings where BrewStart says it can (change_settings: M.BSSETS); the demo's
   can, as the mockup's does */
const bsSets = () => DEMO_MODE || !!M.BSSETS;
/* a waiting BrewStart takes a new time where BrewStart says it can (change_time, 1.2.0.post10: M.BSRETIME), and plans
   again at once. An older one can't (BUILD-NOTES, "In CraftBeerPi"): the box greys the time, the day and START AT while
   BrewStart waits, saying how to change it; the grain still changes, through the strike water's own call. The demo's
   BrewStart takes one, as the mockup's does */
const bsRetimes = () => DEMO_MODE || !!M.BSRETIME;
const BS_HELD = "BrewStart is waiting, so its time can't change now. Press STOP, change it, then hold START.";
/* BrewStart's day as a day number: the date it keeps (Mode Date); live, while it waits, the day it planned for, and
   otherwise the day its Mode counts from now on CraftBeerPi's clock, as START now would (Today, Tomorrow, or an older
   form's Daily, the next time the clock shows it); null where there is none, or CraftBeerPi's clock isn't known */
function bsDayOf(s) {
  if (DEMO_MODE) return s.date ? dayIdx(s.date) : null;
  if (s.planned && bsWaits() && M.RECIPE.steps[st.recipe.cur] === s) return dayIdx(s.planned);
  if (s.date) return dayIdx(s.date);
  const t = bsNow();
  if (t == null || s.mode === "Date" || s.mode === "DateTime") return null;
  const m = hmMin(bsTime(s)), today = dayOf(t);
  if (s.mode === "Tomorrow") return today + 1;
  if (s.mode === "Daily") return m != null && today * 86400 + m * 60 <= t ? today + 1 : today;
  return today;
}
/* a time kept 24-hour, as BrewStart's StartTime keeps it ("07:00"): minutes from midnight, or null */
function hmMin(x) {
  const m = /^\s*(\d{1,2}):?(\d{2})\s*$/.exec(x || "");
  return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : null;
}
/* a time as typed in BrewStart's box, read by the one rule every page reads typed times by (util/timefmt.js
   parseTypedTime): "7", "700", "7:00", "7.30" and "7 30" in the half of the day the box showed as typing began (half,
   "AM" or "PM"), leading zeros or not; "7a", "7 am", "7p", "7 pm", "19", "19:00"; "12" noon and "12a" midnight. In
   24-hour, 7, 700, 0700 and 7:00 are all 07:00. Minutes from midnight, or null */
const bsParse = (x, half) => hmMin(parseTypedTime(x, half === "PM" ? "pm" : "am", {format: fmtNow()}));
/* the box's time as it shows it: "7:00", its half on the AM and PM buttons beside it; in 24-hour "07:00" */
const bsShow = m => m == null ? "" : formatTimeOfDay(hhmm(m * 60), {format: fmtNow(), ampm: false});
const bsHalf = m => m < 720 ? "AM" : "PM";
/* BrewStart's time on CraftBeerPi's clock (bsNow's count), from its day and its time; null without them */
function bsAt(s) { const m = hmMin(bsTime(s)), d = bsDayOf(s); return m == null || d == null ? null : d * 86400 + m * 60; }
/* a time still to come on CraftBeerPi's clock: only then does BrewStart wait. With no time, or one that has passed, it
   heats as soon as its step starts (BrewStart 1.3.0.post18) */
const bsAhead = s => { const at = bsAt(s), t = bsNow(); return at != null && t != null && at > t; };
/* the only timing that plans: Ready by with a time to come, worked out from the element's power */
const bsPlans = s => bsKind(s) === "ready" && bsAhead(s);
const BS_NOW_HINT = "heats when the step starts";
/* BrewStart heating with no time it waited for: none, one that had passed, START NOW's dropped one or HEAT NOW's, so
   it keeps no plan (_brewstart_planned goes); its row gives no time then */
function bsNoTime(s) {
  const r = st.recipe;
  if (!r || s.type !== "BrewStart" || M.RECIPE.steps[r.cur] !== s || !bsRuns() || !r.bsHeat) return false;
  return DEMO_MODE ? !!r.bsNow : !s.planned;
}
/* CraftBeerPi new enough for a feature: 4.7.7.post<post> or later */
function coreAtLeast(post) {
  if (DEMO_MODE) return true;
  const m = /^(\d+)\.(\d+)\.(\d+)(?:\.(\d+))?(?:\.post(\d+))?/.exec(String((last || {}).version || ""));
  if (!m) return false;
  const v = [+m[1], +m[2], +m[3], m[4] == null ? 0 : +m[4], m[5] == null ? -1 : +m[5]], want = [4, 7, 7, 0, post];
  for (let i = 0; i < want.length; i++) if (v[i] !== want[i]) return v[i] > want[i];
  return true;
}
/* BrewStart's own heat-now action (HeatNow, declared from 1.3.0.post18), which HEAT NOW sends while it waits; START NOW
   needs it with CraftBeerPi's heat_now start (core 4.7.7.post111) */
const bsHeatsOnAsk = () => DEMO_MODE || !!M.BSHEATNOW;
const bsStartsNow = () => bsHeatsOnAsk() && coreAtLeast(111);
/* the row and + Heat strike water wait with the recipe's own commands, pause with no connection and, live, wait for CraftBeerPi's
   clock, which gives the box its days; a tap says why */
function bsRowWhy() {
  const P = st.pend;
  if (st.link === "lost") return PAUSED;
  if (P["r:check"]) return PB_WAIT;
  if (["bs", "r:start", "r:stop", "r:next", "r:reset", "r:unload", "r:load"].some(k => P[k])) return WAIT;
  return bsNow() == null ? CLOCK_WAIT : "";
}
/* where the grain spent the night isn't asked on BrewStart's row: the boil kettle's probe less its offset stands for the
   grain, always. No time is a timing like any other (it heats as soon as its step starts), so the row never asks for
   one either */
const bsVolSaid = s => `${+s.vol.toFixed(2)} ${(s.volU || "gal") === "L" ? (s.vol === 1 ? "litre" : "litres") : (s.vol === 1 ? "gallon" : "gallons")}`;
/* BrewStart's row as a button (stepHTML): the row as it was, with the day in its details before its heating, or with no
   time to come that it heats when the step starts, and under its state a small hint, "change". Holding the water it
   keeps its question as its note line (nt). Its label says the same in words, and that the strike was adjusted for the
   grain where it was. A line under it (under: the grain line) is in the same list item, after it */
function bsRowHTML(s, i, state, p, right, nt, under = "") {
  const live = bsLive(i), tm = live ? (bsAhead(s) ? bsTime(s) : null) : bsNoTime(s) ? null : bsTime(s);
  const d = bsDayOf(s), why = bsRowWhy(), heat = state === "cur" && bsRuns() ? st.recipe.bsHeat : null;
  const hint = '<small class="bsh">change</small>';
  const cutSaid = bsUnder(s) ? `, ${heatOf(s.temp).d.toFixed(1)} ${M.U} under the ${bssFrom(s.temp, cardK(cardIn())) === "bs" ? "recipe's " : ""}${s.temp.toFixed(1)} ${M.U} strike` : "";
  const said = `${s.n}${tm ? `: ${bsKind(s) === "start" ? "start at" : "ready by"} ${todS(tm)}${d != null ? ` ${dLong(d)}` : ""}` : live ? `: ${BS_NOW_HINT}` : ""}${s.temp != null ? `, ${stepTemp(s)} ${M.U}${strikeAdjusted(i) ? ", adjusted for the grain" : ""}${cutSaid}` : ""}${s.vol != null ? `, ${bsVolSaid(s)} in the HLT` : ""}${heat === "heating" ? ", heating the water" : heat === "holding" ? ", holding the water, waiting for you" : ""}. Change it`;
  const note = nt ? `<span class="p pn${state === "cur" && st.banner && st.banner.title === s.n ? " asked" : ""}">${esc(nt)}</span>` : "";
  return `<li class="stepb"><button type="button" class="step bs"${state === "cur" ? ' aria-current="step"' : ""} data-cmd="bs:open" aria-label="${esc(said)}" aria-expanded="${!!st.bsOpen}"${why ? ` aria-disabled="true" data-why="${esc(why)}"` : ""}><span class="n">${i + 1}</span><span class="t">${esc(s.n)}</span><span class="p">${p}</span>${note}<span class="s">${right}${hint}</span></button>${under}</li>`;
}
/* BrewStart's row and MashIn's mash water row have a small hint with their state ("change", "give
   it"). The state sits beside the name alone, so how the two sit decides how tall the first line is. Each row takes
   whichever of these makes it shortest without cutting its name or its state, the first where they tie: the hint on
   the state's line, after it (data-inl);
   under it; under it, wrapping inside the state word's width (data-wrap, brewday.css); and in 12-hour, STARTS's time
   under the word (data-stack), with the hint under or wrapping. Tried each time the column is drawn, when it changes
   size and once the fonts are in; while the list is hidden the hint stays under the state on one line, and STARTS on
   one line. True where any row changed */
function bsFit() {
  if (!root) return false;
  const K = ["data-inl", "data-wrap", "data-stack"];
  let changed = false;
  root.querySelectorAll("#recipe .step.bs, #recipe .step.mwrow").forEach(r => {
    const was = K.map(k => r.hasAttribute(k)), set = c => K.forEach((k, j) => r.toggleAttribute(k, c[j]));
    const tries = [[true, false, false], [false, false, false], [false, true, false]];
    if (is12() && r.querySelector(".s .wt")) tries.push([false, false, true], [false, true, true]);
    let best = [false, false, false], bh = Infinity;
    const whole = () => [".t", ".s"].every(q => { const e = r.querySelector(q); return !e || e.scrollWidth <= e.clientWidth + 1; });
    if (r.offsetHeight) tries.forEach(c => { set(c); const h = r.getBoundingClientRect().height; if (whole() && h < bh - 0.5) { bh = h; best = c; } });
    set(best);
    if (best.some((v, j) => v !== was[j])) changed = true;
  });
  return changed;
}
/* POST /step2/ with index, so a new step goes in at its place: CraftBeerPi 4.7.7.post58 and later. An older one puts it
   last, so + Heat strike water, which puts BrewStart in as step 1, waits for a CraftBeerPi that says it is new enough */
function bsAddsFirst() {
  if (DEMO_MODE) return true;
  const m = /^(\d+)\.(\d+)\.(\d+)(?:\.(\d+))?(?:\.post(\d+))?/.exec(String((last || {}).version || ""));
  if (!m) return false;
  const v = [+m[1], +m[2], +m[3], m[4] == null ? 0 : +m[4], m[5] == null ? -1 : +m[5]], want = [4, 7, 7, 0, 58];
  for (let i = 0; i < want.length; i++) if (v[i] !== want[i]) return v[i] > want[i];
  return true;
}
/* + Heat strike water: on a recipe loaded and not begun that has no BrewStart, a dashed row above its first step, not
   a step yet, that opens BrewStart's box for a new one. Named for the step it adds, in the step names' type as the
   recipe pages' + row is; under it the kind of step and what it does, each part kept whole, so a narrow row wraps only
   between them */
function bsAddHTML() {
  if (!pbFresh() || bsIdx() >= 0 || !bsAddsFirst()) return "";
  const why = bsRowWhy();
  return `<li class="bsnew"><button type="button" class="bsadd" data-cmd="bs:new" aria-expanded="${!!st.bsOpen}"${why ? ` aria-disabled="true" data-why="${esc(why)}"` : ""}><span class="pl" aria-hidden="true">+</span><span class="t"><span class="sr">Add </span>${HSW}</span><span class="p">${["BrewStart", "hot by a set time", "goes in as step 1"].map(nb).join("&nbsp;· ")}</span></button></li>`;
}
/* a time not yet set takes its day by the noon rule: TOMORROW from noon on CraftBeerPi's clock, TODAY before it */
const bsNoon = () => { const t = bsNow(); return dayOf(t) + (t % 86400 >= 12 * 3600 ? 1 : 0); };
/* BeerSmith's strike for the recipe on the screen, as CraftBeerPi's strike state gives it (strike.beersmith; from an
   older CraftBeerPi, the recipe's BeerSmith figures); null without one */
const bsBeerSmith = () => { const X = bssX(); return st.sw && swSameRecipe(st.sw) ? (X ? num(X.beersmith) : num((((st.sw.recipe || {}).beersmith) || {}).strike)) : null; };
/* a new BrewStart's temperature: the recipe's strike where it has one (BeerSmith's, from its import); else the
   demo's strike water step's or first mash step's, and live the first MashInStep's, as the recipe pages take it */
function bsNewTemp() {
  const bs = bsBeerSmith();
  if (bs != null) return bs;
  if (DEMO_MODE) { const {S, si, mi} = swDemoSteps(); return si >= 0 ? S[si].temp : mi >= 0 ? S[mi].temp : null; }
  const s = M.RECIPE.steps.find(x => x.type === "MashInStep");
  return s && s.temp != null ? s.temp : null;
}
/* how long until then, in words, kept on one line; on a simulator not at 1×, in real time too (inWords, as the recipe
   pages say it) */
const bsIn = sec => { const w = inWords(sec, SC()), i = w.indexOf(","); return i < 0 ? nb(w) : nb(w.slice(0, i)) + w.slice(i); };
/* while BrewStart waits with Ready by, what it plans for heating the water: its ready time less its heating start, as
   its row has them (live, the heating start is the STARTS its status line gives, on the ready day or the day before);
   null otherwise. A new ready time no further away than that, and a minute, has BrewStart start heating at once
   (change_time), as START does for a time too soon */
function bsLead() {
  const bi = bsIdx(), s = bi >= 0 ? M.RECIPE.steps[bi] : null, at = s ? bsAt(s) : null;
  if (!s || bsKind(s) === "start" || !bsWaits() || at == null) return null;
  if (DEMO_MODE) return at - bsHeatAt(s, st.v.hlt.pv);
  const m = clockMin(st.recipe.wait.slice(7));
  if (m == null) return null;
  const heat = Math.floor(at / 86400) * 86400 + m * 60;
  return at - (heat > at ? heat - 86400 : heat);
}
/* the HLT's name, for a new BrewStart, which heats it: CraftBeerPi's name for it, live */
const bsHltName = () => DEMO_MODE ? DEMO.KNAME.hlt : (M.K && M.K.hlt && M.K.hlt.name) || "HLT";
/* what BrewStart heats, as its settings have it: its kettle, its element's power, its water and its temperature. A new
   one's are filled in as the recipe pages fill one (bsFillOf); the demo's from the mockup's numbers */
function bsWaterOf(B) {
  const s = B.neu ? null : M.RECIPE.steps[bsIdx()];
  if (DEMO_MODE) return s ? {kn: DEMO.KNAME[s.k], watts: s.watts, temp: s.temp, vol: s.vol ?? null, volU: "gal"}
    : {kn: DEMO.KNAME.hlt, watts: DEMO.SW_WATTS, temp: bsNewTemp(), volU: "gal", ...bsNewWater()};
  if (s) { const W = s.water || {}; return {kn: W.kn || bsHltName(), watts: W.watts, temp: W.temp, vol: W.vol, volU: W.volU || "gal"}; }
  const F = B.fill || {};
  return {kn: F.kn || bsHltName(), watts: F.watts, temp: bsNewTemp(), vol: F.vol ?? null, volU: F.volU || "gal", from: F.from, past: F.past, lacks: F.lacks};
}
/* the demo's new BrewStart's water, as the recipe pages fill one: the recipe's, worked out from its mash numbers
   (SW_NEED); where it can't be (swd.lacks: why not, in live.js waterLacks' words), the water of the newest brew that was
   brewed and recorded it (swd.past: its name, day and water, as pastWater gives it); else none */
function bsNewWater() {
  const X = st.swd || {};
  if (!X.lacks) return {vol: DEMO.SW_NEED, from: "recipe"};
  return X.past ? {vol: X.past.vol, from: "past", past: X.past, lacks: X.lacks} : {vol: null, from: null, lacks: X.lacks};
}
/* the box's time in words; with no time (blank) or one that has passed (past), that it heats as soon as the step
   starts, in the plain colour, as either is a timing like any other, and while BrewStart waits, that HEAT NOW heats the
   water now; nothing of either while it heats or holds the water. A time too soon to wait for says so, as SET starts
   the heating (soon). Null while what's typed isn't a time (B.m, the time the box stands for), or CraftBeerPi's clock
   isn't known for a time */
function bsSays(B) {
  const m = B.m, t = bsNow(), wait = !B.neu && bsWaits(), hot = !B.neu && bsRuns() && !!st.recipe.bsHeat;
  const go = wait ? "HEAT NOW heats the water now" : "it heats as soon as the step starts";
  if (m == null) return String(B.txt || "").trim() ? null : {blank: true, text: hot ? "" : `With no time, ${go}.`};
  if (t == null) return null;
  const at = B.day * 86400 + m * 60, now = dayOf(t), hm = tod(m * 60), rel = B.day === now ? "today" : B.day === now + 1 ? "tomorrow" : "";
  if (at <= t) return {past: true, text: hot ? "" : `${hm} ${rel || dMid(B.day)} has passed, so ${go}. ${B.kind === "start" ? `Choose TOMORROW to start heating at ${hm} tomorrow.` : "Choose TOMORROW to have it ready tomorrow."}`};
  const lead = B.neu || B.kind === "start" ? null : bsLead();
  if (lead != null && at - t <= lead + 60) return {past: false, soon: true, text: `Heating starts when you press HEAT NOW: it needs ${nb(durWords(lead))}, and ${hm} is ${nb(durWords(at - t))} away.`};
  const when = `${hm}${rel ? ` ${rel},` : ""} ${dMid(B.day)}: ${bsIn(at - t)}.`;
  /* Start at while BrewStart heats or holds the water: its heating has begun and carries on (1.3.0.post7), so its time
     changes nothing now. Either way nothing moves on until the brewer's NEXT */
  if (!B.neu && B.kind === "start" && bsRuns() && st.recipe.bsHeat) return {past: false, text: "Heating has begun, so Start at changes nothing now."};
  return {past: false, text: B.kind === "start" ? `Heating starts at ${when}` : `Hot by ${when}`};
}
/* the water, last in the box: what BrewStart heats, a fact here, as a short list to read at a glance, with where the
   strike comes from. Heated under the strike (its cut), bsFigs: the strike, what the HLT heats to, the mash's rest, and
   the HLT's water, which the cut counts on; otherwise bsRows: the strike, the HLT's water and its element. A new one's
   water is the recipe pages' (bsFillOf): worked out from the recipe; else the water of the newest brew that was brewed
   and recorded it (WATER FROM, which brew and why the recipe's own can't be worked out); else none, saying both. Either
   list has the element's power where it isn't known. Adjusted for the grain, the grain. Its water and temperature are
   changed with ALL SETTINGS, on Brew Steps, where the liquid level warnings are said */
function bsWater(B) {
  const w = bsWaterOf(B), U = M.U, S = M.RECIPE.steps, si = strikeIdx(), s = B.neu ? null : S[bsIdx()];
  /* in the older shape BrewStart hands over to the strike water step, a MashIn on the HLT, which heats the water: the
     figures are that step's, cut for BrewStart's water (design/brewday "Strike follow-ups", 3) */
  const hs = s && si >= 0 && S[si] !== s && S[si].type === "MashInStep" && S[si].k === "hlt" ? S[si] : null;
  const T = hs ? (typeof hs.temp === "number" ? hs.temp : null) : w.temp;
  const bs = bsBeerSmith(), ag = !B.neu && strikeAdjusted(hs ? si : bsIdx()) ? strikeAdjustedFor() : null;
  const asIs = T != null && bs != null && Math.abs(T - bs) < 0.05;
  /* the element's power: only Ready by with a time to come plans from it (bsPlansB, BrewStart's err_ready_watts, code
     no_watts), so only then is there an ELEMENT row, its power or, where it isn't known, "– –" and the line saying where
     to give it, under the rows (design/brewday "Strike follow-ups", 4) */
  const plans = bsPlansB(B), need = plans && !(w.watts > 0), wl = need ? `<p class="vover">${esc(bsNoWattsWhere(w.kn))}</p>` : "";
  const whose = ag != null ? `adjusted for ${Math.round(ag)}&nbsp;${U} grain` : asIs ? "from the recipe" : "set on Brew Steps";
  /* a new one's water from a past brew, not the recipe: WATER FROM, which brew and why the recipe's own can't be worked
     out, a row in the same grid; with no past brew either, that none recorded it, and why */
  const lacks = w.lacks ? `${w.lacks[0].toUpperCase()}${w.lacks.slice(1)}` : "";
  const past = B.neu && w.from === "past" && w.past ? `${esc(brewWords(w.past))}, the last brew that recorded it. ${esc(lacks)}.` : "";
  const o = {fill: hs ? "BrewStart's water" : "", past, watts: need ? "need" : "", plans};
  const unknown = "<b>Not known yet.</b> Give it with ALL SETTINGS before START.";
  /* heated under the strike (the cut): a new one's cut is for the water it would heat */
  const H = T == null || w.vol == null ? {d: 0} : heatOf(T, B.neu ? w.vol : null);
  if (H.d > 0) return bsFigs(T, H, w.vol, w.volU, whose, o) + wl;
  if (B.neu) return bsRows(T, w.vol, w.volU, w.watts, asIs ? whose : "", w.vol == null ? unknown : past ? "" : "from the recipe",
    Object.assign(o, {past: w.vol == null && lacks ? `No past brew recorded it. ${esc(lacks)}.` : o.past})) + wl;
  return bsRows(T, w.vol, w.volU, w.watts, whose, w.vol == null ? unknown : "", o) + wl;
}
/* the same list without a cut, where the HLT heats to the strike itself: what it heats to (whose, as bsFigs says it),
   the HLT's water ("– –" while it isn't known, with vNote saying so; o.fill where it came from, as bsFigs has it),
   WATER FROM as bsFigs has it (o.past), and only with Ready by and a time to come (o.plans), the element's power,
   "– –" where it isn't known (o.watts, as bsFigs) */
function bsRows(T, V, volU, W, whose, vNote = "", o = {}) {
  const U = M.U, row = (k, v, n = "", c = "") => `<dt>${k}</dt><dd>${v}</dd><dd class="nt${c}">${n}</dd>`;
  return `<dl class="bswat bsfig">${T != null ? row("HLT heats to", `${T.toFixed(1)}&nbsp;${U}`, whose) : ""}${row("HLT water", V == null ? "–&nbsp;–" : `${+(+V).toFixed(2)}&nbsp;${esc(volU)}`, vNote || o.fill || "")}`
    + (o.past ? `<dt>Water from</dt><dd class="wide">${o.past}</dd>` : "")
    + (!o.plans ? "" : W > 0 ? row("Element", `${+W}&nbsp;W`) : o.watts ? row("Element", "– –", "not set", " amb") : "") + "</dl>";
}
/* Heat strike water's key figures, with a cut: what the HLT heats to, first, as the row and the faceplate's target say
   it, and where it comes from (whose): the recipe's strike, or the one typed on Brew Steps, less the cut, both named,
   as that is the figure the brewer knows; or adjusted for the grain, with no strike figure, as LOG and the row give
   the HLT's; the mash's rest that the HLT's leftover heat brings it up to; and the HLT's water, which must be no more
   than it says, as the cut is worked out from it: "fill exactly this", or for a MashIn on the HLT where its fill came
   from (o.fill: "BrewStart's water"). Label, figure and a few words, no sentences. After the water, where a new one's
   water came from when it is a past brew's (o.past: WATER FROM, its words across the figure's and the note's columns);
   and where Ready by with a time to come needs the element's power and it isn't known, ELEMENT "– –" (o.watts), its
   note in Note Amber */
function bsFigs(T, H, V, volU, whose, o = {}) {
  const U = M.U, rest = cardIn().rest, row = (k, v, n = "", c = "") => `<dt>${k}</dt><dd>${v}</dd><dd class="nt${c}">${n}</dd>`;
  const less = `, less ${H.d.toFixed(1)}&nbsp;${U}`, from = whose === "from the recipe" ? `the recipe's ${T.toFixed(1)}&nbsp;${U} strike${less}` : whose === "set on Brew Steps" ? `the ${T.toFixed(1)}&nbsp;${U} strike set on Brew Steps${less}` : whose;
  return `<dl class="bswat bsfig">${row("HLT heats to", `${H.heat.toFixed(1)}&nbsp;${U}`, from)}${rest != null ? row("Mash rest", `${+(+rest).toFixed(1)}&nbsp;${U}`, "the HLT's leftover heat brings it up") : ""}${row("HLT water", `${+(+V).toFixed(2)}&nbsp;${esc(volU)}`, o.fill || "fill exactly this")}`
    + (o.past ? `<dt>Water from</dt><dd class="wide">${o.past}</dd>` : "")
    + (o.watts ? row("Element", "– –", "not set", " amb") : "") + "</dl>";
}
/* SET's hint: the timing and its time, or with no time, or one that has passed, that it heats when the step starts */
const bsHint = B => { const ws = bsSays(B); return ws && (ws.blank || ws.past) ? BS_NOW_HINT : `${B.kind === "start" ? "start at" : "ready by"} ${B.m == null ? "– –" : tod(B.m * 60)} ${dShort(B.day)}`; };
/* Ready by with a time to come in the box: the only timing that plans, so the only one with an ELEMENT row */
const bsPlansB = B => { const ws = bsSays(B); return B.kind === "ready" && !!ws && !ws.past && !ws.blank; };
/* a time that can't be read, said once the time box is left and by SET; in 24-hour SET says it as before */
const BS_BAD = "That isn't a time: type it as 7, 7:30 or 730, and tap AM or PM.";
const bsBad = () => is12() ? BS_BAD : "Type the time as 07:00.";
/* SET, or ADD AS STEP 1 for a new one, with the time it is given under it as SET has, in Selection Blue as the editors'
   main action (the box is headed with the step's name, so the button needn't say it); greyed with no connection, while
   a command waits, and while a new one's settings are still being read from the Recipe Book (bsFillLoad). While
   BrewStart waits for its time, a time that has it heat now (too soon to wait for, passed, or none) makes it say what
   it does: HEAT NOW. That switches the heat on, so it is held for one second, "hold to start" under it, as START is
   (The Held Heat Rule) */
const bsGoWhy = (B, ws) => {
  const P = st.pend;
  return st.link === "lost" ? PAUSED : P.bs ? WAIT : P["r:check"] ? PB_WAIT : ["r:start", "r:stop", "r:next", "r:reset", "r:unload", "r:load"].some(k => P[k]) || B.fillBusy ? WAIT : "";
};
const bsBoxHeats = (B, ws) => !B.neu && bsWaits() && !!ws && !!(ws.soon || ws.past || ws.blank);
function bsGoHTML(B, ws) {
  const busy = !!st.pend.bs, why = bsGoWhy(B, ws), hot = bsBoxHeats(B, ws);
  return B.neu ? b("cmdbtn bsgo", busy ? "ADDING…" : "ADD AS STEP 1", bsHint(B), {cmd: "bs:set", why})
    : b("cmdbtn bsgo", busy ? "SETTING…" : hot ? "HEAT NOW" : "SET", hot && !busy && !why ? "hold to start" : bsHint(B), {cmd: "bs:set", why, hold: hot});
}
let bsGoLast = "", bsClkLast = "";
/* BrewStart's box on a simulator whose clock isn't the screen's (clockTag): where that clock is, in the title bar tag's
   look, always with its date and with its speed where it isn't 1×: "CRAFTBEERPI'S CLOCK · MON 23 NOV, 1:16 PM · 30×
   SPEED", said in full in sentence case. Each part keeps to one line; the tag wraps between them. Nothing on the rig */
function bsClockHTML() {
  const g = clockTag();
  if (!g || !g.day) return "";
  const {day, scale} = g, fast = scale !== 1, t = tod(g.t);
  const line = [nb("CRAFTBEERPI'S CLOCK"), nb(`${DOW[day.w]} ${day.d} ${MON3[day.m]}, ${t}`), fast ? nb(`${scale}× SPEED`) : ""].filter(Boolean).join(" · ");
  const said = `CraftBeerPi's clock: ${DOW_SAY[day.w]} ${day.d} ${MON_SAY[day.m]}, ${t}${fast ? `, running ${scale} times as fast` : ""}.`;
  return `<p class="bsclk" id="bs-clk"><span aria-hidden="true">${line}</span><span class="sr">${said}</span></p>`;
}
/* the box: a legend in its top border as the timer editor's; then, on a simulator whose clock isn't the screen's, where
   that clock is (bsClockHTML), and while BrewStart runs or is stopped, what it is doing (waiting, heating or holding the
   water, stopped), both
   pinned above the middle so they stay in view while the middle scrolls. In the middle, Ready by (or Start at) with the
   other as a quiet button; the time's keys and box; AM and PM (not in 24-hour); the day; the time in words; and last
   the water, only a fact here, so the part that may scroll out of view. At its foot, pinned so they stay in reach while the middle scrolls, the note line, SET and CANCEL, and ALL
   SETTINGS under them, which opens every setting BrewStart has on Brew Steps (bsAllGo), asking first (bsAskHTML) where
   the box has something not set yet. While its command waits, everything in it is greyed; while BrewStart runs and
   can't take a new time (bsRetimes), the time, AM and PM, the day and START AT */
function bsHTML() {
  const B = st.bs, S = M.RECIPE.steps, bi = bsIdx(), s = B.neu ? null : S[bi], busy = !!st.pend.bs, wait = !B.neu && bsWaits(), now = dayOf(bsNow()), U = M.U;
  const off = busy ? WAIT : "", ws = bsSays(B), run = !B.neu && bsRuns(), heat = run ? st.recipe.bsHeat : null, w = bsWaterOf(B);
  const held = run && !bsRetimes() ? BS_HELD : "", hoff = off || held, hdis = hoff ? ` aria-disabled="true" data-why="${esc(hoff)}"` : "";
  const key = (d, l, a) => `<button type="button" data-cmd="bs:step:${d}" aria-label="${a}"${hdis}>${l}</button>`;
  /* while it heats or holds the water, what the HLT heats to, the strike less the cut (bsTo) */
  const toT = s && typeof s.temp === "number" ? bsTo(s) : w.temp;
  const at = toT == null ? "" : ` ${heat === "holding" ? "at" : "to"} ${toT.toFixed(1)} ${U}`;
  const head = wait ? `<p class="bsw">${bsKind(s) === "start" ? `Heating starts at ${todS(bsTime(s))}` : `Heating starts about ${st.recipe.wait.slice(7)}`}.${held ? "" : " A change here re-plans it immediately."}</p>`
    : heat === "heating" ? `<p class="bsw">Heating the ${esc(w.kn)}'s water${at}. A new time changes only when it's ready.</p>`
    : heat === "holding" ? `<p class="bsw">Holding the ${esc(w.kn)}'s water${at}, ready for you to move it.</p>`
    : !B.neu && bsStopped() ? '<p class="bsw">Stopped. START carries on with what\'s set here.</p>' : "";
  /* Ready by and Start at swap here whenever BrewStart isn't done: SET sends the swap through BrewStart's change_settings
     while it runs or is stopped (bsSets). An older BrewStart can't take it while it runs: STOP first, then the row
     still opens the box */
  const doing = heat === "holding" ? "holds the water" : heat ? "heats the water" : "waits";
  const kindWhy = !run || bsSets() ? "" : held || `Not while BrewStart ${doing}: STOP it first.`;
  /* what the choice means, under it: both heat the water and hold it until NEXT, nothing moving on by itself */
  const kind = `<div class="bskind"><p class="bsl" id="bs-kl">${B.kind === "start" ? "Start at" : "Ready by"}</p>${b("bsq", B.kind === "start" ? "READY BY INSTEAD" : "START AT INSTEAD", "", {cmd: "bs:kind", why: off || kindWhy})}</div>`
    + `<p class="bsgh" id="bs-kh">${B.kind === "start" ? "Heats from that time, held hot until NEXT." : "Held hot until NEXT"}</p>`;
  /* the time box has no example time, which would read as a time already set: it is described by the line over it and
     the time in words under it */
  const time = `<div class="editor bstime" role="group" aria-labelledby="bs-kl">${key(-60, "−1 H", "An hour earlier")}${key(-15, "−15", "15 minutes earlier")}<input id="bstin" inputmode="numeric" autocomplete="off" maxlength="8" value="${esc(B.txt)}" aria-label="Time" aria-describedby="bs-kh bs-say"${busy || held ? " readonly" : ""}${held ? ` data-cmd="noop"${hdis}` : ""}>${key(15, "+15", "15 minutes later")}${key(60, "+1 H", "An hour later")}</div>`;
  /* the half of the day the time is in, pressed; a tap moves the same time to the other half. A compact pair, without
     hints: the time in words below says which half it is */
  const half = !is12() ? "" : `<div class="bsday bsap" role="group" aria-label="AM or PM">${b("cmdbtn", "AM", "", {cmd: "bs:ap:AM", pressed: B.ap === "AM", why: hoff})}${b("cmdbtn", "PM", "", {cmd: "bs:ap:PM", pressed: B.ap === "PM", why: hoff})}</div>`;
  const day = `<div class="bsday" role="group" aria-label="Day">${b("cmdbtn", "TODAY", dKey(now), {cmd: "bs:day:0", pressed: B.day === now, why: hoff})}${b("cmdbtn", "TOMORROW", dKey(now + 1), {cmd: "bs:day:1", pressed: B.day === now + 1, why: hoff})}</div>`;
  bsGoLast = bsGoHTML(B, ws); bsClkLast = bsClockHTML();
  const foot = B.ask ? bsAskHTML(B, ws) : `<div class="bsact">${bsGoLast}${b("cmdbtn", "CANCEL", "", {cmd: "bs:x", why: off})}</div>${b("cmdbtn bsall", "ALL SETTINGS", "every setting, on Brew Steps", {cmd: "bs:all", why: off})}`;
  return `<section class="bsbox" id="bs-box" aria-labelledby="bs-t"><h3 class="bst" id="bs-t">${esc(B.neu ? HSW : s.n)}</h3>${bsClkLast}${head}<div class="bsmid">${kind}${time}${half}${day}`
    + `<p class="bssay" id="bs-say">${ws ? esc(ws.text) : ""}</p>${(B.plans = bsPlansB(B), bsWater(B))}</div>`
    + `<div class="bsfoot"><p class="note">${esc(st.notes.r || "")}</p>${foot}</div></section>`;
}
/* what the box has that BrewStart hasn't yet: a new time (its kind, time or day), against what the box opened with. A
   new BrewStart has nothing to keep until a time is given */
const bsSnap = B => JSON.stringify([B.kind, B.m, B.day]);
const bsUnset = B => (B.init || bsSnap(B)) !== bsSnap(B);
/* ALL SETTINGS with something in the box not set yet asks in its foot, in place of SET and CANCEL, as the recipe's
   questions ask: what isn't set, and what each answer does. SET AND GO (HEAT NOW AND GO, ADD AND GO, as the main
   button says it) sends it as SET would, greyed where SET is, then opens Brew Steps; GO WITHOUT IT opens it, leaving
   BrewStart as it is; STAY goes back to the box. No answer is the default */
function bsAskHTML(B, ws) {
  const verb = B.neu ? "ADD" : bsBoxHeats(B, ws) ? "HEAT NOW" : "SET", why = bsGoWhy(B, ws);
  const what = B.neu ? `${HSW} isn't added yet.` : "The new time isn't set yet.";
  const does = B.neu ? `${verb} AND GO adds it as step 1, then opens all its settings; GO WITHOUT IT opens a new one there, not added until you SAVE it.`
    : `${verb} AND GO ${verb === "HEAT NOW" ? "starts the heating" : "sets it"}, then opens all its settings; GO WITHOUT IT leaves the step as it is.`;
  /* HEAT NOW AND GO switches the heat on, so it is held as HEAT NOW is */
  const yes = verb === "HEAT NOW" && !why ? `<button type="button" class="yes" data-cmd="bs:all-set" data-hold><span class="fill"></span><span class="lb">${verb} AND GO</span><small>hold to start</small></button>`
    : `<button type="button" class="yes" data-cmd="bs:all-set"${why ? ` aria-disabled="true" data-why="${esc(why)}"` : ""}>${verb} AND GO</button>`;
  return `<div class="confirm bsask" role="group" aria-labelledby="bs-ask-t"><p id="bs-ask-t" tabindex="-1">${what} ${does}</p><div>${yes}<button type="button" data-cmd="bs:all-go">GO WITHOUT IT</button></div><div class="one"><button type="button" data-cmd="bs:all-stay">STAY</button></div></div>`;
}
/* ALL SETTINGS' question wholly in view by the least scrolling, its three answers included: where the page scrolls,
   and on a phone above the tab bar fixed at the foot of the window */
function bsAskInView() {
  const a = root && $("#bs-box .bsask");
  if (!a) return;
  a.scrollIntoView({block: "nearest"});
  const tabs = $(".tabs"), foot = tabs && getComputedStyle(tabs).position === "fixed" ? tabs.getBoundingClientRect().top - 8 : window.innerHeight;
  const r = a.getBoundingClientRect();
  if (r.bottom > foot) window.scrollBy(0, Math.ceil(r.bottom - foot));
}
/* ALL SETTINGS done: Brew Steps at BrewStart's settings (#/step/<id>), told it came from here (from "brewday") so it
   offers the way back; for a new BrewStart, + Heat strike water pressed there (bsadd). The box closes, changing nothing more.
   The demo says where it would go, as its tabs do */
function bsAllGo(B) {
  const s = B.neu ? null : M.RECIPE.steps[bsIdx()], found = s || (B.then === "all" && bsIdx() >= 0 ? M.RECIPE.steps[bsIdx()] : null);
  if (st.bs === B) { st.bsOpen = false; st.bs = null; }
  if (st.alarm && st.alarm.cmd === "bs:again") st.alarm = null;
  if (DEMO_MODE) {
    renderAll(); bsBack(B.neu && !found ? "new" : "row");
    if (s && !(s.watts > 0)) return bsWattsGo();
    return toast(`Mockup: this opens Brew Steps at ${(found || s || {n: HSW}).n}'s settings.`);
  }
  renderAll();
  go(found && found.id != null ? `/step/${encodeURIComponent(found.id)}` : "/mashprofile", {from: "brewday", bsadd: !found});
}
/* the box as the brewer types, or as the clock moves on: its words, AM and PM, SET and the simulator's clock, in place,
   so the time box keeps its caret. The words are said aloud for the brewer's own changes (bsAnnounce) and once as a
   time passes, never as the minutes count down */
function bsPatch(ticked) {
  const B = st.bs, w = root && $("#bs-say"), go = root && $("#bs-box .bsgo");
  if (!B || !w) return;
  /* a time typed that makes Ready by plan, or no longer, brings its ELEMENT row, or takes it away: drawn again, the
     caret kept (renderAll) */
  if (bsPlansB(B) !== B.plans) return renderAll();
  const ws = bsSays(B), text = ws ? ws.text : "", past = !!(ws && ws.past);
  if (w.textContent !== text) w.textContent = text;
  root.querySelectorAll("#bs-box .bsap button").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.cmd === `bs:ap:${B.ap}`)));
  const clk = $("#bs-clk"), ch = bsClockHTML();
  if (clk && ch !== bsClkLast) { clk.outerHTML = ch; bsClkLast = ch; }
  const html = bsGoHTML(B, ws);
  if (go && html !== bsGoLast) { go.outerHTML = html; bsGoLast = html; }
  if (ticked && past && !B.saidPast) say(text);
  B.saidPast = past;
}
/* what's typed in the time box, read in the half the box showed as typing began (B.ap0): the half pressed is the one
   the time is in, which what's typed can change ("7p", "19"), and while it can't be read, the half typing began in. A
   time that can't be read waits to be said until the box is left (bsLeft) */
function bsTyped(v) {
  const B = st.bs;
  if (B.ap0 == null) B.ap0 = B.ap;
  const m = bsParse(v, B.ap0);
  B.txt = v; B.m = m;
  if (is12()) B.ap = m != null ? bsHalf(m) : B.ap0;
  bsUnbad();
  if (B.ask) { B.ask = false; renderAll(); }
  /* again once the browser has brought the caret into view, which it does after this, before the screen is drawn:
     where the time box and the sentence don't both fit, the sentence stays in view */
  bsPatch(); bsSayInView(); requestAnimationFrame(() => { if (st && st.bs === B) bsSayInView(); }); bsAnnounce(true);
}
/* the time box left (not just drawn again as the column changes): the next typing starts from the half then pressed,
   and a time that can't be read is said in the note line. In place, so a key or button just pressed keeps its press */
function bsLeft() {
  const B = st && st.bs;
  if (!root || !B || (document.activeElement && document.activeElement.id === "bstin")) return;
  B.ap0 = null;
  if (!is12() || B.m != null || !String(B.txt || "").trim()) return;
  st.notes.r = BS_BAD;
  const n = $("#bs-box .bsfoot .note");
  if (n) n.textContent = BS_BAD;
  clearTimeout(noteTimers.r);
  noteTimers.r = setTimeout(() => { if (st && st.notes.r === BS_BAD) { st.notes.r = ""; renderAll(); } }, 6000);
}
/* the sentence goes once the time can be read again, or as typing starts again */
function bsUnbad() {
  if (st.notes.r !== BS_BAD) return;
  st.notes.r = "";
  const n = root && $("#bs-box .bsfoot .note");
  if (n) n.textContent = "";
}
/* the time in words wholly in view in the box's middle, by the least scrolling, while it says something the brewer must
   read before SET: HEAT NOW's sentence, or that the time has passed. The time box above it stays in view wherever both
   fit; where they don't, the sentence wins, as the main button acts on it. The middle scrolls, not the page, except on
   a phone while its on-screen keyboard is up: it covers the page's foot without making the page shorter, so where the
   sentence is under it the page scrolls by the difference, the time box kept in view above it (util/keyboard.js, as
   the recipe pages keep BrewStart's time in words in view) */
function bsSayInView() {
  const B = st && st.bs, ws = B && bsSays(B), m = root && $("#bs-box .bsmid"), w = root && $("#bs-say"), tb = root && $("#bs-box .bstime");
  if (!ws || !(ws.soon || ws.past) || !m || !w || !tb) return;
  if (m.scrollHeight > m.clientHeight) {
    const R = m.getBoundingClientRect(), W = w.getBoundingClientRect(), T = tb.getBoundingClientRect();
    let d = W.bottom > R.bottom ? W.bottom - R.bottom : W.top < R.top ? W.top - R.top : 0;
    /* the time box too where both fit, with room for its focus ring (the middle's 5 px) */
    const ring = W.bottom - T.top + 5 <= R.height ? 5 : 0;
    if (W.bottom - T.top <= R.height && T.top - d < R.top + ring) d = T.top - R.top - ring;
    if (d) m.scrollTop += d > 0 ? Math.ceil(d) : Math.floor(d);
  }
  clearKeyboard(w, {keep: tb, gap: 8});
}
/* the keyboard coming up (the visual viewport growing shorter) while the time box has focus: the sentence again kept
   clear of it */
const onKeyboard = () => { if (root && st && st.bsOpen && document.activeElement && document.activeElement.id === "bstin") bsSayInView(); };
let bsSayT;
function bsAnnounce(later) {
  clearTimeout(bsSayT);
  const tell = () => { const ws = root && st && st.bs && bsSays(st.bs); if (ws) say(ws.text); };
  if (later) { bsSayT = setTimeout(tell, 700); timers.push(bsSayT); } else tell();
}
/* opening the box: one box at a time in the column, so it closes NEXT STEP's, RESET's and UNLOAD's questions, LOAD's,
   the probes' panel, the pre-brew check's box and the strike water box's FORECAST and its small boxes; a timer's editor
   makes way with the timers on one screen, as for the pre-brew check's box. It starts from the step: its kind, time and
   day; a new BrewStart from Ready by with no time, its day by the noon rule. o: what a moment opens it with (rel: the
   day, 0 today or 1 tomorrow; at: a part of the box to show) */
function bsOpen(o = {}) {
  const S = M.RECIPE.steps, bi = bsIdx(), neu = !!o.neu || bi < 0, s = neu ? null : S[bi], now = dayOf(bsNow()), d = s ? bsDayOf(s) : null;
  Object.assign(st, {confirmNext: false, confirmReset: false, confirmUnload: false, confirmLoad: null, pbOpen: false, cmpOpen: false, rbOpen: false, swOpen: false, swVol: null, swGrain: null});
  const B = {neu, from: o.from || (neu ? "new" : "row"), kind: o.kind !== undefined ? o.kind : s ? bsKind(s) : "ready", day: d === now || d === now + 1 ? d : bsNoon()};
  /* the time as the step keeps it, 24-hour, or as a moment opens the box with it (txt); shown as the box shows it, its
     half pressed. An empty box starts at AM */
  B.m = hmMin(o.txt !== undefined ? o.txt : s ? bsTime(s) || "" : "");
  Object.assign(B, {txt: bsShow(B.m), ap: B.m == null ? "AM" : bsHalf(B.m), ap0: null});
  if (o.rel != null) B.day = now + o.rel;
  B.init = bsSnap(B);
  st.bs = B; st.bsOpen = true;
  if (neu && !DEMO_MODE) bsFillLoad(B);
  renderAll(); bsFocus(o.at, !!o.now);
}
/* focus goes to the time box; a moment can show the middle scrolled to a part of it (at). Opened at the time, the time in words is brought into view where it must be
   read before SET (bsSayInView). On a phone the page first brings the box itself into view (boxInView), the focus
   moving in without the browser's own scrolling, which only looks for the box focused. Once the press that opened the
   box is done; for a moment opening it as it loads (now), once the fonts are in, as the mockup's moments have it, so
   what is scrolled into view is where it ends up */
const bsFocus = (at, now = false) => {
  const go = () => {
    if (!root) return;
    const i = $("#bstin"), keep = !!at;
    if (i && document.activeElement !== i) { i.focus({preventScroll: keep || PHONE.matches}); if (i.select) i.select(); }
    boxInView($("#bs-box"));
    /* a font the box is the first to use comes in after it is drawn, and its lines wrap again, the box's height with
       them: brought into view again by its height then */
    if (document.fonts && document.fonts.status === "loading") { const g = gen; document.fonts.ready.then(() => { if (g === gen && root && st.bsOpen) boxInView($("#bs-box")); }); }
    if (keep) $(at)?.scrollIntoView({block: "nearest"});
    else bsSayInView();
  };
  if (!now) { timers.push(setTimeout(go, 0)); return; }
  const g = gen;
  /* laid out first, so the fonts it needs are asked for and fonts.ready waits for them */
  if (root) void root.offsetHeight;
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { if (g === gen) go(); });
};
/* on a phone a box opening in the page (BrewStart's, and the pH and readings box) comes into view by the least
   scrolling: all of it, from the title set into its top edge to its foot, between the window's top and the tabs, 8 px
   clear of each. A box taller than that goes to the window's top, so its title and first figure show and its main
   button is a scroll away. A box already in view doesn't move the page */
function boxInView(box) {
  if (!box || box.hidden || !PHONE.matches) return;
  const tabs = $(".tabs"), foot = (tabs ? tabs.getBoundingClientRect().top : window.innerHeight) - 8, R = box.getBoundingClientRect();
  const t = box.querySelector(":scope > .bst, :scope > .pht"), top = Math.min(R.top, t ? t.getBoundingClientRect().top : R.top);
  const d = R.bottom - top > foot - 8 ? top - 8 : R.bottom > foot ? R.bottom - foot : top < 8 ? top - 8 : 0;
  if (d) window.scrollBy(0, d > 0 ? Math.ceil(d) : Math.floor(d));
}
/* focus goes back to where the box was opened from: BrewStart's row, or + Heat strike water */
const bsBack = from => timers.push(setTimeout(() => { if (root) root.querySelector(`[data-cmd="bs:${from === "new" ? "new" : "open"}"]`)?.focus({preventScroll: true}); }, 0));
/* CANCEL and Escape close it, changing nothing; not while its command waits, which can't be called back. A failed SET's
   TRY AGAIN goes with it */
function bsClose() {
  if (st.pend.bs || !st.bsOpen) return;
  const from = st.bs && st.bs.from;
  st.bsOpen = false; st.bs = null;
  if (st.alarm && st.alarm.cmd === "bs:again") st.alarm = null;
  renderAll();
  bsBack(from);
}
/* the box's keys: −1 H −15 +15 +1 H and AM and PM (below); the day; the kind (while BrewStart runs, only where it takes
   change_settings). A change in the box takes ALL SETTINGS' question down, as it was about the box before it. again: a failed SET's TRY AGAIN, while the box is open. all: ALL SETTINGS, at once where
   the box has nothing not set yet, else its question; all-set, all-go and all-stay its three answers */
function bsCmd(x, y) {
  if (x === "open" || x === "new") {
    if (st.bsOpen) return bsFocus();
    return bsOpen({neu: x === "new"});
  }
  if (x === "again") { if (st.bsOpen && st.bs) return bsSet(); st.alarm = null; return renderAll(); }
  if (x === "watts") return bsWattsGo();
  const B = st.bs;
  if (!B) return;
  if (x === "x") return bsClose();
  if (st.pend.bs) return;
  if (x === "set") return bsSet();
  if (x === "all") {
    if (!bsUnset(B)) return bsAllGo(B);
    B.ask = true; renderAll();
    const q = $("#bs-ask-t");
    if (q) { q.focus({preventScroll: true}); bsAskInView(); say(q.textContent); }
    return;
  }
  if (x === "all-go") return bsAllGo(B);
  if (x === "all-stay") { B.ask = false; renderAll(); return $("#bs-box .bsall")?.focus({preventScroll: true}); }
  if (x === "all-set") {
    B.ask = false; B.then = "all";
    bsSet();
    /* SET refused it in the box (its note says why), or sent nothing and closed: the question's answer ends there */
    if (st.bs === B && !st.pend.bs) { B.then = null; renderAll(); }
    else if (!st.bsOpen && !st.pend.bs) bsAllGo(B);
    return;
  }
  const held = !B.neu && bsRuns() && !bsRetimes();
  B.ask = false;
  if (x === "step" || x === "ap") {
    if (held) return;
    /* the keys from the time, or from 7:00 AM while there is none, round the clock within the day, crossing noon and
       midnight with the half; AM and PM move the same time to that half (with none yet, the half the next typing is in) */
    const m = x === "ap" ? (B.m == null ? null : B.m % 720 + (y === "PM" ? 720 : 0)) : ((((B.m ?? 7 * 60) + parseInt(y, 10)) % 1440) + 1440) % 1440;
    Object.assign(B, {m, ap: m == null ? y : bsHalf(m), ap0: null}, m == null ? {} : {txt: bsShow(m)});
    if (m != null) bsUnbad();
  }
  else if (x === "day") { if (held) return; B.day = dayOf(bsNow()) + parseInt(y, 10); }
  else if (x === "kind") { if (!B.neu && bsRuns() && !bsSets()) return; B.kind = B.kind === "start" ? "ready" : "start"; }
  renderAll();
  if (["step", "ap", "day", "kind"].includes(x)) { bsAnnounce(); bsSayInView(); }
}
/* SET: what changed, its LOG line saying so; with nothing changed the box closes and nothing is sent. The day is always
   saved as a date (never Today or Tomorrow, which BrewStart counts from START), with the time and the kind; with no
   time there is no day either (Mode, StartDate and StartTime blank), and the step keeps its timing. While BrewStart
   waits it plans again at once (change_time): STARTS for the new time, and its notification in its words; HEAT NOW, a
   time too soon to wait for, one that has passed or none, has it start heating the HLT at once (bsHeat), its notice
   spoken and in LOG, and focus goes back where the box was opened from, BrewStart's row (a button while it heats,
   HEATING with "change"), as after any SET. Asked for by ALL SETTINGS' SET AND GO (B.then "all"), Brew Steps opens
   once it has gone through (bsAllGo). ADD BREWSTART puts a new BrewStart in as step 1 (bsAdd, bsAddLive) */
function bsSet() {
  const B = st.bs, r = st.recipe;
  if (!B || st.pend.bs || B.fillBusy) return;
  const m = B.m, ws = bsSays(B), blank = !!(ws && ws.blank);
  if (m == null && !blank) return note("r", bsBad());
  if (!ws) return note("r", CLOCK_WAIT);
  /* the step keeps the time 24-hour (hm); LOG says it by the clock's setting. With no time it keeps none, nor a day */
  const hm = blank ? "" : hhmm(m * 60), date = blank ? "" : dateOf(B.day), kw = B.kind === "start" ? "start at" : "ready by";
  const says = blank ? `no time, ${BS_NOW_HINT}` : `${kw} ${tod(m * 60)} ${dMid(B.day)}`;
  if (B.neu) {
    const label = `${HSW} added as step 1: ${says}`;
    return DEMO_MODE ? send("bs", "add", label, () => bsAdd(B, hm || null, date || null)) : bsAddLive(B, {hm, date, kw, label, blank});
  }
  const s = M.RECIPE.steps[bsIdx()], was = bsTime(s), wasKind = bsKind(s), wasDay = bsDayOf(s);
  if (B.kind === wasKind && (hm || null) === (was || null) && (blank || B.day === wasDay)) return bsClose();
  const wasT = was ? `, was ${B.kind === wasKind && !blank ? "" : `${wasKind === "start" ? "start at" : "ready by"} `}${todS(was)}${wasDay != null ? ` ${dShort(wasDay)}` : ""}` : blank ? "" : ", was no time";
  const label = `${s.n}: ${says}${wasT}`;
  B.soon = !!ws.soon; B.now = blank || !!ws.past;
  if (!DEMO_MODE) return bsSetLive(B, s, {hm, date, timeSays: label, label, was, wasKind, wasDay, blank});
  const wasAt = bsAt(s);
  send("bs", "set", label, () => {
    Object.assign(s, {ready: B.kind === "ready" ? hm || null : null, start: B.kind === "start" ? hm || null : null, date: date || null, kind: B.kind});
    st.bsOpen = false; st.bs = null;
    /* saved with Ready by, a time to come and no element power: CraftBeerPi's warning, in Brew Day's words
       (bsNoWattsSaved) */
    if (bsPlans(s) && !(s.watts > 0)) soon(() => bsNoWattsSaved(s));
    /* while BrewStart heats or holds the water, a new timing or time changes nothing in the heating, which carries on
       (BrewStart 1.3.0.post7's change_settings) */
    if (M.RECIPE.steps[r.cur] === s && bsWaits()) {
      const pv = st.v.hlt.pv;
      /* no time, or one that has passed (HEAT NOW, held): BrewStart heats at once, a time that has passed said in LOG */
      if (B.now) {
        soon(() => {
          if (ws.past) logEvent(`${s.n}: ${bsPassedWords(s)}`, "from CraftBeerPi", "");
          r.bsNow = true; bsHeat(s);
          if (B.then !== "all") bsBack(B.from);
        });
        if (B.then === "all") bsAllGo(B);
        return;
      }
      if (ws.soon) {
        /* HEAT NOW: BrewStart's notice, then it heats the HLT itself at once (bsHeat), the current step still */
        soon(() => {
          const due = bsDueLine(s, pv), late = BS_LATE.test(due.slice(s.n.length + 2));
          if (late) bsDueSay(s, pv); else { logEvent(due, "from CraftBeerPi", ""); say(due); }
          bsHeat(s);
          if (B.then !== "all") bsBack(B.from);
        });
        if (B.then === "all") bsAllGo(B);
        return;
      }
      r.wait = `STARTS ${tod(bsHeatAt(s, pv))}`;
      soon(() => logEvent(bsChangedLine(s, pv, wasAt), "from CraftBeerPi", ""));
    }
    if (B.then === "all") return bsAllGo(B);
    bsBack(B.from);
  });
}
/* SET, for real: a changed time or day by PUT /step2/{id}, with BrewStart's settings as read, all of them, and Timing,
   Mode Date, StartDate and StartTime as the box has them, confirmed once the steps show them, as RESET is. Once
   BrewStart has begun (running: waiting, heating or
   holding the water; or stopped) the time, the day and Ready by or Start at go by BrewStart's own change_settings
   (bsRetime), which takes them then, a stopped BrewStart's heating marks included. CraftBeerPi refuses a change to a
   step while it runs (409, its sentence), so an older BrewStart running takes only a new time, by its change_time: the
   moment it planned stands for its day. Where BrewStart can't take one, nothing goes */
function bsSetLive(B, s, o) {
  const calls = [], runs = bsRuns(), sets = (runs || bsStopped()) && bsSets();
  if (!runs || sets || bsRetimes()) calls.push(sets || runs ? bsRetime(s, o, B, sets) : bsPut(B, s, o));
  if (!calls.length) return bsClose();
  bsSendLive("set", o.label, calls, B);
}
/* what is still in force when a new time didn't go through */
const bsStill = (s, o) => `${s.n} did not change. It is still ${o.was ? `${o.wasKind === "start" ? "start at" : "ready by"} ${todS(o.was)}${o.wasDay != null ? ` ${dShort(o.wasDay)}` : ""}` : "without a time"}.`;
/* the steps showing BrewStart's new day and time, as CraftBeerPi sends them: SET's confirmation. With no time, Mode,
   StartDate and StartTime all blank */
const bsShows = (s, o, timing) => {
  const x = ((last || {}).steps || []).find(z => z && z.id === s.id), q = (x && x.props) || {}, v = k => String(q[k] ?? "").trim();
  return v("StartTime") === o.hm && v("StartDate") === o.date && v("Mode") === (o.blank ? "" : "Date") && (timing == null || q.Timing === timing);
};
const bsConfirm = async (res, ok) => {
  if (!res.ok) return res;
  for (let i = 0; i < 30 && !ok(); i++) await new Promise(r => setTimeout(r, 100));
  return ok() ? res : {ok: false, status: res.status, data: null, error: "kept"};
};
function bsPut(B, s, o) {
  const props = {};
  for (const k of Object.keys(s.props || {})) if (!String(k).startsWith("_")) props[k] = s.props[k];
  Object.assign(props, {Timing: B.kind === "start" ? "Start at" : "Ready by", Mode: o.blank ? "" : "Date", StartDate: o.date, StartTime: o.hm});
  return {
    label: o.timeSays,
    req: async () => bsConfirm(await api.stepUpdate(s.id, {name: s.n, type: s.type, props}), () => bsShows(s, o, props.Timing)),
    refused: res => res.status === 409 && res.data && typeof res.data === "object" && typeof res.data.error === "string" ? res.data.error : "",
    fail: bsStill(s, o)
  };
}
/* a new time once BrewStart has begun: its change_settings (sets: Timing, Mode Date, StartDate and StartTime, Ready by
   or Start at with them) or, an older BrewStart's, its change_time (the day as a date and the time), by POST
   /step2/action/{id}, confirmed once the steps show it; BrewStart plans again from the water as it is and says so in a
   notice of its own, or, for a ready time too soon to wait for (HEAT NOW), starts heating at once (BrewStart 1.3.0 heats
   the HLT itself; an older one, or one before a strike water step on the HLT, hands over), its notice then spoken.
   Not taken (400): BrewStart's reason, as the answer's detail where CraftBeerPi passes it on ("action refused"); else
   as BrewStart tells every screen, in a notice under the step's name, which comes on the websocket just before or after
   the answer and is waited for a second; else that the time wasn't taken. Said under the box, and logged as failed */
function bsRetime(s, o, B, sets = false) {
  const own = d => d && typeof d === "object" && d.error === "action refused" && typeof d.detail === "string" && d.detail.trim() ? d.detail.trim() : "";
  const timing = sets ? (B.kind === "start" ? "Start at" : "Ready by") : null;
  return {
    label: o.timeSays,
    logs: true,
    req: async () => {
      const at = Date.now();
      bsSpeak = B.soon || B.now ? {title: s.n, until: at + 10000} : null;
      const res = await api.stepAction(s.id, sets ? "change_settings" : "change_time", {...(sets ? {Timing: timing} : {}), Mode: o.blank ? "" : "Date", StartDate: o.date, StartTime: o.hm});
      if (!res.ok && res.status === 400 && !own(res.data)) res.reason = await bsHeard(s.n, at);
      return bsConfirm(res, () => bsShows(s, o, timing));
    },
    refused: res => res.status !== 400 ? "" : own(res.data) || res.reason || `${s.n} didn't take the new time, so nothing changed.`,
    fail: bsStill(s, o)
  };
}
/* CraftBeerPi's notices as they came, newest first, for a refusal whose reason comes in one (bsRetime): its words, under
   its title, since a moment, waiting up to ms for it. bsSpeak: BrewStart's notice to say aloud as it starts heating for
   HEAT NOW (logAlert) */
let bsHeardList = [], bsSpeak = null;
const bsHear = a => { bsHeardList.unshift({title: String(a.title ?? ""), msg: ut(a.message), at: Date.now()}); bsHeardList = bsHeardList.slice(0, 8); };
async function bsHeard(title, since, ms = 1000) {
  for (const end = Date.now() + ms; ;) {
    const h = bsHeardList.find(x => x.title === title && x.at >= since);
    if (h) return h.msg;
    if (Date.now() >= end) return "";
    await new Promise(r => setTimeout(r, 100));
  }
}
/* ADD AS STEP 1, for real: POST /step2/ with index 0 (core post58), a BrewStart named Heat strike water, as CraftBeerPi
   names the one it puts first, filled in as the recipe pages fill one (bsFillOf) with the box's time and day, confirmed
   once it is step 1. Its grain temperature is left blank, not another
   brew's: the boil kettle's probe stands for the grain, always (core post97).
   Refused while a step has begun (409 begun, its detail) */
function bsAddLive(B, o) {
  const F = B.fill || bsFillOf(null);
  const props = {...F.props, Timing: B.kind === "start" ? "Start at" : "Ready by", Mode: o.blank ? "" : "Date", StartDate: o.date, StartTime: o.hm, Grain_Temp: ""};
  let id = null;
  const first = () => { const x = ((last || {}).steps || []).filter(Boolean); return id != null && x.length > 0 && x[0].id === id; };
  const calls = [{
    label: o.label,
    req: async () => {
      const res = await api.stepAdd({name: HSW, type: "BrewStart", props, index: 0});
      if (!res.ok) return res;
      id = res.data && typeof res.data === "object" ? res.data.id : null;
      for (let i = 0; i < 30 && !first(); i++) await new Promise(r => setTimeout(r, 100));
      return first() ? res : {ok: false, status: res.status, data: null, error: "kept"};
    },
    refused: res => { const d = res.data && typeof res.data === "object" ? res.data : null; return d && (res.status === 409 || res.status === 400) && (d.detail || d.error) ? String(d.detail || d.error) : ""; },
    fail: `${HSW} was not added. The recipe's steps are as they were.`
  }];
  bsSendLive("add", o.label, calls, B);
}
/* BrewStart's SET and ADD AS STEP 1 go to CraftBeerPi as one or two calls in turn, with SETTING… or ADDING… until the last
   answers, as exec sends one command. All through: one LOG line (label), and the box closes, focus going back where it
   was opened from, HEAT NOW too (BrewStart's notice is spoken and in LOG); for SET AND GO, on to Brew Steps
   (bsAllGo). A call CraftBeerPi refuses
   (c.refused gives its words) is said under the box for 6 s, and the box stays open; BrewStart's change_time logs it as
   failed too (c.logs). One with no answer, or another error, is a failed command: LOG says so in light red, and the
   title bar's alarm says what is still in force (c.fail), with TRY AGAIN, which sends the box's SET again. A call before
   it that went through stands, with its own LOG line */
async function bsSendLive(dir, label, calls, B) {
  if (st.pend.bs) return;
  const g = gen;
  st.pend.bs = dir; renderAll();
  let i = 0, res = null;
  for (; i < calls.length; i++) {
    try { res = await calls[i].req(); } catch (e) { res = {ok: false, status: 0, error: "network"}; }
    if (g !== gen) return;
    if (!res.ok) break;
    if (calls[i].done) calls[i].done(res);
  }
  delete st.pend.bs;
  const onward = i === calls.length && B.then === "all";
  if (i === calls.length) {
    if (st.bs === B) {
      st.bsOpen = false; st.bs = null;
      if (!onward) bsBack(B.from === "new" ? "row" : B.from);
    }
    if (st.alarm && st.alarm.cmd === "bs:again") st.alarm = null;
    logEvent(label, "confirmed", "ok"); say(`${label}: confirmed`);
  } else {
    B.then = null;
    bsSpeak = null;
    calls.slice(0, i).forEach(c => { if (c.label) logEvent(c.label, "confirmed", "ok"); });
    const c = calls[i], words = c.refused ? c.refused(res) : "";
    if (words) { if (c.logs) logEvent(c.label || label, "failed", "bad"); note("r", words); say(words); }
    else {
      const w = failWhy(res), line = c.label || label;
      logEvent(line, "failed: " + w, "bad"); say(`${line}: failed, ${w}.`, true);
      alarm(c.fail, "TRY AGAIN", "bs:again");
    }
  }
  if (last) applyLive(last);
  renderAll();
  if (onward) bsAllGo(B);
}
/* the recipe on Brew Day's own water, worked out from its mash numbers (recipeWater: GRAIN_ABSORPTION), or null; and
   why not (waterLacks) */
function bsOwnWater() {
  const mn = ((last && last.basic) || {}).mash_numbers, a = cfg(last && last.config, "GRAIN_ABSORPTION");
  const w = recipeWater(mn, a, M.C === "F" ? "F" : "C");
  return {w, lacks: w ? "" : waterLacks(mn, a)};
}
/* a new BrewStart's settings, as the recipe pages fill one (RECIPES.md, decision 13): Ready by, with the HLT, its
   element and the Campden choice of the newest BrewStart in the Recipe Book (src), which belong to the rig; the water
   this recipe needs and the least the HLT keeps over its element and coil (hltFill), else the water of the newest brew
   that was brewed and recorded it (past, pastWater), else none: never the water of a recipe that was only loaded or
   kept in the book. BeerSmith's strike where the recipe has one, else the temperature of its first MashInStep
   (bsNewTemp). The time and the day are the box's; NotifyBefore blank. No AutoNext: nothing but NEXT moves BrewStart
   on (1.3.0.post7) */
function bsFillOf(src, past = null) {
  const q = (src && src.props) || {}, C = M.C === "F" ? "F" : "C", {w, lacks} = bsOwnWater(), T = bsNewTemp();
  const kettle = q.Heat_Kettle || (M.K && M.K.hlt ? M.K.hlt.id : "");
  const k = ((last && last.kettles) || []).find(x => x && x.id === kettle), watts = num(q.Heater_Watts);
  const p = w ? null : past, vol = w ? hltFill(w, leastWater(k || (M.K && M.K.hlt), C, w.unit)) : p ? Math.round(p.vol * 10) / 10 : null, volU = w ? w.unit : p ? p.unit : C === "F" ? "gal" : "L";
  const props = {Timing: "Ready by", Mode: "Date", StartDate: "", StartTime: "", Heat_Kettle: kettle, Ready_Temp: T != null ? T : q.Ready_Temp ?? "",
    Volume: vol ?? "", Volume_Unit: volU, Grain_Temp: "", Heater_Watts: q.Heater_Watts ?? "", Campden_Reminder: q.Campden_Reminder || "No", NotifyBefore: ""};
  return {props, kn: k && k.name ? String(k.name) : bsHltName(), watts: watts > 0 ? watts : null, vol, volU, from: w ? "recipe" : p ? "past" : null, past: p, lacks};
}
/* the newest BrewStart in the Recipe Book, for a new one's settings: every recipe read, newest first; and where the
   recipe on Brew Day can't give its water, CraftBeerPi's past brews (GET /figures/), read alongside. Until they are in,
   ADD AS STEP 1 waits; a read that fails leaves the settings blank where they would come from it */
async function bsFillLoad(B) {
  const g = gen;
  B.fillBusy = true;
  let src = null, past = null;
  const pastRead = bsOwnWater().w ? null : api.figures().then(r => pastWater(r.ok ? r.data : null, M.C === "F" ? "gal" : "L"), () => null);
  try {
    const res = await api.recipes();
    if (g !== gen) return;
    if (res.ok && Array.isArray(res.data)) {
      const list = res.data.filter(x => x && x.file).sort((p, q) => (num(q.modified) ?? 0) - (num(p.modified) ?? 0));
      const found = await Promise.all(list.map(x => api.recipe(x.file)));
      if (g !== gen) return;
      for (const r of found) {
        const s = r.ok && r.data && Array.isArray(r.data.steps) ? r.data.steps.find(z => z && z.type === "BrewStart") : null;
        if (s) { src = {props: s.props || {}}; break; }
      }
    }
  } catch (e) { src = null; }
  if (pastRead) past = await pastRead;
  if (g !== gen || st.bs !== B) return;
  B.fill = bsFillOf(src, past); B.fillBusy = false;
  renderAll();
}
/* ---------- the mash water on the MashIn row ----------
   The recipe's mash water, the strike water that goes to the mash tun, is on Brew Day whenever a recipe is loaded: in
   the line of MashIn on the mash tun, the figure alone, "132.5 °F, then malt · 8.26 gal", and nothing where there is
   none (the grain line says it is needed). The row is a plain row, not a button: the mash water is changed on Brew
   Steps. From CraftBeerPi's strike water state for this recipe (recipe.strike_vol). MashIn is the step the strike water
   helper takes the rest from (step_ids.mash_in), else the first MashIn on the mash tun; never another kind of step,
   though one with no kettle is drawn as the mash tun's: a recipe with no MashIn has no such row */
function mwIdx() {
  const S = M.RECIPE.steps, id = st.sw && st.sw.step_ids && st.sw.step_ids.mash_in;
  const i = id != null ? S.findIndex(x => String(x.id ?? x.n) === String(id)) : -1;
  return i >= 0 ? i : S.findIndex(x => x.k === "mt" && (x.type == null || x.type === "MashInStep"));
}
function mwShows(i) {
  const S = st.sw, R = S && S.recipe;
  return !!(st.recipe && R && Array.isArray(R.typed) && swSameRecipe(S) && i === mwIdx());
}
/* the row's words for it: the figure alone, never split from its unit; nothing where there is none */
function mwSays() {
  const w = num(st.sw.recipe.strike_vol);
  return w == null ? "" : volText(w, swVU());
}
/* BrewStart's row says when it's ready by and its water, all the HLT holds: "126 °F · ready by 7:00 AM Sat · HLT 15 gal"
   (live.js hltWater, as the recipe pages' rows say it). It is the way to its
   box until BrewStart has finished (bsOpens); before its heating it says its day too, or that no time is set; heating or
   finished, it stays as it was, and holding the water for
   the move it drops the ready time, which has come. The details line never splits a figure from its unit, nor "ready
   by" from its time, its AM or PM and its day: each part is whole, so a line ends only between parts (from 1280 to 1440
   px wide in 12-hour time, "HLT 15 gal" goes whole to a second line), and
   each "·" stays with what comes before it, so a line can end with one but never start with one. BrewStart holding
   the strike water has its question as its note line, as the strike water step's note shows it. On one screen the
   title bar is always in view, so a step's note steps aside while the title bar shows that step's own question
   (brewday.css) */
function stepHTML(s, i) {
  const r = st.recipe, state = i < r.cur ? "done" : i === r.cur ? "cur" : "", live = bsLive(i), tm = s.type === "BrewStart" ? bsTime(s) : null;
  const held = state === "cur" && s.type === "BrewStart" && r.bsHeat === "holding";
  /* BrewStart's row as the way to its box says its day too, or, with no time to come, that it heats when the step
     starts; heating with no time it waited for (bsNoTime) it gives none */
  const when = live ? (bsAhead(s) ? `${bsKind(s) === "start" ? "start&nbsp;at" : "ready&nbsp;by"}&nbsp;${esc(todS(tm))}${(d => d != null ? `&nbsp;${dShort(d)}` : "")(bsDayOf(s))}` : BS_NOW_HINT.replace(/ /g, "&nbsp;"))
    : held || bsNoTime(s) ? "" : s.ready ? `ready&nbsp;by&nbsp;${esc(todS(s.ready))}` : s.start ? `start&nbsp;at&nbsp;${esc(todS(s.start))}` : "";
  const pre = bssPreheat(i), under = i === grainLineAt() ? grainLineHTML() : stallLineHTML(i);
  const p = [s.temp != null ? (pre != null ? `${pre.toFixed(1)}&nbsp;${M.U}, then&nbsp;malt` : `${stepTemp(s)}&nbsp;${M.U}${strikeAdjusted(i) ? " adjusted" : ""}`) : "", s.min ? `${s.min}&nbsp;min` : "", when, s.vol != null ? hltWater(+s.vol.toFixed(2), s.volU || "gal") : "", mwShows(i) ? mwSays() : ""].filter(Boolean).join("&nbsp;· ");
  const right = state === "done" ? "✓ DONE" : state === "cur" ? (r.state === "running" ? (r.wait ? waitHTML(r.wait) : (s.min ? `<span id="r-left">${mmss(r.left)}</span> LEFT` : runWord(s))) : r.state === "ready" ? (r.wait ? waitHTML(r.wait) : "READY") : "STOPPED") : '<i class="todo" aria-hidden="true"></i><span class="sr">to come</span>';
  if (bsOpens(i)) return bsRowHTML(s, i, state, p, right, state === "cur" && held ? bsAsk(s) : "", under);
  const pct = s.min ? pctOf(r.left, s.min) : 0;
  const bar = state === "cur" && s.min ? `<span class="bar"><i id="r-bar" style="width:${pct}%"></i></span>` : "";
  const adds = s.adds ? `<span class="adds">${s.adds.map((a, j) => addHTML(a, j, state, s)).join("")}</span>` : "";
  /* BrewStart holding the strike water has its question as its note line. A MashIn with a pre-heat says "then malt" in
     its figure, so its "Add the malt when…" line goes; while the malt is asked for, its own line says where the mash
     lands after it and when it comes up (doughNote), which the title bar's question doesn't, so it stays beside it */
  const dough = doughNote(i);
  const nt = pre != null ? "" : s.note || hltLine(s) || (state === "cur" && s.type === "BrewStart" && r.bsHeat === "holding" ? bsAsk(s) : "");
  const own = [dough].filter(Boolean).map(x => `<span class="p pn">${x}</span>`).join("");
  const note = (nt ? `<span class="p pn${state === "cur" && st.banner && st.banner.title === s.n ? " asked" : ""}">${esc(nt)}</span>` : "") + own;
  /* a row with a line under it (the grain line, the stall line) is the row and the line in one list item */
  const cur = state === "cur" ? ' aria-current="step"' : "", cls = `step${state === "done" ? " done" : ""}`;
  const inner = `<span class="n">${i + 1}</span><span class="t">${esc(s.n)}</span>${p ? `<span class="p">${p}</span>` : ""}${note}<span class="s">${right}</span>${bar}${adds}`;
  return under ? `<li class="stepb"><div class="${cls}"${cur}>${inner}</div>${under}</li>` : `<li class="${cls}"${cur}>${inner}</li>`;
}
/* a finished boil ticks the additions it asked for; one it never asked for (skipped, or ended early) is dimmed,
   without a tick. The demo's steps don't say, so all of a finished step's are ticked, as in the mockup. */
function addHTML(a, j, state, step) {
  const missed = state === "done" && step && step.addsDone && !step.addsDone[j];
  const s = state === "done" ? (missed ? "missed" : "done") : state === "cur" ? (st.recipe.adds[j] || "") : "";
  const c = s === "due" ? "due" : s === "done" ? "gone" : s === "missed" ? "gone missed" : "";
  return `<span class="${c}">${s === "done" ? "✓ " : ""}${typeof a[0] === "number" ? `${a[0]} min` : esc(a[0])}${s === "missed" ? '<span class="sr"> not added</span>' : ""}</span><span class="${c}">${esc(a[1])}${s === "due" ? " · add now" : ""}</span><span class="${c}">${esc(a[2])}</span>`;
}
function handHTML() {
  const t = st.timer, pt = st.pend.tm, off = st.link === "lost" ? PAUSED : "", ld = st.pend["r:load"] ? WAIT : "";
  /* the recipe book's list, or LOAD's question in its place (loadAskHTML) */
  const list = st.confirmLoad != null ? loadAskHTML()
    : `<section class="book" aria-labelledby="bk-h"><h3 id="bk-h">Recipe book</h3><ul>${M.BOOK.map((x, i) => `<li><span class="bn">${esc(x.n)}</span><span class="bd">${esc(x.d)}</span>${b("cmdbtn", "LOAD", "", {cmd: "load:" + i, why: off || ld})}</li>`).join("")}</ul></section>`;
  return `<h2>No recipe running</h2>
    <p class="rmeta">Brewing by hand. Kettles and pumps work as usual.</p>
    ${M.TIMERS ? timersHTML() : `<section class="timer" aria-labelledby="tm-h"><h3 id="tm-h">Rest timer</h3>
      <output id="tm-out">${mmss(t.left)}</output>
      <div>${b("cmdbtn", "−5 MIN", "", {cmd: "tm:-300", why: off})}${b("cmdbtn", "+5 MIN", "", {cmd: "tm:300", why: off})}${b("cmdbtn go", pt ? (pt === "start" ? "STARTING…" : "PAUSING…") : t.running ? "PAUSE TIMER" : "START TIMER", t.running ? "counting down on every screen" : "alarm at zero, on every screen", {cmd: "tm:go", why: off || (pt ? WAIT : "")})}</div>
    </section>`}
    ${list}
    ${st.cmpOpen ? cmpHTML(true) : `<div class="handlinks">${b("cmdbtn", "RECIPE BOOK", "all recipes", {cmd: "tab:Recipe Book"})}${b("cmdbtn", "BREW STEPS", "build or edit steps", {cmd: "tab:Brew Steps"})}${cmpHTML(true)}</div>`}
    <p class="note">${esc(st.notes.r || "")}</p>`;
}
/* the versions, the recipe column's last line: the quietest words on the screen, in the bottom left corner on a monitor
   and at the end of the page on a phone. The web UI's, with when it was built, then CraftBeerPi's. Each keeps whole;
   where the column is narrow the two go on two lines. Before CraftBeerPi has answered, the web UI's alone */
function verHTML() {
  const v = versions();
  if (!v) return "";
  return `<p class="ver"><span>Web UI ${esc(v.ui)}${v.built ? `, built ${esc(v.built)}` : ""}</span>${v.cbpi ? `<span>CraftBeerPi ${esc(v.cbpi)}</span>` : ""}</p>`;
}
/* this bundle's own: its release number (cbpi4gui/version.py), the commit it was built from, and when, on the building
   machine's clock, stamped in as it is built (config-overrides.js). A build made without git has the number alone */
/* global __CBPI_UI__ */
const UI_BUILD = typeof __CBPI_UI__ !== "undefined" ? __CBPI_UI__ : {version: "", commit: null, built: null};
/* -> {ui, built, cbpi}, or null for no line. Live: CraftBeerPi's as GET /system/ gives it, with the commit of the checkout
   it runs from, which one installed by pip doesn't have. A part without its commit is the release number alone, as an
   installed release has it, and says nothing of when it was built. The demo's are the mockup's, made up and fixed */
function versions() {
  if (DEMO_MODE) return DEMO.versions(opts.ver);
  if (!UI_BUILD.version) return null;
  const s = last || {}, cb = s.version && s.version !== "---" ? `${s.version}${s.commit ? `+${s.commit}` : ""}` : "";
  return {ui: `${UI_BUILD.version}${UI_BUILD.commit ? `+${UI_BUILD.commit}` : ""}`, built: UI_BUILD.commit ? builtSays(UI_BUILD.built) : "", cbpi: cb};
}
/* when the bundle was built, stamped 24-hour ("12 Nov 21:47"), its time shown by the clock's setting ("12 Nov 9:47 PM") */
const builtSays = x => String(x || "").replace(/\b\d{1,2}:\d{2}$/, todS);
function nowHTML() {
  const r = st.recipe;
  if (!r) return `<span class="n">–</span><b>No recipe running</b><span class="p">Brewing by hand · ${M.TIMERS ? "timers" : "rest timer"} below</span>${tmlHTML()}`;
  const S = M.RECIPE.steps, s = S[r.cur], pct = s.min ? pctOf(r.left, s.min) : 0;
  const p = [s.temp != null ? `${stepTemp(s)} ${M.U}` : "", s.min ? `${s.min} min` : "", `step ${r.cur + 1} of ${S.length}`].filter(Boolean).join(" · ");
  const nx = S[r.cur + 1];
  const nxt = nx ? `<span class="nx">Next: ${esc(nx.n)}${nx.temp != null ? ` · ${stepTemp(nx)} ${M.U}` : ""}${nx.min ? ` · ${nx.min} min` : ""}</span>` : `<span class="nx">Last step</span>`;
  return `<span class="n">${r.cur + 1}</span><b>${esc(s.n)}</b><span class="p">${p}</span><span class="left">${r.state === "running" ? (r.wait ? waitLow(r.wait) : s.min ? `<span id="now-left">${mmss(r.left)}</span> left` : runWord(s).toLowerCase()) : r.state === "ready" ? (r.wait ? waitLow(r.wait) : "ready") : "stopped"}</span>${s.min ? `<span class="bar"><i id="now-bar" style="width:${pct}%"></i></span>` : ""}${nxt}${tmlHTML()}`;
}

/* ---------- alarms, last event, rig ---------- */
/* a prompt from CraftBeerPi can have several buttons (x.acts); x.more counts what waits behind it. A timer's alarm has one,
   OK. What it waits for is its timer's command, not the title bar's */
function bannerHTML() {
  const x = st.banner;
  if (!x) return `${ICON.ok}<span class="msg">No alarms</span>`;
  const acts = x.acts || (x.act ? [{label: x.act, cmd: x.cmd, hold: x.hold}] : []), busy = x.timer != null ? st.pend["t:" + x.timer] : st.pend.b;
  /* an answer that switches heat on (START THE BOIL) takes a held press, as START does, and says so under it. A reminder
     BrewScribe takes a pH for has OK and RECORD pH (phActsHTML) */
  const ph = phOffer(x), act = ph ? phActsHTML(x, ph) : acts.map(y => b(y.sec ? "act sec" : "act", busy && (acts.length === 1 || busy === y.dir || busy === y.cmd) ? "SENDING…" : esc(y.label), y.hold && !busy ? "hold to start" : "", {cmd: y.cmd, why: busy ? WAIT : "", hold: y.hold})).join("");
  /* the title in capitals, but a unit's own spelling kept: "CHECK MASH pH". A message of several lines has its title
     and its lead on one line (.mh), the lead wrapping under itself, then its items as a bulleted list */
  const title = `<b>${esc(x.title).replace(/\bpH\b/g, '<span class="nc">pH</span>')}${x.more ? ` · ${x.more} more waiting` : ""}</b>`;
  const [lead, ...items] = msgLines(keepUnits(esc(x.text)).replace("{age}", `<span id="ban-age">${st.age}</span>`));
  const words = items.length ? `<span class="mh">${title}<span class="ld">${lead}</span></span><ul class="bl">${items.map(i => `<li>${i}</li>`).join("")}</ul>` : title + lead;
  return `${x.tone === "prompt" ? ICON.bell : x.tone === "connecting" ? ICON.wait : ICON.warn}<span class="msg">${words}</span>${act}`;
}
/* an event with no result word (the connection coming and going) has no " · " after it; one with no time yet
   ("Connecting to CraftBeerPi", or a line before CraftBeerPi has said where its clock is) has no time. Each line keeps
   its time as CraftBeerPi does, 24-hour, and shows it by the clock's setting. A message of several lines runs on in the
   event line; in LOG's list (list) it is its lead, what became of it, then its items as an indented bulleted list */
/* LOG puts a message's title in front of its text ("Boil: Ready to boil?"). Where the text already begins with the
   title and a space, as a kettle's message that names the kettle does ("Boil Kettle holds its 170.0 °F target…"), the
   event line and LOG show the text alone. The title bar is unchanged */
const logOwn = t => { if (typeof t !== "string") return t; const i = t.indexOf(": "); return i > 0 && t.startsWith(t.slice(0, i) + " ", i + 2) ? t.slice(i + 2) : t; };
function eventHTML() {
  const e = st.events[0], row = (e, list) => {
    const own = logOwn(e[1]), [lead, ...items] = msgLines(own);
    return `${e[0] ? `<time>${logDate(e)}${todS(e[0])}</time>` : ""}${esc(list ? lead : msgFlat(own))}${e[2] ? ` · <span class="res ${e[3]}">${esc(e[2])}</span>` : ""}${e[4] ? ` · <span class="res">${esc(e[4])}</span>` : ""}`
      + `${list && items.length ? `<ul class="ll">${items.map(i => `<li>${esc(i)}</li>`).join("")}</ul>` : ""}`;
  };
  return `<span class="line">${row(e)}</span><button type="button" class="logbtn" data-cmd="log" aria-expanded="${!!st.logOpen}" aria-controls="log">LOG</button>${st.logOpen ? `<ol class="log" id="log" aria-label="Recent events">${st.events.slice(0, 8).map(e => `<li>${row(e, true)}</li>`).join("")}</ol>` : ""}`;
}
const needleAngle = pv => -120 + 240 * (Math.min(220, Math.max(50, pv)) - 50) / 170;
/* ---------- which way the hand valves are drawn ----------
   CraftBeerPi can't see the valves, so the drawing goes by the recipe. It finds the runoff the way the core finds
   it for the first-wort reminder (StepController._collects_wort): from the start of the step named for the runoff
   until the boil starts, the wort pump sends wort to the boil kettle and the HLT pump sends sparge water through the
   HERMS coil, which flushes the wort out of it, and on into the top of the mash tun along the coil's own line, as in a
   fly sparge. At any other time, and with no recipe, it shows recirculating. */
const RUNOFF_NAME = /^(?:step \d+ )?(?:(?:start|begin) )?(?:(?:fly|batch|continuous) )?(?:sparge|sparging|lauter|lautering|run ?off)(?: |$)/;
const NOT_RUNOFF = /\b(?:water|heat|heating|prepare|preparation|salts|treatment)\b/;
function collectsWort(s) {
  if (s.type === "HeatStep") return false;
  /* a SpargeStep is the runoff whatever it is called, as in the core (StepController._collects_wort) */
  if (s.type === "SpargeStep") return true;
  const name = s.n.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  return RUNOFF_NAME.test(name) && !NOT_RUNOFF.test(name);
}
/* a step's status as CraftBeerPi reports it: D done, A active, S stopped, E failed, I waiting (a boil held for
   "Ready to boil?" is I). Live, CraftBeerPi's own: it keeps a finished recipe's steps, all D, until a recipe is loaded or
   reset. In the demo, worked out from the scene, as in the mockup; with no recipe running, a moment's finished flag
   says the last one's steps are all done (#finished, #notarget), else there are none */
function stepStatus(i) {
  const r = st.recipe, s = M.RECIPE.steps[i];
  if (s && s.status) return s.status;
  if (!r) return st.finished ? "D" : "I";
  return i < r.cur ? "D" : i > r.cur ? "I" : r.state === "running" ? "A" : r.state === "stopped" ? "S" : "I";
}
/* the runoff step's index while the wort should be on its way to the boil kettle, else -1 */
function runoffStep() {
  const S = M.RECIPE.steps;
  if (!st.recipe) return -1;
  const ro = S.findIndex(s => collectsWort(s)), bo = S.findIndex((s, i) => i > ro && s.boil);
  return ro >= 0 && stepStatus(ro) !== "I" && (bo < 0 || stepStatus(bo) === "I") ? ro : -1;
}
/* the boil has started (its step running, stopped, failed or done; held for "Ready to boil?" it is still I). From then
   on the wort pump's hoses are on the boil kettle: the brewer moves them in that hold, as CraftBeerPi's notification says
   ("The wort pump is off, so you can move its hoses"). After the recipe finishes its steps are all D, so the hoses stay
   there for the chill and the transfer, until a recipe is loaded or reset and its boil is I again */
function boilStarted() {
  const bo = M.RECIPE.steps.findIndex(s => s.boil);
  return bo >= 0 && stepStatus(bo) !== "I";
}
function rigDesc(ro, held, setNow, post) {
  const spLine = !!$("#ln-sparge"), head = "Hot liquor tank, mash tun and boil kettle. ";
  // with no recipe running, the boil can only have started if the recipe has finished (boilStarted)
  if (post) return head + (st.recipe ? "The boil has started, so the wort pump's hoses are on the boil kettle. " : "The recipe has finished, and the wort pump's hoses are still on the boil kettle, where they went for the boil. ")
    + "The wort pump is drawn under the boil kettle: it takes wort from the bottom of the kettle and sends it through the chiller and back in at the top. The mash tun and the HERMS coil are out of use. The HLT pump circulates hot water around the hot liquor tank. The valves are set by hand and CraftBeerPi can't see them: they are shown for recirculating.";
  if (ro < 0 || held) return head + "The HLT pump circulates hot water around the hot liquor tank. The wort pump moves wort from the mash tun, through the coil inside the hot liquor tank, and back into the mash tun. The valves are set by hand and CraftBeerPi can't see them: they are shown for recirculating, with the line to the boil kettle"
    + (spLine ? " and the sparge line into the coil" : "") + " closed."
    + (setNow ? ` Step ${ro + 1}, ${M.RECIPE.steps[ro].n}, is waiting for you to set them for the sparge: close the wort pump's line to the coil${spLine ? " and the HLT return" : ""}, and open the line to the boil kettle${spLine ? " and the sparge line into the coil" : ""}.` : "");
  return head + (spLine ? "The HLT pump sends hot water through the coil inside the hot liquor tank, flushing the wort out of it, and on into the top of the mash tun for the sparge. " : "The HLT pump circulates hot water around the hot liquor tank. ")
    + `The wort pump moves wort from the mash tun down and across to the boil kettle. The valves are set by hand and CraftBeerPi can't see them: they are shown as step ${ro + 1}, ${M.RECIPE.steps[ro].n}, needs them.`;
}
/* ---------- the mash tun's info-only probe (design/brewday BUILD-NOTES, "The mash tun's probes") ----------
   CraftBeerPi reads nothing from it: AUTO, the rest timers and the safety stops keep the control probe, PV, the kettle's
   own. Its reading is on the drawing where it sits (rig.js infoProbeSVG), and on a phone, which has no drawing, one quiet
   line under the Mash Tun's window. The faceplate and its graph keep the control probe alone. While nothing flows past
   it the probe reads liquid standing in the pipe, so the reading turns grey and says NO FLOW. With no reading it shows
   "– –" and nothing else changes. Live, where it sits and which probe it is are the mash tun's kettle fields probe_at
   and info_sensor (live.js model: M.MT_AT, M.INFO_AT, M.INFO_ID); in the demo, ?probes=, as the mockup's flag */
const mtAt = () => (M && M.MT_AT) || "coil";
const infoAt = () => (M && M.INFO_AT) || "";
/* what flows through the coil, as the drawing lights its line: the wort ("wrt") while the wort pump recirculates
   through it, the HLT's water ("liq") while the HLT pump sparges through it, or nothing. After the boil starts the wort
   pump's hoses are on the boil kettle (renderRig's post) */
function coilFlow() {
  const ro = runoffStep(), r = st.recipe, held = ro >= 0 && M.RECIPE.steps[ro].type === "SpargeStep" && r.cur === ro && !r.started;
  const out = ro >= 0 && !held, post = LAYOUT === "b" && boilStarted() && st.v.mt.mode !== "auto";
  if (st.a.wortPump.on && !post && !out) return "wrt";
  if (st.a.hltPump.on && out && LAYOUT === "b") return "liq";
  return "";
}
/* whether anything flows past the info-only probe: at the HERMS outlet, whatever runs through the coil; at the tun's
   outlet, the wort while the wort pump draws from the mash tun, recirculating or running off to the boil kettle */
function infoFlow() {
  if (infoAt() === "coil") return !!coilFlow();
  return st.a.wortPump.on && !(LAYOUT === "b" && boilStarted() && st.v.mt.mode !== "auto");
}
/* its reading: live, its probe's (v.mt.info, null for none); a moment's own (v.mt.info); else, for the demo, at the
   HERMS outlet the wort 0.55 of the way from the mash (PV) to the HLT (the rig's readings: mash 150.0, coil's outlet
   152.0, HLT 153.7 °F), the sparge water a little under the HLT, or still wort a third of the way; at the tun's outlet the
   mash, 2 °F under the coil's outlet (PV) while the HLT is hotter, else 0.3 °F under (COMPARE PROBES' room) */
function infoRead() {
  const mt = st.v.mt, h = st.v.hlt.pv;
  if (mt.info !== undefined) return mt.info;
  if (mt.pv == null) return null;
  if (infoAt() === "tun") return +(mt.pv - (h != null && h - mt.pv > 1 ? 2 : 0.3)).toFixed(1);
  const f = coilFlow();
  if (h == null) return mt.pv;
  return +(f === "liq" ? h - 0.6 : mt.pv + (f ? 0.55 : 0.3) * (h - mt.pv)).toFixed(1);
}
/* "lost": no connection; "none": no reading; "still": nothing flowing past it; "live" */
function infoState() {
  if (st.link === "lost") return "lost";
  if (infoRead() == null) return "none";
  return infoFlow() ? "live" : "still";
}
const INFO_WORD = () => (infoAt() === "coil" ? "HERMS out" : "Tun out");
const infoLine = () => { const s = infoState(); return `${INFO_WORD()} ${s === "none" ? "– –" : `${f1(infoRead())}&nbsp;${M.U}`}${s === "still" ? " · no flow" : ""}`; };
function infoDesc() {
  if (!infoAt()) return "";
  const s = infoState(), at = infoAt() === "coil" ? "the HERMS outlet" : "the mash tun's outlet";
  return s === "none" ? ` The info-only probe at ${at} gives no reading.`
    : ` The info-only probe at ${at} reads ${f1(infoRead())} ${M.U}${s === "still" ? ", but nothing is flowing past it, so that's the liquid standing in the pipe" : s === "lost" ? ", its last reading" : ""}.`;
}
/* the tag on the drawing, in screen pixels, as the drawing's own words shrink with it: a box of the PID window's black
   with a thin edge, the name in Dim Steel capitals (12 or 13 px) over the reading in the drawing's white, 15 to 22 px by
   the drawing's height, with the unit beside it at 0.42 of that (never under 10 px), raised as on the faceplate; the box
   is as wide as "000.0 °F" needs, so it keeps its width as the reading changes. White, not Process Red: red is the
   control probe's, on the faceplate. While nothing flows past the probe, with no connection or with no reading, the
   reading turns Dim Steel (brewday.css), and while nothing flows NO FLOW goes under it. A thin Dim Steel line joins the
   box to the probe's dot. At the HERMS outlet the dot sits on the coil's line 5 px short of the mash tun's wall and the
   tag hangs 10 px under it, its right edge where the dot's is, between the coil's riser and the wall; where that's too
   narrow for the name, the name splits over two lines (HERMS, OUT). At the tun's outlet the dot sits halfway down the
   outlet's pipe, clear of the line to the pump, so the line to the tag can't pass for a pipe (the dot smaller where
   that pipe is short); the tag sits 12 px right of it, its top 5 px under the tun's feet (2 px for the one-line tag of a
   short drawing), above the line to the boil kettle, and where it reaches down beside the wort pump's name, 8 px right
   of that; where that's too short for the name over the reading, the name, the reading and NO FLOW go in one line. On
   the smallest drawings the reading shrinks first, to 15 px */
function renderInfo() {
  const gp = $("#infop"), svg = $("#rigsvg");
  if (!gp || !svg) return;
  const vb = svg.viewBox.baseVal, R = svg.getBoundingClientRect(), k = Math.min(R.width / vb.width, R.height / vb.height);
  if (!(k > 0)) return;
  const G = rigGeom(vb.width), u = 1 / k, s = infoState(), coil = infoAt() === "coil", num1 = s === "none" ? "– –" : f1(infoRead());
  const tT = $("#ip-t"), t2 = $("#ip-t2"), tV = $("#ip-v"), tS = $("#ip-s"), box = $("#ip-box"), lead = $("#ip-lead"), dot = gp.querySelector(".ip-dot");
  const PX = 5, PY = 5, GAP = 4, C = 0.7;
  let V = Math.max(16, Math.min(22, 0.08 * RIG_H * k)), T = V >= 20 ? 13 : 12;
  tS.textContent = s === "still" ? "NO FLOW" : "";
  const lay = how => {
    tT.textContent = how === "split" ? "HERMS" : coil ? "HERMS OUT" : "TUN OUT"; t2.textContent = how === "split" ? "OUT" : "";
    [tT, t2, tS].forEach(t => { t.style.fontSize = r1(T * u) + "px"; });
    const U = Math.max(10, 0.42 * V);
    tV.style.fontSize = r1(V * u) + "px";
    const val = x => `${x}<tspan class="ip-u" dx="${r1(0.06 * V * u)}" dy="${r1(-(C * V - C * U) * u)}" style="font-size:${r1(U * u)}px">${M.U}</tspan>`;
    const w = t => (t.textContent ? t.getComputedTextLength() * k : 0);
    tV.innerHTML = val("000.0"); const wMost = w(tV);
    tV.innerHTML = s === "none" ? num1 : val(num1);
    const wT = w(tT), wV = Math.max(w(tV), wMost) + 0.06 * V, wS = w(tS), g = 0.5 * T;
    if (how === "line") return {how, wT, wV, g, w: wT + g + wV + (wS ? g + wS : 0) + 2 * PX, h: 2 * PY + C * V};
    const rows = [[tT, T]].concat(how === "split" ? [[t2, T]] : [], [[tV, V]], wS ? [[tS, T]] : []);
    return {how, rows, w: Math.max(wT, w(t2), wV, wS) + 2 * PX, h: 2 * PY + rows.reduce((a, r) => a + C * r[1], 0) + GAP * (rows.length - 1)};
  };
  const room = coil ? [(G.m - 112 - G.coilTopRiser) * k - 9, (G.yPump - 12 - G.yTop) * k - 14.5] : [(G.xferRiser - G.mtValve) * k - 20.5, (G.yLow - 316) * k - 5];
  const order = coil ? ["rows", "split"] : ["rows", "line"];
  let m = null;
  for (;;) {
    for (const how of order) { const x = lay(how); if (x.w <= room[0] && x.h <= room[1]) { m = x; break; } }
    if (m || V <= 15) break;
    V -= 1; T = V >= 20 ? 13 : 12;
  }
  if (!m) m = lay(order[1]);
  const bw = m.w * u, bh = m.h * u;
  let bx, by, cx, cy, rd = 4.5;
  if (coil) {
    const xr = G.m - 112 - 5 * u;
    cx = xr - 4.5 * u; cy = G.yTop; bx = xr - bw; by = G.yTop + 14.5 * u;
    lead.setAttribute("d", `M${r1(cx)} ${r1(cy + 4.5 * u)} V${r1(by)}`);
  } else {
    bx = G.mtValve + 16.5 * u; by = 316 + (m.how === "line" ? 2 : 5) * u;
    const pw = [...svg.querySelectorAll("#pump-wort:not(.gone) text")].filter(t => t.textContent.trim()).map(t => t.getBoundingClientRect());
    if (pw.length) {
      const ox = R.left + (R.width - vb.width * k) / 2, oy = R.top + (R.height - RIG_H * k) / 2;
      if (oy + (by + bh) * k > Math.min(...pw.map(r => r.top)) - 3) bx = Math.max(bx, (Math.max(...pw.map(r => r.right)) - ox) / k + 8 * u);
    }
    const top = RIG_ST.line.outY(G.mtValve - G.m);
    cx = G.mtValve; cy = (top + G.yPump) / 2; rd = Math.max(3, Math.min(4.5, (G.yPump - top) * k / 2 - 3));
    lead.setAttribute("d", `M${r1(cx + rd * u)} ${r1(cy)} L${r1(bx)} ${r1(Math.min(by + bh - 5 * u, Math.max(by + 5 * u, cy)))}`);
  }
  [["x", bx], ["y", by], ["width", bw], ["height", bh], ["rx", 3 * u]].forEach(([a, v]) => box.setAttribute(a, r1(v)));
  const x0 = bx + PX * u, at = (t, x, y) => { t.setAttribute("x", r1(x)); t.setAttribute("y", r1(y)); };
  if (m.how === "line") {
    const y = by + (PY + C * V) * u;
    at(tT, x0, y); at(tV, x0 + (m.wT + m.g) * u, y); at(tS, x0 + (m.wT + m.wV + 2 * m.g) * u, y); at(t2, x0, y);
  } else {
    let y = by + PY * u;
    m.rows.forEach(([t, px]) => { y += C * px * u; at(t, x0, y); y += GAP * u; });
    if (!tS.textContent) at(tS, x0, y);
  }
  dot.setAttribute("cx", r1(cx)); dot.setAttribute("cy", r1(cy)); dot.setAttribute("r", r1(rd * u));
  gp.dataset.s = s; gp.dataset.lay = m.how;
}
/* change: the valve is drawn where it is now and marked, in Prompt Amber, with where it has to go (a SpargeStep's prompt).
   The HLT return's run is too short for SET CLOSED, so that tag moves left of the riser, level with its valve (rig.js's
   data-alt), and back under it afterwards */
function setValve(id, open, flowing, change) {
  const g = $("#vl-" + id), t = $("#vt-" + id);
  if (!g) return;
  g.classList.toggle("shut", !open);
  g.classList.toggle("live", open && flowing);
  g.classList.toggle("set", !!change);
  t.classList.toggle("set", !!change);
  setText(t, change ? (open ? "SET CLOSED" : "SET OPEN") : open ? "OPEN" : "CLOSED");
  if (t.dataset.alt) {
    if (!t.dataset.home) t.dataset.home = [t.getAttribute("x"), t.getAttribute("y"), t.getAttribute("text-anchor")].join(" ");
    const [x, y, an] = (change ? t.dataset.alt : t.dataset.home).split(" ");
    t.setAttribute("x", x); t.setAttribute("y", y); t.setAttribute("text-anchor", an);
  }
}
function renderRig() {
  if (!st || !$("#rigsvg")) return;
  const a = st.a, on = (sel, x) => { const n = $(sel); if (n) n.classList.toggle("on", !!x); };
  const live = st.link !== "lost";
  [["hlt", "hltPump"], ["wort", "wortPump"], ["wort-bk", "wortPump"]].forEach(([id, k]) => {
    const p = a[k], word = $(`#pump-${id} .p-st`);
    if (!word) return;
    on("#pump-" + id, live && p.on);
    setText(word, (live ? "" : "LAST: ") + (p.on ? "RUNNING" : "OFF"));
    setText($(`#pump-${id} .p-ovr`), M.ACT[k].override && !p.on ? "UNLESS OVERRIDE SWITCH IS ON" : "");
  });
  /* layout A's drawing has no sparge line: its HLT pump always goes back round the hot liquor tank. A SpargeStep keeps
     the valves on recirculating until "Sparge started" (r.started, its _sparge_started; not the countdown, which a
     Timer of 0 never has): the HLT is still heating the water, and the wort pump is off. While its "Sparge started"
     question waits, the valves to change are marked */
  const ro = runoffStep(), r = st.recipe, held = ro >= 0 && M.RECIPE.steps[ro].type === "SpargeStep" && r.cur === ro && !r.started;
  const setNow = held && r.wait === WAITING_FOR_YOU && live, hasSp = !!$("#ln-sparge");
  const out = ro >= 0 && !held, sp = out && hasSp;
  /* after the boil starts, the wort pump serves the boil kettle (drawn there, on a short loop through the chiller), so
     nothing on the mash tun's side lights. The valves are drawn as before: for recirculating, so
     a running HLT pump (the HLT's stirrer too) still goes round the hot liquor tank. While the mash tun's AUTO is on, its
     HERMS runs the wort pump through the coil, so the hoses are back on the mash tun (#notarget), as they are once a
     recipe is loaded or reset */
  const post = LAYOUT === "b" && boilStarted() && st.v.mt.mode !== "auto";
  const wp = live && a.wortPump.on, hp = live && a.hltPump.on, mtw = wp && !post;
  /* the coil, its inlet stub and its line on to the mash tun carry the wort while the wort pump recirculates, or the
     sparge water, in the liquor's colour, while the HLT pump sparges through it */
  const cf = live ? coilFlow() : "", coilW = cf === "wrt", coilL = cf === "liq";
  on("#ln-wort-in", mtw); on("#ln-wort-out", mtw); on("#ln-wort-coil", coilW); on("#ln-xfer", mtw && out);
  for (const s of ["#ln-coil-in", "#ln-coil-out", "#coil"]) {
    const n = $(s);
    if (!n) continue;
    n.classList.toggle("on", coilW || coilL);
    n.classList.toggle("liq", coilL);
    if (s !== "#coil") n.classList.toggle("wrt", !coilL);
  }
  on("#ln-bk-loop", wp && post);
  ["#pump-wort-bk", "#ln-bk-loop", "#chiller"].forEach(s => { const n = $(s); if (n) n.classList.toggle("gone", !post); });
  $("#pump-wort").classList.toggle("gone", post && !!$("#pump-wort-bk"));
  on("#ln-hlt-in", hp); on("#ln-hlt-up", hp); on("#ln-hlt-ret", hp && !sp); on("#ln-sparge", hp && sp);
  setValve("coil", !out, mtw, setNow); setValve("bk", out, mtw, setNow); setValve("ret", !sp, hp, setNow && hasSp); setValve("sp", sp, hp, setNow);
  const vn = $("#vnote-2");
  setText(vn, setNow ? `SET THEM FOR STEP ${ro + 1} (${M.RECIPE.steps[ro].n.toUpperCase()})` : out ? `SHOWN FOR STEP ${ro + 1} (${M.RECIPE.steps[ro].n.toUpperCase()})` : "SHOWN FOR RECIRCULATING");
  vn.classList.toggle("set", setNow);
  setText($("#rig-d"), rigDesc(ro, held, setNow, post) + slayerDesc() + lvDesc() + infoDesc());
  renderSlayer(live);
  renderLevels();
  renderInfo();
  on("#el-hlt", live && a.hltEl.on); on("#el-bk", live && a.bkEl.on);
  ["hlt", "mt", "bk"].forEach(v => { const n = $("#needle-" + v); if (n && st.v[v].pv != null) n.setAttribute("transform", `rotate(${needleAngle(st.v[v].pv).toFixed(1)})`); });
}
/* ---------- the boil kettle's steam condenser (design/brewday STEAM-SLAYER.md) ---------- */
/* none (as before), "hand" (its mister set by hand) or "switched" (CraftBeerPi switches its mister, the actor in
   steps_boil_actor): live, the boil kettle's condenser field on the Hardware page and that setting (live.js model); in the
   demo, a moment's own, or ?slayer=hand or ?slayer=switched, as in the mockup */
const slayer = () => (M && M.SS) || "";
/* its name as the drawing, the phone's line and the screen reader say it: the kettle's condenser_name, "steam condenser"
   when blank; the demo's is the brewer's rig's, Steam Slayer */
const ssName = () => (M && M.SS_NAME) || "steam condenser";
const ssCap = () => { const n = ssName(); return n[0].toUpperCase() + n.slice(1); };
/* the lid reminder's own temperature (BoilStep's lid_temp), on and off: 203 °F, or 95 °C on a °C brewery */
const ssDeg = () => M.C === "C" ? "95 °C" : "203 °F";
/* the lid reminder waiting, and the reminder to turn a hand-set mister off, shown or behind another question: in the demo
   the moment's; live, CraftBeerPi's questions by their kind (condenser_on, condenser_off), whatever their words say */
const lidAsk = () => DEMO_MODE ? !!(st.banner && st.banner.lid) : !!st.lidWait;
const offAsk = () => !!st.offWait;
/* the mister as the drawing shows it. Set by hand, CraftBeerPi can't see it, so it is drawn as the brew needs it, as the
   hand valves are: open once the lid reminder is answered, through the boil and after it, until the reminder to turn it
   off is answered; closed before. Live, both answers are what the boil step keeps (_lid_alert_answered,
   _condenser_off_answered), so a reload or another screen shows the same. Switched, it is the actor's own state, as a
   pump's is: CraftBeerPi switches it off when the wort falls below the lid's temperature after the boil */
function misterOn() {
  if (slayer() === "switched") return !!(st.mister && st.mister.on);
  const bo = M.RECIPE.steps.findIndex(s => s.boil);
  if (bo < 0 || !st.lidDone) return false;
  const bs = stepStatus(bo);
  return bs === "A" || bs === "S" || (bs === "D" && !st.ssOff);
}
function renderSlayer(live) {
  const ss = slayer(), g = $("#slayer");
  if (!ss || !g) return;
  const on = misterOn(), ask = lidAsk() && live, off = offAsk() && live, hand = ss === "hand";
  const mark = hand && ((ask && !on) || (off && on));
  setText($("#slayer .ss-name"), ssName().toUpperCase());
  /* set by hand, open: its water and spray in the liquor's blue, still, as the brew needs them, with no moving dashes
     or arrows, so nothing says CraftBeerPi sees it flowing. Switched and on: lit as a running pump's line, its dashes
     moving */
  g.classList.toggle("on", on);
  g.classList.toggle("need", hand && on);
  g.classList.toggle("lit", !hand && on && live);
  $("#vl-mist").classList.toggle("shut", !on);
  $("#vl-mist").classList.toggle("set", mark);
  $("#ln-mist").classList.toggle("on", !hand && on && live);
  $("#ln-mist").classList.toggle("need", hand && on);
  /* set by hand its tag is a hand valve's (CLOSED, SET OPEN, OPEN, SET CLOSED), under VALVES ARE SET BY HAND; switched,
     the actor's state, as a pump's */
  const t = $("#ss-st");
  setText(t, hand ? (ask && !on ? "SET OPEN" : off && on ? "SET CLOSED" : on ? "OPEN" : "CLOSED") : `${live ? "" : "LAST: "}${on ? "ON" : "OFF"}`);
  t.classList.toggle("set", mark);
  t.classList.toggle("run", !hand && on && live);
  /* the lid: asked, not ordered, as it may be on already */
  $("#ss-lid").classList.toggle("set", ask);
  setText($("#ss-lidt"), ask ? "LID ON?" : "");
  $("#ss-lidt").classList.toggle("set", ask);
}
/* the drawing's words for the condenser, for a screen reader */
function slayerDesc() {
  const ss = slayer();
  if (!ss) return "";
  const on = misterOn(), ask = lidAsk(), off = offAsk(), name = ssName();
  if (ss === "switched") return ` A ${name} on the boil kettle's lid condenses its steam; CraftBeerPi switches its mister's valve, which is ${on ? "on" : "off"}.${ask ? " The lid reminder is waiting: check the lid is on." : ""}`;
  return ` A ${name} on the boil kettle's lid condenses its steam. Its mister's valve is set by hand, like the others, and CraftBeerPi can't see it: ${ask && !on ? "the lid reminder is waiting for you to open it, with the lid on." : off && on ? `the boil is over and the wort is below ${ssDeg()}, and the reminder to close it is waiting.` : on ? `it is shown open, as the brew needs it until the wort falls below ${ssDeg()} after the boil.` : "it is shown closed."}`;
}
/* on a phone, which has no drawing, the boil kettle's faceplate says what the drawing shows, in one quiet line under
   its own, whenever the kettle has the condenser, so nothing under a hand moves as the mister comes on */
function slayerLine() {
  const ss = slayer();
  if (!ss) return "";
  /* set by hand, a valve's words, as the drawing's; switched, the actor's */
  if (ss === "hand") return `${esc(ssCap())}: mister ${misterOn() ? "open" : "closed"} · set by hand`;
  return `${esc(ssCap())}: mister ${st.link === "lost" ? "last " : ""}${misterOn() ? "on" : "off"}`;
}
/* ---------- the liquid in each vessel (design/brewday LEVELS.md) ----------
   Shown while M.LV is "tint": live, while CraftBeerPi's BREWDAY_LEVELS isn't No (Yes is its default; a CraftBeerPi
   without the setting shows them too, once its settings are in); in the demo, a moment's own (the #lv-… moments) or
   ?levels=tint, the mockup's flag. Off, nothing is drawn, no line is added on a phone and BrewScribe is asked nothing
   more: the screen is as it was without them. The rig has no level sensors, so a figure is worked out from the recipe
   and the steps unless a volume was typed into BrewScribe: worked out, its surface is dashed and its figure has "≈".
   While liquid is on its way (a move, the runoff, the boil-off) the screen can't know where it is, so the range it is
   somewhere in is hatched, from where it was to where it is going, and nothing moves on its own. Where CraftBeerPi
   lacks a figure a vessel's state needs, that vessel shows nothing for it rather than a guess */
const lvMode = () => (M && M.LV) || "";
/* the brewery's volume unit, as the Hardware page keeps a kettle's figures (util/mashwater.js leastWater): gal on a °F
   brewery, L on a °C one; a figure in another ("gal" or "L") in it; and its words */
const lvU = () => M.U === "°C" ? "L" : "gal";
const lvTo = (x, from) => x == null ? null : from === lvU() ? x : lvU() === "L" ? x * GAL_L : x / GAL_L;
const lvUnitSay = () => lvU() === "L" ? "litres" : "gallons";
const lvPos = x => { const n = num(x); return n != null && n > 0 ? n : null; };
/* a kettle's figures from the Hardware page: live, CraftBeerPi's kettle; in the demo, a moment's st.vessels, which with
   the levels are laid over the mockup's examples (DEMO.LV_HW). Its capacity scales the fill: without one a vessel shows
   its figure but no fill and no MIN */
const lvK = v => (DEMO_MODE ? (st.vessels || {})[v] : M.K && M.K[v]) || {};
const lvCap = v => lvPos(lvK(v).capacity);
/* MIN, the least water over a kettle's element and coil (Least water on the Hardware page): the HLT's as the strike
   water helper has it (GET /step2/strike: its own, else 15% of its capacity, else 3 gal or 11.4 L); another kettle's
   only when its own is set */
function lvLeast(v) {
  if (v === "hlt") {
    const L = swLeast(), from = swVU();
    return Object.assign({}, L, {value: lvTo(L.value, from), capacity: L.capacity == null ? null : lvTo(L.capacity, from)});
  }
  const own = lvPos(lvK(v).min_water);
  return own == null ? null : {value: Math.round(own * 100) / 100, from: "hardware", capacity: lvCap(v)};
}
/* how much a pound of grain adds to the mash, a common rule of thumb (about 0.67 L a kg) */
const LV_GRAIN = 0.08;
const lvF = g => (Math.round(g * 10) / 10).toFixed(1);
/* where MIN comes from, for its title */
const lvLeastFrom = leastFrom;
/* the figures the levels are worked out from, in the brewery's unit, null where CraftBeerPi hasn't one. The HLT's water
   (W: BrewStart's, or the one given on Brew Day), the strike water to the mash tun with the tun's dead space (K: the
   mash water) and the grain, from the strike water helper (GET /step2/strike) for the recipe loaded; the mash (K and
   the grain); the sparge water, the recipe's water less the mash water (recipeWater: its boil volume, what the grain
   keeps by GRAIN_ABSORPTION and what is lost under the mash), and its boil volume (BeerSmith's BOIL_SIZE), from its
   mash numbers. CraftBeerPi has no volume after the boil yet (post). The demo's are the mockup's: Test Recipe v5's
   15 gal of BrewStart's water, 8.26 gal of strike water, 20 lb of grain, 5.00 gal of sparge water and a 7.00 gal boil,
   6.3 gal after it */
function lvFig() {
  if (DEMO_MODE) {
    const F = DEMO.SW_FROM, K = F.forGrain + F.dead;
    return {W: (st.swd && st.swd.vol) || DEMO.SW_VOL0, K, mash: K + F.grainLb * LV_GRAIN, grain: `${F.grainLb} lb`, sparge: 5.0, boil: 7.0, post: 6.3};
  }
  const S = st.sw && swSameRecipe(st.sw) ? st.sw : null, R = (S && S.recipe) || {}, I = (S && S.inputs) || {};
  const vu = swVU(), mu = swMU(), W = lvTo(lvPos(I.vol), vu), K = lvTo(lvPos(R.strike_vol), vu), g = lvPos(R.grain);
  const kg = g == null ? null : mu === "kg" ? g : g * KG_PER_LB;
  const mash = K == null || kg == null ? null : K + lvTo(kg / KG_PER_LB * LV_GRAIN, "gal");
  const mn = ((last && last.basic) || {}).mash_numbers, w = recipeWater(mn, cfg(last && last.config, "GRAIN_ABSORPTION"), M.C === "F" ? "F" : "C");
  const total = w ? lvTo(w.total, w.unit === "L" ? "L" : "gal") : null, sparge = total != null && K != null && total - K > 0 ? total - K : null;
  return {W, K, mash, grain: g == null ? "" : `${+g.toFixed(1)} ${mu}`, sparge, boil: lvTo(lvPos(mn && mn.boil_l), "L"), post: null};
}
/* the recipe's steps all done: live, CraftBeerPi keeps them so until a recipe is loaded or reset; in the demo, a
   moment's finished flag */
const lvDone = () => DEMO_MODE ? !!st.finished : M.RECIPE.steps.length > 0 && M.RECIPE.steps.every(s => s.status === "D");
/* each vessel's contents, from the step list alone. kind: water, mash, wort or grain (spent grain, after the runoff);
   gal, its amount in the brewery's unit; to, while it is on its way to another figure; from, the words for where the
   figure comes from. A recipe's first steps decide: BrewStart running means its water is in the HLT; its hold, asking
   for the strike water to be moved, means the strike water is on its way; MashIn done means the grain is in; the runoff
   running means the sparge water and the wort are on their way; the boil running, once it boils, means the wort is
   boiling off. A recipe without BrewStart takes the HLT's water once it has begun. The point of the day this is (P, for
   the volumes read in BrewScribe, lvRead): -1, the recipe loaded and BrewStart not yet running; 0, BrewStart's water
   in the HLT; 1, the strike water on its way; 2, the mash; 3, the sparge water and the wort on their way; 4, the runoff
   over; 5, boiling; 6, the boil over. The HLT's figures never go under 0: with less HLT water than the strike water
   (or than the strike and sparge water) it is empty after the move */
function lvState() {
  const S = M.RECIPE.steps, r = st.recipe, fin = lvDone();
  if (!r && !fin) return {};
  const begun = fin || (r && (r.cur > 0 || stepStatus(0) !== "I"));
  const at = f => S.findIndex(f), ss = i => i < 0 ? (begun ? "D" : "I") : stepStatus(i);
  const bs = at(s => s.type === "BrewStart"), mi = at(s => s.k === "mt" && (s.type === "MashInStep" || /^mash ?in$/i.test(s.n))), ro = at(s => collectsWort(s)), bo = at(s => s.boil);
  const bsS = ss(bs), miS = ss(mi), boS = ss(bo), roS = ro < 0 ? (boS === "I" && !(r && r.held) ? "I" : "D") : ss(ro);
  const F = lvFig();
  if (bsS === "I") return lvRead({}, -1, F);
  const W = F.W, K = F.K, H1 = W != null && K != null ? Math.max(0, W - K) : null, H2 = H1 != null && F.sparge != null ? Math.max(0, H1 - F.sparge) : null, L = {};
  if (bsS !== "D") {
    /* BrewStart holding the strike water hot asks for it to be moved (an older recipe's strike water step asks in its
       own words, SW_ASK) */
    if ((r && r.bsHeat === "holding") || (st.banner && st.banner.text === DEMO.SW_ASK)) {
      if (H1 != null) L.hlt = {kind: "water", gal: W, to: H1, from: "strike water out"};
      if (K != null) L.mt = {kind: "water", gal: 0, to: K, from: "strike water in"};
      return lvRead(L, 1, F);
    }
    if (W != null) L.hlt = {kind: "water", gal: W, from: "BrewStart's water"};
    return lvRead(L, 0, F);
  }
  const running = roS === "A" || roS === "S";
  const flowing = running && !(S[ro] && S[ro].type === "SpargeStep" && !(r && r.started));
  let P = roS === "D" ? 4 : flowing ? 3 : 2;
  const hlt = roS === "D" ? H2 != null && {kind: "water", gal: H2, from: "less the sparge water"}
    : flowing ? H2 != null && {kind: "water", gal: H1, to: H2, from: "sparge water out"} : H1 != null && {kind: "water", gal: H1, from: "less the strike water"};
  if (hlt) L.hlt = hlt;
  const mt = roS === "D" ? {kind: "grain", gal: 0, from: "the runoff is over"}
    : miS === "D" ? F.mash != null && {kind: "mash", gal: F.mash, from: `strike water and ${F.grain} of grain`} : K != null && {kind: "water", gal: K, from: "the strike water"};
  if (mt) L.mt = mt;
  if (flowing) { if (F.boil != null) L.bk = {kind: "wort", gal: 0, to: F.boil, from: "running off"}; }
  else if (roS === "D") {
    const boiling = (boS === "A" || boS === "S") && r && !r.wait;
    if (boS === "D") P = 6; else if (boiling) P = 5;
    /* with no volume after the boil, the boil volume, said as before the boil-off, from the boil's start */
    const pre = F.boil != null && {kind: "wort", gal: F.boil, from: "before the boil-off"};
    const bk = boS === "D" ? (F.post != null ? {kind: "wort", gal: F.post, from: "the recipe's volume after the boil"} : pre)
      : boiling ? (F.post != null && F.boil != null ? {kind: "wort", gal: F.boil, to: F.post, from: "boiling off"} : pre)
      : F.boil != null && {kind: "wort", gal: F.boil, from: "the recipe's boil volume"};
    if (bk) L.bk = bk;
  }
  return lvRead(L, P, F);
}
/* a volume typed into BrewScribe (LEVELS.md). BrewScribe's answer to GET /brewscribe/api/brew-day/readings (Brew Day's
   copy, st.scribe) gives in vessel_volumes the newest volume read in each vessel that still stands in its open log
   (BrewScribe 0.1.0.dev60), in its volume_unit. Each says what its vessel held at the point of the day its stage names,
   whenever it was typed (a strike water volume typed after the move still says what the HLT held before it); the HLT's
   levels around the sparge say so by their reading */
const LV_AT = {strike_water: 0, mash: 2, mash_start: 2, mash_end: 2, first_runnings: 3, last_runnings: 3, pre_boil: 4, boil: 5, post_boil: 6, transfer: 6};
const lvAt = R => R.reading === "level_before" ? 2 : R.reading === "level_after" ? 4 : LV_AT[R.stage];
/* where liquid moves in or out of each vessel, at the point of the day it moves: out by a recipe figure (out, from the
   figures; null where CraftBeerPi hasn't it), with the words for it on its way and gone; or to a figure the recipe sets
   (to: the strike water into the mash tun, the runoff leaving it spent grain and filling the boil kettle to the boil
   volume), which a reading before it can't change */
const LV_MOVES = {
  hlt: {1: {out: F => F.K, going: "strike water out", gone: "strike water"}, 3: {out: F => F.sparge, going: "sparge water out", gone: "sparge water"}},
  mt: {1: {to: true}, 3: {to: true}},
  bk: {3: {to: true}, 5: {out: F => F.boil != null && F.post != null ? F.boil - F.post : null, going: "boiling off", gone: "boil-off"}}};
/* the kettles' CraftBeerPi ids, which BrewScribe saves with a reading (vessel_id), and their names; a reading saved
   without an id counts as its vessel name's */
const lvId = v => DEMO_MODE ? DEMO.KID[v] : M.K && M.K[v] ? M.K[v].id : null;
const lvName = v => DEMO_MODE ? DEMO.KNAME[v] : M.K && M.K[v] ? String(M.K[v].name ?? "") : null;
const lvReadOf = (A, v) => ((A && A.vessel_volumes) || []).find(x => x.vessel_id ? x.vessel_id === lvId(v) : x.vessel === lvName(v));
/* a reading BrewScribe has just taken, put into Brew Day's copy of its answer (phHad) and the demo's BrewScribe
   (rdTake) at once, vessel_volumes too, so READ shows as SAVE is answered; the next ask replaces it with BrewScribe's
   own. Read now: the moment's clock in the demo, the PC's live, as BrewScribe keeps it; in the vessel the reminder names,
   with its CraftBeerPi id where a kettle has that name */
function lvTaken() {
  if (DEMO_MODE) return {at: DEMO.lvIso(st.t)};
  return {at: new Date().toISOString(), vid: ves => { const v = ROLES.find(k => M.K && M.K[k] && String(M.K[k].name) === ves); return {vessel_id: v ? M.K[v].id : null, vessel: ves}; }};
}
/* its volume in the brewery's unit: BrewScribe gives it in its own volume_unit, which can be litres on a °F brewery */
const lvGal = R => lvTo(R.value, R.unit === "l" ? "L" : "gal");
/* when it was read, in CraftBeerPi's clock format ("3:42 PM"), with the day's short name when it wasn't today by
   CraftBeerPi's clock (the demo's today is the mockup's, 25 Nov). It is the PC's time BrewScribe kept, so on a
   simulator running faster than real time it isn't the simulator's clock */
function lvWhen(R) {
  const d = new Date(R.read_at);
  if (Number.isNaN(+d)) return "";
  const c = DEMO_MODE ? null : clockNow(), today = DEMO_MODE ? ymdOf(new Date(2026, 10, 25)) : c ? c.ymd : ymdOf(new Date());
  const day = ymdOf(d) === today ? "" : `${d.toLocaleDateString("en-US", {weekday: "short"})} `;
  return day + tod(d.getHours() * 3600 + d.getMinutes() * 60);
}
/* a volume read in BrewScribe in place of the estimate, by the brewer's choice: while nothing has moved in or out of its
   vessel since the point it describes, it stands as READ; from then on the estimate works forward from it, by the
   recipe's figures for each move. A reading for a point the steps haven't reached yet (typed ahead, or a recipe started
   again) isn't used. One taken while liquid was on its way says where it was then: it stands until that move is over,
   and the vessel goes back to the estimate after it, as it does after a move to a figure the recipe sets. The HLT's
   read before the strike water moved is worked forward only while it moves: once it has, the HLT is CraftBeerPi's own
   figure where it has one. Where the recipe's figure for a move isn't known, an HLT reading isn't worked forward past
   it; the boil kettle's is kept, said as before the boil-off */
function lvRead(L, P, F) {
  const A = st.scribe;
  ["hlt", "mt", "bk"].forEach(v => {
    const R = lvReadOf(A, v), p = R && lvAt(R);
    if (p == null || p > Math.max(P, 0)) return;
    const o = L[v], Mv = LV_MOVES[v], gal = lvGal(R), kind = o && o.kind !== "grain" ? o.kind : LV_VKIND[v];
    const read = {gal, at: lvWhen(R), text: R.text, stage: R.stage_name, corrected: !!R.corrected};
    const after = Object.keys(Mv).map(Number).filter(m => m > p && m <= P);
    if (Mv[p] ? P <= p : !after.length) {
      const to = Mv[p] && o && o.to != null && (o.to - o.gal) * (o.to - gal) > 0 && Math.abs(o.to - gal) >= 0.05 ? o.to : undefined;
      L[v] = {kind, gal, to, from: o && to != null ? o.from : "", read, stand: true};
      return;
    }
    if (Mv[p] || after.some(m => Mv[m].to)) return;
    /* the HLT, read before the strike water moved, once that move is over: CraftBeerPi's own figure where it has one
       (o: the HLT water it was given less the strike water, GET /step2/strike's inputs.left, then less the sparge
       water), the figure the HLT's least water goes by. BrewScribe's strike water volume can be
       the strike water alone rather than all the HLT held, and worked forward from it the HLT would look all but empty */
    if (v === "hlt" && p < 1 && P > 1 && o) return;
    let g = gal;
    const gone = [];
    for (const m of after) {
      const out = Mv[m].out(F);
      if (out == null) {
        if (v === "bk") L[v] = {kind, gal: g, from: `read ${lvF(gal)}, before the ${Mv[m].gone}`, read};
        return;
      }
      const end = Math.max(0, g - out);
      if (m === P) { L[v] = {kind, gal: g, to: end, from: `read ${lvF(gal)}, ${Mv[m].going}`, read}; return; }
      g = end; gone.push(Mv[m].gone);
    }
    L[v] = {kind, gal: g, from: `read ${lvF(gal)}, less the ${gone.length > 1 ? "strike and sparge water" : gone[0]}`, read};
  });
  return L;
}
/* a level sensor per vessel (LEVELS.md): none on the rig yet, perhaps later, so live there are none (M.LSENS). The
   Hardware page would name a vessel's sensor, a CraftBeerPi sensor that reads its volume; in the demo a moment's lsens,
   or ?lsens=hlt,mt,bk. Its reading: a moment's lvm (null for a sensor with no reading), else a stand-in, the estimate's
   figure (midway while it moves). A reading is drawn solid and its figure has no "≈"; the estimate stays dashed beside
   it. A reading and the estimate differ when the reading is more than a quart (about 1 L) from the estimate's figure,
   or outside the range a move is in */
const lvAgree = () => lvU() === "L" ? 1 : 0.25;
const LV_VKIND = {hlt: "water", mt: "water", bk: "wort"};
function lvMeas(v, o) {
  if (!(M.LSENS || []).includes(v)) return null;
  const g = st.lvm && v in st.lvm ? st.lvm[v] : !o || o.kind === "grain" ? 0 : o.to != null ? Math.round((o.gal + o.to) * 5) / 10 : o.gal;
  return g == null ? {none: true} : {gal: g, live: st.link !== "lost"};
}
/* how far a reading is from the estimate: 0 when they agree */
function lvDiff(o, g) {
  if (!o || o.kind === "grain") return 0;
  const lo = Math.min(o.gal, o.to ?? o.gal), hi = Math.max(o.gal, o.to ?? o.gal), d = g < lo ? g - lo : g > hi ? g - hi : 0;
  return Math.abs(d) > lvAgree() ? d : 0;
}
/* a vessel's estimate (o, as lvState gives it), its reading (m), whether its sensor has no reading (none), and the
   estimate that can be drawn (est: not spent grain) */
function lvView(v, L) {
  const o = L[v], r = lvMeas(v, o);
  return {o, m: r && !r.none ? r : null, none: !!(r && r.none), est: o && o.kind !== "grain" ? o : null};
}
const LV_KIND = {water: "Water", mash: "Mash", wort: "Wort"};
const lvLess = d => `${lvF(Math.abs(d))} ${d < 0 ? "less" : "more"}`;
/* a vessel's figure in words: the phone's line, the drawing's tooltip */
function lvLine(v, L = lvState()) {
  const {o, m, none, est} = lvView(v, L), u = lvU();
  if (m) {
    const name = est ? LV_KIND[est.kind] : o ? "Spent grain:" : LV_KIND[LV_VKIND[v]];
    if (!m.live) return `${name} last reading ${lvF(m.gal)} ${u}`;
    if (!est) return m.gal < 0.05 ? (o ? "Spent grain · no liquid measured" : "Empty · measured") : `${name} ${lvF(m.gal)} ${u} measured`;
    if (est.to != null) return `${name} ${lvF(m.gal)} ${u} measured → ≈ ${lvF(est.to)} · ${est.from}`;
    const d = lvDiff(est, m.gal);
    /* a volume read in BrewScribe beside the sensor is said as read, not as the estimate */
    if (est.stand) return `${name} ${lvF(m.gal)} ${u} measured · read ${lvF(est.gal)}${est.read.at ? ` at ${est.read.at}` : ""}${d ? `, ${lvLess(d)}` : ""}`;
    return `${name} ${lvF(m.gal)} ${u} measured · estimate ≈ ${lvF(est.gal)}${d ? `, ${lvLess(d)}` : ""}`;
  }
  if (!o) return none ? "Level sensor: no reading" : "";
  if (o.kind === "grain") return `Spent grain · ${o.from}`;
  /* read in BrewScribe: its figure with no "≈", and when it was read */
  if (o.stand) return `${LV_KIND[o.kind]} ${lvF(o.gal)}${o.to != null ? ` → ≈ ${lvF(o.to)}` : ""} ${u} · read${o.read.at ? ` at ${o.read.at}` : " in BrewScribe"}${o.to != null ? `, ${o.from}` : ""}`;
  return `${LV_KIND[o.kind]} ${o.to != null ? `${o.gal ? lvF(o.gal) : "0"} → ≈ ${lvF(o.to)}` : `≈ ${lvF(o.gal)}`} ${u} · ${none ? "level sensor: no reading" : o.from}`;
}
const lvY = (v, g) => 298 - Math.max(0, Math.min(g, lvCap(v))) / lvCap(v) * 186;
/* READ's mark: a small pointer on the inside of the vessel's right wall at the surface read, as a hand mark beside a
   sight glass, so a volume read differs in shape from a measured surface (solid, no mark) and the estimate (dashed) */
const lvMark = (k, y) => `<path class="lv-rm ${k}" d="M112 ${r1(y - 8)} L96 ${y} L112 ${r1(y + 8)} Z"/>`;
function lvSVG(v, V) {
  const {o, m, est} = V, y = g => r1(lvY(v, g));
  if (!est && !m) return "";
  const k = (est ? est.kind : LV_VKIND[v]) === "water" ? "water" : "wort";
  const rd = est && est.read, when = rd ? `${rd.at ? ` at ${rd.at}` : ""} in BrewScribe${rd.corrected ? ", corrected there" : ""}` : "";
  const why = m ? (m.live ? `. Measured by its level sensor${est ? (est.stand ? `; the line with the mark is the volume read${when}` : "; the dashed line is the estimate") : ""}.` : ". The last reading before the connection was lost.")
    : est.stand ? `. Typed into BrewScribe${rd.corrected ? " and corrected there" : ""}, not measured: it stands until liquid next moves in or out.`
    : rd ? `. Worked out from the ${lvF(rd.gal)} ${lvU()} read${when}, not measured.` : ". Worked out, not measured.";
  let s = `<title>${esc(lvLine(v))}${why}</title>`;
  if (!lvCap(v)) return s;
  /* measured: the tint to the reading, and its surface solid; beside it the estimate's surface (where a move is going)
     dashed, or a volume read in BrewScribe, solid with its mark, with no tint or hatching of their own. With no
     connection the last reading's surface is in the drawing's steel, with no tint */
  if (m) {
    if (m.live && m.gal > 0) s += `<rect class="lv-body ${k}" x="-112" y="${y(m.gal)}" width="224" height="${r1(320 - y(m.gal))}"/>`;
    if (est && est.stand && est.gal > 0) s += `<path class="lv-top read ${k}" d="M-112 ${y(est.gal)} H112"/>${lvMark(k, y(est.gal))}`;
    const e = est ? (est.stand ? est.to : est.to ?? est.gal) : 0;
    if (e > 0) s += `<path class="lv-top ${k}" d="M-112 ${y(e)} H112"/>`;
    if (m.gal > 0) s += `<path class="lv-top meas ${m.live ? k : "stale"}" d="M-112 ${y(m.gal)} H112"/>`;
    return s;
  }
  const to = o.to ?? o.gal, lo = Math.min(o.gal, to), hi = Math.max(o.gal, to);
  if (lo > 0) s += `<rect class="lv-body ${k}" x="-112" y="${y(lo)}" width="224" height="${r1(320 - y(lo))}"/>`;
  if (hi > lo) s += `<rect class="lv-band" x="-112" y="${y(hi)}" width="224" height="${r1(y(lo) - y(hi))}" fill="url(#lvh-${k})"/>`;
  /* read: its surface solid with its mark, where it was read; worked out: dashed. While on its way, the dashed surface
     is where it is going */
  if (o.stand) {
    if (o.gal > 0) s += `<path class="lv-top read ${k}" d="M-112 ${y(o.gal)} H112"/>${lvMark(k, y(o.gal))}`;
    if (o.to != null && o.to > 0) s += `<path class="lv-top ${k}" d="M-112 ${y(o.to)} H112"/>`;
  } else if (to > 0) s += `<path class="lv-top ${k}" d="M-112 ${y(to)} H112"/>`;
  return s;
}
/* the dome's figure. Worked out: "≈ 6.7 GAL", "→ ≈ 6.7 GAL" while on its way, SPENT GRAIN. Read in BrewScribe:
   "15.4 GAL READ", also while still on its way (the dashed surface above shows where to; the dome has no room for
   both). Measured: "6.4 GAL", with the estimate (or the volume read) beside it only when they differ ("6.4 GAL ·
   ≈ 7.0", "6.4 · READ 6.9"), "3.1 → ≈ 7.0 GAL" while on its way, EMPTY, and "LAST 6.4 GAL" with no connection. A
   sensor with no reading: the estimate's. L on a °C brewery */
function lvDome(V) {
  const {o, m, est} = V, U = lvU().toUpperCase();
  if (m) {
    if (!m.live) return `LAST ${lvF(m.gal)} ${U}`;
    if (est && est.to != null) return `${lvF(m.gal)} → ≈ ${lvF(est.to)} ${U}`;
    if (m.gal < 0.05 && !est) return o ? "SPENT GRAIN" : "EMPTY";
    return est && lvDiff(est, m.gal) ? (est.stand ? `${lvF(m.gal)} · READ ${lvF(est.gal)}` : `${lvF(m.gal)} ${U} · ≈ ${lvF(est.gal)}`) : `${lvF(m.gal)} ${U}`;
  }
  if (!o) return "";
  if (o.stand) return `${lvF(o.gal)} ${U} READ`;
  return o.kind === "grain" ? "SPENT GRAIN" : o.to != null ? `→ ≈ ${lvF(o.to)} ${U}` : o.gal > 0 ? `≈ ${lvF(o.gal)} ${U}` : "";
}
/* the figures in the drawing, on every render; drawn again only when they change */
function renderLevels() {
  if (!lvMode() || !$("#lv-hlt")) return;
  const L = lvState(), lid = $("#ss-lidt") && $("#ss-lidt").textContent, u = lvU();
  ["hlt", "mt", "bk"].forEach(v => {
    const V = lvView(v, L), g = $("#lv-" + v), html = lvSVG(v, V);
    if (!g) return;
    if (g.dataset.k !== html) { g.innerHTML = html; g.dataset.k = html; }
    /* the boil kettle's figure gives way to the lid's question while the lid reminder waits */
    const t = $("#lvt-" + v), txt = v === "bk" && lid ? "" : lvDome(V);
    if (t.textContent !== txt) t.textContent = txt;
    /* MIN, the kettle's least water, with where it comes from; never coloured or alarmed, whatever is under it; none
       while the liquid level warnings are off (lvWarn) */
    const least = (V.o || V.m) && lvCap(v) && lvWarn() ? lvLeast(v) : null, m = $("#lvm-" + v), y = least ? r1(lvY(v, least.value)) : null;
    const mh = y == null ? "" : `<title>MIN ${lvF(least.value)} ${u}, the least water over the element: ${esc(lvLeastFrom(least, u))}</title><path class="lv-mtick" d="M-122 ${y} H-100"/><text class="lv-mt" x="-126" y="${r1(y + 5)}">MIN</text>`;
    if (m.dataset.k !== mh) { m.innerHTML = mh; m.dataset.k = mh; }
  });
}
/* the drawing's words for screen readers */
function lvDesc() {
  if (!lvMode()) return "";
  const L = lvState(), K = {water: "water", mash: "mash", wort: "wort"}, us = lvUnitSay();
  const when = o => `read${o.read.at ? ` at ${o.read.at}` : ""} in BrewScribe`;
  const say = o => o.kind === "grain" ? "only spent grain, the runoff over"
    : o.stand ? `${lvF(o.gal)} ${us} of ${K[o.kind]}, ${when(o)}${o.to != null ? `, on its way to about ${lvF(o.to)}` : ""}`
    : o.to != null ? `from ${o.gal ? lvF(o.gal) : "0"} to about ${lvF(o.to)} ${us} of ${K[o.kind]}, ${o.from}` : `about ${lvF(o.gal)} ${us} of ${K[o.kind]}, ${o.from}`;
  let measured = false, read = false;
  const parts = ["hlt", "mt", "bk"].map(v => {
    const {o, m, none, est} = lvView(v, L), name = M.VNAME[v].toLowerCase();
    if (o && o.read) read = true;
    if (m) {
      measured = true;
      if (!m.live) return `${name}, ${lvF(m.gal)} ${us} at its last reading, before the connection was lost`;
      if (m.gal < 0.05 && !est) return `${name}, ${o ? "no liquid with the spent grain" : "empty"}, measured`;
      const s = `${name}, ${lvF(m.gal)} ${us} ${est ? `of ${K[est.kind]}` : o ? "with the spent grain" : `of ${K[LV_VKIND[v]]}`}, measured`;
      if (!est) return s;
      if (est.to != null) return `${s}, on its way to about ${lvF(est.to)}`;
      const d = lvDiff(est, m.gal), what = est.stand ? `${lvF(est.gal)} ${us} were ${when(est)}` : `the estimate is about ${lvF(est.gal)}`;
      return `${s}; ${what}${d ? `, so ${lvF(Math.abs(d))} ${us} ${d < 0 ? "less" : "more"} than expected` : ""}`;
    }
    if (!o) return none ? `${name}, its level sensor has no reading` : null;
    return `${name}, ${say(o)}${none ? ", worked out, as its level sensor has no reading" : ""}`;
  }).filter(Boolean);
  if (!parts.length) return "";
  const typed = read ? ", or from a volume read in BrewScribe where it says so" : "";
  return measured ? ` Liquid in each vessel, measured where it has a level sensor, otherwise worked out from the recipe and its steps${typed}: ${parts.join("; ")}.`
    : ` Liquid, worked out from the recipe and its steps${typed}, not measured: ${parts.join("; ")}.`;
}
function drawRig() {
  if (!root) return;
  /* --rig-r: room left at the drawing's right for + TIMER and SOUND where they can't clear it (tsideCorner) */
  const box = $("#rig"), w = box.clientWidth - 12 - (parseFloat(box.style.getPropertyValue("--rig-r")) || 0), h = box.clientHeight - 12;
  /* a drawing made while the box was bigger (as the page settles, or a list comes into the title bar) is taken away,
     rather than left shrunk in it */
  if (w < 60 || h < 60) { if ($("#rigsvg")) { box.innerHTML = ""; rigW = 0; } return; }
  const W = Math.max(1200, Math.round(RIG_H * w / h));
  /* with graphs in the faceplates the drawing gets shorter, so its labels grow to stay readable (up to 1.3 times) */
  const rs = GRAPHS === "face" ? Math.round(Math.min(1.3, Math.max(1, 0.68 / Math.min(h / RIG_H, w / 1200))) * 100) / 100 : 1;
  if (Math.abs(W - rigW) < 4 && rs === rigRs && slayer() === rigSs && lvMode() === rigLv && infoAt() === rigIn && $("#rigsvg")) { renderInfo(); return; }
  rigW = W; rigRs = rs; rigSs = slayer(); rigLv = lvMode(); rigIn = infoAt();
  // after the boil, the wort pump at the boil kettle on its loop through the chiller (the mockup's ?wp=chill)
  box.innerHTML = rigSVG(LAYOUT === "b" ? "line" : "kettle", W, rs, "chill", rigSs, rigLv, rigIn);
  renderRig();
  tsideCorner();
}
/* a message sent as a list makes the title bar taller. On a monitor the drawing gives up its height first, down to its
   floor (its min-height, brewday.css), as it does for a long paragraph; only what still doesn't fit then makes the page
   taller (--bx), so the faceplates and the drawing don't overlap. Measured with the page at its usual height, from the
   faceplates and the drawing only: + TIMER and SOUND in the drawing's corner fit themselves to the drawing (tsideCorner),
   and counting them would let them hold it taller than it needs to be */
/* a message's place in the title bar, from 1024 px: one box for every message, one line or a list, centred where NO
   ALARMS sits, midway between the brewery's name and the connection (--ax), and as wide for every message (--cap): the
   space between them, at most MSG_MAX; where that space is under MSG_W, the box covers the name and CONNECTED anyway,
   so it takes MSG_COVER, room for a list's lines and its button (Ready to boil?'s 680 px the widest), never past the
   bar's left edge or ALL OFF, nor past the connection while the connection is lost. So a message's buttons are in the
   same place, whatever it says. Where the box is wider than the space, the name and CONNECTED fade out beneath it
   (data-cover). Before that the bar makes room from its own parts, the same for every message: where the space is
   under MSG_W, CraftBeerPi's date goes above the time (data-cdate), then on a simulator SIMULATOR goes on two lines
   (data-csim). The bar is as tall as the message (--bh). Done again each time the bar is drawn or resized, everything
   undone first */
const MSG_W = 650, MSG_MAX = 760, MSG_COVER = 700;
function barFit() {
  const bn = $("#banner"), tb = bn && bn.closest(".topbar"), br = tb && tb.querySelector(".brand"), ln = $("#link"), off = $("#alloff");
  if (!tb || !br || !ln || !off || !bn) return;
  ["data-cdate", "data-csim", "data-cover"].forEach(a => tb.removeAttribute(a));
  ["--ax", "--cap", "--bh"].forEach(v => tb.style.removeProperty(v));
  if (!matchMedia("(min-width:1024px)").matches) return;
  const gap = parseFloat(getComputedStyle(tb).columnGap) || 16, room = () => ln.getBoundingClientRect().left - br.getBoundingClientRect().right - 2 * gap;
  if (room() < MSG_W) tb.setAttribute("data-cdate", "");
  if (room() < MSG_W && tb.querySelector("#clock .spd:not(.spdc)")) tb.setAttribute("data-csim", "");
  const T = tb.getBoundingClientRect(), N = br.getBoundingClientRect(), L = ln.getBoundingClientRect(), O = off.getBoundingClientRect();
  const ax = (N.right + L.left) / 2 - T.left, left = parseFloat(getComputedStyle(tb).paddingLeft), right = (ln.dataset.link === "lost" ? L.left : O.left) - gap - T.left;
  tb.style.setProperty("--ax", `${ax}px`);
  tb.style.setProperty("--cap", `${Math.min(room() >= MSG_W ? Math.min(room(), MSG_MAX) : MSG_COVER, 2 * Math.max(0, Math.min(ax - left, right - ax)))}px`);
  const B = bn.getBoundingClientRect();
  tb.style.setProperty("--bh", `${B.height}px`);
  if (B.left < N.right + gap - .5 || B.right > L.left - gap + .5) tb.setAttribute("data-cover", "");
}
function bxFit() {
  if (!root || !st) return;
  const style = document.documentElement.style, bh = $(".brewhouse");
  barFit();
  phFit();
  style.setProperty("--bx", "0px");
  if (!st.banner || !String(st.banner.text || "").includes("\n") || !bh || !matchMedia("(min-width:1180px)").matches) return;
  const end = bh.getBoundingClientRect().bottom, over = Math.max(0, ...[$("#plates"), $("#rig")].filter(Boolean).map(e => e.getBoundingClientRect().bottom - end));
  if (over > 0.5) style.setProperty("--bx", `${Math.ceil(over)}px`);
}
function renderAll() {
  if (!root || !st) return;
  if (!DEMO_MODE) liveBanner();
  else if (st.banner && st.banner.timer != null) st.banner.more = st.tmrs.filter(t => t.state === "done").length - 1;
  phCheck();
  const lost = st.link === "lost", hello = lost && connecting();
  // the new boil kettle's rules (brewday.css [data-bk=power]) apply while its BoilPower is the new one
  if (M.BKNEW) document.documentElement.dataset.bk = "power"; else delete document.documentElement.dataset.bk;
  // and the timers' ([data-timers=new]: on a phone they come before the steps) while CraftBeerPi has them
  if (M.TIMERS) document.documentElement.dataset.timers = "new"; else delete document.documentElement.dataset.timers;
  $("#app").dataset.link = st.link;
  $("#app").toggleAttribute("data-editing", !!st.edit);
  $("#link").dataset.link = hello ? "connecting" : st.link;
  setText($("#link-t"), hello ? "Connecting…" : lost ? "No connection" : "Connected");
  if (!DEMO_MODE) { const c = clockNow(); st.t = c ? c.t : null; }
  clockSet(); spdDraw();
  const ho = $("#alloff");
  setText(ho, st.pend.alloff ? "SWITCHING OFF…" : "ALL OFF");
  if (lost || st.pend.alloff) { ho.setAttribute("aria-disabled", "true"); ho.dataset.why = lost ? PAUSED : WAIT; } else { ho.removeAttribute("aria-disabled"); delete ho.dataset.why; }
  const bn = $("#banner");
  bn.dataset.tone = st.banner ? st.banner.tone : "ok";
  /* a long question with a button (CraftBeerPi's sparge and boil prompts): on a phone its words keep the width and its
     buttons go under them, rather than a column of three or four words a line beside them (brewday.css). So do a
     reminder's OK and RECORD pH (data-ph); the pH box is drawn with them, under the reminder (phDraw) */
  const phx = phOffer();
  bn.toggleAttribute("data-long", !!(st.banner && (st.banner.act || st.banner.acts) && (String(st.banner.text || "").length > LONG_Q || String(st.banner.text || "").includes("\n") || phx
    /* BrewStart's questions with HEAT NOW (late, or no element power) too, whose held button, or two, would leave
       their words a narrow column */
    || (st.banner.acts || []).some(a => a.heatnow))));
  /* a message sent as a list: drawn as a lead and its items, in the box every message has (barFit); data-msg, any
     message rather than NO ALARMS, which keeps its own width */
  bn.toggleAttribute("data-list", !!(st.banner && String(st.banner.text || "").includes("\n")));
  bn.toggleAttribute("data-msg", !!st.banner);
  bn.toggleAttribute("data-ph", !!phx);
  morph(bn, bannerHTML());
  requestAnimationFrame(bxFit);
  phDraw();
  morph($("#event"), eventHTML());
  if (!PAGE) {
    /* the timers' column beside the drawing, on one screen, or + TIMER and SOUND over its corner (tsideDraw) */
    tsideDraw();
    TIGHT = platesTight();
    STACKED = mainStacked();
    $("#plates").toggleAttribute("data-tight", TIGHT);
    // the boil power's steps in a row of their own: on one screen the drawing gives up their height (brewday.css)
    $("#app").toggleAttribute("data-steps", TIGHT && bkNew("bk") && M.VACT.bk.includes("bkEl") && bkNudges());
    /* the demo's strike water state first, as live it comes before the screen is drawn: the Mash Tun's line reads it */
    if (DEMO_MODE) st.sw = SWD.strikeState(st, M);
    morph($("#plates"), ["hlt", "mt", "bk"].map(plateHTML).join(""));
    /* the check belongs to the recipe START was held on (st.pbFor): started, cleared or another loaded in its place on
       another screen, the check ends here (pbEnd), so CHECKING… gives way and the box closes at once, it can't come back
       for the next recipe loaded, and the check's answer, when it comes, decides nothing (pbAsk finds it no longer
       checking). The probes' panel closes once a recipe has begun; brewing by hand there is no recipe, and the panel
       stays */
    const pbGone = st.pend["r:check"] || st.pbOpen ? recipeLost(st.pbFor) : null;
    if (pbGone) pbEnd(pbGone);
    if (st.recipe && !pbFresh()) { st.cmpOpen = false; st.rbOpen = false; }
    /* OTHER RECIPE's book belongs to a recipe not begun: it goes with the recipe too (UNLOAD, here or elsewhere) */
    if (!st.recipe) st.rbOpen = false;
    /* UNLOAD's question stays while its words stay true: it goes with the recipe, or as a step starts here or elsewhere */
    if (st.confirmUnload && !(st.recipe && st.recipe.state !== "running" && unloadAsks(st.recipe))) st.confirmUnload = false;
    /* LOAD's, while the recipe it would replace is still the one loaded and still isn't in the book */
    if (st.confirmLoad != null && !loadAsks()) st.confirmLoad = null;
    /* the strike water's state: the demo's, made from its numbers as CraftBeerPi would send it (strike-demo.js) */
    if (DEMO_MODE) st.sw = SWD.strikeState(st, M);
    /* the strike water box opened out closes when another box takes its place, or the malt has gone in. A timer's editor
       open as a box opens in the column (this one, the check's, the probes') stays open, with what was typed in it: on
       one screen it makes way with the timers until the box closes (brewday.css) */
    const swGone = !swPhase() || st.pbOpen || st.cmpOpen || st.confirmNext || st.confirmReset || st.confirmUnload;
    if (st.swOpen && swGone) st.swOpen = false;
    if (st.swVol && swGone) st.swVol = null;
    if (st.swGrain && swGone) st.swGrain = null;
    /* BrewStart's box: one box at a time, so another opened in the column closes it; it also goes once it no longer
       applies (BrewStart has finished or is no longer the current step, the recipe has gone, or for a new one the recipe
       has begun or has a BrewStart), unless its command is on its way */
    if (st.bsOpen && !st.pend.bs) {
      const bi = bsIdx(), still = st.bs && (st.bs.neu ? pbFresh() && bi < 0 : bi >= 0 && bsOpens(bi));
      if (!still || st.pbOpen || st.cmpOpen || st.confirmNext || st.confirmReset || st.confirmUnload || st.swOpen || st.swVol || st.swGrain || st.rbOpen || st.confirmLoad != null) { st.bsOpen = false; st.bs = null; }
    }
    // the check's box or the probes' panel as it is on screen, before the column is drawn again (pbFit)
    const before = pbMeasure();
    /* a timer's editor open in the column: on the one-screen layout the step list (by hand, the recipe book) makes room for
       it, and the strike water box while that box is closed (brewday.css). Beside the drawing it has a box of its own, and
       the column stays as it is */
    $("#recipe").toggleAttribute("data-tedit", !!M.TIMERS && !!st.tedit && tHere() === "col");
    /* and while something in it waits for you (NEXT STEP's, RESET's or UNLOAD's question, the pre-brew check's box or the
       probes side by side, the strike water box opened out or giving a number, a timer's alarm), or BrewStart's box is
       open, the versions' line steps aside on a monitor, so the step list keeps the current step whole (brewday.css) */
    $("#recipe").toggleAttribute("data-asking", !!(st.confirmNext || st.confirmReset || st.confirmUnload || st.pbOpen || st.cmpOpen || st.swOpen || st.swVol || st.swGrain || st.rbOpen || st.bsOpen || (M.TIMERS && st.tmrs.some(t => t.state === "done"))));
    /* the pre-brew check's box, the probes side by side and the strike water box opened out, or with the HLT's water or
       the grain's temperature being given, take the step list's room on one screen, as a timer's editor does, and the
       timers' too, so the box isn't squeezed and the page doesn't grow; so do BrewStart's box and OTHER RECIPE's book. A timer's editor open as
       the box opens stays open, with what was typed in it: it makes way with the timers until the box closes
       (brewday.css) */
    $("#recipe").toggleAttribute("data-pb", !!(st.pbOpen || st.cmpOpen || st.swVol || st.swGrain || st.rbOpen || st.bsOpen));
    /* BrewStart's box: COMPARE PROBES makes way for it on one screen too, as the step list does (brewday.css) */
    $("#recipe").toggleAttribute("data-bs", !!st.bsOpen);
    /* typing in BrewStart's box keeps its caret, whatever draws the column again meanwhile */
    const fa = document.activeElement, fid = fa && fa.id === "bstin" && root.contains(fa) ? fa.id : null, fsel = fid ? [fa.selectionStart, fa.selectionEnd] : null;
    /* the demo draws the step list from its top each time, as the mockup, which writes the column anew, does; the list
       then scrolls only as far as the current step needs (keepStepInView), the scroll not taken as one by hand. Live, a
       scroll is kept */
    if (DEMO_MODE) { const l = $("#recipe .steps"); if (l) l.scrollTop = 0; stepSeen = null; }
    /* the recipe book going (CLOSE, Escape, LOAD, the recipe gone or begun) leaves the page where it is, as the mockup,
       which writes the column anew, does. Drawn in place, the browser would keep the timers under the book still and
       scroll the page up by the room the book gave back, so COMPARE PROBES came under the finger that had pressed CLOSE */
    const bookY = !st.rbOpen && $("#recipe .rbox") ? window.scrollY : null;
    morph($("#recipe"), recipeHTML() + verHTML());
    if (bookY != null && window.scrollY !== bookY) window.scrollTo(0, bookY);
    if (fid) { const fi = $("#" + fid); if (fi && document.activeElement !== fi) { fi.focus({preventScroll: true}); try { fi.setSelectionRange(...fsel); } catch (_) { /* not a text box now */ } } }
    bsFit();
    pbFit(before);
    morph($("#now"), nowHTML());
  }
  /* a timer that has run out and not been answered: its row, the title bar and a frame round the whole screen pulse
     together, on every screen. Any other alert beeps twice as it arrives, with SOUND on */
  $("#app").toggleAttribute("data-ring", !!M.TIMERS && st.tmrs.some(t => t.state === "done"));
  bn.toggleAttribute("data-ring", !!(M.TIMERS && st.banner && st.banner.timer != null));
  const key = bannerKey(st.banner);
  if (key !== lastBannerKey) {
    /* two beeps when something that has just arrived takes the title bar. Not when one moves up because the one in
       front went: it was waiting already, and the sound would follow
       a press. Not for one arriving behind another: it's in the count, amber in LOG. The demo beeps at each new alert,
       as its mockup does */
    if (key && st.banner.timer == null && st.banner.tone !== "connecting" && (DEMO_MODE || st.banner.fresh)) ringBanner(st.banner);
    lastBannerKey = key;
  }
  // what had just arrived has had its chance at the title bar
  newIds.clear();
  if (st.alarm) st.alarm.fresh = false;
  // the Settings and Hardware pages' frame has no brewhouse to draw
  if (PAGE) return;
  keepStepInView();
  tPlaceFit();
  // the boil kettle's condenser fitted or taken off (the Hardware page), or its mister's switch named, or the levels turned
  // on or off (Settings), or the mash tun's info-only probe chosen, moved or taken away (the Hardware page): drawn again
  if ((slayer() !== rigSs || lvMode() !== rigLv || infoAt() !== rigIn) && $("#rigsvg")) drawRig();
  renderRig();
  /* with no timers: + TIMER and SOUND placed clear of the drawing as it now reads */
  tsideCorner();
  if (GRAPHS) drawGraphs();
}
const bannerKey = x => x ? [x.tone, x.title, x.text, x.cmd || "", (x.acts || []).map(a => a.cmd).join(",")].join("|") : "";

/* ---------- the temperature graphs (graphs.js) ---------- */
// What the graphs draw. Their clock: the demo's, or CraftBeerPi's brewing clock, which a simulation runs faster. Its
// times are seconds since a midnight, and a span can reach back past it, so the labels wrap round the day.
const graphNow = () => H ? H.now() : (e => e == null ? 0 : daySeconds(new Date(e * 1000)))(brewNow());
// a graph's clock labels: live, the local time at that moment, so a day with a daylight-saving change (23 or 25 hours)
// is labelled right; the mockup's demo counts from its midnight
const ghhmm = t => H && !DEMO_MODE ? hhmm(daySeconds(new Date((H.day() + t) * 1000)))
  : hhmm(((Math.floor(t) % 86400) + 86400) % 86400);
// the labels by the clock's setting, in parts: the digits, and AM or PM, which the axis gives only where it changes
const gparts = t => timeParts(ghhmm(t), {format: fmtNow()});
// BK: the new boil kettle's boil point, where its targets stop being BOIL, and its hold, for its graph and its line
const G = () => ({hist: st.hist, t: DEMO_MODE ? st.t : graphNow(), span: gSpan, lost: st.link === "lost", V: st.v, VNAME: M.VNAME, U: M.U, hhmm: ghhmm, tparts: gparts, scale: H && !DEMO_MODE ? H.scale() : 1,
  BK: M.BKNEW ? {from: boilFrom(), edge: bkLetGo(), hold: bkHoldT()} : null});
// the logs the live history reads: each vessel's temperature, its kettle's target and AUTO, its element's level
function graphNames() {
  const n = {};
  for (const v of ROLES) {
    const k = M.K[v], el = v === "hlt" ? M.ACT.hltEl.id : v === "bk" ? M.ACT.bkEl.id : null;
    n[v] = k && k.sensor ? {pv: k.sensor, sv: `${k.id}.target`, auto: `${k.id}.auto`, out: el ? `${el}.out` : null,
      herms: v === "hlt" && M.HERMS && M.K.mt ? `${M.K.mt.id}.auto` : null} : {};
  }
  return n;
}
async function loadHistory() {
  const g = gen, h = H;
  if (!h || !h.due()) return;
  const ok = await h.load(graphNames());
  if (g === gen && root && ok) schedule();
}
function drawGraphs() {
  if (!root || !st || !st.hist) return;
  goalBack();
  const g = G();
  const boxes = Array.from(root.querySelectorAll(".graph")).map(el => {
    const box = el.querySelector(".gsvg");
    return {v: el.dataset.v, box, w: Math.floor(box.clientWidth), h: Math.floor(box.clientHeight)};
  }).filter(b => b.w >= 60 && b.h >= 40);
  /* the three show one span, so they share time marks: chosen for the narrowest */
  const tw = Math.min(...boxes.map(b => b.w));
  boxes.forEach(b => { b.box.innerHTML = graphSVG(g, b.v, b.w, b.h, b.box.id, tw); });
}
/* tapping a graph moves all three to the next span; tapping a span's name goes straight to it */
function graphCmd(x) {
  const i = GSPANS.findIndex(s => s[0] === gSpan);
  gSpan = x === "next" ? GSPANS[(i + 1) % GSPANS.length][0] : GSPANS.some(s => s[0] === x) ? x : gSpan;
  if (!DEMO_MODE) { try { localStorage.setItem(GSPAN_KEY, gSpan); } catch (e) { /* private mode: kept for this page */ } }
  renderAll();
  say(`Graphs: ${GSAY[gSpan]}`);
}
// Live readings arrive many times a second (each step tick under SIM_TIME_SCALE): drawn once a frame.
function schedule() {
  if (!raf) raf = requestAnimationFrame(() => { raf = 0; renderAll(); });
}

/* ---------- messages ---------- */
function toast(text) { const t = $("#toast"); t.textContent = text; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3800); }
// shared: a line for every tab (the Settings and Hardware pages'), marked so another tab open on this device adds it
// (onStorage).
// q: the CraftBeerPi notification a "waiting for you" line is about, so the line can say what became of it (questionGone).
// A line's time is CraftBeerPi's (The One Clock Rule), with its date kept beside it (e[8], for logDate); before
// CraftBeerPi has said where its clock is, it has none until it does (clockKnown). e[5], the real time, keeps the lines
// and groups a burst.
function logEvent(what, res, tone, cav = "", shared = false, q = null) {
  if (DEMO_MODE) { st.events.unshift([hhmmss(st.t % 86400), what, res, tone, cav, null, 0, null, st.sim ? demoDay(st.t).toISOString().slice(0, 10) : null]); return; }
  const e = brewNow(), d = e == null ? null : new Date(e * 1000);
  st.events.unshift([d ? hhmmss(daySeconds(d)) : "", what, res, tone, cav, Date.now(), shared ? 1 : 0, q != null ? String(q) : null, d ? ymdOf(d) : null]);
  if (st.events.length > 50) st.events.length = 50;
  saveEvents();
}
/* a step's line, live, goes before what CraftBeerPi said in the second before it, as that followed from the step's change
   but reached the screen first: CraftBeerPi tells a plugin a step has ended before it sends the step's own update, and the
   HLT pump's "Batch Sparge has ended, so the HLT pump is off" can come 18 ms ahead of "Batch Sparge finished". The
   event line then ends on the consequence, as it does when they come together (observe). Not before
   what a step itself said as it stopped (ending: its name's lines), its last words; nor past another step's line, an
   answer, or anything older. name is CraftBeerPi's name for the step, the title of its own messages */
const BURST = 1000;
function logStep(what, res, tone, name, ending = false) {
  logEvent(what, res, tone);
  if (DEMO_MODE) return;
  const line = st.events[0], title = `${ut(String(name))}: `;
  let i = 1;
  for (; i < st.events.length; i++) {
    const e = st.events[i];
    if (!(line[5] - (e[5] || 0) <= BURST) || (e[2] !== "from CraftBeerPi" && e[2] !== "waiting for you")) break;
    if (ending && String(e[1]).startsWith(title)) break;
  }
  if (i === 1) return;
  // just newer than the line it stops at, which the shift leaves at i - 1
  st.events.splice(i - 1, 0, st.events.shift());
  saveEvents();
}
/* a question's line says "waiting for you", in Prompt Amber, only while CraftBeerPi waits for its answer. Once the
   question goes, the same line says what became of it, in the plain colour, and keeps the time it was asked: amber in
   the log always means something still needs you. Live, q is
   CraftBeerPi's notification id. The demo's lines have none, so there q is the question's title, as in the mockup: the
   newest line still waiting whose words are the title, or start with "title:" or "title finished". False if this tab
   has no line for it */
function questionGone(q, res = "answered") {
  const k = String(q);
  const e = st.events.find(DEMO_MODE
    ? x => x[2] === "waiting for you" && (x[1] === k || x[1].startsWith(k + ":") || x[1].startsWith(k + " finished"))
    : x => x[2] === "waiting for you" && x[7] === k);
  if (!e) return false;
  e[2] = res; e[3] = "";
  if (!DEMO_MODE) saveEvents();
  return true;
}
function say(text, urgent) { const el = $(urgent ? "#sr-alert" : "#sr"); el.textContent = ""; const g = gen; setTimeout(() => { if (g === gen && root) el.textContent = msgFlat(text); }, 40); }
function note(where, text) {
  st.notes[where] = text; renderAll();
  clearTimeout(noteTimers[where]);
  noteTimers[where] = setTimeout(() => { if (st.notes[where] === text) { st.notes[where] = ""; renderAll(); } }, 6000);
}
function noteAt(el, text) {
  const pl = el.closest(".plate");
  if (pl) note(pl.id.slice(3), text); else if (el.closest(".tmrs, .tside")) note("t", text); else if (el.closest(".recipe")) note("r", text); else if (el.closest("#ph-box")) note("ph", text); else toast(text);
}
function explain(el) {
  const why = el.dataset.why;
  if (!why) return;
  noteAt(el, why);
}

/* ---------- demo commands (the mockup's: each one answers after a short delay) ---------- */
/* cav: what "confirmed" can't promise, such as a pump that its own override switch can still run */
function send(key, dir, label, apply, cav = "") {
  if (st.pend[key]) return;
  st.pend[key] = dir; renderAll();
  timers.push(setTimeout(() => {
    delete st.pend[key];
    apply(); applyLocks();
    logEvent(label, "confirmed", "ok", cav); say(label + ": confirmed" + (cav ? `. ${cav[0].toUpperCase()}${cav.slice(1)}.` : ""));
    renderAll();
  }, 700 + Math.random() * 400));
}
/* the new MANUAL: by hand the boil element comes on at the boil power, and its line says at what */
const actLabel = (id, on) => `${M.ACT[id].name} ${M.ACT[id].kind === "pump" ? (on ? "started" : "stopped") : (on ? "on" : "off")}${on && id === "bkEl" && bkHand() ? ` at ${handLvl()} %` : ""}`;
function setActor(id, on) { const a = st.a[id]; a.on = on; a.failed = null; a.paused = false; if (id === "bkEl") endPause(); if (M.ACT[id].kind === "heat") a.pct = on ? (id === "bkEl" && M.BKHAND ? st.v.bk.bp : a.lvl ?? 100) : 0; }
function cmdAct(id) {
  const a = st.a[id], want = a.failed ? a.failed === "on" : !a.on;
  send("a:" + id, want ? "on" : "off", actLabel(id, want), () => {
    setActor(id, want);
    if (st.banner && st.banner.cmd === "act:" + id) st.banner = null;
    /* his own press of the wort pump answers CraftBeerPi's question for it, and the mash tun's HERMS heats through the
       coil only while it runs */
    if (id === "wortPump") { if (want) wortAskGone("answered"); if (st.v.mt.mode === "auto") hermsHeat(); }
  }, !want && M.ACT[id].override ? "its override switch can still run it" : "");
}
/* PID_HERMS on the mash tun heats through the coil only with a target and the wort pump running: the HLT's element, as
   the mash tun's AUTO asks the HLT for heat. (Demo.) */
function hermsHeat() {
  const a = st.a, on = st.v.mt.mode === "auto" && st.v.mt.sv != null && a.wortPump.on;
  a.hltEl.on = on; a.hltEl.pct = on ? 62 : 0;
}
/* no pump starts by itself (CraftBeerPi 4.7.7.post94): the mash tun's AUTO wants the wort pump, as it goes on and as each
   step on the mash tun starts, and unless it runs CraftBeerPi asks for it, titled with the running step's name ("Wort
   pump" with none), in its words, with its button Start pump, START PUMP here as on the live screen. Nothing heats
   through the coil until it runs. The demo shows one prompt at a time, so behind another it waits its turn (demoTick).
   (Demo.) */
const WORT_ASK = "Start the wort pump to recirculate.";
function wortAsk() {
  st.wortWant = false;
  if (st.a.wortPump.on || st.v.mt.mode !== "auto" || (st.banner && st.banner.pump)) return;
  if (st.banner) { st.wortWant = true; return; }
  const r = st.recipe, title = r && r.state === "running" ? M.RECIPE.steps[r.cur].n : "Wort pump";
  const q = st.banner = {tone: "prompt", title, text: WORT_ASK, act: "START PUMP", cmd: "b:pump", pump: true};
  /* its line after the command's own, as CraftBeerPi's words come; taken down in the same moment (the pump stopped for
     the dough-in) it has none, and put aside by another question it waits its turn */
  soon(() => {
    if (st.banner === q) logEvent(`${title}: ${WORT_ASK}`, "waiting for you", "wait");
    else if (!q.gone) st.wortWant = true;
  });
}
/* the wort pump's question gone: answered (START PUMP, or his own press of the pump), or no longer needed (the mash
   tun's AUTO off, or the pump stopped for the dough-in) */
function wortAskGone(res) {
  st.wortWant = false;
  const q = st.banner && st.banner.pump ? st.banner : null;
  if (!q) return;
  q.gone = true;
  st.banner = null;
  questionGone(q.title, res);
}
/* switching a kettle's logic off also switches its actors off (PID_HERMS on_stop: heater and pump). AUTO with no target
   (unset, 0 or below) runs but holds nothing: PID_HERMS still wants its pump, but asks the HLT for nothing, and PIDBoil
   leaves the element off. The demo doesn't invent a target for it; CraftBeerPi warns after 5 s (demoTick). */
function setMode(v, m) {
  const V = st.v[v], a = st.a;
  V.mode = m;
  V.noTgt = 0; V.warned = false;
  if (m === "manual" && st.banner && st.banner.notgt === v) st.banner = null;
  if (m === "manual") questionGone(`No target for the ${DEMO.KNAME[v]}`, "no longer needed");
  if (v === "mt") {
    if (m === "auto") { st.v.hlt.mode = "manual"; st.v.hlt.sv = V.sv == null ? null : +(V.sv + M.HERMS_DELTA).toFixed(1); hermsHeat(); wortAsk(); }
    else { a.hltEl.on = false; a.hltEl.pct = 0; a.wortPump.on = false; st.v.hlt.sv = st.v.hlt.own; wortAskGone("no longer needed"); }
  } else if (v === "hlt") {
    if (m === "auto" && V.sv == null) V.sv = V.own;
    a.hltEl.on = m === "auto" && V.sv != null; a.hltEl.pct = a.hltEl.on ? (V.sv - V.pv > 2 ? 100 : 40) : 0;
  } else {
    if (m === "auto" && V.sv == null) V.sv = M.BKNEW ? boilFrom() : 210.2;
    endPause();
    /* BoilPower latches the boil as it starts if the wort is already at the boil point, and lets go when AUTO stops */
    const ho = bkHoldT();
    V.latched = m === "auto" && ho == null && V.pv >= boilFrom();
    if (m === "auto" && ho != null) { const p = holdOut(ho, V.pv, false); a.bkEl.on = p > 0; a.bkEl.pct = p; }
    else { a.bkEl.on = m === "auto"; a.bkEl.pct = m === "auto" ? (V.latched ? V.bp : 100) : 0; }
    powerModeChanged(m);
  }
  ["hltEl", "wortPump", "bkEl"].forEach(id => { a[id].failed = null; });
}
/* the power editor edits the setting its button named when it opened; if a step or ALL OFF changes the mode, that
   setting is no longer the one in use, so the editor closes without sending anything. The new boil kettle's button always
   sets the boil power, so a mode change leaves its box open. */
function powerModeChanged(m) {
  if (M.BKNEW) return;
  if (st.edit && st.edit.kind === "pwr" && st.edit.what !== (m === "auto" ? "boil" : "hand")) {
    st.edit = null;
    note("bk", `The boil kettle switched to ${m.toUpperCase()}, so the button now sets ${m === "auto" ? "the boil power" : "the element's power by hand"}. Nothing was changed.`);
  }
}
function cmdMode(v, m) { send("m:" + v, m, `${M.VNAME[v]} ${m.toUpperCase()}`, () => setMode(v, m)); }
/* every box opens with its number selected, so typing replaces it: otherwise typing 150 into "168.0" gives "150168.0".
   The new boil kettle's boxes do the same, "BOIL" included */
const focusTin = () => setTimeout(() => { if (!root) return; const i = $("#tin"); if (!i) return; i.focus(); i.select(); }, 0);
function cmdTgtOpen(v) {
  const V = st.v[v], pw = bkNew(v);
  st.edit = {v, kind: "tgt", val: pw ? bkHoldT() ?? boilFrom() : V.sv ?? (DEMO_MODE ? (v === "bk" ? 210.2 : v === "mt" ? 149.0 : V.own ?? 168.0) : M.START[v])};
  renderAll(); focusTin();
}
/* the new boil kettle's BOIL AT, in the power box: the boil point, Boil_Threshold (set_boil_at) */
function cmdBatOpen() { st.edit = {v: "bk", kind: "bat", val: boilFrom()}; renderAll(); focusTin(); }
function cmdTgtStep(d) {
  const e = st.edit;
  /* the new boil kettle's target: BOIL sits just above the highest hold, so − from BOIL gives 206.5 or 205.6 */
  if (bkNew(e.v) && e.kind === "tgt") {
    const edge = bkLetGo();
    if (e.val >= edge) { if (d > 0) return; e.val = edge; }
    e.val = Math.round((e.val + d) * 10) / 10;
    if (e.val >= edge) e.val = boilFrom();
  } else e.val = Math.round((e.val + d) * 10) / 10;
  renderAll();
}
function cmdTgtBoil() { st.edit.val = boilFrom(); renderAll(); }
function cmdTgtSet() {
  const {v, val, kind} = st.edit;
  if (kind === "bat") return cmdBatSet(val);
  if (bkNew(v)) return cmdBkTgtSet(val);
  const [lo, hi] = M.LIMITS;
  if (!(val >= lo && val <= hi)) { note(v, `Enter a target between ${lo} and ${hi} ${M.U}.`); return; }
  st.edit = null; st.notes[v] = "";
  if (!DEMO_MODE) return liveTarget(v, val);
  send("t:" + v, "set", `${M.VNAME[v]} target ${val.toFixed(1)} ${M.U}`, () => {
    const had = !noTarget(v);
    st.v[v].sv = val;
    if (v === "hlt") st.v.hlt.own = val;
    if (v === "mt" && st.v.mt.mode === "auto") st.v.hlt.sv = +(val + M.HERMS_DELTA).toFixed(1);
    /* a target for an AUTO that had none: it starts heating if it is below it, and CraftBeerPi takes its warning down */
    if (!had) {
      const hv = st.v.hlt, he = st.a.hltEl;
      if (v === "mt") { he.on = hv.sv > hv.pv; he.pct = he.on ? (hv.sv - hv.pv > 5 ? 100 : 62) : 0; }
      if (v === "hlt") { he.on = val > hv.pv; he.pct = he.on ? (val - hv.pv > 2 ? 100 : 40) : 0; }
    }
    st.v[v].noTgt = 0; st.v[v].warned = false;
    if (st.banner && st.banner.notgt === v) st.banner = null;
    questionGone(`No target for the ${DEMO.KNAME[v]}`, "no longer needed");
  });
}
/* the new boil kettle's TARGET: SET BOIL sends the boil point as the target, and anything from the boil point less the
   margin up counts as BOIL; a lower temperature is held, as on the HLT. A hold set during the Boil step is honoured and the
   step's timer carries on, so the event says so. Pause wins: a paused element stays off. */
function cmdBkTgtSet(val) {
  const V = st.v.bk, el = st.a.bkEl, B = boilFrom(), boil = val >= bkLetGo(), lo = M.LIMITS[0];
  if (!boil && !(val >= lo)) { note("bk", `Enter a target from ${lo} to ${+(bkLetGo() - 0.1).toFixed(1)} ${M.U}, or press BOIL.`); return; }
  const T = boil ? B : val, r = st.recipe, auto = V.mode === "auto";
  st.edit = null; st.notes.bk = "";
  if (V.sv === T) { renderAll(); return; }
  const inBoil = r && r.state === "running" && M.RECIPE.steps[r.cur].boil;
  const cav = [!boil && auto && inBoil ? "it holds instead of boiling; the Boil step's timer carries on" : "", auto && el.paused ? "the heat stays paused" : ""].filter(Boolean).join("; ");
  const label = `${M.VNAME.bk} target ${boil ? "BOIL" : `${T.toFixed(1)} ${M.U}`}`;
  if (!DEMO_MODE) return liveTarget("bk", T, label, cav);
  send("t:bk", "set", label, () => { const was = bkHolding(); V.sv = T; bkRetarget(was); }, cav);
}
/* BOIL AT: where full power gives way to the boil power (190-212 °F, 88-100 °C, as BoilPower takes it; above the boiling
   point the wort may never get there). A target at BOIL moves with it, so raising the boil point never turns BOIL into a
   hold (BoilPower does the same). */
function cmdBatSet(val) {
  const [lo, hi] = M.U === "°C" ? [88, 100] : [190, 212];
  if (!(val >= lo && val <= hi)) {
    note("bk", val > hi ? `Above ${hi} ${M.U} the wort may never count as boiling, and the element would stay at full power. Enter ${hi} ${M.U} or less.` : `Enter a boil temperature from ${lo} to ${hi} ${M.U}.`);
    return;
  }
  const V = st.v.bk, el = st.a.bkEl, was = boilFrom(), ho = bkHoldT();
  st.edit = null; st.notes.bk = "";
  if (val === was) { renderAll(); return; }
  const label = `${M.VNAME.bk} boils at ${val.toFixed(1)} ${M.U} (was ${was.toFixed(1)} ${M.U})`;
  const cav = ho != null ? `not used while it holds ${+ho.toFixed(1)} ${M.U}` : "";
  if (!DEMO_MODE) return liveBoilAt(val, was, label, cav);
  send("t:bk", "set", label, () => {
    V.boilAt = val;
    if (ho != null) return;
    V.sv = val;
    if (V.mode !== "auto") return;
    V.latched = V.pv >= val || (!!V.latched && (V.keep === false || V.pv >= val - margin()));
    if (!el.paused) { el.on = true; el.pct = V.latched ? V.bp : 100; }
  }, cav);
}
/* set_boil_power: kept in the kettle's Boil_Power setting, so it can be set at any time, also during a recipe; AUTO uses it
   at its next control decision (every 2 s) once the kettle is at or above the boil threshold. With an older BoilPower, in
   MANUAL the button sets the element's own level instead (set_power), which it runs at when it is on by hand; the new boil
   kettle's always sets the boil power. */
function cmdPwrOpen() {
  const boil = !!M.BKNEW || st.v.bk.mode === "auto";
  st.edit = {v: "bk", kind: "pwr", what: boil ? "boil" : "hand", val: boil ? (bkHand() ? handLvl() : st.v.bk.bp) : st.a.bkEl.lvl};
  renderAll(); focusTin();
}
function cmdPwrStep(d) { st.edit.val = Math.min(100, Math.max(0, st.edit.val + d)); renderAll(); }
function cmdPwrSet() {
  const {what, val} = st.edit, boil = what === "boil", V = st.v.bk, el = st.a.bkEl, was = boil ? (bkHand() ? handLvl() : V.bp) : el.lvl;
  if (!(Number.isInteger(val) && val >= 0 && val <= 100)) { note("bk", `Enter a ${boil ? "boil power" : "power"} from 0 to 100 %.`); return; }
  st.edit = null; st.notes.bk = "";
  if (val === was) { renderAll(); return; }
  /* when the new level isn't in use yet, the event says when it will be, so an OUT that doesn't move isn't taken for a
     failure. In the new MANUAL the boil power is what the element heats at by hand, so it is in use at once while it heats */
  const ho = bkHoldT();
  const cav = M.BKNEW ? (V.mode !== "auto" ? (M.BKHAND ? (el.on ? "" : "used when you heat by hand") : "kept for the boil in AUTO")
      : bkHolding() ? `not used while it holds ${+ho.toFixed(1)} ${M.U}`
      : el.paused ? "used when the heat carries on" : bkLatched() ? "" : `used once it boils at ${boilTh()} ${M.U}, full power until then`)
    : boil ? (V.mode === "auto" && V.pv >= boilFrom() ? "" : `used from ${boilTh()} ${M.U}, full power until then`)
    : (el.on ? "" : "used when you switch the element on");
  const label = boil ? `Boil power ${val} % (was ${was} %)` : `Boil element by hand ${val} % (was ${was} %)`;
  if (!DEMO_MODE) return livePower(boil, val, was, label, cav);
  send("p:bk", "set", label, () => {
    if (boil) { V.bp = val; if (V.mode === "auto" && el.on && bkHoldT() == null && (M.BKNEW ? bkLatched() : V.pv >= boilFrom())) el.pct = val; if (bkHand() && el.on) el.pct = val; }
    else { el.lvl = val; if (V.mode !== "auto" && el.on) el.pct = val; }
  }, cav);
}
/* the boil power's one-tap steps, −5 % −1 % +1 % +5 %: sent at once, no SET. The same set_boil_power as the box; a tap that
   would go past 0 or 100 % stops there (2 % − 5 → 0 %), and only at 0 or 100 % itself is the button refused. The wait is
   kept under the step ("-5", "-1", "1", "5"), so only the button pressed shows it. In the new MANUAL they step from the
   level shown, the element's own, which set_boil_power keeps in step with the boil power */
function cmdNudge(d) {
  const V = st.v.bk, el = st.a.bkEl, hand = bkHand(), was = hand ? handLvl() : V.bp, val = Math.min(100, Math.max(0, was + d));
  if (val === was) return;
  const cav = hand ? (el.on ? "" : "used when you heat by hand") : el.paused ? "used when the heat carries on" : bkLatched() ? "" : `used once it boils at ${boilTh()} ${M.U}, full power until then`;
  const label = `Boil power ${val} % (was ${was} %)`;
  if (!DEMO_MODE) return livePower(true, val, was, label, cav, String(d));
  send("p:bk", String(d), label, () => {
    V.bp = val;
    if (V.mode === "auto" && el.on && bkLatched()) el.pct = val;
    if (hand && el.on) el.pct = val;
  }, cav);
}
/* KEEP BOILING: set_keep_boiling, kept in the kettle's Keep_Boiling setting, so it can be set in any mode and stays as set.
   Ticking it while BoilPower holds the boil power more than the margin below the boil point lets go of the boil at once:
   full power until it boils again. A hold doesn't use it. */
function cmdKeep() {
  const V = st.v.bk, el = st.a.bkEl, want = V.keep === false, far = bkLatched() && V.pv < boilFrom() - margin(), ho = bkHoldT();
  const cav = V.mode !== "auto" ? "kept for the boil in AUTO" : bkHolding() ? `not used while it holds ${+ho.toFixed(1)} ${M.U}`
    : el.paused ? "used when the heat carries on"
    : want ? (far ? "full power until it boils" : bkLatched() ? `back to full power if it falls to ${bkLetGo()} ${M.U}` : "")
    : bkLatched() ? "the boil power only, even below a boil" : "full power until it boils, then the boil power only";
  const label = `Keep boiling ${want ? "on" : "off"}`;
  if (!DEMO_MODE) return liveKeep(want, label, cav);
  send("k:bk", want ? "on" : "off", label, () => {
    V.keep = want;
    if (want && far) { V.latched = false; if (el.on) el.pct = 100; }
  }, cav);
}
/* the pause, for a boil-over: the element goes off and AUTO, the recipe and the boil power carry on. BoilPower does it with
   set_paused(Paused="Yes"), and "No" carries on; it refuses unless AUTO runs. Carrying on picks up where AUTO is: the boil
   power while boiling, full power below the boil, a hold's own power. */
function cmdPause(on) {
  const el = st.a.bkEl, V = st.v.bk, label = `${M.ACT.bkEl.name} ${on ? "paused" : "heating again"}`;
  if (!DEMO_MODE) return livePause(on, label);
  send("a:bkEl", on ? "pause" : "resume", label, () => {
    el.failed = null;
    if (on) { el.paused = true; el.pausedAt = st.t; el.on = false; el.pct = 0; return; }
    endPause();
    /* a hold's PID kept what it had built up through the pause (it stops building up while paused) */
    const ho = bkHoldT(), p = ho != null ? holdOut(ho, V.pv, !!M.BKNEW) : bkLatched() ? V.bp : 100;
    el.on = p > 0; el.pct = p;
  });
}
/* the new boil kettle, after its target changes while AUTO runs: BOIL heats at full power until the boil point, then at the
   boil power; a hold's PID sets the power, none once the wort is well above it. was: it was holding before the change, so
   its PID carries on with what it had built up; from BOIL a hold starts a new one. A paused element stays off. (Demo.) */
function bkRetarget(was = false) {
  const V = st.v.bk, el = st.a.bkEl, ho = bkHoldT();
  if (V.mode !== "auto") return;
  V.latched = ho == null && V.pv >= boilFrom();
  if (el.paused) return;
  const p = ho == null ? (V.latched ? V.bp : 100) : holdOut(ho, V.pv, M.BKNEW ? was : el.on);
  el.on = p > 0; el.pct = p;
}
/* a recipe step sets its kettle's target. With the new BoilPower the Boil step sets the boil kettle's target to BOIL (the
   boil point), so a hold left from the day before can't stop a boil. (Demo.) */
function stepTarget(s) {
  const pw = bkNew(s.k), was = pw && bkHolding();
  /* the strike water step sets the HLT's to what it heats it to, its strike less the cut (bsTo) */
  st.v[s.k].sv = pw && s.boil ? boilFrom() : swCutStep(s) ? bsTo(s) : s.temp;
  if (st.v[s.k].mode !== "auto") setMode(s.k, "auto");
  else if (s.k === "mt") { st.v.hlt.sv = +(s.temp + M.HERMS_DELTA).toFixed(1); hermsHeat(); wortAsk(); }
  else if (pw) bkRetarget(was);
}
function stepStart(i) {
  const r = st.recipe, s = M.RECIPE.steps[i], was = M.RECIPE.steps[r.cur], moved = was && i !== r.cur;
  /* a SpargeStep ending: the HLT's AUTO off. Only its timer running out also puts the HLT's target to 0
     (SpargeStep.on_timer_done); NEXT STEP leaves it */
  if (moved && was.type === "SpargeStep") {
    if (st.v.hlt.mode === "auto") setMode("hlt", "manual");
    if (was.min && r.left === 0) st.v.hlt.sv = null;
    r.started = false; r.hoses = [];
    if (st.banner && st.banner.sparge) { st.banner = null; questionGone(was.n, "no longer needed"); }
  }
  /* a NotificationStep's question goes unanswered as its step ends some other way (NEXT): CraftBeerPi takes it down */
  if (moved && st.banner && st.banner.cmd === "b:done" && st.banner.title === was.n) { st.banner = null; questionGone(was.n, "no longer needed"); }
  /* BrewStart ending once it has heated the strike water (bsHeat): as the strike water step, by Next once the water is
     moved (or NEXT STEP before), it switches the HLT's AUTO off. LOG says so, then the next step's start, after the
     press's own line */
  const bsHot = moved && was.type === "BrewStart" ? r.bsHeat : null;
  if (bsHot) {
    if (st.v.hlt.mode === "auto") setMode("hlt", "manual");
    r.bsHeat = null;
    soon(() => {
      logEvent(`${was.n} finished, HLT AUTO off`, "by recipe", "");
      logEvent(`${s.n} started${s.temp != null ? `, ${kettleWord(s.k)} target ${bsTo(s).toFixed(1)} ${M.U}` : ""}`, "by recipe", "");
    });
  }
  /* on to the boil kettle: the mash tun's AUTO, and a mash step's HERMS with it, has done its work */
  if (s.k === "bk") { st.fill.bk = true; if (st.v.mt.mode === "auto") setMode("mt", "manual"); }
  /* the runoff over (the hltpump extension): as the last step named for the runoff ends, by NEXT here or its
     time up, CraftBeerPi switches the HLT pump off and leaves the wort pump to finish draining the mash tun. Its
     information notification, a list (the step has ended; the HLT pump is off; the wort pump, where it runs, keeps
     draining the mash tun), goes in LOG as CraftBeerPi's notifications do on the screen */
  if (moved && collectsWort(was) && !collectsWort(s) && st.a.hltPump.on) {
    const wort = st.a.wortPump.on;
    setActor("hltPump", false);
    soon(() => logEvent(`HLT pump: ${was.n} has ended.\nHLT pump is off.${wort ? "\nWort pump keeps running to drain the mash tun." : ""}`, "from CraftBeerPi", ""));
  }
  r.cur = i; r.left = (s.min || 0) * 60; r.adds = []; r.wait = null;
  /* the boil waits for the brewer (CONFIRM_BEFORE_BOIL, as on the rig): nothing is active, so nothing heats, and the
     wort pump, if it runs, goes on draining the mash tun. The step says WAITING FOR YOU, as the live screen shows it. Its
     prompt goes in the event line in CraftBeerPi's words, as there */
  if (s.boil) {
    const q = DEMO.boilHoldBanner(s);
    Object.assign(r, {held: true, state: "ready", wait: WAITING_FOR_YOU});
    st.banner = q;
    soon(() => logEvent(`${q.title}: ${q.text}`, "waiting for you", "wait"));
    return;
  }
  if (st.hist) st.hist.steps.push([st.t, i + 1]);
  if (s.k === "bk") st.fill.mtLiq = false;
  if (s.type === "SpargeStep") { r.started = false; spargeBegin(s); return; }
  if (s.type === "BrewStart") { swWaitBegin(s); return; }
  if (s.temp != null) {
    stepTarget(s);
    /* the strike water step on the HLT says HEATING, then asks for the water to be moved; on to the mash tun from it,
       or from BrewStart once it has held the water for the move, the water is there (the strike water box's moments).
       From BrewStart skipped while it still heats, the tun is empty */
    if (s.k === "hlt" && s.type === "MashInStep") swHeating(s);
    else if (st.swd && moved && s.k === "mt" && ((was.k === "hlt" && was.type === "MashInStep") || bsHot === "holding")) swMovedIn(s);
  }
  /* a NotificationStep asks a moment after it starts, in its own words; NEXT STEP, CraftBeerPi's label, answers it */
  else if (s.note) {
    st.banner = {tone: "prompt", title: s.n, text: s.note, act: "NEXT STEP", cmd: "b:done"};
    soon(() => logEvent(`${s.n}: ${s.note}`, "waiting for you", "wait"));
  }
}
/* the brewer starts the held boil, with START THE BOIL or a held START (BoilStep._runoff_over): the runoff
   is over, so CraftBeerPi switches the wort pump and the HLT pump off, whichever run, once a brew, and says so; then the
   boil kettle's AUTO, heating to the boil before the step's timer starts. (Demo.) */
function boilStart() {
  const r = st.recipe, s = M.RECIPE.steps[r.cur], off = [];
  if (st.banner && st.banner.boilHold) st.banner = null;
  /* answered, with START THE BOIL or a held START here. CraftBeerPi takes its question down as "withdrawn" when the boil
     is started some other way than its button, so the screen counts its own START too */
  questionGone(s.n);
  [["wortPump", "the wort pump"], ["hltPump", "the HLT pump"]].forEach(([id, w]) => { if (st.a[id].on) { setActor(id, false); off.push(w); } });
  st.fill.mtLiq = false;
  if (st.v.mt.mode === "auto") setMode("mt", "manual");
  if (st.hist) st.hist.steps.push([st.t, r.cur + 1]);
  stepTarget(s);
  Object.assign(r, {held: false, state: "running", wait: st.v.bk.pv < boilFrom()});
  /* the step's line first, then what CraftBeerPi says as it starts: the screen logs a step's change before the words it
     sets going (observe) */
  soon(() => {
    logEvent(DEMO.boilStartLine(s, boilFrom()), "by recipe", "");
    if (off.length) {
      const w = off.join(" and ");
      logEvent(`${s.n}: ${w[0].toUpperCase()}${w.slice(1)} ${off.length > 1 ? "are" : "is"} off, so you can move ${off.length > 1 ? "their" : "its"} hoses.`, "from CraftBeerPi", "");
    }
  });
}
/* a SpargeStep switches a pump off for the brewer to move its hoses, once a run of the step (_hose_off): the
   wort pump as the step starts, the HLT pump as the water gets there. A Stop and Start never stops one the brewer has
   since started. CraftBeerPi says so only in the prompt's words. (Demo.) */
function spargeHose(which) {
  const r = st.recipe, id = which === "hlt" ? "hltPump" : "wortPump";
  r.hoses = r.hoses || [];
  if (r.hoses.includes(which)) return;
  r.hoses.push(which);
  if (st.a[id].on) setActor(id, false);
}
/* what CraftBeerPi says as a command takes effect (its notifications, a step's start, a prompt) reaches the screen just
   after the command's own "confirmed", so it comes out on top. (Demo.) */
function soon(f) { timers.push(setTimeout(() => { f(); renderAll(); }, 300)); }
/* a SpargeStep starting, or starting again after a Stop (SpargeStep.on_start): the mash tun's AUTO off, so its HERMS and
   the wort pump stop. Until "Sparge started" has been pressed, the HLT goes on its own AUTO at the step's temperature,
   HEATING until the water is there, when the step asks; after it, a Start carries on and doesn't heat again */
function spargeBegin(s) {
  const r = st.recipe, i = r.cur;
  if (st.v.mt.mode === "auto") setMode("mt", "manual");
  if (r.started) { r.wait = null; return; }
  /* its hoses go over from recirculating to the runoff */
  spargeHose("wort");
  st.v.hlt.sv = st.v.hlt.own = s.temp;
  if (st.v.hlt.mode !== "auto") setMode("hlt", "auto");
  r.wait = "HEATING";
  if (st.v.hlt.pv < s.temp) return;
  /* the water is already there: the step's next look (within a brewing second) finds it, switches the HLT pump off for
     its hose to go over to the mash tun, and asks */
  timers.push(setTimeout(() => {
    if (st.recipe !== r || r.cur !== i || r.state !== "running" || r.started) return;
    spargeHose("hlt");
    r.wait = WAITING_FOR_YOU; st.banner = DEMO.spargeBanner(s.temp, st.a);
    logEvent(`${st.banner.title}: ${st.banner.text}`, "waiting for you", "wait");
    renderAll();
  }, 600));
}
/* ---------- the strike water, in the demo (the mockup's stand-in for CraftBeerPi's helper) ----------
   st.swd holds the moment's numbers as the mockup keeps them (its st.sw); strike-demo.js makes CraftBeerPi's state from
   them (st.sw) each time the screen is drawn. CraftBeerPi works USE out in SW_WORK_S here, as the mockup does */
const SW_WORK_S = 30;
const swDemoSteps = () => Object.assign({S: M.RECIPE.steps}, SWD.swSteps(M.RECIPE.steps));
/* CraftBeerPi working USE out again, as a number it works from has changed (why: "vol", "grain", "room"). For the
   numbers its answer was worked out from it has nothing to do, nor for those its work failed on: a grain temperature
   put right, back to the last answer's numbers, has that answer hold again at once */
function swRework(why) {
  const now = SWD.swNow(st, M), d = st.swd;
  if (d.failed && SWD.swSameIn(now, d.failed.for)) return;
  d.failed = null;
  if (!now || SWD.swSameIn(now, d.has)) { d.work = null; return; }
  d.work = {since: st.t, why};
}
/* its answer comes: the figures for the numbers as they are now, and which unmeasured numbers would raise USE most
   SW_LEVER_S later (lvAt) */
function swWorked() {
  const now = SWD.swNow(st, M);
  st.swd.has = now ? {...now, lvAt: st.t + SWD.SW_LEVER_S} : null; st.swd.work = null; st.swd.at = st.t;
  st.sw = SWD.strikeState(st, M);
  renderAll();
}
/* USE or BACK TO, as CraftBeerPi applies it: the strike water step's temperature, BrewStart's while it is next or waits,
   and while the strike water step heats or holds the water (BrewStart heating included) the HLT's target; by hand the
   HLT's target alone */
function swSet(t) {
  const r = st.recipe, {S, bi, si} = swDemoSteps(), H = st.v.hlt, he = st.a.hltEl, run = r.state === "running";
  const heatTo = (x = t) => { he.on = x > H.pv; he.pct = he.on ? (x - H.pv > 2 ? 100 : 40) : 0; };
  if (si < 0) { H.sv = H.own = t; if (H.mode === "auto") heatTo(); return; }
  S[si].temp = t;
  if (bi >= 0 && r.cur <= bi) S[bi].temp = t;
  /* the step heating or holding the water: BrewStart once it heats (bsHeat), or the strike water step on the HLT. The
     HLT's target is what it heats to, BrewStart's strike less the cut (bsTo) */
  const hs = r.cur === bi && r.bsHeat ? S[bi] : r.cur === si && si !== bi ? S[si] : null;
  if (run && hs) {
    const x = bsTo(hs);
    H.sv = H.own = x; heatTo(x);
    if (st.banner && st.banner.title === hs.n) { st.banner = null; questionGone(hs.n, "no longer needed"); }
    if (hs.type === "BrewStart") bsHeating(hs); else swHeating(hs);
  } else if (run && r.cur === bi && bsWaits()) r.wait = `STARTS ${tod(bsHeatAt(S[bi], H.pv))}`;
}
/* the strike water step heats until the water is half a degree short of what it heats it to (bsTo), then asks for it to
   be moved (its Notification; with none of its own, MashInStep's), and holds it */
function swHeating(s) {
  const r = st.recipe, ask = s.note || DEMO.MASHIN_ASK;
  if (st.v.hlt.pv < bsTo(s) - 0.5) { r.wait = true; return; }
  r.wait = WAITING_FOR_YOU;
  soon(() => { st.banner = {tone: "prompt", title: s.n, text: ask, act: "NEXT STEP", cmd: "b:done"}; logEvent(`${s.n}: ${ask}`, "waiting for you", "wait"); });
}
/* BrewStart, started. With a time to come it heats nothing yet, and waits for the time its plan works out: with Ready
   by, as early as heating the water needs; with Start at, the time itself (bsHeatAt). With no time, or one that has
   passed, it heats as soon as it starts (r.bsNow), a time that has passed said in LOG (bsPassedWords). A Ready by too
   soon to wait for heats at once too, saying when the water will be ready (bsDueLine). Ready by without the element's
   power can't plan: it waits, asking for the power or HEAT NOW (bsNoWattsAsk) */
function swWaitBegin(s) {
  const r = st.recipe, pv = st.v.hlt.pv;
  r.bsHeat = null; r.bsNow = false;
  if (!bsAhead(s)) {
    r.bsNow = true;
    if (bsAt(s) != null) soon(() => logEvent(`${s.n}: ${bsPassedWords(s)}`, "from CraftBeerPi", ""));
    bsHeat(s);
    return;
  }
  /* Ready by without the element's power can't plan: it waits for the power, asking in Brew Day's words */
  if (bsKind(s) !== "start" && !(s.watts > 0)) { r.wait = WAITING_FOR_YOU; soon(() => bsNoWattsAsk(s)); return; }
  const go = bsHeatAt(s, pv);
  if (go <= st.t) { soon(() => bsDueSay(s, pv)); bsHeat(s); return; }
  r.wait = `STARTS ${tod(go)}`;
  soon(() => logEvent(bsPlanLine(s, pv), "from CraftBeerPi", ""));
}
/* a Ready by too soon to wait for, at START: BrewStart heats at once and says when the water will be ready
   (bsDueLine). Later than its time, that waits in the title bar for OK, as live (logAlert's BS_LATE); on time, LOG
   only */
function bsDueSay(s, pv) {
  const line = bsDueLine(s, pv), text = line.slice(s.n.length + 2), late = BS_LATE.test(text);
  logEvent(line, "from CraftBeerPi", late ? "wait" : "");
  if (!late) return;
  st.banner = {tone: "prompt", cbpi: true, title: s.n, text, act: "OK", cmd: "b:ok"};
  say(`${s.n}. ${text}`, true);
}
/* BrewStart's words as it starts with a time that has passed: it heats at once, and says so in LOG only
   (notify_passed_heats_now) */
const bsPassedWords = s => `${todS(bsTime(s))}${(d => d != null ? ` ${dShort(d)}` : "")(bsDayOf(s))} has passed, so the water heats now.`;
/* HEAT NOW, in the recipe column while BrewStart waits for its time, or on its question (no element power): BrewStart's
   HeatNow heats the HLT at once (bsHeat), its time dropped for this run, and says so in its words (notify_heat_now) */
function bsGoHot(s) {
  st.recipe.bsNow = true;
  soon(() => logEvent(`${s.n}: Heating the ${DEMO.KNAME[s.k]} to ${bsTo(s).toFixed(1)} °F now.`, "from CraftBeerPi", ""));
  bsHeat(s);
}
/* a BrewStart time dropped for this brew by START NOW, in LOG's words: "ready by 7:00 AM Sat" */
const bsTimeSays = s => `${bsKind(s) === "start" ? "start at" : "ready by"} ${todS(bsTime(s))}${(d => d != null ? ` ${dShort(d)}` : "")(bsDayOf(s))}`;
/* Ready by without the element's power (design/brewday "Strike follow-ups", 4), in the demo. Saved with SET: CraftBeerPi's
   warning in Brew Day's words, which waits for OK. After START: BrewStart's question, its button ALL SETTINGS, which
   opens Brew Steps at this step, not NEXT STEP, which would move on with the water cold. Once the power is saved there,
   BrewStart plans the heating again and the question goes (bsWattsSaved). Live, the same words come by the code
   BrewStart sends with its own (no_watts: logAlert, liveRecipe, liveBanner) */
function bsNoWattsSaved(s) {
  st.banner = {tone: "prompt", cbpi: true, title: s.n, text: BS_NOWATTS_SAVED, act: "OK", cmd: "b:ok"};
  logEvent(`${s.n}: ${BS_NOWATTS_SAVED}`, "from CraftBeerPi", "wait");
  say(`${s.n}. ${BS_NOWATTS_SAVED}`);
}
function bsNoWattsAsk(s) {
  st.banner = DEMO.bsNoWattsBanner(s);
  logEvent(`${s.n}: ${BS_NOWATTS_ASK}`, "waiting for you", "wait");
  say(`${s.n}. ${BS_NOWATTS_ASK}`, true);
}
/* the element's power saved in this step's Element box on Brew Steps (the demo saves SW_WATTS): BrewStart's question
   goes and, started, it plans the heating at once, as a new time does while it waits: STARTS on its row and its plan
   in LOG. The caller draws the screen */
function bsWattsSaved() {
  const bi = bsIdx(), s = bi >= 0 ? M.RECIPE.steps[bi] : null, r = st.recipe;
  if (!s || s.watts > 0) return;
  s.watts = DEMO.SW_WATTS;
  if (st.banner && st.banner.nowatts && st.banner.title === s.n) { st.banner = null; questionGone(s.n, "no longer needed"); }
  if (r && r.state === "running" && r.cur === bi && !r.bsHeat) {
    const pv = st.v.hlt.pv;
    r.wait = `STARTS ${tod(bsHeatAt(s, pv))}`;
    logEvent(bsPlanLine(s, pv), "from CraftBeerPi", "");
  }
}
/* ALL SETTINGS from BrewStart's question: Brew Steps at its settings, where its Element box is. The demo says so, and
   has the power saved there 3 s on */
function bsWattsGo() {
  const bi = bsIdx(), s = bi >= 0 ? M.RECIPE.steps[bi] : null;
  if (!DEMO_MODE) {
    renderAll();
    return go(s && s.id != null ? `/step/${encodeURIComponent(s.id)}` : "/mashprofile", {from: "brewday", bsadd: false});
  }
  toast(`Mockup: this opens Brew Steps at ${(s || {n: HSW}).n}'s settings, with its Element box. Here the power is saved 3 s on.`);
  timers.push(setTimeout(() => { if (st) { bsWattsSaved(); renderAll(); } }, 3000));
}
/* BrewStart (1.3.0) with Ready by, at its heating start: it heats the HLT itself to its own temperature, the strike
   water's, on the HLT's AUTO, with the HLT pump on as the brew morning has it, and stays the current step (bsHeat:
   "heating", then "holding"). Its line in LOG comes just after what set it going */
function bsHeat(s) {
  const H = st.v.hlt, he = st.a.hltEl;
  st.recipe.bsHeat = "heating";
  stepTarget(s);
  /* what the HLT heats to: the strike less CraftBeerPi's cut (bsTo) */
  const t = bsTo(s);
  H.sv = H.own = t;
  he.on = t > H.pv; he.pct = he.on ? (t - H.pv > 2 ? 100 : 40) : 0;
  if (!st.a.hltPump.on) setActor("hltPump", true);
  soon(() => logEvent(`${s.n}: heating, HLT target ${t.toFixed(1)} °F`, "by recipe", ""));
  bsHeating(s);
}
/* BrewStart heating: HEATING until the water is half a degree short of what it heats to, as the strike water step
   counts it. Then, as the strike water step, it holds the water and asks in the title bar for it to be moved, until
   Next (cmdBanner, stepStart) */
function bsHeating(s) {
  const r = st.recipe;
  if (st.v.hlt.pv < bsTo(s) - 0.5) { r.wait = true; r.bsHeat = "heating"; return; }
  r.wait = WAITING_FOR_YOU; r.bsHeat = "holding";
  soon(() => {
    const ask = bsHoldWords(bsTo(s), M.U, DEMO.KNAME.mt);
    st.banner = {tone: "prompt", title: s.n, text: ask, act: "NEXT STEP", cmd: "b:done"};
    logEvent(`${s.n}: ${ask}`, "waiting for you", "wait");
    say(`${s.n}. ${ask}`, true);
  });
}
/* when the demo's BrewStart goes on to the heating: with Start at, at its time; with Ready by, as early as heating the
   water at pv to what it heats to needs (swStartAt) */
const bsHeatAt = (s, pv) => bsKind(s) === "start" ? bsAt(s) : DEMO.swStartAt(bsTo(s), pv, bsAt(s));
/* BrewStart's own words for a time on the demo's clock (format_start), the time by the clock's setting:
   "Sat Nov 21, 7:00 AM" */
function bsFmt(t) { const d = dayDate(dayOf(t)); return `${tcase(DOW[d.getUTCDay()])} ${tcase(MON3[d.getUTCMonth()])} ${d.getUTCDate()}, ${tod(t)}`; }
/* BrewStart's notification as it plans, in its words, titled with its step's name as BrewStart titles its notices: Ready
   by's (notify_ready_scheduled), as swPlanLine says it for 07:00, for any time; Start at's (notify_scheduled) */
function bsPlanLine(s, pv) {
  if (bsKind(s) === "start") return `${s.n}: Brew start scheduled for ${bsFmt(bsAt(s))}`;
  const to = bsTo(s);
  return `${s.n}: Ready by ${bsFmt(bsAt(s))}: heating starts about ${bsFmt(bsHeatAt(s, pv))}. ${pv.toFixed(1)} °F to ${to.toFixed(1)} °F takes about ${Math.round((to - pv) / DEMO.SW_RATE)} min, plus ${DEMO.SW_SPARE} min spare.`;
}
/* BrewStart's notification for a new time taken while it waits (change_time's notify_time_changed): the time it had,
   then its plan as above */
const bsChangedLine = (s, pv, was) => `${s.n}: Time changed, was ${bsFmt(was)}. ${bsPlanLine(s, pv).slice(s.n.length + 2)}`;
/* BrewStart's notification as a ready time too soon to wait for makes it start heating at once (_due_message): on time
   if heating the water from pv, without the spare minutes, still makes it; else when the water will be ready, later
   than its time (notify_ready_late, 1.3.0.post18) */
function bsDueLine(s, pv) {
  const at = bsAt(s), heat = (bsTo(s) - pv) / DEMO.SW_RATE, eta = st.t + Math.round(heat * 60);
  return eta <= at ? `${s.n}: Time to heat - the water should be ready by ${bsFmt(at)}.`
    : `${s.n}: Heating now. The water will be ready about ${tod(Math.round(eta / 60) * 60)}, later than the ${todS(bsTime(s))} you set.`;
}
/* the demo's ADD AS STEP 1 answered: Heat strike water, a BrewStart, in as step 1, on the HLT with its element, heating
   the recipe's water to BeerSmith's strike (bsNewTemp); every step after it moves down one. Its water is a figure the
   check is worked out from, so CraftBeerPi works it out again */
function bsAdd(B, hm, date) {
  const vol = bsNewWater().vol;
  M.RECIPE.steps.unshift({n: HSW, type: "BrewStart", k: "hlt", kind: B.kind, ready: B.kind === "ready" ? hm : null, start: B.kind === "start" ? hm : null,
    date, temp: bsNewTemp(), vol, watts: DEMO.SW_WATTS});
  st.bsOpen = false; st.bs = null;
  if (st.swd) swRework(Math.abs((vol ?? 0) - (st.swd.vol ?? 0)) >= 0.05 ? "vol" : "grain");
  if (B.then === "all") return bsAllGo(B);
  bsBack("row");
}
/* the strike water moved and Next pressed: the water is in the mash tun. It came through the coil, so the Mash Tun's
   probe, at the coil's outlet, reads it: at the rest or above, MashIn on the Mash Tun asks for the malt at once, and its
   pump stops for the dough-in (Stop_Pump_At_Strike), so the probe reads the HLT's water. Below the rest, the coil
   brings it up first */
function swMovedIn(s) {
  const r = st.recipe, {S, si} = swDemoSteps(), T = si >= 0 ? bsTo(S[si]) : st.v.hlt.sv;
  st.fill.mtLiq = true;
  if (T == null) return;
  st.v.mt.pv = +T.toFixed(1);
  if (st.v.mt.pv < s.temp - 0.5) { r.wait = true; return; }
  r.wait = WAITING_FOR_YOU; setActor("wortPump", false); wortAskGone("no longer needed"); hermsHeat();
  soon(() => { st.v.mt.pv = +(st.v.hlt.pv - 0.1).toFixed(1); st.banner = {tone: "prompt", title: s.n, text: DEMO.MALT_ASK, act: "NEXT STEP", cmd: "b:done"}; logEvent(`${s.n}: ${DEMO.MALT_ASK}`, "waiting for you", "wait"); });
}
/* START, or START NOW (now): START NOW drops step 1 Heat strike water's time for this brew in the same command as the
   start, so BrewStart, starting with no time, heats at once. One command, so a start that fails drops nothing */
function cmdStart(force, cav = "", now = false) {
  st.confirmReset = false; st.confirmUnload = false;
  /* a recipe not begun is checked first (pbRun); START ANYWAY, or the check passed, comes back here with force */
  if (!force && pbFresh()) return pbRun(now);
  const drop = force ? !!st.pbNow : now;
  send("r:start", "start", "Recipe started", () => {
    st.pbNow = false;
    /* held before the boil, START starts the boil, as START THE BOIL does */
    if (st.recipe.held) return boilStart();
    const r = st.recipe, s = M.RECIPE.steps[r.cur], fresh = r.state === "ready";
    if (drop && fresh && s.type === "BrewStart" && bsTime(s)) {
      logEvent(`${s.n}: start now, ${bsTimeSays(s)} dropped`, "confirmed", "ok");
      Object.assign(s, {kind: bsKind(s), ready: null, start: null, date: null});
    }
    if (fresh && st.hist) st.hist.steps.push([st.t, r.cur + 1]);
    r.state = "running";
    if (s.type === "SpargeStep") spargeBegin(s);
    /* BrewStart started again after a STOP once it had begun heating carries on heating, as its time has passed */
    else if (s.type === "BrewStart") { if (r.bsHeat) bsHeat(s); else swWaitBegin(s); }
    else if (s.temp != null) { stepTarget(s); if (s.k === "hlt" && s.type === "MashInStep") swHeating(s); }
    /* a recipe started from its first step puts the boil power back to the usual power (Usual_Boil_Power). A change made
       later that day, before or during the boil, is kept for the boil, and doesn't carry over to the next brew day */
    const V = st.v.bk;
    if (M.BKNEW && fresh && V.usual != null && V.bp !== V.usual) {
      const was = V.bp; V.bp = V.usual;
      timers.push(setTimeout(() => { logEvent(`Boil power back to your usual ${V.usual} % (was ${was} %)`, "by recipe", ""); renderAll(); }, 300));
    }
  }, cav);
}
function cmdStop() {
  st.confirmNext = false; st.confirmReset = false; st.confirmUnload = false;
  send("r:stop", "stop", "Recipe stopped", () => {
    const k = M.RECIPE.steps[st.recipe.cur].k;
    st.recipe.state = "stopped";
    if (st.v[k].mode === "auto") setMode(k, "manual");
    /* a SpargeStep's "Sparge started" question is taken down when the step stops, and asked again when it starts */
    if (st.banner && st.banner.sparge) { st.banner = null; st.recipe.wait = null; questionGone(M.RECIPE.steps[st.recipe.cur].n, "no longer needed"); }
  });
}
function cmdNextYes() {
  const r = st.recipe, nx = M.RECIPE.steps[r.cur + 1];
  st.confirmNext = false;
  send("r:next", "next", `Skipped to ${nx.n}`, () => { stepStart(r.cur + 1); if (!r.held) r.state = "running"; });
}
/* RESET TO STEP 1: CraftBeerPi's reset (POST /step2/reset). Every step back to not started, the time a step had run and
   what the steps kept about this brew forgotten, its questions taken down: their lines say "no longer needed". It
   switches nothing. The recipe stays loaded, back at step 1, waiting for START. The graphs lose their step marks, which
   CraftBeerPi forgets too, and DAY goes back to the last 8 hours, as with no recipe begun */
function cmdReset() {
  st.confirmReset = false;
  send("r:reset", "reset", "Recipe reset to step 1", () => {
    const q = new Set(brewQuestions());
    q.forEach(t => questionGone(t, "no longer needed"));
    if (st.banner && brewAsks(q, st.banner)) st.banner = null;
    st.recipe = {state: "ready", cur: 0, left: 0, adds: []};
    st.finished = false;
    if (st.hist) { st.hist.steps = []; st.hist.start = st.t - 8 * 3600; }
  });
}
/* UNLOAD on a recipe not begun, at once; on one begun, the question first (unloadAskHTML). Greyed, the press says why
   before it gets here (explain). Opening the question closes the column's other questions and boxes, as RESET's does */
function cmdUnload() {
  const u = unloadRule();
  if (u.why) return;
  Object.assign(st, {confirmNext: false, confirmReset: false, pbOpen: false, cmpOpen: false, rbOpen: false, swOpen: false, swVol: null, swGrain: null, bsOpen: false, bs: null});
  if (u.ask) { st.confirmUnload = true; return renderAll(); }
  (DEMO_MODE ? cmdUnloadGo : liveUnload)();
}
/* UNLOAD, or the question's UNLOAD: CraftBeerPi empties the brew steps and takes down the brew's questions, whose lines
   say "no longer needed". Kettles, pumps and timers stay as they are. The column goes back to brewing by hand, with
   the recipe book's LOAD to have the recipe back as the Recipe Book keeps it (swAsSaved). The graphs lose their step
   marks, as with a reset */
function cmdUnloadGo() {
  st.confirmUnload = false;
  send("r:unload", "unload", `${M.RECIPE.name} unloaded · brewing by hand`, () => {
    const q = new Set(brewQuestions());
    q.forEach(t => questionGone(t, "no longer needed"));
    if (st.banner && (brewAsks(q, st.banner) || st.banner.cmd === "r:unload-yes")) st.banner = null;
    if (st.swd && !st.swd.hand) swAsSaved();
    st.recipe = null; st.finished = false; st.pbOpen = false; st.cmpOpen = false; st.rbOpen = false;
    if (st.hist) { st.hist.steps = []; st.hist.start = st.t - 8 * 3600; }
  });
}
/* the demo's Recipe Book keeps Test Recipe v5 as it was saved: its strike water at the rest's 126 °F, BrewStart's 15 gal,
   Ready by 07:00 the next day and no grain temperature of its own. What this brew changed since loading (USE's figure,
   the HLT's water, the grain's temperature, BrewStart's time and where the grain spent the night) isn't kept, so LOAD
   brings the recipe back as saved, the grain is asked again, and the strike water helper starts a new day for it */
function swAsSaved() {
  const {S, bi, si} = swDemoSteps();
  if (si >= 0) S[si].temp = DEMO.SW_PLAN0;
  if (bi >= 0) Object.assign(S[bi], {temp: DEMO.SW_PLAN0, vol: DEMO.SW_VOL0, grain: null, where: null, ready: "07:00", start: null, date: dateOf(dayOf(st.t) + 1)});
  Object.assign(st.swd, {plan: DEMO.SW_PLAN0, was: null, vol: DEMO.SW_VOL0, grain: null, work: null, failed: null});
  st.swd.has = SWD.swNow(st, M);
}
function cmdBanner(x) {
  if (x === "added") send("b", "x", "Hop Alert answered: Added", () => { questionGone("Hop Alert"); st.banner = null; if (st.recipe) st.recipe.adds[0] = "done"; });
  else if (x === "boil") send("b", "x", `${M.RECIPE.steps[st.recipe.cur].n} answered: Start the boil`, boilStart);
  /* the lid reminder's DONE (BoilStep's LidAlert): CraftBeerPi takes it down; set by hand, the drawing now shows the
     mister open, as the brew needs it */
  else if (x === "lid") send("b", "x", `${DEMO.LID_Q.title} answered: Done`, () => { questionGone(DEMO.LID_Q.title); st.banner = null; st.lidDone = true; });
  /* the reminder to turn a hand-set mister off, once the boil kettle has cooled below the cut-off: answered, the drawing
     shows it closed */
  else if (x === "lidoff") send("b", "x", `${DEMO.OFF_Q.title} answered: Done`, () => { questionGone(DEMO.OFF_Q.title); st.banner = null; st.offWait = false; st.ssOff = true; });
  /* START PUMP on CraftBeerPi's question for the wort pump: the pump runs, and the mash tun's HERMS heats through the
     coil */
  else if (x === "pump") {
    const q = st.banner;
    if (!q || !q.pump) return renderAll();
    send("b", "x", `${q.title} answered: Start pump`, () => { wortAskGone("answered"); setActor("wortPump", true); if (st.v.mt.mode === "auto") hermsHeat(); });
  }
  else if (x === "done") {
    const s = M.RECIPE.steps[st.recipe.cur];
    /* a question waiting behind this one (the turn-off reminder, after the boil) comes up once it is answered */
    send("b", "x", `${s.n} answered: Next Step`, () => { questionGone(s.n); st.banner = null; stepStart(st.recipe.cur + 1); if (st.offWait && !st.banner) st.banner = DEMO.offBanner(); });
  }
  /* the SpargeStep's "Sparge started": its timer starts (or it runs until NEXT STEP), the HLT's AUTO goes off, and the
     drawing goes over to the runoff */
  else if (x === "sparge") {
    const s = M.RECIPE.steps[st.recipe.cur];
    send("b", "x", spargeStartedLine(s), () => {
      const r = st.recipe;
      questionGone(s.n);
      st.banner = null; r.wait = null; r.started = true;
      if (st.v.hlt.mode === "auto") setMode("hlt", "manual");
      /* CraftBeerPi says what it did, in its words, just after the press's own line (SpargeStep._start_sparge): the HLT's
         AUTO off, when the step heated the sparge water, and the timer's end on the brewing clock, when it has one */
      const said = [s.temp > 0 ? "HLT is off." : "",
        s.min ? `The sparge timer ends ~${tod(st.t + s.min * 60)}.` : ""].filter(Boolean).join(" ");
      if (said) timers.push(setTimeout(() => { logEvent(`${s.n}: ${said}`, "from CraftBeerPi", ""); renderAll(); }, 300));
    });
  }
  /* OK on CraftBeerPi's own warning or error, one without buttons (cbpi): it goes from every screen's title bar, and its
     lines say "seen", a warning's in the plain colour, an error's still red.
     No line of its own. (Demo; live, liveOk.) */
  else if (st.banner && st.banner.cbpi) { seenLines(`${st.banner.title}: ${st.banner.text}`); st.banner = null; renderAll(); }
  /* OK on a reminder whose OK CraftBeerPi runs, such as the two that ask for the mash pH (phAck) */
  else if (x === "ack") phAck();
  /* OK: the rest timer's alarm, or a warning that waits for one (no target, a forgotten pause) */
  else { if (st.banner) questionGone(st.banner.title); st.banner = null; renderAll(); }
}
const spargeStartedLine = s => `${s.n}: sparge started, ${s.min ? `${s.min} min timer started` : "until NEXT STEP"}`;
/* ---------- the mash pH for BrewScribe (design/brewday/PH-ENTRY.md) ----------
   The two reminders that ask for the mash pH take the reading here, for BrewScribe's brew log, without a trip to its
   page. Brew Day keeps no list of them: BrewScribe names them in its answer to GET /brewscribe/api/brew-day/readings,
   asked as a reminder shows, as its box opens, and every 15 real seconds while one it names is up, with its open log,
   the stage and vessel each reading goes to, and the reading standing there now. Such a reminder gets RECORD pH, its main
   answer, at the right end, with OK, the lesser one, to its left. RECORD pH opens the pH box under the reminder; SAVE
   sends the reading (POST /brewscribe/api/brew-day/readings), then closes the reminder as OK does. While BrewScribe can't
   take a reading (no log open, the vessel unclear) RECORD pH is greyed and says why; where BrewScribe isn't installed
   (404), or doesn't answer, there is none. st.scribe is Brew Day's copy of BrewScribe's last answer, and st.scribeSeen the
   reminder it was for: in the demo the moment's own banner, live CraftBeerPi's notification id, as the title bar is
   drawn afresh from CraftBeerPi's list each time. In the demo st.bscribe is BrewScribe, holding what its answer says, and
   st.scribeMock what a moment has BrewScribe or CraftBeerPi do: refuse a SAVE, not answer it, or save it and lose the
   answer (post); not answer an OK (ack); not answer the GET (get); and the entries BrewScribe has saved from Brew Day
   (ids). Live, an OK on such a reminder that gets no answer turns OK red, "tap to try again", with the reminder still up,
   rather than raising the title bar's alarm in the reminder's place.
   Every other BrewScribe reminder that asks for a reading (design/brewday/READINGS-ENTRY.md; BrewScribe's contract,
   draft 5) gets the same, the pH box made general: RECORD with a word for what its box takes, and the readings box
   (rdHTML), titled with the stage. Brew Day shows only the readings it knows, whole (rdClean): a reminder BrewScribe
   doesn't name, or names with nothing Brew Day can show, keeps its OK alone, as before */
const PH_WAIT = "Waiting for BrewScribe to answer.";
const PH_ASK = 15; // real seconds between asks while such a reminder is up, as often as BrewScribe's own page asks
const EXT_ICON = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M5 1.8H2.4a.6.6 0 0 0-.6.6v7.2c0 .3.3.6.6.6h7.2c.3 0 .6-.3.6-.6V7M7.2 1.8h3v3M10.2 1.8 5.6 6.4"/></svg>';
const PHONE = window.matchMedia("(max-width:700px)");
const phCopy = o => o == null ? null : JSON.parse(JSON.stringify(o));
/* a new entry's id, in lower case as BrewScribe keeps it: crypto.randomUUID only exists on a secure page (https or
   localhost), which the rig's address isn't, so otherwise a version 4 UUID from crypto.getRandomValues */
function phUUID() {
  if (window.crypto && typeof crypto.randomUUID === "function") { try { return crypto.randomUUID(); } catch (_) { /* not a secure page */ } }
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  const h = Array.from(b, x => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
/* the reminder an answer of BrewScribe's is kept for: the demo's banner itself; live, CraftBeerPi's notification id. A
   timer's alarm and the screen's own alarms have none */
const phWho = x => !x ? null : DEMO_MODE ? x : x.pid != null ? String(x.pid) : null;
const phTitle = x => x.rawTitle != null ? x.rawTitle : x.title;
/* the demo: BrewScribe as the moment has it, none with ?brewscribe=none, where CraftBeerPi answers 404. Brew Day had its
   answer before the moment, as it asked when the reminder went up; a moment can give it an older copy (bscribeSeen) */
function phLoad() {
  if (opts.brewscribe === "none") st.bscribe = null;
  else if (st.bscribe === undefined) st.bscribe = DEMO.scribeDay();
  st.scribeMock = Object.assign({post: [], ack: [], get: null, ids: {}}, st.scribeMock);
  const seen = st.bscribe && st.bscribeSeen !== undefined ? st.bscribeSeen : st.bscribe;
  delete st.bscribeSeen;
  Object.assign(st, {scribe: rdClean(phCopy(seen)), scribeSeen: st.banner, scribeTried: st.banner, scribeAsking: null, scribeAt: Date.now(), scribePosts: [], ph: null, phSent: null, rdSent: null, adSent: null});
}
/* live: nothing from BrewScribe yet. phMine: the reminders this screen answered (OK or SAVE), so one gone for that isn't
   taken for one answered on another screen; phAckFailed: those whose OK got no answer; adPin: resolved step_id for
   addition reminders that arrived without step_id so an earlier reminder is never relabelled */
function phInit() {
  Object.assign(st, {scribe: null, scribeSeen: null, scribeTried: null, scribeAsking: null, scribeAt: 0,
    adScribe: null, adSeen: null, adTried: null, adAsking: null, adAt: 0, adPin: new Map(),
    ph: null, phSent: null, rdSent: null, adSent: null, phMine: new Set(), phAckFailed: new Set()});
}
/* the reminder in the title bar, if BrewScribe takes a reading or addition for it that Brew Day can show: BrewScribe's
   answer since it showed, its entry for the reminder, and the readings or additions */
function phOffer(x = st.banner) {
  const who = phWho(x);
  if (!x || who == null) return null;
  if (AD_KINDS.test(x.kind || "")) {
    const A = DEMO_MODE ? st.scribe : st.adScribe, seen = DEMO_MODE ? st.scribeSeen : st.adSeen;
    return A && seen === who ? adOffer(x, A) : null;
  }
  const A = st.scribe;
  if (!A || !Array.isArray(A.reminders) || st.scribeSeen !== who) return null;
  const rem = A.reminders.find(r => r && r.title === phTitle(x)), rds = rem ? rem.readings : [];
  if (!rds.length) return null;
  return rds.every(r => r.kind === "ph") ? {A, rem, rd: rds[0], ph: true} : {A, rem, rd: rds[0], rds, ph: false};
}
/* the open box's offer: Brew Day's newest copy for the reminder it was opened from, while that reminder is still the one
   in the title bar and its readings/additions are still of the box's kind; else the copy it opened with */
function phOwn() {
  const P = st.ph, o = phOffer();
  if (!P) return null;
  return o && phTitle(st.banner) === P.title && !!o.ph === !!(P.o && P.o.ph) && !!o.add === !!(P.o && P.o.add) && (!o.add || o.kind === P.o.kind) ? o : P.o;
}
/* why BrewScribe can't take a reading, in its words, and the small line under RECORD pH that says so */
const phCant = o => !o.A.log ? {why: o.A.why_not || DEMO.PH_NOLOG, small: "no BrewScribe log"}
  : o.rem.vessel_problem ? {why: `${o.rem.vessel_problem} Record it on BrewScribe's page.`, small: "on BrewScribe's page"} : null;
const phUnit = A => A.temperature_unit === "f" ? "°F" : A.temperature_unit === "c" ? "°C" : null;
/* where the keys start: the recipe's target, else 5.40; the sample's at a cooled sample's usual temperature */
const phFrom = rd => rd.target != null && Number.isFinite(+rd.target) ? +rd.target : 5.4;
const phTFrom = A => A.temperature_unit === "c" ? 20 : 68;
const phDec = rd => Number.isInteger(rd.decimals) && rd.decimals >= 0 && rd.decimals <= 4 ? rd.decimals : 2;
/* the sample's temperature is asked only where the reminder's own words ask for it, and only with a unit to give it in */
const phTemp = o => o.rd.sample_temperature === "asked" && !!phUnit(o.A);
/* a figure as typed, "5.42" or "5,42", to dec decimals; null while it isn't one */
function phNum(txt, dec) {
  const s = String(txt || "").trim().replace(",", ".");
  if (!/^-?(\d+(\.\d*)?|\.\d+)$/.test(s)) return null;
  const f = 10 ** dec;
  return Math.round(parseFloat(s) * f) / f;
}
/* the reminder's two answers (bannerHTML): OK, the lesser one, then RECORD at the right end (RECORD pH for the pH box,
   else its word for the readings box, rdRecWord), its small line saying what BrewScribe has for that stage. Both wait
   while SAVE does, and with no connection, as every command does. Greyed while BrewScribe can't take a reading, RECORD
   says why when tapped, unless its box is open, which it then closes. An OK that got no answer shows it failed, as a
   failed command's button does, until it is pressed again */
function phActsHTML(x, o) {
  const P = st.ph, open = !!(P && P.open), cant = phCant(o), sending = st.pend.b;
  const wait = st.link === "lost" ? PAUSED : st.pend.ph === "post" ? PH_WAIT : st.pend.ph || sending ? WAIT : "";
  const failed = !!x.ackFailed && !sending;
  const passive = !o.add || DEMO_MODE || adCanClose(x);
  const left = passive
    ? b(`act sec${failed ? " failed" : ""}`, sending ? "SENDING…" : "OK", failed ? "tap to try again" : "", {cmd: DEMO_MODE ? (o.add ? "b:ack" : x.cmd) : "ph:ack", why: wait, label: failed ? `OK: ${x.title} didn't close. Tap to try again` : ""})
    : (x.acts || []).map(y => b("act sec", sending && (x.acts.length === 1 || sending === y.dir || sending === y.cmd) ? "SENDING…" : esc(y.label), y.hold && !sending ? "hold to start" : "", {cmd: y.cmd, why: wait, hold: y.hold})).join("");
  const small = cant ? cant.small : o.add ? esc(adRecSmall(o)) : !o.ph ? esc(rdRecSmall(o)) : o.rd.saved ? `${esc(o.rd.saved.text)} recorded` : "for BrewScribe";
  return left + b("act phrec", o.add ? adRecWord(o) : o.ph ? "RECORD pH" : rdRecWord(o), small, {cmd: "ph:open", why: wait || (open || !cant ? "" : cant.why), expanded: open, controls: "ph-box"});
}
/* why SAVE waits or is greyed: no connection, a command on its way, BrewScribe unable to take a reading, no reading yet,
   a figure outside what BrewScribe accepts, or a sample's temperature that isn't a figure (the readings box: rdSaveWhy) */
function phSaveWhy(o) {
  if (o.add) return adSaveWhy(o);
  if (!o.ph) return rdSaveWhy(o);
  const P = st.ph, rd = o.rd, dec = phDec(rd), v = phNum(P.txt, dec), cant = phCant(o), E = rdExtras(o);
  if (st.link === "lost") return PAUSED;
  if (st.pend.ph) return st.pend.ph === "post" ? PH_WAIT : WAIT;
  if (st.pend.b) return WAIT;
  if (cant) return cant.why;
  if (E.bad) return E.bad;
  if (v == null && !E.list.length) return "Give a pH first.";
  if (v != null && (v < rd.min || v > rd.max)) return `pH is between ${rd.min} and ${rd.max}: check the figure.`;
  if (phTemp(o) && P.ttxt.trim() && phNum(P.ttxt, 1) == null) return "The sample temperature isn't a figure: check it, or leave it empty.";
  return "";
}
/* SAVE names the figure it sends, "SAVE pH 5.42", or "SAVE pH – –" while there is none */
function phGoHTML(o) {
  if (o.add) return adGoHTML(o);
  if (!o.ph) return rdGoHTML(o);
  const dec = phDec(o.rd), v = phNum(st.ph.txt, dec), E = rdExtras(o), m = E.list.length;
  const label = st.pend.ph ? "SAVING…" : m === 0 ? `SAVE pH ${v == null ? "– –" : v.toFixed(dec)}`
    : v == null ? `SAVE ${m} ${m === 1 ? "ADDITION" : "ADDITIONS"}` : `SAVE ${1 + m} ITEMS`;
  const small = v == null && !o.rd.saved && m > 0 ? "the reminder stays for the pH" : "closes the reminder too";
  return b("cmdbtn phgo", label, small, {cmd: "ph:save", why: phSaveWhy(o)});
}
/* a sample outside a cooled sample's usual range is questioned as it is set, in a line read before SAVE; SAVE still
   saves it */
function phWarm(o) {
  const U = phUnit(o.A), u = o.rd.sample_usual, t = phNum(st.ph.ttxt, 1);
  if (!phTemp(o) || !u || t == null || (t >= u.min && t <= u.max)) return "";
  return `${t.toFixed(1)} ${U} is too ${t > u.max ? "warm" : "cold"} for a cooled sample (${u.min}–${u.max} ${U}). Check it.`;
}
/* the pH box: MASH pH set into its top edge; for BrewScribe's log, the stage and vessel; what BrewScribe has for the
   stage already, without its time, which is the real clock's (The One Clock Rule); the pH's figure and its quick
   adjustment (phRowHTML), with the recipe's target at the right; the sample's temperature where the reminder asks for it; the
   line for what went wrong; SAVE and CANCEL; and a quiet way to BrewScribe's page instead. While SAVE waits, everything
   in it waits too. Any other reminder has the readings box (rdHTML) or addition box (adBoxHTML) */
function phHTML() {
  const P = st.ph, o = phOwn();
  if (o.add) return adBoxHTML(o);
  if (!o.ph) return rdHTML(o);
  const {A, rem, rd} = o, dec = phDec(rd), U = phUnit(A), tg = rd.target != null && Number.isFinite(+rd.target);
  const why = st.pend.ph ? (st.pend.ph === "post" ? PH_WAIT : WAIT) : "", dis = why ? ` aria-disabled="true" data-why="${esc(why)}"` : "", ro = why ? " readonly" : "";
  const pH = `<div class="phsec"><p class="phlab"><label for="phin" id="ph-l">pH</label>${tg ? `<span class="phtgt" id="ph-tg">recipe target ${+rd.target}</span>` : ""}</p>`
    + phRowHTML("ph-l", `<input id="phin" inputmode="decimal" autocomplete="off" maxlength="6" value="${esc(P.txt)}" aria-describedby="${tg ? "ph-tg " : ""}ph-h"${ro}>`, phAdj("phin", "v", phFig(o, "v"), P.txt, "pH", why))
    + `<p class="phhelp" id="ph-h">From the meter, to ${dec} decimals.</p></div>`;
  const temp = !phTemp(o) ? "" : `<div class="phsec"><p class="phlab"><label for="phtin" id="pht-l">Sample temperature, ${U}</label></p>`
    + phRowHTML("pht-l", `<input id="phtin" inputmode="decimal" autocomplete="off" maxlength="6" value="${esc(P.ttxt)}" aria-describedby="pht-h phw"${ro}>`, phAdj("phtin", "t", phFig(o, "t"), P.ttxt, "Sample temperature", why))
    + `<p class="phhelp" id="pht-h">Optional: the sample's temperature, if you took it.</p><p class="phwarm" id="phw">${esc(phWarm(o))}</p></div>`;
  const E = rdExtras(o), v = phNum(P.txt, dec), allTexts = (v != null ? [`pH ${v.toFixed(dec)}`] : []).concat(E.list.map(e => e.text));
  return `<h2 class="pht" id="ph-t">MASH pH</h2><p class="phfor">For BrewScribe's log: ${esc(rem.stage_name)}${rem.vessel ? `, ${esc(rem.vessel)}` : ""}.</p>`
    + (rd.saved ? `<p class="phhad">BrewScribe has ${esc(rd.saved.text)} for ${esc(rem.stage_name)}. A new reading is kept too, as the latest.</p>` : "")
    + `<div class="phmid">${pH}${temp}${rdExtrasHTML(o, why, dis, ro)}</div>`
    + (allTexts.length > 1 ? `<p class="rdsaves" id="rd-saves" data-live>${esc(`Saves ${rdJoin(allTexts)}.`)}</p>` : "")
    + `<p class="note" id="ph-note">${esc(st.notes.ph || P.err || "")}</p>`
    + `<div class="phact">${phGoHTML(o)}${b("cmdbtn", "CANCEL", "", {cmd: "ph:x", why})}</div>`
    + b("phpage", `ON BREWSCRIBE'S PAGE${EXT_ICON}<span class="sr"> (opens ${esc(rem.stage_name)} in BrewScribe's tab)</span>`, "", {cmd: "ph:page", why});
}
/* a figure's row: its box at the left, then its quick adjustment (phAdj); where the box is narrow, the adjustment goes
   under the figure (brewday.css) */
const phRowHTML = (labId, input, adj) => `<div class="phrow" role="group" aria-labelledby="${labId}"><div class="phrin">${input}${adj}</div></div>`;
/* a figure's quick adjustment, as BrewScribe's page has one: − and + by the figure's finest step (pH .01, SG .001, °Bx
   and °P .1, a volume to its decimals, a temperature 1°) either side of a slider over the figure's usual range,
   widened to take in where − and + start and a figure typed. While no figure is given (the SG's "1.0" alone included),
   the slider's thumb sits hollow where − and + start. Moved, it sets the figure as − and + do (phSlide); it follows
   what's typed as the box is drawn again in place (phDraw). Greyed with the rest of the box while SAVE waits. It
   carries data-rk, not data-k, so Enter and SAVE pass it by; id: the figure's box's, with "-rng" */
function phAdj(id, k, F, txt, label, why) {
  const R = phRng(F, txt), dis = why ? ` aria-disabled="true" data-why="${esc(why)}"` : "", n = F.nudge, deg = F.temp ? (n === 1 ? " degree" : " degrees") : "";
  const key = d => `<button type="button" data-cmd="ph:step:${k}:${d * n}" aria-label="${d < 0 ? "Down" : "Up"} ${n}${deg}"${dis}>${d < 0 ? "−" : "+"}</button>`;
  return `<div class="phadj">${key(-1)}<input type="range" class="phrng${R.empty ? " unentered" : ""}" id="${id}-rng" data-rk="${k}" min="${R.min}" max="${R.max}" step="${n}" value="${R.value}" aria-label="${esc(label)} quick adjustment" aria-valuetext="${esc(R.said)}"${why ? " disabled" : ""}>${key(1)}</div>`;
}
/* the slider for a figure as typed: its range (BrewScribe's usual one for the reading; from an older BrewScribe without
   it, where − and + start), where its thumb sits, and what a screen reader hears */
function phRng(F, txt) {
  const v = phNum(txt, F.dec), U = F.usual, u = U && Number.isFinite(U.min) && Number.isFinite(U.max) ? U : {min: F.from, max: F.from};
  return {min: Math.min(u.min, F.from, v ?? Infinity), max: Math.max(u.max, F.from, v ?? -Infinity), value: v ?? F.from, empty: v == null,
    said: v == null ? "No reading entered. Use this slider or the − and + buttons to choose a value." : F.unit === "pH" ? `pH ${v.toFixed(F.dec)}` : `${v.toFixed(F.dec)} ${F.unit}`};
}
/* a figure in either box, by its key: the pH box's pH (v) and sample (t) as the readings box has them (rdField) */
function phFig(o, k) {
  if (o.add) return adField(o, k);
  if (!o.ph) return rdField(o, k);
  const rd = o.rd, dec = phDec(rd);
  return k === "v" ? {rd, dec, min: rd.min, max: rd.max, from: phFrom(rd), usual: rd.usual, nudge: 10 ** -dec, unit: "pH", name: "pH"}
    : {rd, dec: 1, min: -Infinity, max: Infinity, from: phTFrom(o.A), usual: phTUsual(rd, o.A), nudge: 1, unit: phUnit(o.A), temp: true};
}
/* a sample's usual temperatures, BrewScribe's for the reading, else a cooled sample's */
const phTUsual = (rd, A) => rd && rd.sample_usual ? rd.sample_usual : A.temperature_unit === "c" ? {min: 10, max: 35} : {min: 50, max: 95};
/* a slider moved: the figure to its decimals, as − and + set it, the box drawn again in place, so the thumb stays under
   the finger; SAVE and the lines under the figures follow */
function phSlide(el) {
  const P = st.ph, o = P && phOwn(), k = el.dataset.rk;
  if (!o || st.pend.ph || (!o.ph && !P.f)) return;
  const s = o.add && k.startsWith("aa") ? adText(+el.value, adField(o, k).unit) : (+el.value).toFixed(phFig(o, k).dec);
  rdPut(P, k, s);
  if (k === "g") P.sg = null;
  phDraw();
}
/* the box drawn again in place (morph), so what has focus in it keeps it, a typed figure's caret included, then fitted
   under the reminder */
function phDraw() {
  const box = $("#ph-box"), P = st.ph, o = P && phOwn(), own = o && o !== P.o ? o : null;
  if (!box) return;
  if (!(P && P.open && (own || st.pend.ph))) { if (!box.hidden) { box.hidden = true; box.innerHTML = ""; } return; }
  if (own) P.o = own;
  morph(box, phHTML());
  box.hidden = false;
  phFit(); sgAlign();
}
/* from 701 px wide the box drops under the reminder, right-aligned to its right edge and clear of it (MASH pH sits in
   the box's top edge), kept inside the window; where the window is too short for it, its middle scrolls. On a phone it
   is in the page under the reminder (brewday.css) */
function phFit() {
  const box = root && $("#ph-box");
  if (!box || box.hidden) return;
  const mid = box.querySelector(".phmid");
  box.style.top = box.style.right = "";
  if (mid) mid.style.maxHeight = "";
  if (PHONE.matches || !box.offsetParent) return;
  const P = box.offsetParent.getBoundingClientRect(), B = $("#banner").getBoundingClientRect(), W = document.documentElement.clientWidth;
  let right = P.right - B.right;
  box.style.top = `${Math.round(B.bottom - P.top + 14)}px`;
  box.style.right = `${right}px`;
  const r = box.getBoundingClientRect();
  if (r.left < 8) right -= 8 - r.left; else if (r.right > W - 8) right += r.right - (W - 8);
  box.style.right = `${right}px`;
  const over = r.bottom - (window.innerHeight - 8);
  if (over > 0 && mid) mid.style.maxHeight = `${Math.max(120, mid.getBoundingClientRect().height - over)}px`;
}
/* as each reminder shows, Brew Day asks BrewScribe about it (phAsk). The box goes with its reminder, answered here or
   elsewhere or taken down, unless its SAVE is on its way; answered on another screen, it says so (phOther). Live, while
   the connection is lost the title bar says so in the reminder's place: what was typed stays, and the box comes back
   with its reminder */
function phCheck() {
  if (!st || !("scribe" in st)) return;
  const x = st.banner, who = phWho(x), isAd = !!(x && AD_KINDS.test(x.kind || ""));
  if (who != null && x.tone === "prompt" && x.timer == null && st.link !== "lost") {
    if (!DEMO_MODE && isAd) { if (st.adSeen !== who && st.adTried !== who) adAsk(); }
    else if (st.scribeSeen !== who && st.scribeTried !== who) phAsk();
  }
  const P = st.ph;
  if (!P || st.pend.ph || (x && phTitle(x) === P.title && phOffer(x))) return;
  if (!DEMO_MODE) {
    if (st.link === "lost") return;
    if (!st.prompts.some(p => String(p.id) === P.pid) && !st.phMine.has(P.pid)) {
      const here = $("#ph-box").contains(document.activeElement) || $("#banner").contains(document.activeElement);
      st.ph = null;
      return phOther({title: P.name}, here);
    }
  }
  st.ph = null;
}
/* GET /brewscribe/api/brew-day/additions (live only). 404 keeps CraftBeerPi's single Added button without error spam;
   status 0 keeps the last answer and retries 15 s later */
function adAsk() {
  if (!scribeOn() || DEMO_MODE) return;
  const x = st.banner, who = phWho(x);
  Object.assign(st, {adAsking: who, adTried: who, adAt: Date.now()});
  const g = gen;
  api.brewDayAdditions().then(res => {
    if (g !== gen || !st || st.adAsking !== who) return;
    if (res.status === 0) { st.adAsking = null; return; }
    st.adAsking = null;
    const was = phView();
    st.adScribe = res.ok ? adClean(res.data) : null;
    st.adSeen = who;
    if (phView() !== was) renderAll();
  });
}
/* GET /brewscribe/api/brew-day/readings. No answer: the screen keeps what BrewScribe said last and asks again 15 s on.
   404, where BrewScribe isn't installed, or any other refusal, is an answer: nothing to offer. The screen is drawn
   again only where what it shows changes. The demo's BrewScribe answers within a second (600 ms), or with the moment's
   get "none" not at all */
function phAsk() {
  if (!scribeOn()) return;
  const x = st.banner, who = phWho(x);
  Object.assign(st, {scribeAsking: who, scribeTried: who, scribeAt: Date.now()});
  const took = A => {
    st.scribeAsking = null;
    const was = phView(), vv = lvVV();
    st.scribe = rdClean(A); st.scribeSeen = who;
    if (phView() !== was || lvVV() !== vv) renderAll();
  };
  if (DEMO_MODE) {
    const none = st.scribeMock.get === "none";
    timers.push(setTimeout(() => {
      if (st.scribeAsking !== who) return;
      if (none) { st.scribeAsking = null; return; }
      took(phCopy(st.bscribe));
    }, none ? 5000 : 600));
    return;
  }
  const g = gen;
  api.brewDayReadings().then(res => {
    if (g !== gen || !st || st.scribeAsking !== who) return;
    if (res.status === 0) { st.scribeAsking = null; return; }
    took(res.ok && res.data && typeof res.data === "object" && Array.isArray(res.data.reminders) ? res.data : null);
  });
}
/* what the screen shows from BrewScribe for the reminder in the title bar */
function phView() {
  const o = phOffer();
  if (!o) return "";
  if (o.add) return JSON.stringify([o.A.log, o.A.why_not, o.A.recipe_link_id, o.rem, o.adds]);
  return JSON.stringify([o.A.log, o.A.why_not, o.A.temperature_unit, o.A.volume_unit, o.A.volume_label, o.rem]);
}
/* and the volumes read in each vessel, while the levels show them */
const lvVV = () => lvMode() && st.scribe ? JSON.stringify(st.scribe.vessel_volumes || []) : "";
/* every real second: while a reminder BrewScribe names is up, or one it hasn't answered for, Brew Day asks again every
   15 s, so a reading or addition saved on BrewScribe's page shows here too. With the levels on, readings are polled
   every 15 s while a recipe is loaded, reminder or not, so a volume typed on BrewScribe's page shows within 15 s */
function phPoll() {
  if (!st || !("scribe" in st) || st.link === "lost" || !scribeOn()) return;
  const x = st.banner, who = phWho(x), isAd = !!(x && AD_KINDS.test(x.kind || ""));
  if (!DEMO_MODE && isAd && who != null && x.tone === "prompt" && x.timer == null && !st.adAsking && !(st.adSeen === who && !phOffer(x))) {
    if (Date.now() - st.adAt >= PH_ASK * 1000) adAsk();
  }
  if (st.scribeAsking) return;
  const rem = who != null && x.tone === "prompt" && x.timer == null && (DEMO_MODE || !isAd) && !(st.scribeSeen === who && !phOffer(x));
  if (!rem && !(lvMode() && M.RECIPE && M.RECIPE.steps.length)) return;
  if (Date.now() - st.scribeAt >= PH_ASK * 1000) phAsk();
}
function phOpen(o = {}) {
  const x = st.banner, f = phOffer(x);
  if (!f || st.pend.ph) return;
  if (st.ph && st.ph.open && !o.moment) return phClose();
  st.logOpen = false; st.notes.ph = "";
  st.ph = {title: phTitle(x), name: x.title, pid: DEMO_MODE ? null : String(x.pid), open: true, txt: o.txt || "", ttxt: o.ttxt || "", err: o.err || "", o: f};
  if (f.ph && Array.isArray(f.rem.treatments) && f.rem.treatments.length) {
    const flds = Object.assign({}, o.f);
    const tr = f.rem.treatments.map((t, i) => {
      if (flds["tr" + i] == null) flds["tr" + i] = t.amount != null ? String(t.amount) : "";
      return {name: t.name, unit: t.unit || "g", inc: !t.saved, saved: t.saved || null};
    });
    Object.assign(st.ph, {f: flds, tr, ys: []});
  }
  if (!f.ph) {
    const g = rdOf(f, "gravity"), flds = Object.assign({}, o.f);
    const tr = Array.isArray(f.rem.treatments) ? f.rem.treatments.map((t, i) => {
      if (flds["tr" + i] == null) flds["tr" + i] = t.amount != null ? String(t.amount) : "";
      return {name: t.name, unit: t.unit || "g", inc: !t.saved, saved: t.saved || null};
    }) : [];
    const ys = Array.isArray(f.rem.yeasts) ? f.rem.yeasts.map((y, i) => {
      if (flds["ys" + i] == null) flds["ys" + i] = y.amount != null ? String(y.amount) : "1";
      if (flds["yt" + i] == null) flds["yt" + i] = "";
      return {name: y.name, unit: y.unit || "packet", text: y.text || y.name, inc: !y.saved, saved: y.saved || null};
    }) : [];
    Object.assign(st.ph, {f: flds, tr, ys, add: (o.add || []).slice(), way: o.way || "levels", pick: o.pick || (g ? rdPair(rdPick(g, null)) : "")});
  }
  if (f.add) adInit(st.ph, f);
  if (o.sent) { if (f.ph) st.phSent = {key: phBody(f).key, id: o.sent}; else st.rdSent = rdSentFor(f, o.sent); }
  if (!DEMO_MODE) { if (f.add) { if (!st.adAsking) adAsk(); } else if (!st.scribeAsking) phAsk(); }
  renderAll();
  /* focus in the first figure with its text selected, once the press is done; for a moment opening it as it loads, once
     the fonts are in, as the mockup's moments have it. A moment's SAVE tapped while greyed says why */
  const go = () => {
    const i = root && (f.ph ? $("#phin") : $(o.focus ? "#" + o.focus : f.add ? "#ph-box .phmid input[data-k^=aa]" : "#ph-box .phmid input"));
    if (i) { i.focus({preventScroll: PHONE.matches}); i.select(); }
    boxInView(root && $("#ph-box"));
    if (o.go) { const s = root && $("#ph-box .phgo"); if (s && s.getAttribute("aria-disabled") === "true") explain(s); }
  };
  if (!o.moment) { timers.push(setTimeout(go, 0)); return; }
  const g = gen;
  if (root) void root.offsetHeight;
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { if (g === gen) go(); });
}
/* CANCEL, Escape and RECORD pH pressed again close the box and keep nothing, focus back on RECORD pH; not while SAVE
   waits, which can't be called back */
function phClose() {
  if (!st.ph || st.pend.ph) return;
  st.ph = null; renderAll();
  timers.push(setTimeout(() => { if (root) $('#banner [data-cmd="ph:open"]')?.focus({preventScroll: true}); }, 0));
}
/* LOG's list and the box, one at a time: LOG opened closes the box, keeping nothing; while its SAVE waits the box only
   steps out of sight, and comes back if BrewScribe doesn't take the reading */
function phLogOpened() { if (st.ph) { if (st.pend.ph) st.ph.open = false; else st.ph = null; } }
/* − and +: .01 from the pH typed, or from the recipe's target, else 5.40, while there is none, kept within what
   BrewScribe accepts; 1° for the sample, from 68 °F. The new figure is said aloud. In the readings box, each figure's
   own (rdStep) */
function phStep(k, d) {
  const P = st.ph, o = P && phOwn();
  if (!o || st.pend.ph || !Number.isFinite(d)) return;
  if (o.add) return adStep(o, k, d);
  if (!o.ph) return rdStep(o, k, d);
  const rd = o.rd, dec = phDec(rd);
  if (k === "v") {
    const f = 10 ** dec;
    P.txt = Math.min(rd.max, Math.max(rd.min, Math.round(((phNum(P.txt, dec) ?? phFrom(rd)) + d) * f) / f)).toFixed(dec);
    say(`pH ${P.txt}`);
  } else {
    P.ttxt = (Math.round(((phNum(P.ttxt, 1) ?? phTFrom(o.A)) + d) * 10) / 10).toFixed(1);
    const w = phWarm(o);
    say(`${P.ttxt} ${phUnit(o.A)}${w ? `. ${w}` : ""}`);
  }
  renderAll();
}
/* what SAVE sends: the reading to its decimals, and the sample's temperature with its unit when one is given. key: its
   content, so the same reading sent again keeps its entry_id */
function phBody(o) {
  const P = st.ph, v = phNum(P.txt, phDec(o.rd)), t = phTemp(o) && P.ttxt.trim() ? phNum(P.ttxt, 1) : null, u = t == null ? null : o.A.temperature_unit;
  const day = o.A.log ? o.A.log.day_id : null, body = {entry_id: null, day_id: day, title: P.title, kind: "ph", value: v};
  if (t != null) Object.assign(body, {temperature: t, temperature_unit: u});
  return {body, key: DEMO.phKey(day, P.title, v, t, u)};
}
/* SAVE: SAVING… at once, everything in the box and both of the reminder's answers waiting. BrewScribe saves it, then the
   reminder closes as OK closes it (phAck). The same reading sent again keeps its entry_id, so BrewScribe never saves it
   twice; a changed one is a new reading, with a new one. The readings box sends draft 5's body (rdBody), each reading
   with its own entry_id */
function phSave() {
  const P = st.ph, x = st.banner, o = phOffer(x);
  if (!P || !o || st.pend.ph || st.pend.b) return;
  const why = phSaveWhy(o);
  if (why) return note("ph", why);
  let body, what = "";
  if (o.ph) {
    const E = rdExtras(o);
    if (E.list.length) {
      const day = o.A.log ? o.A.log.day_id : null, sent = st.rdSent || {}, readings = [];
      const dec = phDec(o.rd), v = phNum(P.txt, dec), t = phTemp(o) && P.ttxt.trim() ? phNum(P.ttxt, 1) : null;
      if (v != null) {
        const send = {kind: "ph", value: v};
        if (t != null && o.A.temperature_unit) { send.temperature = t; send.temperature_unit = o.A.temperature_unit; }
        const key = rdKey(day, P.title, send), id = sent.ph && sent.ph.key === key ? sent.ph.id : phUUID();
        sent.ph = {key, id};
        readings.push(Object.assign({entry_id: id}, send));
      }
      const additions = E.list.map(e => {
        const key = rdKey(day, P.title, e.send), id = sent[e.key] && sent[e.key].key === key ? sent[e.key].id : phUUID();
        sent[e.key] = {key, id};
        return Object.assign({entry_id: id}, e.send);
      });
      st.rdSent = sent;
      body = {day_id: day, title: P.title, readings, additions};
      what = rdJoin((v != null ? [`pH ${v.toFixed(dec)}`] : []).concat(E.list.map(e => e.text)));
    } else {
      const r = phBody(o);
      if (!st.phSent || st.phSent.key !== r.key) st.phSent = {key: r.key, id: phUUID()};
      body = r.body; body.entry_id = st.phSent.id;
    }
  } else ({body, what} = o.add ? adBody(o) : rdBody(o));
  P.err = ""; st.notes.ph = ""; st.pend.ph = "post";
  renderAll();
  phPost(body, (code, res, raw) => phAnswer(code, res, body, x, raw, what));
}
/* POST /brewscribe/api/brew-day/readings or /additions: BrewScribe's answer, or none in 5 s (status 0). The demo's
   BrewScribe answers about half a second on (scribeTake), unless the moment has it refuse ({status, error, reason}),
   not answer ("none"), or save it and lose the answer ("lost") */
function phPost(body, done) {
  if (!DEMO_MODE) {
    const g = gen, req = body.additions && !body.readings ? api.brewDayAddition(body) : api.brewDayReading(body);
    req.then(res => { if (g === gen && st) done(res.status, res.data && typeof res.data === "object" ? res.data : null, res); });
    return;
  }
  st.scribePosts.push(phCopy(body));
  const SM = st.scribeMock, how = SM.post.length ? SM.post.shift() : null;
  if (how === "none" || how === "lost") {
    if (how === "lost") scribeTake(body);
    timers.push(setTimeout(() => done(0, null), 5000));
    return;
  }
  timers.push(setTimeout(() => how ? done(how.status, {error: how.error, reason: how.reason}) : done(...scribeTake(body)), 500));
}
/* the demo's BrewScribe taking a reading, as its call does: the same entry again answers 200 and saves nothing; no log
   open, a log that isn't the open one any more, a vessel it can't tell, or an entry_id saved with other figures are
   refused (409); a value outside its range is a bad request (400). Saved, it is the reading standing in that stage.
   Draft 5's body, with its readings, is rdTake's; additions' batch body is adTake's */
function scribeTake(b) {
  if (b.additions && !b.readings) return adTake(b);
  if (b.readings) return rdTake(b);
  const S = st.bscribe, SM = st.scribeMock;
  if (!S) return [404, null];
  const rem = S.reminders.find(r => r.title === b.title), rd = rem && rem.readings.find(r => r.kind === b.kind);
  if (!rd) return [400, {error: `BrewScribe takes no ${b.kind} reading for ${b.title}`}];
  if (typeof b.value !== "number" || b.value < rd.min || b.value > rd.max) return [400, {error: `pH must be between ${rd.min} and ${rd.max}`}];
  const key = DEMO.phKey(b.day_id, b.title, b.value, b.temperature ?? null, b.temperature_unit ?? null), text = `pH ${b.value.toFixed(rd.decimals)}`;
  const ok = () => ({entry_id: b.entry_id, day_id: b.day_id, stage: rem.stage, vessel: rem.vessel, text: `${text} saved in BrewScribe (${rem.stage_name}, ${rem.vessel})`});
  if (SM.ids[b.entry_id] != null) return SM.ids[b.entry_id] === key ? [200, ok()] : [409, {error: "BrewScribe already has a different reading saved under this one's ID, so this one wasn't saved.", reason: "entry_id_reused"}];
  if (!S.log) return [409, {error: S.why_not, reason: "no_open_log"}];
  if (S.log.day_id !== b.day_id) return [409, {error: "BrewScribe's open log has changed, so this reading wasn't saved. Check BrewScribe's page, then try again.", reason: "log_changed"}];
  if (rem.vessel_problem) return [409, {error: `${rem.vessel_problem} This reading wasn't saved. Record it on BrewScribe's page.`, reason: "vessel_unknown"}];
  SM.ids[b.entry_id] = key;
  rd.saved = {entry_id: b.entry_id, value: b.value, text, occurred_at: new Date().toISOString()};
  return [201, ok()];
}
/* the reminder SAVE was pressed on is still waiting: in the demo the title bar's, live CraftBeerPi's notification */
const phStill = x => DEMO_MODE ? st.banner === x : st.prompts.some(p => String(p.id) === String(x.pid));
/* BrewScribe's answer to SAVE. Saved (201, or 200 for the same entry again): Brew Day's copy has it at once, so RECORD
   says so, and the reminder closes as OK closes it, unless it went on another screen meanwhile, or, from the readings
   box, something it asks for is still to come (rdStays); LOG has BrewScribe's own sentence. Refused, or no answer in
   5 s: nothing closes, the box says why above SAVE, in BrewScribe's words as it sent them, LOG says it failed (what: the
   readings box's words for what it sent), and after a 409 Brew Day asks BrewScribe again */
function phAnswer(code, res, body, x, raw, what = "") {
  const isAdOnly = !!(body.additions && !body.readings);
  const P = st.ph, dec = P && P.o && P.o.ph ? phDec(P.o.rd) : 2, v = body.readings || body.additions ? what : `pH ${body.value.toFixed(dec)}`;
  if (code === 200 || code === 201) {
    phHad(body, res);
    st.phSent = null; st.rdSent = null; st.adSent = null;
    const text = res && typeof res.text === "string" && res.text.trim() ? res.text : `${v} ${isAdOnly ? "recorded" : "saved"} in BrewScribe`;
    if (res && res.gravity_check && typeof res.gravity_check.summary === "string" && res.gravity_check.summary) {
      logEvent(res.gravity_check.summary, res.gravity_check.status === "on_target" ? "on target" : "gravity check", res.gravity_check.status === "on_target" ? "ok" : "wait");
    }
    if (!DEMO_MODE && isAdOnly) adAsk();
    if (!DEMO_MODE && body.readings && body.additions) phAsk();
    if (body.readings && phStill(x) && !rdDone(x)) return rdStays(text);
    if (isAdOnly && phStill(x) && (!adDone(x) || !adCanClose(x))) return rdStays(text);
    if (phStill(x)) { st.pend.ph = "close"; renderAll(); return phAck((closed, w) => phDone(text, x, closed, w), x); }
    return phDone(text, x, null);
  }
  delete st.pend.ph;
  const why = code === 0 ? DEMO.PH_SLOW : (res && typeof res.error === "string" && res.error.trim()) || (isAdOnly ? "BrewScribe didn't record the addition." : "BrewScribe didn't take the reading.");
  logEvent(code === 0 ? `${v} may not be saved in BrewScribe` : `${v} not saved in BrewScribe`, code === 0 ? `failed: ${raw ? failWhy(raw) : "no answer in 5 s"}` : "failed", "bad");
  if (code === 409) { if (!DEMO_MODE && isAdOnly) adAsk(); else phAsk(); }
  if (!P || !phStill(x)) { st.ph = null; renderAll(); return phOther(x); }
  Object.assign(P, {err: why, open: true});
  st.logOpen = false;
  say(why, true);
  renderAll();
}
/* the reading or addition BrewScribe now has, in Brew Day's copy */
function phHad(b, res) {
  if (b.additions && !b.readings) return adHad(b, res);
  if (b.readings) {
    if (res && res.gravity_check && typeof res.gravity_check.summary === "string" && res.gravity_check.summary) {
      st.gravityCheck = Object.assign({at: Date.now()}, res.gravity_check);
    }
    if (!st.scribe) return;
    const said = res && Array.isArray(res.saved) ? res.saved : [];
    const targetRem = st.scribe.reminders.find(m => m.title === b.title);
    if (targetRem && res && res.gravity_check && typeof res.gravity_check.summary === "string") targetRem.gravity_check = res.gravity_check;
    b.readings.forEach(r => {
      try { DEMO.rdApply(st.scribe, b.title, r, lvTaken()); } catch (_) { return; } /* a copy it can't follow waits for the next ask */
      const s = said.find(y => y && y.entry_id === r.entry_id && typeof y.text === "string");
      if (s && r.kind !== "level" && r.kind !== "sparge_water") st.scribe.reminders.forEach(m => m.readings.filter(y => y.kind === r.kind && y.saved && y.saved.entry_id === r.entry_id).forEach(y => { y.saved.text = s.text; }));
    });
    if (targetRem && Array.isArray(b.additions)) {
      b.additions.forEach(a => {
        const s = said.find(y => y && y.entry_id === a.entry_id);
        const list = a.addition_type === "water" ? targetRem.treatments : a.addition_type === "yeast" ? targetRem.yeasts : null;
        const hit = list && list.find(item => !item.saved && item.name.toLowerCase() === String(a.name || "").toLowerCase());
        if (hit) hit.saved = {entry_id: a.entry_id, amount: a.amount, unit: a.unit, text: s && s.text ? s.text : `${a.name} ${a.amount} ${a.unit}`};
      });
    }
    return;
  }
  const rem = st.scribe && st.scribe.reminders.find(r => r.title === b.title), rd = rem && rem.readings.find(r => r.kind === b.kind);
  if (rd) rd.saved = {entry_id: b.entry_id, value: b.value, text: `pH ${b.value.toFixed(phDec(rd))}`, occurred_at: new Date().toISOString()};
}
/* OK on these reminders: CraftBeerPi's own button, which it runs for every screen, so the reminder goes from all of them;
   for BrewScribe's reminder it is also how BrewScribe knows it was seen. SAVE closes the reminder the same way (after,
   told whether it closed and, if not, why). With no answer in 5 s the reminder stays and OK shows it failed, as any
   failed command's button does */
function phAck(after, x = st.banner) {
  if (!DEMO_MODE) return phAckLive(after, x);
  if (!x || st.pend.b) return;
  st.pend.b = "ok"; x.ackFailed = false;
  renderAll();
  const SM = st.scribeMock, fail = SM.ack.length ? SM.ack.shift() === "none" : false;
  timers.push(setTimeout(() => {
    delete st.pend.b;
    const line = `${x.title} answered: ${x.ackWord || "OK"}`;
    if (fail) { x.ackFailed = true; logEvent(line, "failed: no answer in 5 s", "bad"); }
    else { questionGone(x.title); if (st.banner === x) st.banner = null; adAnswered(x); logEvent(line, "confirmed", "ok"); }
    if (after) return after(!fail);
    say(fail ? `${line}: failed, no answer in 5 s. The reminder is still up.` : `${line}: confirmed`, fail);
    renderAll();
  }, fail ? 5000 : 700 + Math.random() * 400));
}
/* live: the reminder's own passive dismiss action (OK or Added). For addition reminders, never auto-press a step-
   advancing button such as Next Step or Start the boil. A 400 means CraftBeerPi no longer waits for it */
async function phAckLive(after, x) {
  const pid = x && x.pid != null ? String(x.pid) : null, p = pid && st.prompts.find(q => String(q.id) === pid);
  if (!p || st.pend.b) { if (after) after(!p); return; }
  const isAd = AD_KINDS.test(x.kind || "");
  const a = isAd ? adPassiveAct(p) : ((p.action || []).find(q => /^ok$/i.test(String(q.label || "").trim())) || p.action[0]);
  if (!a) { if (after) after(null); return; }
  const done = () => { if (opts.removeAlert) opts.removeAlert(p.id); }, g = gen;
  st.phAckFailed.delete(pid); st.phMine.add(pid); answered.add(pid);
  let closed = false, w = "";
  await exec("b", "ok", `${p.title} answered: ${a.label || "OK"}`, () => api.answer(pid, a.id), {
    ok: () => { closed = true; done(); },
    fail: (res, why) => {
      if (res.status === 400) { closed = true; done(); return; }
      w = why;
      answered.delete(pid); st.phMine.delete(pid); st.phAckFailed.add(pid);
    }
  });
  if (after && g === gen && st) after(closed, w);
}
/* SAVE done: the box closes, and BrewScribe's sentence goes in LOG, on top of CraftBeerPi's answer, and is said aloud;
   focus goes to LOG. If OK didn't close the reminder, the reminder stays, with "pH 5.42 recorded" under RECORD pH and
   its failure on OK */
function phDone(text, x, closed, w = "") {
  delete st.pend.ph; st.ph = null;
  logEvent(text, "confirmed", "ok");
  const why = !w || /^no answer/.test(w) ? "OK got no answer in 5 s" : `OK failed, ${w}`;
  say(closed === false ? `${text}. ${x.title} didn't close: ${why}.` : `${text}: confirmed`, closed === false);
  renderAll();
  timers.push(setTimeout(() => { if (root) $("#event .logbtn")?.focus({preventScroll: true}); }, 0));
}
/* the box closed because the reminder was answered on another screen: it says so, and that nothing was sent */
function phOther(x, here = true) {
  const w = `${x.title} was answered on another screen, so nothing was saved here.`;
  toast(w); say(w);
  if (here) timers.push(setTimeout(() => { if (root) $("#event .logbtn")?.focus({preventScroll: true}); }, 0));
}
/* the demo: CraftBeerPi telling this screen the reminder was answered on another (a moment's phElse). Its line says
   "answered" and one line says where; an open box closes, unless its SAVE is on its way, whose answer then decides
   (phAnswer). Live, observe() logs it, and phCheck closes the box */
function phElsewhere() {
  const x = st.banner, P = st.ph;
  if (!x) return;
  const here = $("#ph-box").contains(document.activeElement) || $("#banner").contains(document.activeElement);
  questionGone(x.title); st.banner = null;
  logEvent(`${x.title} answered`, "from another screen", "");
  if (P && !st.pend.ph) { st.ph = null; renderAll(); return phOther(x, here); }
  renderAll();
}
function phCmd(cmd) {
  const [, x, k, d] = cmd.split(":");
  if (x === "open") return phOpen();
  if (x === "x") return phClose();
  if (x === "save") return phSave();
  if (x === "ack") return phAck();
  if (x === "step") return phStep(k, parseFloat(d));
  if (x === "pick") return rdChoose(+k);
  if (x === "unit") return adUnitPick(+k, +d);
  if (x === "out") return adOut(+k);
  if (x === "add") return rdAdd(k);
  if (x === "way") return rdWay();
  if (x === "tr" && st.ph && st.ph.tr && st.ph.tr[+k] && !st.pend.ph) { st.ph.tr[+k].inc = !st.ph.tr[+k].inc; return phDraw(); }
  if (x === "ys" && st.ph && st.ph.ys && st.ph.ys[+k] && !st.pend.ph) { st.ph.ys[+k].inc = !st.ph.ys[+k].inc; return phDraw(); }
  if (x === "page") {
    const o = phOwn() || phOffer();
    if (DEMO_MODE) {
      if (o && o.add) return toast(`Mockup: this opens ${o.rem.stage_name} on BrewScribe's page in BrewScribe's own tab, at its additions (${o.rem.page}).`);
      const what = !o || o.ph ? "pH" : RD_NAME[(rdParts(o).parts[0] || o.rds[0]).kind];
      return toast(`Mockup: this opens ${o ? `${o.rem.stage_name} on BrewScribe's page` : "BrewScribe's page"} in BrewScribe's own tab, with the cursor in its ${what} box${o ? ` (${o.rem.page})` : ""}.`);
    }
    /* that stage in BrewScribe's tab (named "brewscribe", as the BREWSCRIBE tab opens it), ready for the reading or additions */
    const page = o && typeof o.rem.page === "string" && o.rem.page.startsWith("/brewscribe/") ? o.rem.page : "/brewscribe/#now";
    try { window.open(page, "brewscribe"); } catch (_) { /* a blocked window: BREWSCRIBE's tab still opens it */ }
  }
}
/* ---------- every BrewScribe reminder that asks for a reading (design/brewday/READINGS-ENTRY.md) ----------
   The pH box made general. A reminder BrewScribe names with readings other than the mash pH gets RECORD with a word for
   what its box takes (RECORD VOLUME, LEVEL or GRAVITY, or READINGS where two are asked), and the same box under it,
   titled with the stage: a part for each asked reading still to come, the others a "+" away, and one SAVE for them all
   (draft 5's POST, all or nothing, each reading with its own entry_id). Where something asked is still to come after
   SAVE, the reminder stays, its RECORD saying what. Volumes, levels and the sparge water are in BrewScribe's unit
   (volume_unit), never converted, and shown only with one. st.ph holds the pH's figures as the pH box does (txt, ttxt),
   the others' as typed (f: g and gt for the gravity and its sample, vol, lvl, bef and aft for the HLT's levels before
   and after the sparge, spv for the sparge water typed), the gravity's pair (pick), the readings added with "+" (add)
   and the sparge water's way (way: "levels" or "volume"); st.rdSent the entry_id each reading went with */
const RD_VOLS = ["volume", "level", "sparge_water"];
/* each kind in the box's words: "the reminder stays for the gravity", "gravity to come" */
const RD_NAME = {ph: "pH", gravity: "gravity", volume: "volume", level: "level", sparge_water: "sparge water"};
const RD_PLUS = {ph: "+ pH", gravity: "+ GRAVITY", volume: "+ VOLUME", level: "+ LEVEL", sparge_water: "+ SPARGE WATER"};
const rdJoin = DEMO.rdJoin;
/* BrewScribe's answer as Brew Day uses it: each reminder with only the readings Brew Day knows and can show whole, the
   kinds ph, gravity (with its choices), volume, level and sparge_water, the last three only in a unit BrewScribe gives,
   one of each kind; each with the figures its part needs. So an older BrewScribe's answer, or one with something
   missing, only ever means fewer readings offered, never a broken box. null where it isn't an answer at all */
function rdClean(A) {
  if (!A || typeof A !== "object" || !Array.isArray(A.reminders)) return null;
  const num = v => typeof v === "number" && Number.isFinite(v), str = v => typeof v === "string", obj = v => !!v && typeof v === "object";
  const vu = A.volume_unit === "us_gal" || A.volume_unit === "l" ? A.volume_unit : null, l = vu === "l";
  const dec = (v, d) => Number.isInteger(v) && v >= 0 && v <= 4 ? v : d;
  const saved = s => obj(s) && str(s.text) ? s : null;
  const tgt = t => obj(t) && str(t.text) ? Object.assign({}, t, {value: num(t.value) ? t.value : null}) : null;
  const range = u => obj(u) && num(u.min) && num(u.max) ? u : null;
  const one = r => {
    if (!obj(r) || !str(r.kind)) return null;
    const base = Object.assign({}, r, {label: str(r.label) ? r.label : RD_NAME[r.kind], asked: r.asked !== false, saved: saved(r.saved), sample_usual: range(r.sample_usual)});
    if (r.kind === "ph") return num(r.min) && num(r.max) ? Object.assign(base, {target: num(r.target) ? r.target : null}) : null;
    if (r.kind === "gravity") {
      const C = (Array.isArray(r.choices) ? r.choices : []).filter(c => obj(c) && str(c.instrument) && str(c.scale) && str(c.label) && num(c.min) && num(c.max)
        && Number.isInteger(c.decimals) && c.decimals >= 0 && c.decimals <= 4 && obj(c.usual) && num(c.usual.start));
      if (!C.length) return null;
      const R = obj(r.refractometer) ? Object.assign({}, r.refractometer) : null;
      if (R && !num(R.wort_correction_factor)) delete R.wort_correction_factor;
      return Object.assign(base, {choices: C, chosen: obj(r.chosen) && str(r.chosen.instrument) && str(r.chosen.scale) ? r.chosen : null, refractometer: R, target: tgt(r.target)});
    }
    if (!RD_VOLS.includes(r.kind) || !vu) return null;
    const u = obj(r.usual) ? r.usual : {};
    Object.assign(base, {decimals: dec(r.decimals, l ? 1 : 2), min: num(r.min) ? r.min : 0, max: num(r.max) ? r.max : null, usual: Object.assign({}, u, {start: num(u.start) ? u.start : l ? 20 : 5}),
      sample_temperature: "none", target: tgt(r.target)});
    if (r.kind === "sparge_water") base.level_before = obj(r.level_before) && num(r.level_before.value) && str(r.level_before.text) ? r.level_before : null;
    return base;
  };
  return Object.assign({}, A, {log: obj(A.log) && str(A.log.day_id) ? A.log : null, why_not: str(A.why_not) ? A.why_not : null,
    temperature_unit: A.temperature_unit === "f" || A.temperature_unit === "c" ? A.temperature_unit : null,
    volume_unit: vu, volume_label: vu ? (str(A.volume_label) && A.volume_label.trim() ? A.volume_label : l ? "L" : "gal") : null,
    /* the volume read in each vessel (BrewScribe 0.1.0.dev60), for the levels: each only with a vessel (its kettle's id or
       name), a figure of 0 or more in us_gal or l, a time it was read, a stage and one of the readings the levels know;
       anything else is dropped, so an older BrewScribe means no READ, never a broken drawing */
    vessel_volumes: (Array.isArray(A.vessel_volumes) ? A.vessel_volumes : []).filter(x => obj(x) && (str(x.vessel_id) || str(x.vessel)) && num(x.value) && x.value >= 0
      && (x.unit === "us_gal" || x.unit === "l") && str(x.read_at) && !Number.isNaN(Date.parse(x.read_at)) && str(x.stage)
      && ["volume", "level_before", "level_after"].includes(x.reading))
      .map(x => Object.assign({}, x, {vessel_id: str(x.vessel_id) && x.vessel_id ? x.vessel_id : null, vessel: str(x.vessel) ? x.vessel : null})),
    reminders: A.reminders.filter(m => obj(m) && str(m.title) && str(m.stage_name)).map(m => {
      const kinds = new Set();
      const readings = (Array.isArray(m.readings) ? m.readings : []).map(one).filter(r => r && !kinds.has(r.kind) && kinds.add(r.kind));
      const gcheck = obj(m.gravity_check) && str(m.gravity_check.summary) && str(m.gravity_check.status) ? m.gravity_check : null;
      const treatments = Array.isArray(m.treatments) ? m.treatments.filter(t => obj(t) && str(t.name) && t.name.trim()) : undefined;
      const yeasts = Array.isArray(m.yeasts) ? m.yeasts.filter(y => obj(y) && str(y.name) && y.name.trim()) : undefined;
      const out = Object.assign({}, m, {vessel: str(m.vessel) ? m.vessel : null, vessel_problem: str(m.vessel_problem) ? m.vessel_problem : null, readings});
      if (gcheck) out.gravity_check = gcheck;
      if (treatments) out.treatments = treatments;
      if (yeasts) out.yeasts = yeasts;
      return out;
    })});
}
/* the gravity's pair as one key; a reading in the box by its kind; a reading's content, which keeps its entry_id while
   it's unchanged; and a figure as typed, by its key (v and t the pH's, as the pH box keeps them) */
const rdPair = c => `${c.instrument}:${c.scale}`;
const rdOf = (o, kind) => o.rds.find(r => r.kind === kind);
const rdKey = (day, title, r) => JSON.stringify([day, title, r]);
const rdTxt = (P, k) => k === "v" ? P.txt : k === "t" ? P.ttxt : k === "g" && sgOnly(P) ? "" : ((P.f || {})[k] || "");
function rdPut(P, k, s) { if (k === "v") P.txt = s; else if (k === "t") P.ttxt = s; else P.f[k] = s; }
/* the SG figure's "1.0", as BrewScribe's own page has it (0.1.0.dev64, startSg): an SG always starts "1.0", so the SG
   box, empty, gets "1.0" as the caret goes in, and the brewer types the rest, "40" for 1.040. Until something more is
   typed it isn't a reading: SAVE, the keys, the lines under the figure and the parts the box keeps treat it as empty
   (rdTxt), and it goes again as the caret leaves. While the box holds the "1.0" and what's typed after it, each digit or
   point typed goes in at the end, wherever the caret is (sgText), and a figure typed whole ("1.067") takes the place of
   the "1.0" once its point is typed; a second point does nothing. Edited some other way (deleted, pasted), the figure is
   the brewer's own; deleted back to "1.0" it is the "1.0" alone again, and a figure pasted into the "1.0" takes its
   place. st.ph.sg is the box given its "1.0": {typed}, what's been typed since, null once edited some other way */
const SG_START = "1.0";
const sgText = typed => typed.includes(".") ? typed : SG_START + typed;
/* "1.0" alone in the gravity box with SG chosen is never a reading, however it got there: given as the caret went in,
   deleted back to, or typed. With °Bx or °P chosen, 1.0 is a reading like any other */
const sgChosen = P => { const o = P && phOwn(), rd = o && !o.ph ? rdOf(o, "gravity") : null; return !!rd && rdPick(rd, P).scale === "sg"; };
const sgOnly = P => !!P && !!P.f && P.f.g === SG_START && sgChosen(P);
/* the gravity's box, empty, as the caret goes in with SG chosen and nothing waiting: its "1.0", the caret after it (a
   click can leave the caret before it, so it is put in again once the click is done) */
function sgStart(el) {
  const P = st.ph, o = P && phOwn(), rd = o && !o.ph ? rdOf(o, "gravity") : null;
  if (!rd || !P.f || rdPick(rd, P).scale !== "sg" || el.value || st.pend.ph || st.link === "lost" || phCant(o)) return;
  el.value = SG_START; P.f.g = SG_START; P.sg = {typed: ""};
  const toEnd = () => { if (sgOnly(st && st.ph) && document.activeElement === el) { el.value = ""; el.value = SG_START; } };
  timers.push(setTimeout(toEnd)); el.addEventListener("click", toEnd, {once: true});
  phDraw();
}
/* the caret leaving with the "1.0" alone in the box: the box empty again */
function sgLeave(el) {
  const P = st.ph;
  if (!P) return;
  const only = sgOnly(P);
  P.sg = null;
  if (only) { el.value = ""; P.f.g = ""; phDraw(); }
}
/* a digit or point typed while the box holds the "1.0" and what's typed after it: put in by the box itself, at the end,
   within the box's six characters. Typed over the whole figure selected, with SG chosen, or over any part of a "1.0"
   alone, it starts again from the "1.0", as an empty box does ("52" gives 1.052, "1.067" gives 1.067); over part of
   any other figure, it is an ordinary edit, the browser's, and the figure is the brewer's own */
function sgType(e) {
  const P = st.ph, el = e.target, d = e.data || "";
  if (!P || e.inputType !== "insertText" || !/^[0-9.]+$/.test(d) || !e.cancelable) return;
  const a = el.selectionStart, z = el.selectionEnd, sel = a !== z;
  if (sel && ((a === 0 && z === el.value.length && sgChosen(P)) || sgOnly(P))) P.sg = {typed: ""};
  else if (sel) { if (P.sg) P.sg.typed = null; return; }
  if (!P.sg || P.sg.typed === null) return;
  e.preventDefault();
  const typed = P.sg.typed + d;
  if ((d.includes(".") && P.sg.typed.includes(".")) || (d.match(/\./g) || []).length > 1 || sgText(typed).length > (el.maxLength > 0 ? el.maxLength : 6)) return;
  P.sg.typed = typed; el.value = sgText(typed); P.f.g = el.value;
  phDraw();
}
const sgBefore = e => { if (e.target && e.target.id === "rdg" && st && st.ph) sgType(e); };
/* the SG's figure still to come: while the gravity box holds "1.0" and fewer than three decimals in all, with SG
   chosen, an x for each digit still to type after what is typed ("1.0xx", "1.04x"), drawn over the box, never typed:
   not in its value, SAVE or the drafts. A screen reader hears how many are still to come ("1.0, two more digits to
   type"). °Bx and °P have none */
const sgTpl = P => { const v = P && P.f ? P.f.g || "" : ""; return /^1\.0\d?$/.test(v) && sgChosen(P) ? {typed: v, xx: "x".repeat(4 - v.length + 1)} : null; };
const sgMore = T => T ? `${T.typed}, ${T.xx.length === 2 ? "two more digits" : "one more digit"} to type` : "";
const sgTplHTML = P => { const T = sgTpl(P); return `<span class="sgtpl" id="rdg-tpl" aria-hidden="true"${T ? "" : " hidden"}><span class="ty${sgOnly(P) ? " w" : ""}">${T ? T.typed : ""}</span><span class="xx">${T ? T.xx : ""}</span></span><span class="sr" id="rdg-more">${sgMore(T)}</span>`; };
/* the drawing's x's go after the typed digits: the box's text is set to start where the drawing's typed part does,
   so the caret sits after them, and is centred as before once there are no x's */
function sgAlign() {
  const g = root && $("#rdg"), tp = root && $("#rdg-tpl");
  if (!g) return;
  if (!tp || tp.hidden) { g.style.textAlign = ""; g.style.paddingLeft = ""; return; }
  const a = tp.firstChild.getBoundingClientRect(), b = g.getBoundingClientRect(), bl = parseFloat(getComputedStyle(g).borderLeftWidth) || 0;
  g.style.textAlign = "left"; g.style.paddingLeft = `${Math.max(0, a.left - b.left - bl)}px`;
}
/* a volume, level or sparge water as BrewScribe has it: in its unit, to that unit's decimals ("10.00 gal"), else its
   own words */
const rdHas = (s, A) => typeof s.value === "number" && Number.isFinite(s.value) ? DEMO.rdAmt(s, A) : s.text;
/* the gravity's pair: the one chosen in the box, else BrewScribe's chosen (the brew's last), else its first */
function rdPick(rd, P) {
  const want = P && P.pick ? P.pick : rd.chosen ? rdPair(rd.chosen) : "";
  return rd.choices.find(c => rdPair(c) === want) || rd.choices[0];
}
/* the sample's temperature, where the reading's own words ask for it (for a gravity, its pair's), with a unit to give
   it in */
const rdTempOn = (o, rd) => !!phUnit(o.A) && (rd.kind === "gravity" ? rdPick(rd, st.ph).sample_temperature : rd.sample_temperature) === "asked";
/* something typed in a reading's part, so a part the brewer has started on stays in the box */
const rdTyped = (P, kind) => !!P && (kind === "ph" ? !!P.txt.trim() : kind === "gravity" ? !!rdTxt(P, "g").trim() : kind === "volume" ? !!(P.f.vol || "").trim()
  : kind === "level" ? !!(P.f.lvl || "").trim() : ["bef", "aft", "spv"].some(k => (P.f[k] || "").trim()));
/* the box's parts: the asked readings still to come, in BrewScribe's order (every asked one once all are recorded, so
   it never opens empty), then those added with "+" in the order added, and any other with something typed in it; the
   rest wait behind "+" (more) */
function rdParts(o, P = st.ph) {
  const due = o.rds.filter(r => r.asked && !r.saved), first = due.length ? due : o.rds.filter(r => r.asked);
  const added = [...((P && P.add) || []).map(k => rdOf(o, k)), ...o.rds.filter(r => P && P.f && rdTyped(P, r.kind))].filter((r, i, L) => r && !first.includes(r) && L.indexOf(r) === i);
  const parts = [...first, ...added];
  return {parts, more: o.rds.filter(r => !parts.includes(r))};
}
/* the figures in a reading's part, in the box's order */
function rdKeys(o, rd) {
  if (rd.kind === "ph") return rdTempOn(o, rd) ? ["v", "t"] : ["v"];
  if (rd.kind === "gravity") return rdTempOn(o, rd) ? ["g", "gt"] : ["g"];
  if (rd.kind === "volume") return ["vol"];
  if (rd.kind === "level") return ["lvl"];
  return st.ph.way === "volume" ? ["spv"] : rdKept(rd) ? ["aft"] : ["bef", "aft"];
}
/* the HLT's level before the sparge that BrewScribe keeps: as its answer has it, or as a SAVE this box sent used it.
   BrewScribe that saved a SAVE which got no answer has let its kept level go, and SAVE again must send the same
   reading, with the same entry_id, for it to be saved once */
const rdKept = rd => rd.level_before || (st.ph && st.ph.kept) || null;
/* the HLT's level before the sparge: the one BrewScribe keeps, else the one typed in the box */
function rdBefore(o, rd = rdOf(o, "sparge_water")) {
  const kept = rdKept(rd);
  return kept ? kept.value : phNum(rdTxt(st.ph, "bef"), rd.decimals ?? 2);
}
/* a figure: its decimals, what BrewScribe accepts, its slider's usual range (usual), the step of its − and + (nudge)
   and where they start. The pH (v) as in the pH box; a
   gravity (g) from the recipe's OG where it's in the chosen scale, else BrewScribe's usual start; a volume, level or
   sparge water from the recipe's figure in BrewScribe's unit, else its usual start; the level after the sparge (aft)
   from the level before less the recipe's sparge, else the level before; the samples' temperatures (t, gt) from a
   cooled sample's 68 °F (20 °C). name: what a refusal calls it */
function rdField(o, k) {
  const A = o.A, vu = A.volume_unit, ves = o.rem.vessel || "HLT";
  const T = rd => ({rd, dec: 1, min: -Infinity, max: Infinity, from: phTFrom(A), usual: phTUsual(rd, A), nudge: 1, unit: phUnit(A), temp: true});
  const V = (rd, from, name = rd.label) => { const dec = rd.decimals ?? (vu === "l" ? 1 : 2); return {rd, dec, min: rd.min ?? 0, max: rd.max ?? Infinity, from: Math.max(rd.min ?? 0, from), usual: rd.usual, nudge: 10 ** -dec, unit: A.volume_label, name}; };
  const own = rd => rd.target && rd.target.unit === vu && rd.target.value != null ? rd.target.value : null;
  if (k === "v") { const rd = rdOf(o, "ph"), dec = phDec(rd); return {rd, dec, min: rd.min, max: rd.max, from: phFrom(rd), usual: rd.usual, nudge: 10 ** -dec, unit: "pH", name: "pH"}; }
  if (k === "t") return T(rdOf(o, "ph"));
  if (k === "gt") return T(rdOf(o, "gravity"));
  if (k === "g") {
    const rd = rdOf(o, "gravity"), c = rdPick(rd, st.ph), t = rd.target;
    return {rd, c, dec: c.decimals, min: c.min, max: c.max, from: t && t.scale === c.scale && t.value != null ? t.value : c.usual.start, usual: c.usual, nudge: 10 ** -c.decimals, unit: c.label, name: c.label};
  }
  const rd = rdOf(o, k === "vol" ? "volume" : k === "lvl" ? "level" : "sparge_water");
  if (k === "aft") { const f = rdBefore(o, rd), t = own(rd); return V(rd, f == null ? rd.usual.start : t != null && f - t >= (rd.min ?? 0) ? f - t : f, `${ves} level`); }
  return k === "bef" ? V(rd, rd.usual.start, `${ves} level`) : V(rd, own(rd) ?? rd.usual.start, k === "lvl" ? `${ves} level` : rd.label);
}
/* the Note Amber line under a figure, empty until there's something to check: a sample's temperature outside a cooled
   sample's usual range, as the pH box says it, and a °Bx or °P figure that looks like an SG ("1.048"), as BrewScribe's
   page says it. Neither stops SAVE */
function rdCheckLine(o, k) {
  const P = st.ph;
  if (k === "t" || k === "gt") {
    const rd = rdOf(o, k === "t" ? "ph" : "gravity"), U = phUnit(o.A), u = rd.sample_usual, t = phNum(rdTxt(P, k), 1);
    if (!rdTempOn(o, rd) || !u || t == null || (t >= u.min && t <= u.max)) return "";
    return `${t.toFixed(1)} ${U} is too ${t > u.max ? "warm" : "cold"} for a cooled sample (${u.min}–${u.max} ${U}). Check it.`;
  }
  if (k !== "g") return "";
  const c = rdPick(rdOf(o, "gravity"), P), s = String(P.f.g || "").trim().replace(",", ".");
  if (c.scale === "sg" || !/^1\.\d{3,}$/.test(s) || +s < 1.001 || +s > 1.15) return "";
  return `${s} looks like SG, but ${c.label} is chosen. Choose SG, or check the figure.`;
}
/* a °Bx or °P figure as an SG, to read against the recipe's OG: BrewScribe's page's formula (draft 5, section 5), for
   wort from 0 to 40, with the refractometer's wort correction factor for °Bx only. Shown, never sent */
function rdAbout(o) {
  const rd = rdOf(o, "gravity"), c = rdPick(rd, st.ph), v = phNum(st.ph.f.g, c.decimals), f = rd.refractometer && rd.refractometer.wort_correction_factor;
  if (c.scale === "sg" || v == null || v < 0 || v > 40) return "";
  const x = c.scale === "brix" && f ? v / f : v;
  return `About ${(1 + x / (258.6 - (x / 258.2) * 227.1)).toFixed(3)} SG.`;
}
/* the sparge water from the HLT's levels: before less after, to the levels' decimals, as BrewScribe works it out (10.00
   and 4.60 give 5.40); null until both are given and the level after is lower. Its line under the level after shows
   the sum, so the figure SAVE names is never a surprise: "Sparge water: 12.00 − 3.00 = 9.00 gal." */
function rdSparge(o) {
  const rd = rdOf(o, "sparge_water"), dec = rd.decimals ?? 2, a = phNum(rdTxt(st.ph, "aft"), dec), b = rdBefore(o, rd);
  return a == null || b == null || a < 0 || a >= b ? null : Number((b - a).toFixed(dec));
}
const rdSpargeLine = o => {
  const v = rdSparge(o), rd = rdOf(o, "sparge_water"), dec = rd.decimals ?? 2;
  return v == null ? "" : `Sparge water: ${rdBefore(o, rd).toFixed(dec)} − ${phNum(rdTxt(st.ph, "aft"), dec).toFixed(dec)} = ${v.toFixed(dec)} ${o.A.volume_label}.`;
};
/* the gravity's help line: the instrument and the decimals; for °Bx, whether BrewScribe has the refractometer's wort
   correction factor, which it applies itself. It asks for nothing */
function rdGHelp(rd, F) {
  const c = F.c, f = rd.refractometer && rd.refractometer.wort_correction_factor;
  const to = `From the ${c.instrument}, to ${c.decimals === 1 ? "1 decimal" : `${c.decimals} decimals`}.`;
  /* with the SG's "1.0" in the box, the help says what to type after it, as BrewScribe's example does */
  const h = sgOnly(st.ph) ? `${to} Type the rest: 40 gives 1.040.` : to;
  return c.scale !== "brix" ? h : `${h} ${f != null ? `BrewScribe applies your correction factor, ${f}.` : "BrewScribe has no correction factor yet, so its SG is an estimate."}`;
}
/* what SAVE sends, in BrewScribe's order: each part with a figure, its body (draft 5), its words ("6.40 gal",
   "1.048 SG", "pH 5.42") and, where those don't say what it is, its words for LOG; and the first thing that stops SAVE:
   a figure outside what BrewScribe accepts, a sample's temperature that isn't a figure, or the HLT's levels incomplete
   or the wrong way round, in BrewScribe's words where it has them */
function rdReads(o) {
  const P = st.ph, A = o.A, vl = A.volume_label, list = [], bad = [], {parts} = rdParts(o, P);
  const fig = (k, F) => {
    const v = phNum(rdTxt(P, k), F.dec);
    if (v != null && (v < F.min || v > F.max)) bad.push(F.max === Infinity ? `${F.name} is ${F.min} or more: check the figure.` : `${F.name} is between ${F.min} and ${F.max}: check the figure.`);
    return v;
  };
  const temp = (k, rd, r) => {
    const s = rdTxt(P, k).trim(), t = phNum(s, 1);
    if (!rdTempOn(o, rd) || !s) return;
    if (t == null) bad.push("The sample temperature isn't a figure: check it, or leave it empty.");
    else Object.assign(r, {temperature: t, temperature_unit: A.temperature_unit});
  };
  o.rds.filter(rd => parts.includes(rd)).forEach(rd => {
    if (rd.kind === "ph" || rd.kind === "gravity") {
      const g = rd.kind === "gravity", F = rdField(o, g ? "g" : "v"), v = fig(g ? "g" : "v", F);
      if (v == null) return;
      const r = g ? {kind: "gravity", value: v, instrument: F.c.instrument, scale: F.c.scale} : {kind: "ph", value: v};
      temp(g ? "gt" : "t", rd, r);
      return list.push({rd, send: r, text: g ? `${v.toFixed(F.dec)} ${F.c.label}` : `pH ${v.toFixed(F.dec)}`});
    }
    if (rd.kind !== "sparge_water" || P.way === "volume") {
      const k = rd.kind === "volume" ? "vol" : rd.kind === "level" ? "lvl" : "spv", F = rdField(o, k), v = fig(k, F);
      if (v == null) return;
      const text = `${v.toFixed(F.dec)} ${vl}`;
      return list.push({rd, send: {kind: rd.kind, value: v, unit: A.volume_unit}, text, log: rd.kind === "level" ? `${F.name} ${text}` : rd.kind === "sparge_water" ? `Sparge water ${text}` : ""});
    }
    const Fa = rdField(o, "aft"), a = fig("aft", Fa), kept = rdKept(rd), b = kept ? kept.value : fig("bef", rdField(o, "bef"));
    if (a == null && (kept || b == null)) return;
    if (a == null) return bad.push("Give the HLT's level after the sparge too.");
    if (b == null) return bad.push("Give the HLT's level before the sparge too.");
    if (a >= b) return bad.push("The HLT's level after the sparge should be lower than before it.");
    const r = {kind: "sparge_water", unit: A.volume_unit, level_after: a}, text = `${Number((b - a).toFixed(Fa.dec)).toFixed(Fa.dec)} ${vl}`;
    if (!kept) r.level_before = b;
    list.push({rd, send: r, text, log: `Sparge water ${text}`});
  });
  return {list, bad: bad[0] || ""};
}
function rdExtras(o) {
  const P = st.ph, list = [], bad = [];
  if (!P || !P.f) return {list, bad: ""};
  const tu = o && o.A ? o.A.temperature_unit : null;
  (P.tr || []).forEach((t, i) => {
    if (t.saved || !t.inc) return;
    const raw = String(P.f["tr" + i] || "").trim(), v = phNum(raw, 3);
    if (!raw || v == null || v <= 0) { bad.push(`Give a positive amount for ${t.name}, or uncheck it.`); return; }
    list.push({
      key: `tr:${i}`,
      send: {name: t.name, amount: v, unit: t.unit, addition_type: "water"},
      text: `${t.name} ${v} ${t.unit}`,
    });
  });
  (P.ys || []).forEach((y, i) => {
    if (y.saved || !y.inc) return;
    const raw = String(P.f["ys" + i] || "").trim(), v = phNum(raw, 2);
    if (!raw || v == null || v <= 0) { bad.push(`Give a positive amount for ${y.name}, or uncheck it.`); return; }
    const send = {name: y.name, amount: v, unit: y.unit, addition_type: "yeast"};
    const traw = String(P.f["yt" + i] || "").trim();
    if (traw) {
      const tv = phNum(traw, 1);
      if (tv == null) { bad.push(`Pitch temperature for ${y.name} isn't a number.`); return; }
      if (tu) { send.temperature = tv; send.temperature_unit = tu; }
    }
    list.push({
      key: `ys:${i}`,
      send,
      text: `${y.name} ${v} ${y.unit === "packet" && v !== 1 ? "packets" : y.unit}${send.temperature != null ? ` at ${send.temperature} ${tu === "c" ? "°C" : "°F"}` : ""}`,
    });
  });
  return {list, bad: bad[0] || ""};
}
function rdExtrasHTML(o, why, dis, ro) {
  const P = st.ph, U = phUnit(o.A);
  let html = "";
  if (P.tr && P.tr.length) {
    const rows = P.tr.map((t, i) => t.saved
      ? `<div class="rdadd-row"><span class="rdadd-nm">${esc(t.name)}</span><span class="rdadd-ok">${esc(t.saved.text)} recorded</span></div>`
      : `<div class="rdadd-row"><button type="button" class="rdadd-chk" role="checkbox" aria-checked="${!!t.inc}" data-cmd="ph:tr:${i}"${dis} aria-label="Include ${esc(t.name)}">${t.inc ? "✓" : ""}</button><span class="rdadd-nm">${esc(t.name)}</span><input class="rdadd-in" id="rdtr${i}" data-k="tr${i}" inputmode="decimal" autocomplete="off" maxlength="7" value="${esc(P.f["tr" + i] || "")}" aria-label="${esc(t.name)} amount in ${esc(t.unit)}"${ro}><span class="rdadd-u">${esc(t.unit)}</span></div>`
    ).join("");
    html += `<div class="rdadd-sec" data-part="treatments"><p class="rdadd-h">Water salts &amp; acid</p>${rows}</div>`;
  }
  if (P.ys && P.ys.length) {
    const rows = P.ys.map((y, i) => {
      if (y.saved) return `<div class="rdadd-row"><span class="rdadd-nm">${esc(y.name)}</span><span class="rdadd-ok">${esc(y.saved.text)} recorded</span></div>`;
      const yv = phNum(String(P.f["ys" + i] || "").trim(), 2);
      const uLab = y.unit === "packet" && yv != null && yv !== 1 ? "packets" : y.unit;
      return `<div class="rdadd-row"><button type="button" class="rdadd-chk" role="checkbox" aria-checked="${!!y.inc}" data-cmd="ph:ys:${i}"${dis} aria-label="Include ${esc(y.name)}">${y.inc ? "✓" : ""}</button><span class="rdadd-nm">${esc(y.name)}</span><input class="rdadd-in" id="rdys${i}" data-k="ys${i}" inputmode="decimal" autocomplete="off" maxlength="6" value="${esc(P.f["ys" + i] || "")}" aria-label="${esc(y.name)} amount in ${esc(uLab)}"${ro}><span class="rdadd-u">${esc(uLab)}</span><span class="rdadd-pitch"><span class="rdadd-pl">Pitch</span><input class="rdadd-in" id="rdyt${i}" data-k="yt${i}" inputmode="decimal" autocomplete="off" maxlength="6" placeholder="temp" value="${esc(P.f["yt" + i] || "")}" aria-label="${esc(y.name)} pitch temperature in ${esc(U)}"${ro}><span class="rdadd-u">${esc(U)}</span></span></div>`;
    }).join("");
    html += `<div class="rdadd-sec" data-part="yeasts"><p class="rdadd-h">Yeast pitch</p>${rows}</div>`;
  }
  return html;
}
/* why SAVE waits or is greyed, as in the pH box: no connection, a command on its way, BrewScribe unable to take a
   reading, a figure it wouldn't take, or nothing given yet */
function rdSaveWhy(o) {
  const cant = phCant(o);
  if (st.link === "lost") return PAUSED;
  if (st.pend.ph) return st.pend.ph === "post" ? PH_WAIT : WAIT;
  if (st.pend.b) return WAIT;
  if (cant) return cant.why;
  const R = rdReads(o), E = rdExtras(o);
  if (R.bad) return R.bad;
  if (E.bad) return E.bad;
  return R.list.length || E.list.length ? "" : "Give a reading first.";
}
/* SAVE's small line: what happens to the reminder. It closes once every asked reading is recorded; else it stays for
   what's still to come. With nothing given yet, as if every part shown were */
function rdGoSmall(o, R) {
  const given = new Set((R.list.length ? R.list.map(r => r.rd) : rdParts(o).parts).map(r => r.kind));
  const left = o.rds.filter(r => r.asked && !r.saved && !given.has(r.kind));
  return left.length ? `the reminder stays for the ${rdJoin(left.map(r => RD_NAME[r.kind]))}` : "closes the reminder too";
}
/* SAVE names what it sends: "SAVE 1.048 SG", "SAVE 6.40 gal", "SAVE pH 5.42", "SAVE SPARGE WATER 9.00 gal", "SAVE 2
   READINGS"; "SAVE – –" while nothing is given. The sparge water is named, as its figure is worked out from the levels,
   not one typed */
function rdGoHTML(o) {
  const R = rdReads(o), E = rdExtras(o), n = R.list.length, m = E.list.length;
  const total = n + m;
  const one = n === 1 && m === 0 ? `SAVE ${R.list[0].rd.kind === "sparge_water" ? "SPARGE WATER " : ""}${esc(R.list[0].text)}` : "";
  const label = st.pend.ph ? "SAVING…" : total === 0 ? "SAVE – –" : one || (m > 0 && n === 0 ? `SAVE ${m} ${m === 1 ? "ADDITION" : "ADDITIONS"}` : m > 0 ? `SAVE ${total} ITEMS` : `SAVE ${n} READINGS`);
  return b("cmdbtn phgo", label, rdGoSmall(o, R), {cmd: "ph:save", why: rdSaveWhy(o)});
}
/* RECORD's word says what the box takes, and its small line what BrewScribe has: "for BrewScribe"; once some of what
   the reminder asks for is recorded, what's still to come ("gravity to come"); once all of it is, the figure ("6.40
   gal recorded"), or "both recorded" */
function rdRecWord(o) {
  const asked = o.rds.filter(r => r.asked), k = (asked[0] || o.rds[0]).kind;
  return asked.length > 1 ? "RECORD READINGS" : k === "ph" ? "RECORD pH" : k === "gravity" ? "RECORD GRAVITY" : k === "volume" ? "RECORD VOLUME" : "RECORD LEVEL";
}
function rdRecSmall(o) {
  const asked = o.rds.filter(r => r.asked), left = asked.filter(r => !r.saved), r = asked[0];
  if (!asked.length || left.length === asked.length) return "for BrewScribe";
  if (left.length) return `${rdJoin(left.map(x => RD_NAME[x.kind]))} to come`;
  if (asked.length > 1) return asked.length === 2 ? "both recorded" : "all recorded";
  return `${RD_VOLS.includes(r.kind) ? rdHas(r.saved, o.A) : r.saved.text} recorded`;
}
/* what BrewScribe has for the stage already, in its words; for the level before the sparge, the level it keeps */
function rdHad(o) {
  const lv = rdOf(o, "level"), has = o.rds.filter(r => r.saved);
  if (lv && lv.saved) return `BrewScribe keeps the ${o.rem.vessel || "HLT"}'s level before the sparge, ${rdHas(lv.saved, o.A)}. A new one here replaces it.`;
  if (!has.length) return "";
  return `BrewScribe has ${rdJoin(has.map(r => r.saved.text))} for ${o.rem.stage_name}. ${has.length > 1 ? "New readings are" : "A new reading is"} kept too, as the latest.`;
}
/* the readings box: the pH box's anatomy, titled with the stage's name in capitals; for BrewScribe's log, the stage and
   vessel; what BrewScribe has for it; a part for each reading still to come, each figure with its label (the recipe's
   target at the right), its box and quick adjustment (phRowHTML), a help line saying what it is, and a Note Amber line
   for what to check; the gravity's three pairs over its figure; the others a "+" away; what SAVE sends where it's more than one;
   the line for what went wrong; SAVE and CANCEL; and the way to BrewScribe's page. While SAVE waits, everything in it
   waits too */
function rdHTML(o) {
  const P = st.ph, {A, rem} = o, U = phUnit(A), vl = esc(A.volume_label || ""), ves = rem.vessel || "HLT";
  const why = st.pend.ph ? (st.pend.ph === "post" ? PH_WAIT : WAIT) : "", dis = why ? ` aria-disabled="true" data-why="${esc(why)}"` : "", ro = why ? " readonly" : "";
  const fig = (k, q) => {
    const F = rdField(o, k), id = k === "v" ? ["phin", "ph-l", "ph-tg", "ph-h"] : k === "t" ? ["phtin", "pht-l", "pht-tg", "pht-h"] : [`rd${k}`, `rd${k}-l`, `rd${k}-tg`, `rd${k}-h`];
    const w = k === "v" ? null : k === "t" ? "phw" : `rd${k}-w`, L = q.lines || [], wait = k === "g" && sgOnly(P);
    const by = [k === "g" ? "rdg-more" : "", q.tgt ? id[2] : "", id[3], ...L.map(l => l[1]), w || ""].filter(Boolean).join(" ");
    return `<div class="phsec"><p class="phlab"><label for="${id[0]}" id="${id[1]}">${q.lab}</label>${q.tgt ? `<span class="phtgt" id="${id[2]}">${esc(q.tgt)}</span>` : ""}</p>${q.top || ""}`
      + phRowHTML(id[1], `<input id="${id[0]}"${k === "v" || k === "t" ? "" : ` data-k="${k}"`}${wait ? ' class="sgwait"' : ""} inputmode="decimal" autocomplete="off" maxlength="${F.unit === A.volume_label ? 7 : 6}" value="${esc(k === "g" ? (P.f || {}).g || "" : rdTxt(P, k))}" aria-describedby="${by}"${ro}>${k === "g" ? sgTplHTML(P) : ""}`,
        phAdj(id[0], k, F, rdTxt(P, k), q.adj, why))
      + `<p class="phhelp" id="${id[3]}" data-live>${esc(q.help(F))}</p>`
      + L.map(l => `<p class="${l[0]}" id="${l[1]}" data-live>${esc(l[2])}</p>`).join("") + (w ? `<p class="phwarm" id="${w}" data-live>${esc(rdCheckLine(o, k))}</p>` : "") + "</div>";
  };
  const temp = k => fig(k, {lab: `Sample temperature, ${U}`, adj: "Sample temperature", help: () => "Optional: the sample's temperature, if you took it."});
  /* each reading's part. Its target: a pH's is a plain number, shown as "recipe target 5.4", as in the pH box; every
     other kind's is an object whose text is shown as it is ("recipe OG 1.053") */
  const part = rd => {
    const k = rd.kind, tg = rd.target != null && typeof rd.target === "object" ? rd.target.text : "";
    let h;
    if (k === "ph") h = fig("v", {lab: "pH", adj: "pH", tgt: typeof rd.target === "number" ? `recipe target ${+rd.target}` : tg, help: F => `From the meter, to ${F.dec} decimals.`}) + (rdTempOn(o, rd) ? temp("t") : "");
    else if (k === "gravity") {
      const c = rdPick(rd, P), C = rd.choices.map((x, i) => `<button type="button" role="radio" aria-checked="${x === c}" tabindex="${x === c ? 0 : -1}" data-cmd="ph:pick:${i}"${dis}><span class="lb">${esc(x.label)}</span><small>${esc(x.instrument)}</small></button>`).join("");
      h = fig("g", {lab: esc(rd.label), adj: c.label, tgt: tg, top: `<div class="rdpick" role="radiogroup" aria-labelledby="rdg-l">${C}</div>`, help: F => rdGHelp(rd, F), lines: [["rdeq", "rdg-eq", rdAbout(o)]]}) + (rdTempOn(o, rd) ? temp("gt") : "");
    }
    else if (k === "volume") h = fig("vol", {lab: `${esc(rd.label)}, ${vl}`, adj: rd.label, tgt: tg, help: () => `In the ${rem.vessel || "kettle"}, as you read it.`});
    else if (k === "level") h = fig("lvl", {lab: `${esc(ves)} level, ${vl}`, adj: `${ves} level`, tgt: tg, help: () => "Before the sparge pump starts."});
    else if (P.way === "volume") h = fig("spv", {lab: `${esc(rd.label)}, ${vl}`, adj: rd.label, tgt: tg, help: () => "The water the sparge used."})
      + b("rdq rdway", `USE THE ${esc(ves.toUpperCase())}'S LEVELS INSTEAD`, "", {cmd: "ph:way", why});
    else h = (rdKept(rd) ? `<p class="rdkept">Before the sparge: ${esc(ves)} ${esc(rdKept(rd).text)}, kept in BrewScribe.</p>`
        : fig("bef", {lab: `${esc(ves)} level before, ${vl}`, adj: `${ves} level before`, help: () => "As you read it before the sparge."}))
      + fig("aft", {lab: `${esc(ves)} level after, ${vl}`, adj: `${ves} level after`, tgt: tg, help: () => "Now the sparge is done.", lines: [["rdeq", "rdaft-eq", rdSpargeLine(o)]]})
      + b("rdq rdway", "TYPE THE SPARGE VOLUME INSTEAD", "", {cmd: "ph:way", why});
    return `<div class="rdpart" data-part="${k}">${h}</div>`;
  };
  const {parts, more} = rdParts(o, P), R = rdReads(o), E = rdExtras(o), had = rdHad(o), allTexts = R.list.map(r => r.text).concat(E.list.map(e => e.text));
  const also = !more.length ? "" : `<div class="rdalso" role="group" aria-labelledby="rd-also"><span id="rd-also">Also:</span>${more.map(r => b("rdq", RD_PLUS[r.kind], "", {cmd: `ph:add:${r.kind}`, why})).join("")}</div>`;
  return `<h2 class="pht" id="ph-t">${esc(rem.stage_name.toUpperCase())}</h2><p class="phfor">For BrewScribe's log: ${esc(rem.stage_name)}${rem.vessel ? `, ${esc(rem.vessel)}` : ""}.</p>`
    + (had ? `<p class="phhad">${esc(had)}</p>` : "")
    + gfixHTML(rem.gravity_check, false)
    + `<div class="phmid">${parts.map(part).join("")}${also}${rdExtrasHTML(o, why, dis, ro)}</div>`
    + `<p class="rdsaves" id="rd-saves" data-live>${esc(allTexts.length > 1 ? `Saves ${rdJoin(allTexts)}.` : "")}</p>`
    + `<p class="note" id="ph-note">${esc(st.notes.ph || P.err || "")}</p>`
    + `<div class="phact">${rdGoHTML(o)}${b("cmdbtn", "CANCEL", "", {cmd: "ph:x", why})}</div>`
    + b("phpage", `ON BREWSCRIBE'S PAGE${EXT_ICON}<span class="sr"> (opens ${esc(rem.stage_name)} in BrewScribe's tab)</span>`, "", {cmd: "ph:page", why});
}
/* a key pressed: from the figure typed, or where the keys start while there is none, kept within what BrewScribe
   accepts; the new figure is said aloud, with what it questions or works out */
function rdStep(o, k, d) {
  const P = st.ph;
  if (!P.f || !rdParts(o, P).parts.some(rd => rdKeys(o, rd).includes(k))) return;
  const F = rdField(o, k), f = 10 ** F.dec;
  rdPut(P, k, Math.min(F.max, Math.max(F.min, Math.round(((phNum(rdTxt(P, k), F.dec) ?? F.from) + d) * f) / f)).toFixed(F.dec));
  if (k === "g") P.sg = null;
  const more = [rdCheckLine(o, k), k === "aft" || k === "bef" ? rdSpargeLine(o) : k === "g" ? rdAbout(o) : ""].filter(Boolean).join(" ");
  say(`${k === "v" ? `pH ${P.txt}` : `${rdTxt(P, k)} ${F.unit}`}${more ? `. ${more}` : ""}`);
  renderAll();
}
/* a gravity pair chosen: its figure empties, as a figure in one scale means something else in another; the sample's
   temperature stays. Said aloud */
function rdChoose(i) {
  const P = st.ph, o = P && phOwn(), rd = o && !o.ph ? rdOf(o, "gravity") : null, c = rd && rd.choices[i];
  if (!c || st.pend.ph) return;
  if (rdPair(c) !== P.pick) { P.pick = rdPair(c); if (P.f) P.f.g = ""; P.sg = null; }
  say(`${c.label}, ${c.instrument}`);
  renderAll();
}
/* the arrow keys move the gravity's choice, as in any group of radio buttons, focus going with it */
function rdPickStep(dir) {
  const P = st.ph, o = P && phOwn(), rd = o && !o.ph ? rdOf(o, "gravity") : null;
  if (!rd || st.pend.ph) return;
  const n = rd.choices.length, j = (rd.choices.indexOf(rdPick(rd, P)) + dir + n) % n;
  rdChoose(j);
  if (root) $(`#ph-box [data-cmd="ph:pick:${j}"]`)?.focus();
}
/* "+ pH", "+ VOLUME": that reading's part in the button's place, focus in its figure */
function rdAdd(kind) {
  const P = st.ph, o = P && phOwn();
  if (!P || !P.add || !o || o.ph || !rdOf(o, kind) || st.pend.ph || P.add.includes(kind)) return;
  P.add.push(kind); renderAll();
  timers.push(setTimeout(() => { const i = root && $(`#ph-box [data-part="${kind}"] input`); if (i) i.focus(); }, 0));
}
/* TYPE THE SPARGE VOLUME INSTEAD, and back: one way or the other is sent, never both. What was typed the other way
   stays, for a change of mind. Focus goes to the way's first figure */
function rdWay() {
  const P = st.ph;
  if (!P || !P.f || st.pend.ph) return;
  P.way = P.way === "volume" ? "levels" : "volume"; renderAll();
  timers.push(setTimeout(() => { const i = root && $('#ph-box [data-part="sparge_water"] input'); if (i) i.focus(); }, 0));
}
/* what SAVE sends for these reminders (draft 5): the readings SAVE names, each with an entry_id. A reading sent again
   as it was keeps its entry_id, so a SAVE again after no answer saves nothing twice; a changed one gets a new one.
   what: its words for LOG, should it not be saved */
function rdBody(o) {
  const P = st.ph, R = rdReads(o), E = rdExtras(o), day = o.A.log ? o.A.log.day_id : null, sent = st.rdSent || {};
  const readings = R.list.map(r => {
    const key = rdKey(day, P.title, r.send), k = r.send.kind, id = sent[k] && sent[k].key === key ? sent[k].id : phUUID();
    sent[k] = {key, id};
    if (k === "sparge_water" && r.send.level_before == null) P.kept = rdKept(r.rd);
    return Object.assign({entry_id: id}, r.send);
  });
  const additions = E.list.map(e => {
    const key = rdKey(day, P.title, e.send), k = e.key, id = sent[k] && sent[k].key === key ? sent[k].id : phUUID();
    sent[k] = {key, id};
    return Object.assign({entry_id: id}, e.send);
  });
  st.rdSent = sent;
  const body = {day_id: day, title: P.title, readings};
  if (additions.length) body.additions = additions;
  return {body, what: rdJoin(R.list.map(r => r.log || r.text).concat(E.list.map(e => e.text)))};
}
/* the entry_ids a moment's earlier SAVE sent (ids, by kind), for the readings as the box now has them */
function rdSentFor(o, ids) {
  const day = o.A.log ? o.A.log.day_id : null, sent = {};
  rdReads(o).list.forEach(r => { if (ids[r.send.kind]) sent[r.send.kind] = {key: rdKey(day, st.ph.title, r.send), id: ids[r.send.kind]}; });
  return sent;
}
/* SAVE done with something asked still to come: the box closes and the reminder stays, its RECORD saying what's to
   come; BrewScribe's sentence goes in LOG and is said aloud; focus back on RECORD. OK still closes it at any time */
function rdStays(text) {
  delete st.pend.ph; st.ph = null;
  logEvent(text, "confirmed", "ok");
  say(`${text}: confirmed`);
  renderAll();
  timers.push(setTimeout(() => { if (root) $('#banner [data-cmd="ph:open"]')?.focus({preventScroll: true}); }, 0));
}
/* every reading the reminder asks for recorded, in Brew Day's copy of BrewScribe's answer */
function rdDone(x) {
  const o = phOffer(x);
  if (!o) return true;
  if (o.ph) return !!(o.rd && o.rd.saved);
  return o.rds.filter(r => r.asked).every(r => r.saved);
}
/* the demo's BrewScribe: why it refuses one reading of draft 5's body (400), in its words; "" when it takes it */
function rdRefuse(S, rem, r) {
  const rd = rem.readings.find(x => x.kind === r.kind), num = x => typeof x === "number" && Number.isFinite(x);
  if (!rd) return `BrewScribe takes no ${r.kind} reading for ${rem.title}`;
  if ((r.temperature != null) !== (r.temperature_unit != null)) return "Send the sample's temperature with its unit, or neither.";
  if (r.kind === "ph") return num(r.value) && r.value >= rd.min && r.value <= rd.max ? "" : `pH must be between ${rd.min} and ${rd.max}`;
  if (r.kind === "gravity") {
    const c = rd.choices.find(x => x.instrument === r.instrument && x.scale === r.scale);
    if (!c) return "Choose SG, °Bx or °P.";
    return num(r.value) && r.value >= c.min && r.value <= c.max ? "" : `${c.label} must be between ${c.min} and ${c.max}`;
  }
  if (!S.volume_unit) return "BrewScribe has no volume unit for this brew yet.";
  if (r.unit !== S.volume_unit) return `Send it in ${S.volume_label}, BrewScribe's unit for this brew.`;
  if (r.kind !== "sparge_water") return num(r.value) && r.value >= 0 ? "" : `${rd.label} must be 0 or more`;
  if (r.value != null && r.level_after != null) return "Send the HLT's level after the sparge or the sparge volume, not both.";
  if (r.level_after == null) return num(r.value) && r.value >= 0 ? "" : "Send the HLT's level after the sparge or the sparge volume.";
  const before = r.level_before ?? (rd.level_before ? rd.level_before.value : null);
  if (before == null) return "Give the HLT's level before the sparge too.";
  if (!num(r.level_after) || !num(before) || r.level_after < 0) return "The HLT's levels must be figures of 0 or more.";
  return r.level_after < before ? "" : "The HLT's level after the sparge should be lower than before it.";
}
/* the demo's BrewScribe taking draft 5's body, as its call does: all or nothing. A reading that reminder doesn't take,
   two of one kind, a pair it doesn't offer, a figure outside its range or levels it can't work from are a bad request
   (400), in its words; an entry_id saved with other figures, no log open, a log that isn't the open one any more or a
   vessel it can't tell are refused (409). The same readings again answer 200 and save nothing. Saved (201), each is the
   one standing in its stage */
function rdTake(b) {
  const S = st.bscribe, SM = st.scribeMock;
  if (!S) return [404, null];
  const rem = S.reminders.find(r => r.title === b.title), L = Array.isArray(b.readings) ? b.readings : [];
  if (!rem) return [400, {error: `BrewScribe takes no readings for ${b.title}`}];
  if (!L.length) return [400, {error: "Send at least one reading."}];
  if (new Set(L.map(r => r.kind)).size < L.length) return [400, {error: "Send one reading of each kind at most."}];
  for (const r of L) { const why = rdRefuse(S, rem, r); if (why) return [400, {error: why}]; }
  const keys = L.map(r => rdKey(b.day_id, b.title, Object.fromEntries(Object.entries(r).filter(([k]) => k !== "entry_id")))), said = SM.said || (SM.said = {});
  if (L.some((r, i) => SM.ids[r.entry_id] != null && SM.ids[r.entry_id] !== keys[i])) return [409, {error: "BrewScribe already has a different reading saved under this one's ID, so this one wasn't saved.", reason: "entry_id_reused"}];
  const ok = texts => ({day_id: b.day_id, stage: rem.stage, vessel: rem.vessel, saved: L.map((r, i) => ({entry_id: r.entry_id, kind: r.kind, text: texts[i]})), text: DEMO.rdSaid(rem, L[0].kind, texts)});
  if (L.every(r => SM.ids[r.entry_id] != null)) return [200, ok(L.map(r => said[r.entry_id]))];
  if (!S.log) return [409, {error: S.why_not, reason: "no_open_log"}];
  if (S.log.day_id !== b.day_id) return [409, {error: "BrewScribe's open log has changed, so this reading wasn't saved. Check BrewScribe's page, then try again.", reason: "log_changed"}];
  if (rem.vessel_problem) return [409, {error: `${rem.vessel_problem} This reading wasn't saved. Record it on BrewScribe's page.`, reason: "vessel_unknown"}];
  return [201, ok(L.map((r, i) => { if (SM.ids[r.entry_id] == null) { SM.ids[r.entry_id] = keys[i]; said[r.entry_id] = DEMO.rdApply(S, b.title, r, lvTaken()); } return said[r.entry_id]; }))];
}
/* ---------- boil additions for BrewScribe ----------
   CraftBeerPi's reminders to add something to the boil take what went in here, for BrewScribe's brew log, as the
   readings reminders do: the boil's hop alerts (kind "hop-1" to "hop-6", one addition each, a hop or anything else
   boiled, as Whirlfloc), the first-wort reminder (kind "first-wort", one hop or more) and the whirlpool's (kind
   "whirlpool-hops"). BrewScribe names the additions it can record in GET /brewscribe/api/brew-day/additions. Such a
   reminder gets OK (CraftBeerPi's own passive Added/OK button, which records nothing) and RECORD HOPS, RECORD ADDITION
   or RECORD ADDITIONS. Without the endpoint (404) it keeps its single button. SAVE records all included additions in
   one batch POST /brewscribe/api/brew-day/additions, then closes the reminder via its passive dismiss action unless an
   item was left out or the reminder's button advances a step (never auto-pressed). */
const AD_KINDS = /^(hop-\d+|first-wort|whirlpool-hops)$/;
const AD_MASS = ["oz", "g", "lb", "kg"];
const AD_STEP = DEMO.AD_STEP, AD_COUNT = DEMO.AD_COUNT, adText = DEMO.adText, adAmt = DEMO.adAmt, adSay = DEMO.adSay, adSaved = DEMO.adSaved;
const adPassiveAct = p => p && Array.isArray(p.action) ? p.action.find(q => /^(ok|added)$/i.test(String(q.label || "").trim())) || null : null;
const adBannerHold = x => !!(x && Array.isArray(x.acts) && x.acts.some(a => a.hold || /^start the boil$/i.test(String(a.label || "").trim())));
const adBannerPrompt = x => !DEMO_MODE && x && x.pid != null ? st.prompts.find(q => String(q.id) === String(x.pid)) || null : null;
const adCanClose = x => DEMO_MODE ? !(x && x.hold) : !!adPassiveAct(adBannerPrompt(x));
const adSavedShort = s => !s ? "" : (typeof s.short === "string" && s.short)
  || (typeof s.amount === "number" && Number.isFinite(s.amount) && s.unit && s.name ? adSay(s.amount, s.unit, s.name) : typeof s.text === "string" ? s.text : "");
const adSavedLabel = s => {
  const t = s && typeof s.text === "string" ? s.text.trim() : "";
  if (t) return /recorded in brewscribe/i.test(t) ? (t.endsWith(".") ? t : `${t}.`) : `${t} recorded in BrewScribe.`;
  const sh = adSavedShort(s);
  return sh ? `${sh} recorded in BrewScribe.` : "Recorded in BrewScribe.";
};
/* validate and normalize GET /brewscribe/api/brew-day/additions */
function adClean(A) {
  if (!A || typeof A !== "object" || !Array.isArray(A.additions)) return null;
  const isNum = v => typeof v === "number" && Number.isFinite(v), str = v => typeof v === "string", obj = v => !!v && typeof v === "object";
  const adds = A.additions.filter(a => obj(a) && str(a.addition_key) && a.addition_key && str(a.occurrence_id) && a.occurrence_id && str(a.notification_kind) && a.notification_kind).map(a => {
    const p = obj(a.planned) ? a.planned : {};
    const vessel = obj(a.vessel) && str(a.vessel.name) ? a.vessel : (str(a.vessel) && a.vessel ? {id: null, name: a.vessel} : null);
    const saved = obj(a.saved) && (str(a.saved.entry_id) || str(a.saved.text)) ? a.saved : null;
    return Object.assign({}, a, {
      step_id: a.step_id != null && a.step_id !== "" ? String(a.step_id) : "",
      stage: str(a.stage) ? a.stage : "",
      stage_name: str(a.stage_name) ? a.stage_name : "",
      vessel,
      problem: str(a.problem) && a.problem.trim() ? a.problem.trim() : null,
      page: str(a.page) && a.page.startsWith("/brewscribe/") ? a.page : "/brewscribe/#now",
      instruction: str(a.instruction) ? a.instruction : "",
      planned: {
        type: ["hops", "fining", "other"].includes(p.type) ? p.type : "other",
        name: str(p.name) ? p.name : "",
        amount: isNum(p.amount) ? p.amount : null,
        unit: str(p.unit) && p.unit.trim() ? p.unit.trim() : null,
        alpha_acid_percent: isNum(p.alpha_acid_percent) ? p.alpha_acid_percent : null,
      },
      saved,
    });
  });
  return {
    log: obj(A.log) && str(A.log.day_id) ? A.log : null,
    why_not: str(A.why_not) ? A.why_not : null,
    recipe_link_id: str(A.recipe_link_id) && A.recipe_link_id ? A.recipe_link_id : null,
    additions: adds,
  };
}
/* match addition offers to a notification by kind and step_id, falling back to a unique observed/running boil step
   when step_id is absent, and pinning that step_id per notification id so earlier reminders are never relabelled */
function adMatchAdds(x, A) {
  const all = (A.additions || []).filter(a => a.notification_kind === x.kind);
  if (x.step != null) return all.filter(a => a.step_id === x.step);
  if (DEMO_MODE) return all;
  const pid = x.pid != null ? String(x.pid) : null;
  if (pid && st.adPin && st.adPin.has(pid)) {
    const pinned = st.adPin.get(pid);
    return pinned == null ? [] : all.filter(a => a.step_id === pinned);
  }
  const steps = [...new Set(all.map(a => a.step_id).filter(Boolean))];
  if (steps.length === 1) {
    if (pid && st.adPin) st.adPin.set(pid, steps[0]);
    return all;
  }
  if (steps.length > 1) {
    const S = (M && M.RECIPE && M.RECIPE.steps) || [];
    let cand = S.filter(s => s && s.status === "A" && steps.includes(String(s.id)));
    if (!cand.length && x.kind === "first-wort") {
      const ro = runoffStep();
      const bo = ro >= 0 ? S.find((s, i) => i > ro && s && s.boil && steps.includes(String(s.id))) : null;
      if (bo) cand = [bo];
    }
    const chosen = cand.length === 1 ? String(cand[0].id) : null;
    if (pid && st.adPin) st.adPin.set(pid, chosen);
    return chosen ? all.filter(a => a.step_id === chosen) : [];
  }
  return all;
}
/* the reminder's additions BrewScribe can record. Never offered on a heat-starting hold prompt such as Ready to boil? */
function adOffer(x, A) {
  if (adBannerHold(x)) return null;
  const adds = adMatchAdds(x, A);
  if (!adds.length && A.log) return null;
  const a = adds[0] || {};
  let prob = adds.map(y => y.problem).find(Boolean) || null;
  if (!prob && A.log && !A.recipe_link_id) prob = A.why_not || "BrewScribe can't match this recipe to the open log.";
  const rem = {title: phTitle(x), stage: a.stage || "", stage_name: a.stage_name || "", vessel: a.vessel ? a.vessel.name : null,
    vessel_problem: prob, page: a.page || "/brewscribe/#now"};
  return {A, rem, adds, add: true, ph: false, rds: [], kind: x.kind};
}
const adHops = o => o.adds.length > 0 && o.adds.every(a => a.planned.type === "hops");
function adTitle(o) {
  if (o.kind === "first-wort") return "FIRST WORT HOPS";
  if (o.kind === "whirlpool-hops") return "WHIRLPOOL HOPS";
  return adHops(o) ? "BOIL HOPS" : o.adds.length > 1 ? "BOIL ADDITIONS" : "BOIL ADDITION";
}
const adRecWord = o => adHops(o) ? "RECORD HOPS" : o.adds.length > 1 ? "RECORD ADDITIONS" : "RECORD ADDITION";
/* RECORD's small line: "for BrewScribe"; once some are recorded, what's still to come; once all are, what was */
function adRecSmall(o) {
  const left = o.adds.filter(a => !a.saved), done = o.adds.filter(a => a.saved);
  if (!done.length) return "for BrewScribe";
  if (left.length) return `${rdJoin(left.map(a => a.planned.name || a.instruction || "addition"))} to come`;
  return o.adds.length > 2 ? "all recorded" : o.adds.length === 2 ? "both recorded" : `${adSavedShort(done[0].saved)} recorded`;
}
const adUnit = (P, a, i) => (P && P.unit && P.unit[i]) || a.planned.unit || "";
/* an amount's or alpha acid's figure, by its key, as the readings box has its figures (phFig) */
function adField(o, k) {
  const i = +k.slice(2), a = o.adds[i], pl = a.planned;
  if (k.startsWith("ap")) return {dec: 1, min: 0, max: 30, from: pl.alpha_acid_percent ?? 8, usual: {min: 2, max: 20}, nudge: 0.1, unit: "%", name: "Alpha acid"};
  const u = adUnit(st.ph, a, i), [dec, nudge, start] = AD_STEP[u] || [2, 0.01, 1], from = u === pl.unit && pl.amount != null ? pl.amount : start;
  return {dec, min: 0, max: Infinity, from, usual: {min: 0, max: +(Math.max(from, start) * 2).toFixed(dec)}, nudge, unit: u, name: "The amount"};
}
/* the box opened: each addition's name and amount as the recipe has them, no alpha acid, none left out */
function adInit(P, o) {
  const d = {};
  o.adds.forEach((a, i) => { d["an" + i] = a.planned.name || ""; d["aa" + i] = a.planned.amount == null ? "" : adText(a.planned.amount, a.planned.unit); d["ap" + i] = ""; });
  Object.assign(P, {f: Object.assign(d, P.f), unit: [], out: []});
}
/* what SAVE records: each addition not yet recorded and not left out, and the first thing that stops SAVE */
function adReads(o) {
  const P = st.ph, list = [], bad = [];
  o.adds.forEach((a, i) => {
    if (a.saved || P.out.includes(i)) return;
    const hop = a.planned.type === "hops", name = String(P.f["an" + i] || "").trim(), F = adField(o, "aa" + i), v = phNum(rdTxt(P, "aa" + i), F.dec);
    const ps = rdTxt(P, "ap" + i).trim(), pc = phNum(ps, 1), who = name || a.planned.name || a.instruction || "addition";
    if (!name) return bad.push(`Give the ${hop ? "hop's" : "addition's"} name.`);
    if (!F.unit) return bad.push(`Choose ${who}'s unit.`);
    if (v == null) return bad.push(`Give ${who}'s amount.`);
    if (v <= 0) return bad.push(`${who}'s amount is more than 0: check the figure.`);
    if (hop && ps && pc == null) return bad.push("The alpha acid isn't a figure: check it, or leave it empty.");
    if (hop && pc != null && (pc < 0 || pc > 30)) return bad.push("Alpha acid is between 0 and 30 %: check the figure.");
    const actual = {type: a.planned.type, name, amount: v, unit: F.unit};
    if (hop && pc != null) actual.alpha_acid_percent = pc;
    list.push({a, i, send: {addition_key: a.addition_key, occurrence_id: a.occurrence_id, actual}, text: adSay(v, F.unit, name)});
  });
  return {list, bad: bad[0] || ""};
}
function adSaveWhy(o) {
  const cant = phCant(o);
  if (st.link === "lost") return PAUSED;
  if (st.pend.ph) return st.pend.ph === "post" ? PH_WAIT : WAIT;
  if (st.pend.b) return WAIT;
  if (cant) return cant.why;
  const R = adReads(o);
  if (R.bad) return R.bad;
  return R.list.length ? "" : "Nothing to record: every addition is left out.";
}
/* SAVE's small line: the reminder closes once every addition is recorded (if it has a passive dismiss action); else it stays */
function adGoSmall(o, R) {
  const given = R.list.length ? R.list.map(r => r.a) : o.adds.filter((a, i) => !a.saved && !st.ph.out.includes(i));
  const left = o.adds.filter(a => !a.saved && !given.includes(a));
  if (left.length) return `the reminder stays for ${rdJoin(left.map(a => a.planned.name || a.instruction || "addition"))}`;
  return adCanClose(st.banner) ? "closes the reminder too" : "";
}
/* SAVE names what it records: "SAVE 3.00 oz Centennial", "SAVE 2 ADDITIONS"; "SAVE – –" while nothing can be */
function adGoHTML(o) {
  const R = adReads(o), n = R.list.length;
  return b("cmdbtn phgo", st.pend.ph ? "SAVING…" : n === 0 ? "SAVE – –" : n === 1 ? `SAVE ${esc(R.list[0].text)}` : `SAVE ${n} ADDITIONS`, esc(adGoSmall(o, R)), {cmd: "ph:save", why: adSaveWhy(o)});
}
/* the amount's help line: the recipe's, until it is changed */
function adAmtHelp(o, i) {
  const a = o.adds[i], pl = a.planned, F = adField(o, "aa" + i), v = phNum(rdTxt(st.ph, "aa" + i), F.dec);
  return v != null && F.unit === pl.unit && v === pl.amount ? "The recipe's amount. Change it if you added more or less." : "As you added it.";
}
/* the addition box: the readings box's anatomy, titled with what it records (BOIL HOPS, BOIL ADDITION, FIRST WORT HOPS) */
function adBoxHTML(o) {
  const P = st.ph, {rem} = o, why = st.pend.ph ? (st.pend.ph === "post" ? PH_WAIT : WAIT) : "", R = adReads(o);
  return `<h2 class="pht" id="ph-t">${esc(adTitle(o))}</h2><p class="phfor">For BrewScribe's log: ${esc(rem.stage_name)}${rem.vessel ? `, ${esc(rem.vessel)}` : ""}.</p>`
    + `<div class="phmid">${o.adds.map((a, i) => adPartHTML(o, a, i, why)).join("")}</div>`
    + `<p class="rdsaves" id="rd-saves" data-live>${esc(R.list.length > 1 ? `Records ${rdJoin(R.list.map(r => r.text))}.` : "")}</p>`
    + `<p class="note" id="ph-note">${esc(st.notes.ph || P.err || "")}</p>`
    + `<div class="phact">${adGoHTML(o)}${b("cmdbtn", "CANCEL", "", {cmd: "ph:x", why})}</div>`
    + b("phpage", `ON BREWSCRIBE'S PAGE${EXT_ICON}<span class="sr"> (opens ${esc(rem.stage_name)} in BrewScribe's tab)</span>`, "", {cmd: "ph:page", why});
}
/* an addition's part: its name, filled in, with LEAVE OUT where the reminder names several; a hop's unit; the amount;
   a hop's alpha acid, optional. One already recorded says so; one left out is a line with INCLUDE */
function adPartHTML(o, a, i, why) {
  const P = st.ph, pl = a.planned, hop = pl.type === "hops", multi = o.adds.length > 1, ro = why ? " readonly" : "", dis = why ? ` aria-disabled="true" data-why="${esc(why)}"` : "";
  const who = pl.name || a.instruction || "addition";
  if (a.saved) return `<div class="rdpart adpart"><p class="rdkept">${esc(adSavedLabel(a.saved))}</p></div>`;
  if (P.out.includes(i)) return `<div class="rdpart adpart adout"><p>${esc(a.instruction || who)}: left out, not recorded.</p>${b("rdq", "INCLUDE", "", {cmd: `ph:out:${i}`, why, label: `Include ${who}`})}</div>`;
  const U = adUnit(P, a, i), id = k => `ad-${k}${i}`;
  const fig = (k, q) => {
    const F = adField(o, k + i), by = [q.tgt ? `${id(k)}-tg` : "", `${id(k)}-h`].filter(Boolean).join(" ");
    return `<div class="phsec"><p class="phlab"><label for="${id(k)}" id="${id(k)}-l">${q.lab}</label>${q.tgt ? `<span class="phtgt" id="${id(k)}-tg">${esc(q.tgt)}</span>` : ""}</p>${q.top || ""}`
      + phRowHTML(`${id(k)}-l`, `<input id="${id(k)}" data-k="${k}${i}" inputmode="decimal" autocomplete="off" maxlength="6" value="${esc(rdTxt(P, k + i))}" aria-describedby="${by}"${ro}>`, phAdj(id(k), k + i, F, rdTxt(P, k + i), q.adj, why))
      + `<p class="phhelp" id="${id(k)}-h" data-live>${esc(q.help)}</p></div>`;
  };
  const leave = multi ? b("rdq", "LEAVE OUT", "", {cmd: `ph:out:${i}`, why, label: `Leave ${who} out: not recorded here`}) : "";
  const name = `<div class="phsec"><p class="phlab adlab"><label for="${id("an")}" id="${id("an")}-l">${hop ? "Hop" : "Addition"}</label>${leave}</p>`
    + `<input class="adname" id="${id("an")}" data-k="an${i}" autocomplete="off" maxlength="40" value="${esc(rdTxt(P, "an" + i))}" aria-describedby="${id("an")}-h"${ro}>`
    + `<p class="phhelp" id="${id("an")}-h">Change it if you used ${hop ? "another hop" : "something else"}.</p></div>`;
  const units = hop ? `<div class="rdpick adunit" role="radiogroup" aria-labelledby="${id("aa")}-l">${AD_MASS.map((u, j) => `<button type="button" role="radio" aria-checked="${u === U}" tabindex="${u === U ? 0 : -1}" data-cmd="ph:unit:${i}:${j}"${dis}><span class="lb">${u}</span></button>`).join("")}</div>` : "";
  const amt = fig("aa", {lab: `Amount, ${esc(AD_COUNT.includes(U) ? `${U}s` : U || "unit")}`, adj: `${who} amount`, tgt: pl.amount != null && pl.unit ? `recipe ${adAmt(pl.amount, pl.unit)}` : "", top: units, help: adAmtHelp(o, i)});
  const alpha = hop ? fig("ap", {lab: "Alpha acid, %", adj: "Alpha acid", tgt: pl.alpha_acid_percent != null ? `recipe ${pl.alpha_acid_percent.toFixed(1)} %` : "", help: "Optional: from the packet. Left empty, none is recorded."}) : "";
  return `<div class="rdpart adpart" data-part="add${i}">${name}${amt}${alpha}</div>`;
}
/* − and +: from the figure typed, or where they start, kept within what BrewScribe takes; said aloud */
function adStep(o, k, d) {
  const P = st.ph, F = adField(o, k), f = 10 ** F.dec, v = Math.min(F.max, Math.max(F.min, Math.round(((phNum(rdTxt(P, k), F.dec) ?? F.from) + d) * f) / f));
  rdPut(P, k, k.startsWith("aa") ? adText(v, F.unit) : v.toFixed(F.dec));
  say(k.startsWith("aa") ? adAmt(v, F.unit) : `${v.toFixed(F.dec)} % alpha acid`);
  renderAll();
}
/* a hop's unit chosen: its amount empties, as an amount in one unit is another in the next; never converted. Said aloud */
function adUnitPick(i, j) {
  const P = st.ph, o = P && phOwn(), a = o && o.add ? o.adds[i] : null, u = AD_MASS[j];
  if (!a || !u || st.pend.ph) return;
  if (adUnit(P, a, i) !== u) { P.unit[i] = u; P.f["aa" + i] = ""; }
  say(`${u}. Give the amount in ${u}.`);
  renderAll();
}
function adUnitStep(el, dir) {
  const m = el && /^ph:unit:(\d+):(\d+)$/.exec(el.dataset.cmd || "");
  if (!m) return;
  const j = (+m[2] + dir + AD_MASS.length) % AD_MASS.length;
  adUnitPick(+m[1], j);
  if (root) $(`#ph-box [data-cmd="ph:unit:${m[1]}:${j}"]`)?.focus();
}
/* LEAVE OUT and INCLUDE: an addition not recorded here, or back; focus on the button that brings it back, or its amount */
function adOut(i) {
  const P = st.ph;
  if (!P || !P.out || st.pend.ph) return;
  P.out = P.out.includes(i) ? P.out.filter(x => x !== i) : [...P.out, i];
  renderAll();
  timers.push(setTimeout(() => { if (root) $(P.out.includes(i) ? `#ph-box [data-cmd="ph:out:${i}"]` : `#ad-aa${i}`)?.focus(); }, 0));
}
/* what SAVE sends: the batch, each addition with an entry_id. One sent again as it was keeps its entry_id, so a SAVE
   again after no answer records nothing twice; a changed one gets a new one. what: its words for LOG */
function adBody(o) {
  const R = adReads(o), day = o.A.log ? o.A.log.day_id : null, sent = st.adSent || {};
  const additions = R.list.map(r => {
    const key = JSON.stringify([day, r.send]), k = r.a.addition_key, id = sent[k] && sent[k].key === key ? sent[k].id : phUUID();
    sent[k] = {key, id};
    return Object.assign({entry_id: id}, r.send);
  });
  st.adSent = sent;
  return {body: {day_id: day, recipe_link_id: o.A.recipe_link_id, additions}, what: rdJoin(R.list.map(r => r.text))};
}
/* each addition BrewScribe now has, in Brew Day's copy */
function adHad(b, res) {
  const A = DEMO_MODE ? st.scribe : st.adScribe;
  if (!A || !A.additions) return;
  const said = res && Array.isArray(res.saved) ? res.saved : [];
  b.additions.forEach(r => {
    const a = A.additions.find(y => y.addition_key === r.addition_key && y.occurrence_id === r.occurrence_id);
    if (!a) return;
    const local = adSaved(r);
    const s = said.find(y => y && (y.entry_id === r.entry_id || (y.addition_key === r.addition_key && y.occurrence_id === r.occurrence_id)));
    a.saved = s ? Object.assign({}, local, s, {short: s.short || local.short}) : local;
  });
}
/* every addition the reminder names recorded, in Brew Day's copy */
function adDone(x) { const o = phOffer(x); return !o || !o.add || o.adds.every(a => a.saved); }
/* a hop alert answered in demo mode: its addition done in the recipe column */
function adAnswered(x) {
  const m = /^hop-(\d+)$/.exec(x.kind || "");
  if (m && st.recipe && st.recipe.adds) st.recipe.adds[+m[1] - 1] = "done";
}
/* the demo's BrewScribe recording the batch, all or none */
function adTake(b) {
  const S = st.bscribe, SM = st.scribeMock;
  if (!S) return [404, null];
  const L = Array.isArray(b.additions) ? b.additions : [], offers = L.map(r => (S.additions || []).find(a => a.addition_key === r.addition_key && a.occurrence_id === r.occurrence_id));
  if (!L.length) return [400, {error: "Send at least one addition."}];
  if (offers.some(a => !a)) return [409, {error: "BrewScribe's recipe has changed, so nothing was recorded. Check BrewScribe's page, then try again.", reason: "occurrence_changed"}];
  if (new Set(offers.map(a => a.step_id)).size > 1) return [400, {error: "Send the additions of one step at a time."}];
  if (L.some(r => { const x = r.actual || {}; return !x.name || !x.type || !x.unit || !(x.amount > 0); })) return [400, {error: "Give each addition's name, amount and unit."}];
  const keys = L.map(r => JSON.stringify([b.day_id, Object.fromEntries(Object.entries(r).filter(([k]) => k !== "entry_id"))]));
  if (L.some((r, i) => SM.ids[r.entry_id] != null && SM.ids[r.entry_id] !== keys[i])) return [409, {error: "BrewScribe already has a different addition under this one's ID, so nothing was recorded.", reason: "entry_id_reused"}];
  const a0 = offers[0], ok = () => ({day_id: b.day_id, stage: a0.stage, vessel: a0.vessel.name, saved: offers.map(a => a.saved),
    text: `${rdJoin(offers.map(a => a.saved.text))} recorded in BrewScribe (${a0.stage_name}, ${a0.vessel.name})`});
  if (L.every(r => SM.ids[r.entry_id] != null)) return [200, ok()];
  if (!S.log) return [409, {error: S.why_not, reason: "no_open_log"}];
  if (S.log.day_id !== b.day_id) return [409, {error: "BrewScribe's open log has changed, so nothing was recorded. Check BrewScribe's page, then try again.", reason: "log_changed"}];
  const taken = offers.find((a, i) => a.saved && a.saved.entry_id !== L[i].entry_id);
  if (taken) return [409, {error: `${adSavedShort(taken.saved)} was recorded on another screen, so nothing was recorded here.`, reason: "addition_recorded"}];
  L.forEach((r, i) => { SM.ids[r.entry_id] = keys[i]; offers[i].saved = adSaved(r); });
  return [201, ok()];
}
function cmdLoad(i) {
  if (i !== 0) { renderAll(); return toast(`Mockup: only Test Recipe v5 is filled in here. On the real screen, LOAD sends ${M.BOOK[i].n} to Brew Steps, as the Recipe Book does today.`); }
  send("r:load", "load", `${M.BOOK[0].n} loaded`, () => { M.RECIPE = {...M.RECIPE, name: M.BOOK[0].n}; st.recipe = {state: "ready", cur: 0, left: 0, adds: []}; st.finished = false; });
}
/* LOAD from OTHER RECIPE's book: one LOADING… at the row pressed, the others greyed meanwhile; once CraftBeerPi has the
   recipe, the box closes and the column is the recipe, ready to start. Kettles, pumps and timers stay as they are. The
   strike water box goes with the recipe it was for: the demo has its numbers for v5's brew only */
function cmdLoad2(i) {
  const steps = i === 0 ? DEMO.RECIPE.steps : DEMO.BOOK_STEPS[i];
  if (!steps) { renderAll(); return toast(`Mockup: ${M.BOOK[i].n} isn't filled in here. On the real screen, LOAD sends it to Brew Steps.`); }
  send("r:load", String(i), `${M.BOOK[i].n} loaded`, () => {
    st.swd = null;
    M.RECIPE = {...M.RECIPE, name: M.BOOK[i].n, steps: steps.map(s => ({...s}))};
    st.recipe = {state: "ready", cur: 0, left: 0, adds: []};
    st.finished = false; st.rbOpen = false; st.cmpOpen = false;
  });
}
/* ALL OFF: stop the recipe first so it can't switch a kettle back on, then every vessel to MANUAL,
   then both elements and both pumps off */
function cmdAllOff() {
  const running = st.recipe && st.recipe.state === "running";
  const cav = Object.keys(M.ACT).filter(id => M.ACT[id].override).map(id => `${M.ACT[id].name}'s override switch can still run it`).join(" · ");
  st.confirmNext = false; st.confirmReset = false; st.confirmUnload = false; st.edit = null;
  send("alloff", "off", `ALL OFF: elements and pumps off, every vessel MANUAL${running ? ", recipe stopped" : ""}`, () => {
    if (running) st.recipe.state = "stopped";
    ["hlt", "mt", "bk"].forEach(v => { if (st.v[v].mode === "auto") setMode(v, "manual"); });
    Object.keys(M.ACT).forEach(id => setActor(id, false));
    if (st.banner && /^act:/.test(st.banner.cmd || "")) st.banner = null;
  }, cav);
}
/* one rest timer, kept by CraftBeerPi, so the monitor and the phone show the same one */
function cmdTimer(x) {
  const t = st.timer;
  if (x === "go") {
    if (t.running) send("tm", "pause", `Rest timer paused, ${mmss(t.left)} to go`, () => { t.running = false; });
    else if (t.left > 0) send("tm", "start", `Rest timer started, ${mmss(t.left)} to go`, () => { t.running = true; });
    return;
  }
  t.left = Math.min(5 * 3600, Math.max(60, t.left + parseInt(x, 10)));
  renderAll();
}

/* ---------- live commands: sent to CraftBeerPi ---------- */
// The mockup's send(), for real: the button says "switching…" until CraftBeerPi answers, then the event line
// says "confirmed", or "failed" and why. o.ok and o.fail run before the screen is drawn again.
async function exec(key, dir, label, request, o = {}) {
  if (st.pend[key]) return null;
  const g = gen;
  st.pend[key] = dir; renderAll();
  let res;
  try { res = await request(); } catch (e) { res = {ok: false, status: 0, error: "network"}; }
  if (g !== gen) return res;
  delete st.pend[key];
  /* CraftBeerPi refused it for a reason the command says in its own words (o.refused: true when it has): neither
     "confirmed" nor "failed" */
  if (!res.ok && o.refused && o.refused(res)) {
    if (last) applyLive(last);
    renderAll();
    return res;
  }
  if (res.ok) {
    if (o.ok) o.ok(res);
    if (!o.quiet) {
      logEvent(label, "confirmed", "ok", o.cav || "");
      say(label + ": confirmed" + (o.cav ? `. ${o.cav[0].toUpperCase()}${o.cav.slice(1)}.` : ""));
    }
  } else {
    // o.why: the reason in the command's own words, when it has them for this answer (a timer's UNDO refused)
    const w = (o.why && o.why(res)) || failWhy(res);
    logEvent(label, "failed: " + w, "bad");
    say(`${label}: failed, ${w}.`, true);
    if (o.fail) o.fail(res, w);
  }
  if (last) applyLive(last);
  renderAll();
  return res;
}
const expect = (key, value) => { st.expect[key] = {value, until: Date.now() + EXPECT_MS}; };
const alarm = (text, act, cmd) => { st.alarm = {tone: "alarm", title: "Command failed", text, act, cmd, fresh: true}; };
function liveAct(id) {
  const A = M.ACT[id], a = st.a[id];
  if (!A.id) return;
  const want = a.failed ? a.failed === "on" : !a.on;
  exec("a:" + id, want ? "on" : "off", actLabel(id, want), () => api.actor(A.id, want), {
    cav: !want && A.override ? "its override switch can still run it" : "",
    ok: () => {
      delete st.fail[id]; expect("a:" + id, want);
      if (st.alarm && st.alarm.cmd === "act:" + id) st.alarm = null;
    },
    fail: () => {
      st.fail[id] = want ? "on" : "off";
      // heat is not switched on from the title bar: the button itself takes a held press. TRY AGAIN beside the words
      // says the rest
      if (want && A.kind === "heat") alarm(`${A.name} did not switch on. It is still off. Hold its button to try again.`, "OK", "b:ok");
      else alarm(`${A.name} did not switch ${want ? "on" : "off"}.`, "TRY AGAIN", "act:" + id);
    }
  });
}
function liveMode(v, m) {
  const k = M.K[v], auto = m === "auto";
  if (!k) return;
  exec("m:" + v, m, `${M.VNAME[v]} ${m.toUpperCase()}`, async () => {
    // The mash tun's HERMS drives the HLT element; the HLT's own AUTO would fight it, so it stops first,
    // as in the mockup. (CraftBeerPi only warns when two logics share a heater.)
    if (auto && v === "mt" && M.HERMS && M.K.hlt && st.v.hlt.mode === "auto") {
      const r = await api.kettle(M.K.hlt.id, false);
      if (!r.ok) return r;
      expect("m:hlt", false);
    }
    return api.kettle(k.id, auto);
  }, {
    ok: () => expect("m:" + v, auto),
    fail: () => auto
      ? alarm(`The ${M.VNAME[v].toLowerCase()} did not switch to AUTO. It is still MANUAL. Hold AUTO to try again.`, "OK", "b:ok")
      : alarm(`The ${M.VNAME[v].toLowerCase()} did not switch to MANUAL. Its AUTO may still be running.`, "TRY AGAIN", `mode:${v}:manual`)
  });
}
function liveTarget(v, val, label, cav = "") {
  const k = M.K[v];
  if (!k) return renderAll();
  // what it was, in the words the faceplate used: the new boil kettle's target is BOIL or a hold
  const was = st.v[v].sv, wasText = bkNew(v) && !(was > 0 && was < bkLetGo()) ? "BOIL" : `${f1(was)} ${M.U}`;
  exec("t:" + v, "set", label || `${M.VNAME[v]} target ${val.toFixed(1)} ${M.U}`, () => api.target(k.id, val), {
    cav,
    ok: () => expect("t:" + v, val),
    fail: () => alarm(`The ${M.VNAME[v].toLowerCase()} target did not change. It is still ${wasText}.`, "OK", "b:ok")
  });
}
// The boil power button's command. CraftBeerPi answers both with "done" whatever happened: BoilPower refuses a level it
// can't use with a warning and keeps its own, and set_power only logs a failure. So what counts is the level CraftBeerPi
// holds afterwards, which every page is sent as soon as it changes. dir: which button waits, the box's SET or −5 %/+5 %.
function livePower(boil, val, was, label, cav, dir = "set") {
  const k = M.K.bk, id = M.ACT.bkEl.id;
  if (boil ? !k : !id) return renderAll();
  const holds = () => {
    const s = last || {};
    if (boil) {
      const x = (s.kettles || []).find(q => q && q.id === k.id);
      return !!x && Math.round(num(x.props && x.props.Boil_Power) ?? NaN) === val;
    }
    const a = (s.actors || []).find(q => q && q.id === id);
    return !!a && Math.round(num(a.manual_power ?? a.power) ?? NaN) === val;
  };
  exec("p:bk", dir, label, async () => {
    const res = await (boil ? api.kettleAction(k.id, "set_boil_power", {Boil_Power: val}) : api.power(id, val));
    if (!res.ok) return res;
    for (let i = 0; i < 30 && !holds(); i++) await new Promise(r => setTimeout(r, 100));
    return holds() ? res : {ok: false, status: res.status, data: null, error: "kept"};
  }, {
    cav,
    fail: () => alarm(`The ${boil ? "boil power" : "boil element's power"} did not change. It is still ${was} %.`, "OK", "b:ok")
  });
}
/* The new BoilPower's other settings, sent as kettle actions as the boil power is, and for the same reason confirmed only
   once CraftBeerPi holds the new setting (BoilPower refuses a value it can't use with a warning and keeps its own). */
const bkProps = () => {
  const x = ((last || {}).kettles || []).find(q => q && M.K.bk && q.id === M.K.bk.id);
  return (x && x.props) || {};
};
const yes = (x, dflt) => { const s = String(x ?? "").trim().toLowerCase(); return s ? s === "yes" : dflt; };
function liveSetting(key, dir, label, action, param, holds, o) {
  const k = M.K.bk;
  if (!k) return renderAll();
  exec(key, dir, label, async () => {
    const res = await api.kettleAction(k.id, action, param);
    if (!res.ok) return res;
    for (let i = 0; i < 30 && !holds(bkProps()); i++) await new Promise(r => setTimeout(r, 100));
    return holds(bkProps()) ? res : {ok: false, status: res.status, data: null, error: "kept"};
  }, o);
}
function liveBoilAt(val, was, label, cav) {
  liveSetting("t:bk", "set", label, "set_boil_at", {Boil_Threshold: val}, p => Math.abs((num(p.Boil_Threshold) ?? NaN) - val) < 0.05, {
    cav, fail: () => alarm(`The boil kettle's boil temperature did not change. It still boils at ${was.toFixed(1)} ${M.U}.`, "OK", "b:ok")
  });
}
function liveKeep(want, label, cav) {
  liveSetting("k:bk", want ? "on" : "off", label, "set_keep_boiling", {Keep_Boiling: want ? "Yes" : "No"}, p => yes(p.Keep_Boiling, true) === want, {
    cav, ok: () => expect("k:bk", want),
    fail: () => alarm(`Keep boiling did not change. It is still ${want ? "off" : "on"}.`, "OK", "b:ok")
  });
}
function livePause(on, label) {
  const name = M.ACT.bkEl.name;
  liveSetting("a:bkEl", on ? "pause" : "resume", label, "set_paused", {Paused: on ? "Yes" : "No"}, p => yes(p.Paused, false) === on, {
    ok: () => expect("z:bk", on),
    fail: () => alarm(on ? `${name} did not pause. It is still heating.` : `${name} did not carry on. The heat is still paused: hold PAUSED to try again.`, "OK", "b:ok")
  });
}
/* START, or START NOW (now), live: START NOW sends heat_now with the start (core 4.7.7.post111), which drops step 1
   Heat strike water's time from the loaded steps and starts, as one command, so BrewStart heats at once; a start that
   fails drops nothing. LOG says which time went, before "Recipe started" */
function liveStart(force, cav = "", now = false) {
  /* a recipe not begun is checked first (pbRun); START ANYWAY, the check passed, or no check on this CraftBeerPi, comes
     back here with force */
  if (!force && pbFresh()) return pbRun(now);
  const r = st.recipe, s = r && M.RECIPE.steps[r.cur];
  const drop = (force ? !!st.pbNow : now) && !!s && s.type === "BrewStart" && r.state === "ready" && r.cur === 0;
  const dropped = drop && bsTime(s) ? `${s.n}: start now, ${bsTimeSays(s)} dropped` : "";
  /* the recipe this START is for: the one its hold began on (heldOn), or, for a check that passed, the one START was
     held on (st.pbFor). Its steps go with the start, so CraftBeerPi (core 4.7.7.post46) starts only those, and none
     already running: a recipe loaded or started on another screen just before, whose news hasn't reached this screen
     yet, is refused there (startRefused). An older CraftBeerPi ignores them */
  const on = heldOn || (force && st.pbFor) || recipeOn();
  st.confirmReset = false; st.confirmUnload = false;
  own.start = {at: Date.now(), ids: s ? [s.id] : []};
  /* START NOW's place says STARTING… while it waits (st.pbNow), and is START's again once it has answered */
  exec("r:start", "start", "Recipe started", () => api.start(on.ids, drop), {cav, refused: res => startRefused(res, on),
    ok: () => { if (dropped) logEvent(dropped, "confirmed", "ok"); },
    fail: () => alarm("The recipe did not start.", "OK", "b:ok")}).then(() => { if (st) st.pbNow = false; });
}
/* CraftBeerPi refused the start (409) because its steps aren't the ones this START was held on any more (recipe_changed),
   or one of them already runs (already_running): what this screen does when it sees that change itself (pbEnd).
   Nothing started, so no LOG line; the words come from CraftBeerPi's answer, as this screen hasn't heard of the change:
   no steps, unloaded; the same name, the recipe changed; another, another recipe loaded. START NOW refused because step
   1 isn't a BrewStart not yet started (no_brewstart_first), or BrewStart can't heat without a time (brewstart_too_old):
   CraftBeerPi's sentence, under START */
function startRefused(res, on) {
  const d = res && res.status === 409 && res.data && typeof res.data === "object" ? res.data : null;
  if (d && (d.error === "no_brewstart_first" || d.error === "brewstart_too_old")) {
    own.start = null;
    delete st.pend["r:check"]; st.pbOpen = false;
    const why = String(d.detail || "START NOW didn't start the recipe. Nothing was started.");
    note("r", why); say(why, true);
    return true;
  }
  if (!d || (d.error !== "recipe_changed" && d.error !== "already_running")) return false;
  own.start = null;
  delete st.pend["r:check"]; st.pbOpen = false;
  const steps = Array.isArray(d.steps) ? d.steps : [];
  lostSay(d.error === "already_running" ? "started" : steps.length ? "loaded" : "cleared", on, String(d.name || "") || "Brew steps");
  return true;
}
function liveStop() {
  st.confirmNext = false; st.confirmReset = false; st.confirmUnload = false;
  own.stop = Date.now();
  exec("r:stop", "stop", "Recipe stopped", api.stop, {fail: () => alarm("The recipe did not stop. It may still be running.", "TRY AGAIN", "r:stop")});
}
/* RESET TO STEP 1, for real: confirmed from the steps, as the boil power is from what CraftBeerPi holds. CraftBeerPi
   refuses a reset while a step runs (409; an older one answers 200 all the same), and another screen's START can bring
   that about after the question opened. So after its answer, up to 3 s for every step to read I */
function liveReset() {
  st.confirmReset = false;
  own.reset = Date.now();
  const waiting = () => { const S = ((last || {}).steps || []).filter(Boolean); return S.length > 0 && S.every(s => s.status === "I"); };
  exec("r:reset", "reset", "Recipe reset to step 1", async () => {
    const res = await api.reset();
    if (!res.ok) return res;
    for (let i = 0; i < 30 && !waiting(); i++) await new Promise(r => setTimeout(r, 100));
    return waiting() ? res : {ok: false, status: res.status, data: null, error: "kept"};
  }, {fail: () => alarm("The recipe was not reset. A step may be running.", "OK", "b:ok")});
}
/* UNLOAD, for real: CraftBeerPi's clear (POST /step2/clear), confirmed once the steps are gone, as RESET is from the
   steps: up to 3 s after its answer. While a step runs CraftBeerPi refuses it (409 step_running), which only a screen
   that hadn't caught up meets: nothing changes, so nothing is logged here; its sentence, the answer's detail, shows
   under the buttons for 6 s, as on the recipe pages, and its own notice of it goes in LOG as its others do. No answer,
   or another error, is a failed command, whose alarm's TRY AGAIN sends it again without asking again; an answer that
   comes after all, the steps gone, takes the alarm down (applyLive) */
function liveUnload() {
  const name = M.RECIPE.name;
  st.confirmUnload = false;
  own.unload = Date.now();
  const gone = () => !((last || {}).steps || []).some(Boolean);
  exec("r:unload", "unload", `${name} unloaded · brewing by hand`, async () => {
    const res = await api.clear();
    if (!res.ok) return res;
    for (let i = 0; i < 30 && !gone(); i++) await new Promise(r => setTimeout(r, 100));
    return gone() ? res : {ok: false, status: res.status, data: null, error: "kept"};
  }, {
    refused: res => {
      const d = res && res.status === 409 && res.data && typeof res.data === "object" ? res.data : null;
      if (!d || d.error !== "step_running") return false;
      const words = String(d.detail || "").trim() || `${d.step || "A step"} is running. Stop it before unloading the recipe.`;
      note("r", words); say(words);
      return true;
    },
    fail: () => alarm(`${name} did not unload.`, "TRY AGAIN", "r:unload-yes")
  });
}
function liveNext() {
  const r = st.recipe, nx = r && M.RECIPE.steps[r.cur + 1];
  st.confirmNext = false;
  if (!nx) return renderAll();
  own.next = {at: Date.now(), ids: [M.RECIPE.steps[r.cur].id, nx.id]};
  exec("r:next", "next", `Skipped to ${nx.n}`, api.next, {fail: () => alarm(`The recipe did not move on to ${nx.n}.`, "OK", "b:ok")});
}
function livePrompt(nid, aid) {
  const p = st.prompts.find(q => String(q.id) === nid);
  if (!p) return renderAll();
  const a = (p.action || []).find(q => String(q.id) === aid);
  // answered here already counts from the press (below), so taking it down here is all that's left
  const done = () => { if (opts.removeAlert) opts.removeAlert(p.id); };
  // a SpargeStep's Sparge started says what it starts, and its flag turning true isn't logged a second time (observe)
  const r = st.recipe, s = r && M.RECIPE.steps[r.cur];
  const sparge = !!(s && s.type === "SpargeStep" && String(p.title || "") === s.n && a && /^sparge started$/i.test(String(a.label || "").trim()));
  if (sparge) own.sparge = {at: Date.now(), id: s.id};
  /* answered here from the press, as a timer's alarm is: CraftBeerPi takes the question down on every page, this one
     too, and that can come before its answer to the press, when observe() would log it as answered on another screen */
  if (!st.pend.b) answered.add(nid);
  exec("b", `p:${nid}:${aid}`, sparge ? spargeStartedLine(s) : `${p.title} answered: ${a ? a.label : "OK"}`, () => api.answer(nid, aid), {
    ok: done,
    // 400: CraftBeerPi no longer waits for it (answered elsewhere, or withdrawn)
    fail: res => {
      if (res.status === 400) return done();
      answered.delete(nid);
      alarm(`${p.title}: your answer did not reach CraftBeerPi.`, "TRY AGAIN", `p:${nid}:${aid}`);
    }
  });
}
/* LOAD, live: the Recipe Book's own (POST /recipe/{file}/brew). From OTHER RECIPE's book (box) the row pressed says
   LOADING… and the others wait, and the box closes once CraftBeerPi has the recipe; the column is then the new one */
function liveLoad(i, box = false) {
  const x = M.BOOK[i];
  if (!x) return;
  own.load = Date.now();
  exec("r:load", box ? String(i) : "load", `${x.n} loaded`, () => api.brew(x.file), {ok: () => { if (box) { st.rbOpen = false; st.cmpOpen = false; } }, fail: () => alarm(`${x.n} did not load.`, "OK", "b:ok")});
}
/* ALL OFF: the recipe stops first so it can't switch a kettle back on, then every kettle to
   MANUAL, then both elements and both pumps, and a steam condenser's mister CraftBeerPi switches. Kettle /off always
   answers 204, so what counts is the state CraftBeerPi reports a moment later. */
async function liveAllOff() {
  if (st.pend.alloff) return;
  const g = gen, running = st.recipe && st.recipe.state === "running";
  const cav = Object.keys(M.ACT).filter(id => M.ACT[id].id && M.ACT[id].override).map(id => `${M.ACT[id].name}'s override switch can still run it`).join(" · ");
  st.confirmNext = false; st.confirmReset = false; st.confirmUnload = false; st.edit = null;
  st.pend.alloff = "off"; renderAll();
  const failed = [];
  if (M.RECIPE.steps.some(s => s.status === "A")) {
    own.stop = Date.now();
    if (!(await api.stop()).ok) failed.push("the recipe");
  }
  const kettles = ROLES.filter(v => M.K[v]);
  (await Promise.all(kettles.map(v => api.kettle(M.K[v].id, false)))).forEach((r, i) => { if (!r.ok) failed.push(`${M.VNAME[kettles[i]].toLowerCase()} AUTO`); });
  const ids = ACTS.filter(id => M.ACT[id].id), seen = new Set();
  const uniq = ids.filter(id => !seen.has(M.ACT[id].id) && seen.add(M.ACT[id].id));
  (await Promise.all(uniq.map(id => api.actor(M.ACT[id].id, false)))).forEach((r, i) => { if (!r.ok) failed.push(M.ACT[uniq[i]].name); });
  /* a steam condenser's mister CraftBeerPi switches (steps_boil_actor), which it keeps on after the boil until the wort
     has cooled: off too */
  const mister = M.MISTER && !seen.has(M.MISTER) ? M.MISTER : null, misterName = `the ${ssName()} mister`;
  if (mister && !(await api.actor(mister, false)).ok) failed.push(misterName);
  await new Promise(res => setTimeout(res, 1500));
  if (g !== gen) return;
  if (last) applyLive(last);
  ACTS.forEach(id => { if (st.a[id].on && M.ACT[id].id && !failed.includes(M.ACT[id].name)) failed.push(M.ACT[id].name); });
  if (mister && st.mister && st.mister.on && !failed.includes(misterName)) failed.push(misterName);
  ROLES.forEach(v => { if (st.v[v].mode === "auto" && !failed.includes(`${M.VNAME[v].toLowerCase()} AUTO`)) failed.push(`${M.VNAME[v].toLowerCase()} AUTO`); });
  delete st.pend.alloff;
  const label = `ALL OFF: elements and pumps off, every vessel MANUAL${running ? ", recipe stopped" : ""}`;
  if (!failed.length) {
    ACTS.forEach(id => { if (st.fail[id] === "off") delete st.fail[id]; });
    if (st.alarm && /^(act:|alloff|mode:)/.test(st.alarm.cmd || "")) st.alarm = null;
    logEvent(label, "confirmed", "ok", cav);
    say(label + ": confirmed" + (cav ? `. ${cav[0].toUpperCase()}${cav.slice(1)}.` : ""));
  } else {
    logEvent("ALL OFF", `failed: still on: ${failed.join(", ")}`, "bad");
    st.alarm = {tone: "alarm", title: "ALL OFF incomplete", text: `Still on: ${failed.join(", ")}.`, act: "TRY AGAIN", cmd: "alloff", fresh: true};
    say(`ALL OFF failed. Still on: ${failed.join(", ")}.`, true);
  }
  if (last) applyLive(last);
  renderAll();
}
function liveTimer(x) {
  const t = st.timer, fail = (res, w) => note("r", `The rest timer did not answer: ${w}.`);
  if (x === "go") {
    if (t.running) exec("tm", "pause", `Rest timer paused, ${mmss(t.left)} to go`, api.timerPause, {fail});
    else if (t.left > 0) exec("tm", "start", `Rest timer started, ${mmss(t.left)} to go`, api.timerStart, {fail});
    else note("r", "The rest timer is at 0:00. Add time with +5 MIN first.");
    return;
  }
  const s = parseInt(x, 10);
  exec(s > 0 ? "tm:up" : "tm:down", "add", `Rest timer ${s > 0 ? "plus" : "minus"} ${Math.abs(s) / 60} min`, () => api.timerAdd(s), {quiet: true, fail});
}

/* ---------- the timers ----------
   Several timers at once, each with a name, an alarm that can sound and an alert that draws the eye when it runs out.
   The mockup's (?timers=new), modelled on a four-channel kitchen timer (ThermoWorks TimeStack): all four in view, a
   finished one pulses and counts up until it is answered, and OK puts it back to its own time, ready to start again.
   CraftBeerPi keeps them on its brewing clock, so every screen shows the same ones, during a recipe as well as by hand.
   SOUND belongs to each screen: its timers and CraftBeerPi's alerts. */
const tById = id => st.tmrs.find(t => t.id === id);
/* a timer's alarm is over (answered, or the timer set anew or removed): in the demo its prompt goes, and the next one
   waiting takes the title bar at the next second; set anew or removed, CraftBeerPi takes the alarm down unanswered, so
   its line says "no longer needed". Live, CraftBeerPi withdraws the prompt and observe() changes the line */
function tAnswered(t, res = "answered") { delete t.at; delete t.interrupted; questionGone(t.name, res); if (st.banner && st.banner.timer === t.id) st.banner = null; }
const tPct = t => t.run ? Math.round(100 * (1 - t.left / t.run)) : 0;
// how long ago a timer ran out: on the demo's clock, or CraftBeerPi's brewing clock. For one brought back after a restart,
// CraftBeerPi tells only once its clock can be trusted (tOff); until then its row shows "– –" in place of the count
const tUpKnown = t => DEMO_MODE ? t.at != null : t.up != null;
const tUp = t => Math.max(0, DEMO_MODE ? st.t - t.at : t.up);
const tUpText = t => tUpKnown(t) ? "+" + tfmt(tUp(t)) : "– –";
/* a timer CraftBeerPi brought back when it started again (a power cut, say): one that was counting down comes back paused,
   one that had run out still run out. Until it is started or answered, a line across its row says how long CraftBeerPi was
   off, or, while CraftBeerPi can't tell, that it isn't known yet: a Raspberry Pi with no clock board starts with a wrong
   time after a power cut, until the network sets it */
const offFor = s => {
  if (s < 59.5) return `${Math.max(1, Math.round(s))}\u00a0s`;
  const m = Math.round(s / 60), h = Math.floor(m / 60);
  return nb(m < 60 ? `${m} min` : h >= 48 ? `${Math.round(m / 1440)} days` : m % 60 ? `${h} h ${m % 60} min` : `${h} h`);
};
const tBack = t => !!t.interrupted && (t.state === "paused" || t.state === "done");
const tOff = t => t.off == null ? "CraftBeerPi was off; for how long isn't known yet" : `CraftBeerPi was off for ${offFor(t.off)}`;
/* two timers never share a name (whatever its capitals): their alarms, titled with it, would be hard to tell apart */
const tTwin = (name, t) => st.tmrs.find(z => z !== t && z.name.toLowerCase() === name.toLowerCase());
const tTwinWhy = n => `Another timer is called ${n}. Give this one its own name, so their alarms can be told apart.`;
function tDefaultName() { let n = st.tmrs.length + 1; while (tTwin(`Timer ${n}`)) n++; return `Timer ${n}`; }
function timersHTML() {
  /* on one screen the timers are beside the drawing (tsideHTML), not in the column */
  if (tHere() !== "col") return "";
  const off = st.link === "lost" ? PAUSED : "", T = st.tmrs, e = st.tedit;
  const rows = T.map(t => trowHTML(t, off) + (e && e.id === t.id ? teditHTML(off) : ""));
  /* a timer just removed keeps its place for TUNDO seconds, with UNDO where its buttons were (tgoneHTML). While its REMOVE is on
     its way, a CraftBeerPi that has already said it's gone still has its row here, REMOVING…, so nothing below moves */
  const g = st.tgone;
  if (g && !(g.sending && T.some(t => t.id === g.t.id))) rows.splice(Math.min(g.idx, rows.length), 0, g.sending ? trowHTML(g.t, off) : tgoneHTML(g, off));
  /* + TIMER in the heading, beside SOUND, rather than a row of its own under the timers: it costs the step list nothing.
     A new timer's editor still opens at the end of the list, where the timer will be. While an editor is open it is
     greyed and says why (one editor at a time) */
  const plus = tplusHTML(off, "tplus2");
  return `<section class="tmrs" id="tmrs" aria-labelledby="tmrs-h"${e ? " data-editing" : ""}><div class="thead"><h3 id="tmrs-h">Timers</h3><div class="thr">${soundHTML()}${plus}</div></div>${rows.join("")}${e && e.id == null ? teditHTML(off) : ""}<p class="note">${esc(st.notes.t || "")}</p></section>`;
}
/* a timer just removed, for TUNDO seconds: its row keeps its place and height, so the timers under it don't move under a reaching
   hand, and UNDO takes the place of both its buttons, so a second tap on REMOVE puts it back rather than reaching
   anything else. Then the row goes. Only on the screen where REMOVE was pressed: other screens simply lose the timer */
function tgoneHTML(g, off) {
  const p = st.pend["t:" + g.t.id];
  const undo = b("cmdbtn tundo", p ? "SENDING…" : "UNDO", "put it back", {cmd: `tm2:undo:${g.t.id}`, label: p ? "" : `Undo: put ${g.t.name} back`, why: off || (p ? WAIT : "")});
  return `<div class="trow tgone" data-state="gone" id="tr-${g.t.id}" role="group" aria-label="${esc(g.t.name)} removed"${g.h ? ` style="min-height:${g.h}px;--tw:${g.w}px"` : ""}><p class="tgn"><span class="tn">${esc(g.t.name)}</span><span class="ts">removed</span></p><div class="tbtn">${undo}</div></div>`;
}
/* a timer's row: its name and state, its time large, and its buttons. Its left part opens its editor. run: this countdown's
   length (its own time, as −1 MIN and +1 MIN left it), for "of" and the bar. "of 20:00" stays whole, so a narrow
   row wraps "PAUSED ·" over "of 20:00". A timer brought back after a restart has its own line across the row, under the
   name and state, saying how long CraftBeerPi was off; the button's label ends with it, so the line is hidden from screen
   readers */
function trowHTML(t, off) {
  const p = st.pend["t:" + t.id], why = off || (p ? WAIT : ""), done = t.state === "done", run = t.state === "running", live = run || t.state === "paused";
  const time = done ? tUpText(t) : tfmt(t.left), back = tBack(t);
  const of = `<span class="nw">of ${tfmt(t.run)}</span>`;
  const sub = done ? "TIME'S UP" : run ? of : live ? `<span class="nw">PAUSED ·</span> ${of}` : "ready";
  const said = tSaid(t);
  // while its time or name is being changed, START or PAUSE waits without saying it is starting or pausing
  const btn = done ? b("cmdbtn tok", p === "ok" ? "SENDING…" : "OK", "stops the alarm", {cmd: `tm2:ok:${t.id}`, why})
    : b("cmdbtn", p === "start" ? "STARTING…" : p === "pause" ? "PAUSING…" : run ? "PAUSE" : "START", t.state === "paused" ? "carry on" : "", {cmd: `tm2:go:${t.id}`, why});
  const open = !!(st.tedit && st.tedit.id === t.id);
  /* two lines, the name and its state over the time and two buttons. REMOVE sits beside START or PAUSE in every state but
     a run-out one, always in the same place; START or PAUSE keeps the far right, where it was. A run-out timer has OK
     across the row. While its editor is open the timer keeps the one-line row, with START or PAUSE only:
     the editor fits a 1180 × 860 window with nothing to spare, and REMOVE is back when it closes */
  if (!done && !open) {
    const rm = b("cmdbtn trm", p === "rm" ? "REMOVING…" : "REMOVE", "", {cmd: `tm2:rm:${t.id}`, label: p === "rm" ? "" : `Remove ${t.name}`, why});
    return `<div class="trow tr2" data-state="${t.state}" id="tr-${t.id}"><button type="button" class="tsel" data-cmd="te:open:${t.id}" aria-expanded="false" aria-label="${esc(said)}. Change it"${off ? ` aria-disabled="true" data-why="${off}"` : ""}><span class="tn">${esc(t.name)}</span><span class="ts">${sub}</span><span class="tt" id="tt-${t.id}">${time}</span></button>${back ? `<p class="toff" aria-hidden="true">${tOff(t)}</p>` : ""}<div class="tbtn">${rm}${btn}</div>${live ? `<span class="bar"><i id="tb-${t.id}" style="width:${tPct(t)}%"></i></span>` : ""}</div>`;
  }
  return `<div class="trow${open ? " editing" : ""}" data-state="${t.state}" id="tr-${t.id}"><button type="button" class="tsel" data-cmd="te:open:${t.id}" aria-expanded="${open}" aria-label="${esc(said)}. Change it"${off ? ` aria-disabled="true" data-why="${off}"` : ""}><span class="tn">${esc(t.name)}</span><span class="ts">${sub}</span><span class="tt" id="tt-${t.id}">${time}</span></button>${back ? `<p class="toff" aria-hidden="true">${tOff(t)}</p>` : ""}<div class="tbtn">${btn}</div>${live ? `<span class="bar"><i id="tb-${t.id}" style="width:${tPct(t)}%"></i></span>` : ""}</div>`;
}
/* the names to pick, under NAME: the names in BREWDAY_TIMER_NAMES as buttons, in the setting's order, three to a row (two
   on a phone, where the page scrolls), the first six (two rows: the editor then still fits a 1920×950 screen). A tap names
   the timer, a second tap clears it; typing any other name still works. A name another timer has is greyed, and a tap
   says why. Nothing is filled in: a timer nobody names is "Timer 3", as on the server. The buttons carry their place in
   the list, not the name, so a name with a colon or quote can't break the command */
function namesHTML(e, t) {
  const all = st.names;
  if (!all.length) return `<p class="tnote">No names to pick: BREWDAY_TIMER_NAMES in Settings is blank.</p>`;
  const btns = all.slice(0, TNMAX).map((n, i) => {
    const twin = tTwin(n, t);
    return b("cmdbtn", esc(n.toUpperCase()), "", {cmd: `te:pick:${i}`, pressed: !twin && e.name === n, label: n, why: twin ? tTwinWhy(twin.name) : ""});
  }).join("");
  return `<div class="tsug" role="group" aria-label="Names to pick">${btns}</div>`;
}
/* a stopped or new timer's own time in its editor: its minutes (0 to 300) and its seconds (0 to 59), so a timer can
   be minutes and seconds, or seconds only. Each box keeps what was typed in it (e.mt, e.st) until a key or a preset sets
   the time again (teSet); a blank box counts as 0. The time they make is at least a second and at most 300 minutes:
   anything else greys START, SAVE and SET, which say why (teTime) */
const teText = e => ({m: e.mt ?? String(Math.floor(e.set / 60)), s: e.st ?? String(e.set % 60)});
function teNums(e) {
  const x = teText(e), n = v => /^\s*\d*\s*$/.test(v) ? Number(v) || 0 : null;
  return {m: n(x.m), s: n(x.s)};
}
function teTime(e) {
  const {m, s} = teNums(e);
  if (m == null || m > TMINS) return {why: `Minutes are a whole number from 0 to ${TMINS}.`};
  if (s == null || s > 59) return {why: "Seconds are a whole number from 0 to 59."};
  if (m * 60 + s > TMINS * 60) return {why: `${TMINS} minutes is the longest a timer can be.`};
  if (!m && !s) return {why: "A timer needs at least 1 second."};
  return {set: m * 60 + s, why: ""};
}
function teSet(e, set) { e.set = set; delete e.mt; delete e.st; }
/* the time, as phone and kitchen timers set one (.tset): first the presets, one row of whole minutes with their unit
   ("5 min" … "60 min"), each setting the seconds to 0 and lit while the time is exactly its minutes; then the time
   itself, one large m:ss (te-tot), the one place the whole time is read; then fine adjustment, two groups apart, each
   its −, its figure with its unit beside it and its +: "− 10 min +" and "− 0 sec +". The minutes' keys change the
   minutes by 1 and keep the seconds (to 300:00 at most); the seconds' keys take TSECS seconds off or add them, into the
   minutes past 0:55 or under 1:00. No figure on the setter stands without its unit */
const teTot = tm => tm.why ? "–:––" : `${Math.floor(tm.set / 60)}:${String(tm.set % 60).padStart(2, "0")}`;
function teTimeHTML(e, tm) {
  const x = teText(e);
  const grp = (id, name, unit, max, dn, up) => `<div class="tgrp" role="group" aria-label="${name}">${dn}<label class="tval"><input id="${id}" type="text" inputmode="numeric" maxlength="${max}" autocomplete="off" aria-label="${name}" value="${esc(x[id === "tmin" ? "m" : "s"])}"><span class="tu" aria-hidden="true">${unit}</span></label>${up}</div>`;
  const key = (sign, cmd, label) => b("cmdbtn tkey", sign, "", {cmd, label});
  return `<div class="tset"><div class="tpre" role="group" aria-label="Whole minutes">${TPRE.map(m => b("cmdbtn", `${m}<span class="tu">&nbsp;min</span>`, "", {cmd: `te:min:${m}`, pressed: tm.set === m * 60, label: `${m} minutes`})).join("")}</div>
      <output class="ttot${tm.why ? " none" : ""}" id="te-tot" for="tmin tsec" aria-label="Time">${teTot(tm)}</output>
      <div class="ttime">${grp("tmin", "Minutes", "min", 3, key("−", "te:step:-1", "One minute less"), key("+", "te:step:1", "One minute more"))}${grp("tsec", "Seconds", "sec", 2, key("−", `te:sec:-${TSECS}`, `${TSECS} seconds less`), key("+", `te:sec:${TSECS}`, `${TSECS} seconds more`))}</div></div>`;
}
/* the editor drawn again in place as its time is typed: the time, the presets and the greyed START, SAVE or SET follow
   the boxes, and the box being typed in keeps what it has and its caret (patchNode) */
function tePatch() {
  const el = $(".tedit");
  if (!el || !st.tedit) return;
  const n = document.createElement("template");
  n.innerHTML = teditHTML(st.link === "lost" ? PAUSED : "");
  if (n.content.firstElementChild) patchNode(el, n.content.firstElementChild);
}
/* one editor at a time, in place: under its timer, or where + TIMER was for a new one. A running or paused timer's time
   changes by a minute at once, as the boil power's nudges do; a stopped one is set and then saved */
function teditHTML(off) {
  const e = st.tedit, t = e.id != null ? tById(e.id) : null, live = !!t && (t.state === "running" || t.state === "paused");
  const pT = st.pend["t:" + (t ? t.id : "new")], why = off || (pT ? WAIT : "");
  /* START, SAVE and SET send the time: greyed while the boxes don't make one, saying why */
  const tm = live ? null : teTime(e), tWhy = why || (tm ? tm.why : "");
  const nm = `<div class="tfield"><label for="tnm">Name</label><input id="tnm" type="text" maxlength="${TNLEN}" autocomplete="off" spellcheck="false" value="${esc(e.name)}" placeholder="${esc(e.ph)}"></div>
    ${namesHTML(e, t)}`;
  const time = live
    ? `<p class="tleft">Time left <b id="te-left">${tfmt(t.left)}</b></p><div class="tkeys">${[[-60, "−1 MIN"], [60, "+1 MIN"]].map(([s, l]) => b("cmdbtn", l, "", {cmd: `tm2:add:${t.id}:${s}`, why})).join("")}</div><p class="tnote">Changes the time left immediately, on every screen.</p>`
    : teTimeHTML(e, tm);
  const acts = !t ? [b("cmdbtn", "CANCEL", "", {cmd: "te:x"}), b("cmdbtn", pT === "save" ? "SAVING…" : "SAVE", "start it later", {cmd: "te:save", why: tWhy}), b("cmdbtn tgo", pT === "start" ? "STARTING…" : "START", "counts down now", {cmd: "te:start", why: tWhy})]
    /* REMOVE is on the row, so the editor doesn't repeat it. A timer counting down or paused can go back to its own
       time here, stopped, as OK does after its alarm and a kitchen timer's clear does: the editor stays open, now a
       stopped timer's, so a name typed and not yet saved stays */
    : live ? [b("cmdbtn", pT === "reset" ? "SENDING…" : `BACK TO ${tfmt(t.set)}`, "ready to start again", {cmd: "te:reset", why}), b("cmdbtn tgo", pT === "name" ? "SAVING…" : "DONE", "", {cmd: "te:done", why})]
    : [b("cmdbtn", "CANCEL", "", {cmd: "te:x"}), b("cmdbtn tgo", pT === "save" ? "SAVING…" : "SET", "", {cmd: "te:save", why: tWhy})];
  /* a timer shown as a row without its buttons, where the column beside the drawing is too narrow for them (tMode): the
     editor has a second row with what the row would have, REMOVE (one tap, with UNDO on its row) and START or PAUSE */
  const two = t && t.state !== "done" && ["plain", "go"].includes(tChipped(t))
    ? `<div class="tact tact2">${b("cmdbtn trm", pT === "rm" ? "REMOVING…" : "REMOVE", "", {cmd: `tm2:rm:${t.id}`, label: pT === "rm" ? "" : `Remove ${t.name}`, why})}${tGo(t, pT, why, t.state === "paused" ? "carry on" : "")}</div>` : "";
  return `<div class="tedit" role="group" aria-labelledby="te-t"><p class="tet" id="te-t">${t ? `Change ${esc(t.name)}` : "New timer"}</p>${nm}${time}<div class="tact">${acts.join("")}</div>${two}</div>`;
}
/* SOUND: this screen's own setting, for its timers and CraftBeerPi's alerts. A browser plays sound only after a tap on the
   page, so after a reload it says so until the first tap anywhere */
function soundHTML() {
  const s = st.snd, blocked = s.on && !s.ok, alarm = SOUNDS[soundOf(st.alarmSound)].label;
  const sndBtn = `<button type="button" class="keep snd${blocked ? " blocked" : ""}" role="switch" aria-checked="${s.on}" data-cmd="snd" data-sound="${soundOf(st.alarmSound)}"><span class="box" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3.2 8.4l3 3 6.6-7"/></svg></span><span class="kl">${blocked ? "SOUND · TAP TO ALLOW" : "SOUND"}</span><span class="sr"> for timers and alerts, on this screen, as the ${esc(alarm)} sound${blocked ? ". The browser allows it after the first tap on this page" : ""}</span></button>`;
  if (!s.on || !s.ok) return sndBtn;
  const infoBtn = `<button type="button" class="snd-info" role="switch" aria-checked="${s.info !== false}" data-cmd="snd:info" data-info="${s.info === false ? "urgent" : "all"}" title="${s.info === false ? "Informational reading chimes muted; hop drops, holds, and timers still sound" : "All alerts chime; tap to mute informational reading reminders"}">${s.info === false ? "URGENT ONLY" : "ALL ALERTS"}</button>`;
  return `<span class="snd-pair">${sndBtn}${infoBtn}</span>`;
}
/* the phone's step strip: the timers that are counting, paused or have run out, one tap from their section */
function tmlHTML() {
  if (!M.TIMERS || !st.tmrs.some(t => t.state !== "stopped")) return "";
  return `<button type="button" class="tml" data-cmd="tjump"><span class="tl">TIMERS</span><span id="tml-t">${tmlText()}</span></button>`;
}
const tmlText = () => st.tmrs.filter(t => t.state !== "stopped").map(t => t.state === "done" ? `<span class="d">${esc(t.name)} TIME'S UP</span>` : `${esc(t.name)} ${t.state === "paused" ? "paused " : ""}${tfmt(t.left)}`).join(" · ");
/* the one-screen layout (brewday.css): from 1180 px wide the page never scrolls, and the recipe column's parts make way
   for one another */
const ONE_SCREEN = window.matchMedia("(min-width:1180px)");
/* where the timers are drawn (TIMER-PLACE.md, D): on one screen in a column beside the drawing, which gets narrower while
   there is a timer and is full width with none; narrower, and on a phone, in the recipe column. A CraftBeerPi without the
   timers keeps its rest timer in the column */
const tHere = () => M && M.TIMERS && ONE_SCREEN.matches ? "side" : "col";
/* what a timer's row or chip says to a screen reader, before "Change it": its name and time, how long ago it ran out,
   and how long CraftBeerPi was off where it was brought back after a restart */
function tSaid(t) {
  const done = t.state === "done", run = t.state === "running", live = run || t.state === "paused";
  return (done ? `${t.name}: time's up, ${tUpKnown(t) ? `${tfmt(tUp(t))} ago` : "how long ago isn't known yet"}` : `${t.name}: ${tfmt(t.left)}${run ? " left" : live ? " left, paused" : ", ready"}`)
    + (tBack(t) ? `. ${tOff(t)}` : "");
}
/* + TIMER, greyed while four timers are set or an editor is open, saying why */
const tplusHTML = (off, cls) => b(`cmdbtn ${cls}`, "+ TIMER", "", {cmd: "te:new", why: off || (st.tmrs.length >= TMAX ? "Four timers at most. Remove one to add another." : st.tedit ? "One timer at a time. Close the open one first." : "")});
/* START or PAUSE as on a timer's row: STARTING… or PAUSING… while CraftBeerPi answers */
const tGo = (t, p, why, hint) => b("cmdbtn", p === "start" ? "STARTING…" : p === "pause" ? "PAUSING…" : t.state === "running" ? "PAUSE" : "START", hint, {cmd: `tm2:go:${t.id}`, why});
/* a running timer with 3:00 or less to go: its time beside the drawing is bigger */
const TSOON = 180, tSoon = t => t.state === "running" && t.left <= TSOON;
/* a timer as one row of the column beside the drawing (brewday.css .tside .tchip): its name, giving way first with its
   ellipsis, its state word (paused, ready; none while counting) and its time on one line, the row's bar along its foot.
   The name and time open its editor. mode is what else it holds: "plain" nothing, "go" START or PAUSE, "full" REMOVE and
   START or PAUSE. One that has run out is Prompt Amber, counts up and has OK, while its alarm stays in the title bar. A
   timer brought back after a restart has the row's line under its name and time, saying how long CraftBeerPi was off
   (data-back), until it is started or answered */
function tchipHTML(t, off, mode) {
  const p = st.pend["t:" + t.id], why = off || (p ? WAIT : ""), done = t.state === "done", live = t.state === "running" || t.state === "paused";
  const word = done ? "TIME'S UP" : t.state === "paused" ? "paused" : t.state === "stopped" ? "ready" : "";
  const editing = !!(st.tedit && st.tedit.id === t.id), back = tBack(t) && tHere() === "side";
  const btns = mode === "plain" ? "" : done ? b("cmdbtn tok", p === "ok" ? "SENDING…" : "OK", "", {cmd: `tm2:ok:${t.id}`, label: p === "ok" ? "" : "OK, stops the alarm", why})
    : (mode === "full" ? b("cmdbtn trm", p === "rm" ? "REMOVING…" : "REMOVE", "", {cmd: `tm2:rm:${t.id}`, label: p === "rm" ? "" : `Remove ${t.name}`, why}) : "") + tGo(t, p, why, "");
  return `<div class="tchip" data-mode="${mode}" data-state="${t.state}" id="tc-${t.id}"${tSoon(t) ? " data-soon" : ""}${back ? " data-back" : ""}><button type="button" class="tcsel" data-cmd="te:open:${t.id}" aria-expanded="${editing}" aria-label="${esc(tSaid(t))}. Change it"${off ? ` aria-disabled="true" data-why="${off}"` : ""}><span class="tn">${esc(t.name)}</span><span class="ts">${word}</span><span class="tt" id="tct-${t.id}">${done ? tUpText(t) : tfmt(t.left)}</span></button>${btns ? `<span class="tcx">${btns}</span>` : ""}${back ? `<p class="toff" aria-hidden="true">${tOff(t)}</p>` : ""}${live ? `<span class="bar"><i id="tcbar-${t.id}" style="width:${tPct(t)}%"></i></span>` : ""}</div>`;
}
/* a timer just removed, as a row of the same size in its place: its name and "removed", in Dim Steel, and UNDO, for its
   TUNDO real seconds, whatever the rows around it hold, as it is the only way back */
function tcgoneHTML(g, off, mode) {
  const p = st.pend["t:" + g.t.id];
  const undo = b("cmdbtn tundo", p ? "SENDING…" : "UNDO", "put it back", {cmd: `tm2:undo:${g.t.id}`, label: p ? "" : `Undo: put ${g.t.name} back`, why: off || (p ? WAIT : "")});
  return `<div class="tchip tcgone" data-mode="${mode}" data-state="gone" id="tc-${g.t.id}" role="group" aria-label="${esc(g.t.name)} removed"><p class="tcg"><span class="tn">${esc(g.t.name)}</span><span class="ts">removed</span></p><span class="tcx">${undo}</span></div>`;
}
/* a timer just removed is in the list while its UNDO shows; while its REMOVE is on its way, a CraftBeerPi that has already
   said it's gone still has its row here, REMOVING…, so nothing below moves */
const tGoneShown = () => { const g = st.tgone; return !!g && !(g.sending && st.tmrs.some(t => t.id === g.t.id)); };
const tN = () => st.tmrs.length + (tGoneShown() ? 1 : 0);
/* the rows in the timers' order, a timer just removed in its place; after(id) is what follows a row (its editor's box) */
function tchipsHTML(off, mode, after) {
  const out = st.tmrs.map(t => tchipHTML(t, off, mode) + after(t.id)), g = st.tgone;
  if (tGoneShown()) out.splice(Math.min(g.idx, out.length), 0, g.sending ? tchipHTML(g.t, off, mode) : tcgoneHTML(g, off, mode));
  return out.join("");
}
/* what the rows beside the drawing hold, from the column's width (tsideFit): REMOVE and START or PAUSE where a row has
   --tcw-full, START or PAUSE where it has --tcw-go, else the name and time alone. At its 300 px it is always the first */
const tMode = () => ["go", "plain"].includes(st.tcm) ? st.tcm : "full";
/* how a timer is drawn now where it isn't a row of the recipe column's: its mode beside the drawing, else "" */
const tChipped = () => tHere() !== "col" ? tMode() : "";
/* a timer's editor beside the drawing, in a box of its own, with the timers' notes in it */
const tpopHTML = off => st.tedit ? `<div class="tpop" id="tpop">${teditHTML(off)}<p class="note">${esc(st.notes.t || "")}</p></div>` : "";
/* the timers' note while no editor is open (UNDO or + TIMER refused), for its 6 s, to the column's left */
const tpnoteHTML = () => !st.tedit && st.notes.t ? `<p class="tpnote">${esc(st.notes.t)}</p>` : "";
/* the timers in a column beside the drawing, on one screen, while there is at least one (a timer just removed counts while
   its UNDO shows): TIMERS with how many there are ("TIMERS · 2"), + TIMER and SOUND, then the timers one to a row, which
   scroll inside the column where they don't all fit; the count says they are there even where a long question in the
   title bar leaves no room for a row. The drawing beside it gets narrower, not shorter, so its vessels keep their size
   (brewday.css). With no timers the drawing is full width, and + TIMER and SOUND are two small buttons over its top-right
   corner (tsideCorner). A timer's editor opens in a box beside its timer, a new one's beside the end of the timers, kept
   on screen (tsidePop) */
let tsideTop = 0, placeBusy = false;
/* the step list as keepStepInView last left it: the list, the current step (its recipe and number), the list's height,
   where it was scrolled to, and whether it has been scrolled by hand since the step or the height last changed */
let stepSeen = null;
function tsideHTML(off, n) {
  const e = st.tedit, pop = tpopHTML(off), plus = tplusHTML(off, "tplus3"), m = st.tmrs.length;
  if (!n) return `<div class="tcorner">${plus}${soundHTML()}</div>${pop}${tpnoteHTML()}`;
  const rows = tchipsHTML(off, tMode(), id => e && e.id === id ? pop : "") + (e && e.id == null ? pop : "");
  return `<div class="tsh"><h3 id="tside-h">Timers${m ? ` <span aria-hidden="true">·</span> ${m}` : ""}</h3><div class="tshr">${plus}${soundHTML()}</div></div><div class="tsl">${rows}</div>${tpnoteHTML()}`;
}
/* the column, or the corner's buttons, drawn again in the drawing's row (data-tside: split; data-tcorner: the buttons over
   the drawing's corner, in its cell); patched in place, so the editor keeps what is being typed and the list where it was
   scrolled to */
function tsideDraw() {
  const bh = $(".brewhouse");
  if (!bh) return;
  const on = tHere() === "side", n = tN();
  let el = $("#tside");
  bh.toggleAttribute("data-tside", on && n > 0);
  bh.toggleAttribute("data-tcorner", on && !n);
  if (!on) { if (el) el.remove(); return; }
  if (!el) { bh.insertAdjacentHTML("beforeend", '<section class="tside" id="tside" aria-label="Timers"></section>'); el = $("#tside"); }
  const l = el.querySelector(".tsl");
  tsideTop = n && l ? l.scrollTop : 0;
  el.classList.toggle("empty", !n);
  morph(el, tsideHTML(st.link === "lost" ? PAUSED : "", n));
}
/* after drawing: the column as tall as the drawing's box, which keeps its own least height where the row is shorter (a
   long question in the title bar); what the rows hold, from the column's width. Where they don't all fit, the list's
   height: a next row that would show all but its last 12 px is cut at half, so it reads as cut; one that would show less
   is left as it is, as the heading's count says there are more. Then the list scrolled back to where it was, and the
   editor's box */
const TSIDE_CUT = 12;
function tsideFit() {
  const el = $("#tside"), l = el && el.querySelector(".tsl");
  if (el) el.style.minHeight = l ? `${$("#rig").offsetHeight}px` : "";
  if (l && !placeBusy) {
    const s = getComputedStyle(l), w = l.clientWidth, need = m => parseFloat(s.getPropertyValue("--tcw-" + m));
    const mode = w >= need("full") ? "full" : w >= need("go") ? "go" : "plain";
    if (mode !== tMode()) { st.tcm = mode; placeBusy = true; renderAll(); placeBusy = false; return; }
  }
  if (l) {
    l.style.maxHeight = "";
    /* the tiles' own tops and heights, as one brought back after a restart is taller */
    const t = [...l.children].filter(x => x.classList.contains("tchip")), H = l.clientHeight;
    if (t.length > 1 && l.scrollHeight > H + 1) {
      const y0 = t[0].offsetTop, nx = t.find(x => x.offsetTop - y0 + x.offsetHeight > H);
      if (nx) {
        const y = nx.offsetTop - y0, th = nx.offsetHeight;
        if (H - y > th - TSIDE_CUT) l.style.maxHeight = `${y + th / 2}px`;
      }
    }
    l.scrollTop = tsideTop;
  }
  tsidePop();
}
/* the editor's box to the left of the column (of the corner's buttons, with no timers), level with its timer, or for a new
   timer with the end of the timers, moved up or down as far as it must to stay on screen */
function tsidePop() {
  const pop = $("#tpop"), el = $("#tside");
  if (!pop || !el) return;
  const e = st.tedit, l = el.querySelector(".tsl"), rows = l ? [...l.querySelectorAll(".tchip")] : [];
  const a = e && e.id != null ? $("#tc-" + e.id) : rows[rows.length - 1] || el.querySelector(".tcorner");
  if (!a) return;
  const r = el.getBoundingClientRect(), ar = a.getBoundingClientRect(), m = 8;
  let y = e && e.id == null && l ? Math.min(ar.bottom, l.getBoundingClientRect().bottom) : ar.top;
  y = Math.max(m, Math.min(y, window.innerHeight - m - pop.offsetHeight));
  pop.style.top = `${Math.round(y - r.top - el.clientTop)}px`;
}
/* with no timers: + TIMER and SOUND in the drawing's top-right corner, in the first of these that stays inside the
   drawing's box and clears every part of the drawing as it is drawn (outlines, lines, pumps, labels, the valves' note):
   side by side, one over the other, then the same with smaller words, still 44 px tall. Tried after every draw of the
   drawing and once the fonts are in. Where none clears (a drawing about 130 px tall, from the boil on, when the wort
   pump's words sit beside the boil kettle near the box's right edge; or one under about 100 px, with a long question in
   the title bar or an editor open), the two stand one over the other, or side by side where the box is too short for
   that, and the drawing leaves room for them at its right (--rig-r): it gets narrower, not smaller, as beside the
   timers' column. That holds while the drawing's box and words stay as they were (tcornerKeep), and the fonts: buttons
   measured before Barlow is in are wider; when any of these changes, the drawing goes back to full width and the corner
   is tried again */
const TCORNER = ["row", "stack", "row small", "stack small"];
let tcornerKeep = null;
function tsideCorner() {
  const c = $("#tside .tcorner"), svg = $("#rigsvg"), rig = $("#rig");
  if (!rig) return;
  const room = () => { if (!rig.style.getPropertyValue("--rig-r")) return false; rig.style.removeProperty("--rig-r"); tcornerKeep = null; drawRig(); return true; };
  if (!c) { room(); return; }
  const key = svg ? `${document.fonts ? document.fonts.status : ""}|${rig.clientWidth}x${rig.clientHeight}|${[...svg.querySelectorAll("text")].map(x => (x.getClientRects().length ? "" : "-") + x.textContent).join("|")}` : "";
  if (tcornerKeep) {
    if (tcornerKeep.key === key) { c.dataset.fit = tcornerKeep.fit; return; }
    if (room()) return;
  }
  const box = rig.getBoundingClientRect(), parts = svg ? [...svg.querySelectorAll("path, rect, circle, ellipse, line, polyline, polygon, text")].map(x => x.getBoundingClientRect()).filter(p => p.width > 0 && p.height > 0) : [];
  const clear = () => [...c.children].every(x => {
    const r = x.getBoundingClientRect();
    return r.top >= box.top && r.bottom <= box.bottom && r.left >= box.left && r.right <= box.right && !parts.some(p => r.left < p.right && r.right > p.left && r.top < p.bottom && r.bottom > p.top);
  });
  for (const f of TCORNER) { c.dataset.fit = f; if (clear()) return; }
  if (!svg) return;
  c.dataset.fit = "stack";
  if (c.offsetHeight + 12 > rig.clientHeight) c.dataset.fit = "row";
  tcornerKeep = {key, fit: c.dataset.fit};
  rig.style.setProperty("--rig-r", `${Math.ceil(c.offsetWidth) + 6}px`);
  drawRig();
}
/* after drawing, with the timers beside the drawing: the column fitted (tsideFit) */
function tPlaceFit() { if (tHere() === "side") tsideFit(); }
/* the step list scrolls, where it has to, so the current step is whole in view: on the one-screen layout the list is
   the part of the column that gives up height, to the timers, a question or an editor, with or without the timers.
   Where the current step is taller than the list has room for even at its top (a box above it, a long note), the
   versions' line steps aside, as it does while something in the column waits for you (brewday.css). + Heat strike water, right
   above the first step, is kept in view with it as one: the versions' line steps aside for the two where it would for
   the step alone, and only where they still don't fit does the list keep the step whole without it.
   A list scrolled by hand stays where it was left, through every update from CraftBeerPi, until the current step
   changes or the list's height does (a question opening or closing): then it follows the step again. `again`: the
   sizes have changed (the window, the fonts), which counts as the list's height changing */
function keepStepInView(again = false) {
  const rc = $("#recipe"), l = $("#recipe .steps"), c = l && l.querySelector('[aria-current="step"]'), add = c && l.querySelector(".bsnew");
  if (!rc) return;
  const need = c ? (add ? c.getBoundingClientRect().bottom - add.getBoundingClientRect().top : c.offsetHeight) : 0;
  if (rc.hasAttribute("data-short")) rc.removeAttribute("data-short");
  if (c && ONE_SCREEN.matches && c.offsetHeight && need > l.clientHeight - 6) rc.setAttribute("data-short", "");
  if (!l) { stepSeen = null; return; }
  const key = `${(M.RECIPE && M.RECIPE.name) || ""}|${st.recipe ? st.recipe.cur : -1}`, was = stepSeen;
  const same = !again && !!was && was.el === l && was.key === key && was.h === l.clientHeight;
  const byHand = same && (was.byHand || Math.abs(l.scrollTop - was.top) > 1);
  stepSeen = {el: l, key, h: l.clientHeight, top: l.scrollTop, byHand};
  if (byHand || !c || l.scrollHeight <= l.clientHeight + 1) return;
  const top = add && need <= l.clientHeight - 6 ? add : c, h = top === add ? need : c.offsetHeight;
  const d = top.getBoundingClientRect().top - l.getBoundingClientRect().top;
  if (d < 0 || d + h > l.clientHeight) l.scrollTop += d - 6;
  stepSeen.top = l.scrollTop;
}
/* a timer's command: the demo answers it itself, as the mockup does; live it goes to CraftBeerPi, whose answer carries every
   timer, shown at once rather than when the websocket's word follows. A refusal says why under the timers */
function tSend(key, dir, label, apply, request, o = {}) {
  if (DEMO_MODE) return send(key, dir, label, apply);
  return exec(key, dir, label, request, {
    quiet: o.quiet, why: o.why,
    ok: res => {
      if (res.data && Array.isArray(res.data.timers)) tAns = {...res.data, received: Date.now()};
      if (o.ok) o.ok(res);
    },
    fail: (res, w) => {
      note("t", (o.why && o.why(res)) || (res.data && res.data.error ? String(res.data.error) : `That didn't go through: ${w}.`));
      if (o.fail) o.fail(res, w);
    }
  });
}
function cmdTe(x, y) {
  const e = st.tedit;
  if (x === "new") { st.tedit = {id: null, name: "", ph: tDefaultName(), set: 10 * 60}; return renderAll(); }
  if (x === "open") {
    const t = tById(+y);
    if (!t) return;
    st.tedit = e && e.id === t.id ? null : {id: t.id, name: t.name, ph: t.name, set: t.set};
    return renderAll();
  }
  if (!e) return;
  if (x === "x") { st.tedit = null; return renderAll(); }
  if (x === "pick") { const n = st.names[+y]; if (n != null) e.name = e.name === n ? "" : n; return renderAll(); }
  if (x === "step") { const m = Math.min(TMINS, Math.max(0, Math.floor(e.set / 60) + parseInt(y, 10))); teSet(e, m === TMINS ? m * 60 : m * 60 + e.set % 60); return renderAll(); }
  if (x === "sec") { teSet(e, Math.min(TMINS * 60, Math.max(0, e.set + parseInt(y, 10)))); return renderAll(); }
  if (x === "min") { teSet(e, parseInt(y, 10) * 60); return renderAll(); }
  /* spaces as the server keeps them: trimmed, and one between words */
  const t = e.id != null ? tById(e.id) : null, name = (e.name || "").split(/\s+/).filter(Boolean).join(" ") || e.ph, shut = {ok: () => { st.tedit = null; }};
  if (e.id != null && !t) { st.tedit = null; return renderAll(); } // removed on another screen meanwhile
  if ((x === "reset" || x === "done") && !t) return;
  /* BACK TO: the timer goes back to its own time, stopped; its editor stays open, now a stopped timer's, so a name typed
     and not yet saved is kept. CraftBeerPi refuses it for one that has run out meanwhile: its sentence, and the editor
     closes, leaving the row's OK */
  if (x === "reset") {
    return tSend("t:" + t.id, "reset", `${t.name} back to ${tfmt(t.set)}, stopped with ${tfmt(t.left)} to go`,
      () => { t.state = "stopped"; t.left = t.run = t.set; delete t.interrupted; teSet(e, t.set); }, () => api.timersReset(t.id),
      {ok: () => { teSet(e, t.set); }, fail: res => { if (res.status === 409 && st.tedit === e) st.tedit = null; },
        why: res => res.status === 409 && res.data && res.data.error ? String(res.data.error) : ""});
  }
  /* a typed name another timer has is refused as its greyed button is, before anything is sent */
  const twin = (!t || name !== t.name) && tTwin(name, t);
  if (twin) return note("t", tTwinWhy(twin.name));
  if (x === "done") {
    if (name === t.name) { st.tedit = null; return renderAll(); }
    return tSend("t:" + t.id, "name", `${t.name} is now ${name}`, () => { t.name = name; st.tedit = null; }, () => api.timersChange(t.id, {name}), shut);
  }
  /* START, SAVE and SET send the time the boxes make, greyed while they make none (teTime) */
  const tm = teTime(e);
  if (tm.why) return note("t", tm.why);
  const set = tm.set;
  if (!t) {
    if (st.tmrs.length >= TMAX) return note("t", "Four timers at most. Remove one to add another.");
    const go = x === "start";
    return tSend("t:new", x, `${name} added${go ? " and started" : ""}, ${tfmt(set)}`, () => {
      st.tmrs.push({id: Math.max(0, ...st.tmrs.map(z => z.id)) + 1, name, set, left: set, run: set, state: go ? "running" : "stopped"});
      st.tedit = null;
    }, () => api.timersAdd(name, set, go), shut);
  }
  const said = name !== t.name ? `${t.name} is now ${name}, ${tfmt(set)}` : `${t.name} set to ${tfmt(set)}`;
  /* SET on one that has run out answers its alarm too, and stops it at its new time, as CraftBeerPi does */
  return tSend("t:" + t.id, "save", said, () => { if (t.state === "done") { tAnswered(t, "no longer needed"); t.state = "stopped"; } t.name = name; t.set = t.left = t.run = set; st.tedit = null; },
    () => api.timersChange(t.id, name !== t.name ? {name, seconds: set} : {seconds: set}), shut);
}
function cmdTm2(x, id, y) {
  if (x === "undo") return tUndo(+id);
  const t = tById(+id), key = "t:" + id;
  if (!t || st.pend[key]) return;
  /* REMOVE on the row: one tap, no question, in any state but a run-out one. The row keeps its place for TUNDO real seconds
     with UNDO (tgoneHTML), its height and its buttons' width measured as REMOVE is pressed, so nothing under it moves */
  if (x === "rm") {
    if (t.state === "done") return;
    const live = t.state === "running" || t.state === "paused", row = $("#tr-" + t.id), btns = row && row.querySelector(".tbtn");
    const g = {t: Object.assign({}, t), idx: st.tmrs.indexOf(t), h: row ? row.offsetHeight : 0, w: btns ? btns.offsetWidth : 0, at: st.t};
    const gone = () => { st.tgone = Object.assign(g, {real: Date.now(), sending: false}); st.tmrs = st.tmrs.filter(z => z.id !== t.id); if (st.tedit && st.tedit.id === t.id) st.tedit = null; };
    if (DEMO_MODE) return send(key, "rm", `${t.name} removed${live ? `, ${tfmt(t.left)} to go` : ""}`, gone);
    st.tgone = Object.assign(g, {sending: true});
    return tSend(key, "rm", `${t.name} removed${live ? `, ${tfmt(t.left)} to go` : ""}`, null, () => api.timersRemove(t.id),
      {ok: gone, fail: () => { if (st.tgone === g) st.tgone = null; }});
  }
  if (x === "go") {
    if (t.state === "running") return tSend(key, "pause", `${t.name} paused, ${tfmt(t.left)} to go`, () => { t.state = "paused"; }, () => api.timersPause(t.id));
    return tSend(key, "start", `${t.name} started, ${tfmt(t.left)} to go`, () => { if (t.state === "stopped") t.run = t.left; t.state = "running"; delete t.interrupted; }, () => api.timersStart(t.id));
  }
  if (x === "add") {
    const s = parseInt(y, 10), want = Math.max(10, t.left + s);
    return tSend(key, "add", `${t.name}: ${s > 0 ? "+" : "−"}${Math.abs(s) / 60} min, ${tfmt(want)} to go`,
      () => { const was = t.left; t.left = Math.max(10, t.left + s); t.run = Math.max(t.left, t.run + t.left - was); }, () => api.timersAddTime(t.id, s));
  }
  /* answering: OK puts the timer back to its own time, stopped (a kitchen timer's recall). Live, the answer takes
     CraftBeerPi's prompt down on every screen; this one doesn't log it as answered elsewhere */
  const answer = () => tAnswered(t);
  const heard = !DEMO_MODE && t.prompt, o = heard ? {ok: () => { if (opts.removeAlert) opts.removeAlert(heard); }, fail: () => answered.delete(heard)} : {};
  if (x !== "ok") return;
  if (heard) answered.add(heard);
  return tSend(key, "ok", `${t.name}: alarm answered`, () => { answer(); t.state = "stopped"; t.left = t.run = t.set; }, () => api.timersOk(t.id), o);
}
/* UNDO, within TUNDO seconds of REMOVE: CraftBeerPi puts the timer back with its id, in its place, as it would be now: one that
   was counting down has counted on meanwhile. Live, its line says the time left in CraftBeerPi's answer. Refused (409:
   four timers, or another of its name, both made on another screen meanwhile), CraftBeerPi's sentence, and the row stays
   for the rest of its TUNDO seconds; too late (404, after CraftBeerPi's 7 s), the screen names the timer, as CraftBeerPi has only
   its number by then, and the row goes */
function tUndo(id) {
  const g = st.tgone;
  if (!g || g.sending || g.t.id !== id || st.pend["t:" + id]) return;
  const t = g.t, live = t.state === "running" || t.state === "paused", said = `${t.name} put back`;
  if (DEMO_MODE) {
    const left = () => Math.max(1, t.state === "running" ? t.left - (st.t - g.at) : t.left);
    return send("t:" + id, "undo", `${said}${live ? `, ${tfmt(left())} to go` : ""}`, () => {
      t.left = left();
      st.tmrs.splice(Math.min(g.idx, st.tmrs.length), 0, t);
      st.tgone = null;
    });
  }
  return tSend("t:" + id, "undo", said, null, () => api.timersUndo(id), {
    quiet: true,
    ok: res => {
      if (st.tgone === g) st.tgone = null;
      const back = res.data && Array.isArray(res.data.timers) ? liveTmrs({...res.data, received: Date.now()}).find(z => z.id === id) : null;
      const line = said + (back && (back.state === "running" || back.state === "paused") ? `, ${tfmt(back.left)} to go` : "");
      logEvent(line, "confirmed", "ok"); say(line + ": confirmed");
    },
    fail: res => { if (res.status === 404 && st.tgone === g) st.tgone = null; },
    why: res => res.status === 404 ? `${t.name} can't be put back now: a removed timer can be put back for ${TUNDO} seconds.`
      : res.status === 409 && res.data && res.data.error ? String(res.data.error) : ""
  });
}
/* the alarm sound: the one chosen in Settings, BREWDAY_ALARM_SOUND (alarm.js). ring() plays its whole burst, ring(2) its
   first two pulses */
function audioOK() {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === "suspended") actx.resume();
    /* a silent one-sample sound, started inside the press. Some browsers, Safari on an iPhone in particular, have let a
       page play sound later only once a sound has started inside a press, not just on resume(); this one is silent */
    const z = actx.createBufferSource(); z.buffer = actx.createBuffer(1, 1, 22050); z.connect(actx.destination); z.start(0);
    return true;
  } catch (_) { return false; }
}
function ring(pulses) {
  if (!M.TIMERS || !st.snd || !st.snd.on || !st.snd.ok || !actx) return;
  playSound(actx, actx.destination, actx.currentTime + 0.02, st.alarmSound, pulses);
}
function ringChime() {
  if (!M.TIMERS || !st.snd || !st.snd.on || !st.snd.ok || st.snd.info === false || !actx) return;
  playChime(actx, actx.destination, actx.currentTime + 0.02);
}
function isUrgentBanner(b) {
  if (!b) return false;
  if (b.timer != null || b.tone === "alarm" || b.tone === "warning") return true;
  if (AD_KINDS.test(b.kind || "") || adBannerHold(b)) return true;
  const raw = String(b.rawTitle || b.title || "").trim();
  if (/^(?:check mash ph|brewscribe:\s*(?:record|check|hlt level|review))/i.test(raw)) return false;
  return true;
}
function ringBanner(b) {
  if (isUrgentBanner(b)) ring(2);
  else ringChime();
}
/* a timer that has run out: its whole burst every 3 s until it is answered, checked at each second's tick and as each
   message from CraftBeerPi arrives. A tab behind another runs its ticks as seldom as once a minute, but the messages
   still arrive on time, so the first burst sounds as CraftBeerPi says the timer has run out. Timed from the last burst,
   not by the clock's seconds: a tick a few ms early or late could land twice in one second, and two bursts a second
   apart would run into each other */
function alarmCheck() {
  if (DEMO_MODE || !st || !M || !M.TIMERS) return;
  if ((st.tmrs || []).some(t => t.state === "done") && Date.now() - rangAt >= 2500) { rangAt = Date.now(); ring(); }
}
/* SOUND as this device left it. A browser set to play sound without a tap (a kiosk's --autoplay-policy) is allowed at once */
function soundInit() {
  let on = false, info = true;
  try {
    on = window.localStorage.getItem(SOUND_KEY) === "on";
    info = window.localStorage.getItem(SOUND_INFO_KEY) !== "urgent";
  } catch (e) { /* private mode: defaults */ }
  if (!on) return {on, ok: true, info};
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return {on, ok: false, info}; }
  return {on, ok: actx.state === "running", info};
}
/* SOUND is silent: switching it on, or allowing it while it says TAP TO ALLOW, plays nothing. Sound means a timer that
   has run out, or a new alert or question, never a press. The lit box says it's on; Settings' Try plays the sound on
   purpose. The press still lets the page play sound later (audioOK) */
function cmdSnd() {
  const s = st.snd;
  /* pressed while it says TAP TO ALLOW: the press allows it and leaves it on */
  if (s.on && !s.ok) { s.ok = audioOK(); return renderAll(); }
  s.on = !s.on;
  if (!DEMO_MODE) { try { window.localStorage.setItem(SOUND_KEY, s.on ? "on" : "off"); } catch (e) { /* private mode: for this page */ } }
  if (s.on) s.ok = audioOK();
  renderAll();
}
function cmdSndInfo() {
  const s = st.snd;
  if (!s) return;
  s.info = s.info === false;
  if (!DEMO_MODE) { try { window.localStorage.setItem(SOUND_INFO_KEY, s.info ? "all" : "urgent"); } catch (e) { /* private mode */ } }
  renderAll();
}
/* the first tap or key on the page lets it play sound; not Escape, which a browser doesn't count. A browser counts a mouse
   button as it goes down, but a finger only as it lifts (the HTML standard's activation-triggering events), so a touch
   tries again on pointerup. A press on SOUND is left to SOUND's own click (cmdSnd), so one that slides off it allows
   nothing */
function unlockSound(target) {
  const s = st && st.snd;
  if (!M.TIMERS || !s || !s.on || (target && target.closest && target.closest(".snd"))) return;
  if (s.ok) { if (actx && actx.state === "suspended") actx.resume(); return; }
  if (!audioOK()) return;
  s.ok = true;
  renderAll();
}
/* the demo's every brewing second, as the mockup's: the running timers count down and the finished ones up; a finished one's
   alarm takes the title bar when it is free (behind another prompt it waits its turn); the alarm sound every 3 s while any
   alarm waits */
function tmTick() {
  let changed = false;
  /* the rows beside the drawing are drawn again as a timer gets to 3:00 to go, or back over it, as its time grows */
  const soon0 = st.tmrs.filter(tSoon).map(t => t.id).join();
  for (const t of st.tmrs) {
    if (t.state === "running") {
      t.left = Math.max(0, t.left - 1);
      if (t.left === 0) {
        t.state = "done"; t.at = st.t; changed = true;
        if (st.tedit && st.tedit.id === t.id) st.tedit = null;
        logEvent(`${t.name} finished`, "waiting for you", "wait"); say(`${t.name}: time's up.`, true);
        continue;
      }
      tmShow(t);
    } else if (t.state === "done") tmUp(t);
  }
  if (st.tmrs.filter(tSoon).map(t => t.id).join() !== soon0) changed = true;
  if (!st.banner) { const d = st.tmrs.find(t => t.state === "done"); if (d) { st.banner = DEMO.tBanner(d, st.tmrs); changed = true; } }
  /* a removed timer's row goes TUNDO real seconds after REMOVE, at any speed of CraftBeerPi's clock, unless its UNDO is on
     its way. At 1× CraftBeerPi's seconds are real ones, so they count it, as in a moment set up with no real time */
  const g0 = st.tgone, gone = g0 && (SC() !== 1 && g0.real != null ? Date.now() - g0.real >= TUNDO * 1000 : st.t - g0.at >= TUNDO);
  if (gone && !st.pend["t:" + g0.t.id]) { st.tgone = null; changed = true; }
  if (changed) renderAll();
  else { const m = $("#tml-t"); if (m) m.innerHTML = tmlText(); }
  // the beep while a timer's alarm waits is the screen's own: every 3 real seconds, at any speed of the demo's clock
  if (st.tmrs.some(t => t.state === "done") && st.t % (3 * SC()) === 0) ring();
}
function tmShow(t) {
  setText($("#tt-" + t.id), tfmt(t.left));
  setText($("#tct-" + t.id), tfmt(t.left));
  const bar = $("#tb-" + t.id); if (bar) bar.style.width = tPct(t) + "%";
  const cb = $("#tcbar-" + t.id); if (cb) cb.style.width = tPct(t) + "%";
  if (st.tedit && st.tedit.id === t.id) setText($("#te-left"), tfmt(t.left));
}
// a run-out timer counting up, on its row in the column or beside the drawing
function tmUp(t) { setText($("#tt-" + t.id), tUpText(t)); setText($("#tct-" + t.id), tUpText(t)); }
/* live: the timers as CraftBeerPi last told them, counted on between its messages, a running one down and a finished one
   up, on its brewing clock (its scale: a simulator runs it faster). up: null while how long ago one ran out isn't known */
function liveTmrs(x) {
  if (!x || !Array.isArray(x.timers)) return [];
  const gone = Math.max(0, Date.now() - (x.received || Date.now())) / 1000 * (num(x.scale) || 1), now = num(x.now);
  return x.timers.filter(t => t && t.id != null).map(t => {
    const set = Math.round(num(t.set) ?? 0), left0 = Math.max(0, num(t.left) ?? 0), at = num(t.at);
    const left = t.state === "running" ? Math.max(0, left0 - gone) : left0;
    return {id: t.id, name: String(t.name ?? ""), set, run: Math.round(num(t.run) ?? set), left: Math.ceil(left - 1e-6), state: String(t.state || "stopped"),
      up: t.state === "done" && at != null && now != null ? Math.floor(now + gone - at + 1e-6) : null, prompt: t.prompt == null ? null : String(t.prompt),
      interrupted: t.interrupted === true, off: num(t.off)};
  });
}
/* the newest word on the timers: a command's own answer until the websocket's catches up with it */
function timersMsg(snap) {
  const w = snap && snap.timers;
  if (tAns && !(w && num(w.now) >= num(tAns.now))) return tAns;
  tAns = null;
  return w;
}
/* the timer a prompt of CraftBeerPi's belongs to: the one that names it, or, until the timers' own message does (the prompt
   comes first), a timer of its title that has no prompt yet, in the server's words */
function promptTimer(p) {
  if (!M.TIMERS || !p) return null;
  const id = String(p.id), title = String(p.title || "");
  return st.tmrs.find(t => t.prompt === id)
    || (TIMER_RAN_OUT.test(String(p.message || "").trim()) ? st.tmrs.find(t => !t.prompt && t.state !== "stopped" && t.name === title) : null) || null;
}
function liveTmTick() {
  if (!tMsg) return;
  const soon0 = st.tmrs.filter(tSoon).map(t => t.id).join();
  st.tmrs = liveTmrs(tMsg);
  for (const t of st.tmrs) {
    if (t.state === "running") tmShow(t);
    else if (t.state === "done") tmUp(t);
  }
  const m = $("#tml-t"); if (m) m.innerHTML = tmlText();
  // a removed timer's row goes TUNDO real seconds after CraftBeerPi took it, unless its UNDO is on its way
  const g = st.tgone;
  if (g && !g.sending && Date.now() - g.real >= TUNDO * 1000 && !st.pend["t:" + g.t.id]) { st.tgone = null; renderAll(); }
  /* a timer getting to 3:00 to go, or back over it: its row beside the drawing is drawn again, its time bigger */
  else if (st.tmrs.filter(tSoon).map(t => t.id).join() !== soon0) renderAll();
  alarmCheck();
}
const TAB_PATH = {"Recipe Book": "/recipes", "Brew Steps": "/mashprofile"};
/* another page, with what it is told (state: Brew Steps' from "brewday", from BrewStart's ALL SETTINGS) */
function go(path, state) { if (opts.navigate) opts.navigate(path, state ? {state} : undefined); else window.location.hash = "#" + path; }

function run(cmd) {
  const [k, x, y] = cmd.split(":");
  // the Settings page's demo has a title bar and no brewhouse: ALL OFF only says what it does, as in its mockup
  if (DEMO_MODE && PAGE && k !== "log") return toast("Mockup: ALL OFF works here exactly as on the brew-day screen.");
  switch (k) {
    case "act": return DEMO_MODE ? cmdAct(x) : liveAct(x);
    case "mode": return DEMO_MODE ? cmdMode(x, y) : liveMode(x, y);
    case "tgt": return cmdTgtOpen(x);
    case "tstep": return cmdTgtStep(parseFloat(x));
    case "tboil": return cmdTgtBoil();
    case "bat": return cmdBatOpen();
    case "tset": return cmdTgtSet();
    case "tcancel": st.edit = null; return renderAll();
    case "pwr": if (st.edit && st.edit.kind === "pwr") { st.edit = null; return renderAll(); } return cmdPwrOpen();
    case "pstep": return cmdPwrStep(parseInt(x, 10));
    case "pset": return cmdPwrSet();
    case "pnudge": return cmdNudge(parseInt(x, 10));
    case "pause": return cmdPause(x === "on");
    case "keep": return cmdKeep();
    case "r":
      if (x === "start") return DEMO_MODE ? cmdStart() : liveStart();
      if (x === "now") { bsNowTell(); return DEMO_MODE ? cmdStart(false, "", true) : liveStart(false, "", true); }
      if (x === "heatnow") { bsNowTell(); return bsHeatNowCmd(); }
      if (x === "stop") return DEMO_MODE ? cmdStop() : liveStop();
      if (x === "next-yes") return DEMO_MODE ? cmdNextYes() : liveNext();
      if (x === "reset-yes") return DEMO_MODE ? cmdReset() : liveReset();
      if (x === "unload") return cmdUnload();
      if (x === "unload-yes") return DEMO_MODE ? cmdUnloadGo() : liveUnload();
      if (x === "load-yes") return st.confirmLoad != null ? loadPress(st.confirmLoad, true) : renderAll();
      if (x === "load-no") { st.confirmLoad = null; return renderAll(); }
      /* NEXT STEP's, RESET's and UNLOAD's questions, one at a time: NEXT STEP or RESET opening theirs closes the others
         (UNLOAD closes theirs as it opens, cmdUnload), and their other answers close them all */
      st.confirmNext = x === "next"; st.confirmReset = x === "reset"; st.confirmUnload = false; st.confirmFor = st.recipe ? st.recipe.cur : null; return renderAll();
    case "b":
      /* HEAT NOW, held, on Brew Day's own question for BrewStart's element power */
      if (x === "heatnow") { bsNowTell(); return bsHeatNowCmd(true); }
      /* OK on BrewStart's question that it didn't heat by itself: it only closes it */
      if (x === "bsok") return bsLateOk(y);
      if (DEMO_MODE) return cmdBanner(x);
      if (x === "ok") st.alarm = null;
      return renderAll();
    case "p": return livePrompt(x, y);
    case "pb": if (x === "go") return pbGo(); st.pbOpen = false; st.pbNow = false; return renderAll();
    case "cmp": if (x === "open") return cmpOpen(); return cmpDone(true);
    /* OTHER RECIPE's book, opened and closed: opening it closes the probes' panel, and reads the book again, so a recipe
       imported meanwhile on another screen is in it */
    case "rb": st.rbOpen = x === "open"; st.confirmLoad = null; if (st.rbOpen) { st.cmpOpen = false; if (!DEMO_MODE) loadBook(); } return renderAll();
    /* the grain line's RAISE or LOWER STRIKE and the stall line's ADD THE MALT NOW. BrewStart's row, + Heat strike water and its box */
    case "strk": return strikeCmd(x);
    case "bs": return bsCmd(x, y);
    case "e": case "w": return liveOk(k, x);
    case "alloff": return DEMO_MODE ? cmdAllOff() : liveAllOff();
    case "log": st.logOpen = !st.logOpen; if (st.logOpen) { phLogOpened(); st.spdOpen = false; } return renderAll();
    case "spd": return spdCmd(x, y);
    case "ph": return phCmd(cmd);
    case "tm": return DEMO_MODE ? cmdTimer(x) : liveTimer(x);
    case "te": return cmdTe(x, y);
    case "tm2": { const p = cmd.split(":"); return cmdTm2(p[1], p[2], p[3]); }
    case "snd": return x === "info" ? cmdSndInfo() : cmdSnd();
    case "gfix": st.gravityCheck = null; return renderAll();
    case "tjump": return $("#tmrs")?.scrollIntoView({block: "start"});
    case "tab": return DEMO_MODE ? toast(`Mockup: this opens the existing ${x} page.`) : go(TAB_PATH[x] || "/");
    case "load": return loadPress(+x);
    case "gspan": return graphCmd(x);
    default: return undefined;
  }
}

/* ---------- live state: what CraftBeerPi says, with what this screen is waiting for ---------- */
function blankMoment() {
  const v = {}, a = {};
  ROLES.forEach(x => { v[x] = {pv: null, sv: null, own: null, mode: "manual"}; });
  ACTS.forEach(x => { a[x] = {on: false, pct: 0}; });
  return {t: null, link: "lost", age: null, banner: null, v, a, recipe: null, timer: {left: 3600, running: false},
    tmrs: [], names: [], tedit: null, snd: soundInit(),
    events: loadEvents(), pend: {}, notes: {}, edit: null, confirmNext: false, confirmReset: false, confirmUnload: false, confirmLoad: null, logOpen: false, rbOpen: false,
    sw: null, swOpen: false, swVol: null, swGrain: null, bsOpen: false, bs: null, simCfg: false, spdOpen: false, spdPend: null, svAsk: false, svPend: {}, svIn: {},
    fail: {}, expect: {}, alarm: null, errors: [], warnings: [], prompts: [], lostAt: null, openedAt: Date.now(),
    waitN: 0, oldAt: 0, seenN: 0, seenDone: new Set()};
}
function expected(key, raw) {
  const x = st.expect[key];
  if (!x) return raw;
  if (x.value === raw || Date.now() > x.until) { delete st.expect[key]; return raw; }
  return x.value;
}
function timerNow(t) {
  if (!t || typeof t !== "object") return {left: 3600, running: false};
  const rem = num(t.remaining) ?? 0, scale = num(t.scale) || 1;
  const left = t.running ? Math.max(0, rem - (Date.now() - (t.received || Date.now())) / 1000 * scale) : Math.max(0, rem);
  return {left: Math.ceil(left - 1e-6), running: !!t.running};
}
function applyLive(snap) {
  M = model({...snap, book});
  const now = Date.now();
  if (snap.connected) { st.link = "ok"; st.lostAt = null; st.age = 0; }
  else { st.link = "lost"; if (st.lostAt == null) st.lostAt = now; st.age = everConnected ? Math.floor((now - st.lostAt) / 1000) : null; }
  for (const v of ROLES) {
    const k = M.K[v];
    if (!k) { st.v[v] = {pv: null, sv: null, own: null, mode: "manual", missing: true}; continue; }
    const pv = num(snap.sensorData ? snap.sensorData[k.sensor] : null);
    let sv = num(expected("t:" + v, num(k.target_temp)));
    if (!(sv > 0)) sv = null;
    const auto = expected("m:" + v, !!k.state);
    st.v[v] = {pv, sv, own: sv, mode: auto ? "auto" : "manual"};
  }
  /* the mash tun's info-only probe's reading, null with none (unplugged, or a probe CraftBeerPi no longer has): shown,
     never read by control */
  if (M.INFO_AT && !st.v.mt.missing) {
    const there = Array.isArray(snap.sensors) && snap.sensors.some(x => x && x.id === M.INFO_ID);
    st.v.mt.info = there ? num(snap.sensorData ? snap.sensorData[M.INFO_ID] : null) : null;
  }
  for (const id of ACTS) {
    const x = M.A[id];
    if (!x) { st.a[id] = {on: false, pct: 0, missing: true}; delete st.fail[id]; continue; }
    const on = expected("a:" + id, x.state === true);
    // a failure clears itself once CraftBeerPi shows the switch the way it was wanted
    if (st.fail[id] && on === (st.fail[id] === "on")) {
      delete st.fail[id];
      if (st.alarm && st.alarm.cmd === "act:" + id) st.alarm = null;
    }
    const pw = num(x.power);
    st.a[id] = {on, pct: on ? Math.round(pw == null ? 100 : pw) : 0, failed: st.fail[id] || null};
  }
  // The boil power button's two levels: BoilPower's Boil_Power, 85 % when it has none (BoilPower's default), and the boil
  // element's own level, which it comes on at by hand (manual_power; power from an older CraftBeerPi without it).
  const bkp = M.K.bk && M.K.bk.props, be = M.A.bkEl;
  st.v.bk.bp = Math.round(num(bkp && bkp.Boil_Power) ?? 85);
  st.a.bkEl.lvl = Math.round(num(be && (be.manual_power ?? be.power)) ?? 100);
  // The new BoilPower's settings: the boil point (BOIL AT), KEEP BOILING, the usual boil power and a pause, which it keeps
  // in the kettle's settings so every page shows them. Its boil latch it doesn't publish: below the boil point in AUTO, an
  // element on below full power (Max_Output) is running at the boil power (design/brewday/BUILD-NOTES.md).
  if (M.BKNEW) {
    const V = st.v.bk, el = st.a.bkEl, p = bkp || {}, usual = num(p.Usual_Boil_Power), full = num(p.Max_Output) ?? 100;
    V.boilAt = M.BOIL_TH;
    V.keep = expected("k:bk", yes(p.Keep_Boiling, true));
    V.usual = usual == null ? null : Math.round(usual);
    el.paused = V.mode === "auto" && expected("z:bk", yes(p.Paused, false));
    el.pausedAt = num(p.Paused_At);
    V.latched = V.mode === "auto" && !el.paused && V.pv != null && V.pv < boilFrom() ? !(el.on && el.pct >= full) : undefined;
  }
  liveLocks();
  const shut = bsShutIds(), alerts = (snap.alerts || []).filter(x => x && Array.isArray(x.action) && x.action.length);
  st.prompts = alerts.filter(x => !shut.has(String(x.id)));
  /* BrewStart's questions this tab closed with OK (bsLateOk), which CraftBeerPi still holds: their step still waits for
     you (liveRecipe) */
  st.bsShutNames = alerts.filter(x => shut.has(String(x.id))).map(x => String(x.title || ""));
  /* the boil kettle's steam condenser (STEAM-SLAYER.md): the mister as the boil step keeps it - the lid reminder answered
     (_lid_alert_answered), the reminder to turn it off answered (_condenser_off_answered) - CraftBeerPi's two reminders
     waiting by their kind, shown or behind another question, and a switched mister's own state */
  const boilStep = (snap.steps || []).find(x => x && x.type === "BoilStep" && M.RECIPE.steps.some(s => s.boil && s.id === x.id));
  const bp = (boilStep && boilStep.props) || {};
  st.lidDone = !!bp._lid_alert_answered;
  st.ssOff = !!bp._condenser_off_answered;
  st.lidWait = st.prompts.some(p => p.kind === "condenser_on");
  st.offWait = st.prompts.some(p => p.kind === "condenser_off");
  const mister = M.MISTER ? (snap.actors || []).find(x => x && x.id === M.MISTER) : null;
  st.mister = {on: !!mister && mister.state === true};
  st.recipe = liveRecipe(snap);
  /* the strike water helper's state: CraftBeerPi's newest word (GET /step2/strike, the topic "strike"), or a command's own
     answer until that catches up. None from a CraftBeerPi without the helper: no box. Its forecast failing for these
     numbers is logged once */
  st.sw = strikeMsg(snap);
  swFailLog();
  /* a question in the recipe column stays open while its words stay true, and goes with the recipe or when the current
     step changes. NEXT STEP's also when the recipe is ready (not begun, or the boil held), where NEXT STEP is greyed: on a
     stopped recipe it stays, as CraftBeerPi's NEXT then marks the stopped step done and starts the next one. RESET's also
     when the middle button stops being RESET: a step starts, or the recipe is reset or replaced */
  const rc = st.recipe, begun = !!rc && (rc.state === "stopped" || rc.cur > 0);
  if (st.confirmNext && (!rc || rc.cur !== st.confirmFor || rc.state === "ready")) st.confirmNext = false;
  if (st.confirmReset && (!rc || rc.cur !== st.confirmFor || rc.state === "running" || !begun)) st.confirmReset = false;
  st.timer = timerNow(snap.timer);
  /* the timers, while CraftBeerPi has them: a CraftBeerPi that tells of its rest timer and not of them has none, and keeps
     the rest timer. An editor shuts when its timer goes (removed on another screen) or runs out */
  tMsg = timersMsg(snap);
  M.TIMERS = !!(tMsg && Array.isArray(tMsg.timers)) || !snap.timer;
  const was = st.tedit && st.tedit.id != null ? tById(st.tedit.id) : null;
  st.tmrs = liveTmrs(tMsg);
  // the names to pick: BREWDAY_TIMER_NAMES as the settings have it now, or as CraftBeerPi last sent it with the timers
  const raw = cfg(snap.config, "BREWDAY_TIMER_NAMES");
  st.names = raw != null ? timerNames(raw) : tMsg && Array.isArray(tMsg.names) ? tMsg.names.map(String) : [];
  // the alarm sound: BREWDAY_ALARM_SOUND as the settings have it now; an older CraftBeerPi has none, the default. Not
  // st.alarm, which is a command that failed, in the title bar
  st.alarmSound = soundOf(cfg(snap.config, "BREWDAY_ALARM_SOUND"));
  // the name: until the settings arrive, the title bar keeps the one it opened with
  const bn = cfg(snap.config, "BREWERY_NAME");
  if (bn !== undefined) setBrewery(bn);
  /* a simulator's setting, SIM_TIME_SCALE (isSim) */
  st.simCfg = cfg(snap.config, "SIM_TIME_SCALE") != null;
  clockFmt = settingsClockFormat(snap.config);
  if (st.tedit && st.tedit.id != null) {
    const t = tById(st.tedit.id);
    if (!t || (t.state === "done" && was && was.state !== "done")) st.tedit = null;
  }
  if (!M.TIMERS) st.tedit = null;
  if (!PAGE && !st.recipe && !bookShown) { bookShown = true; loadBook(); }
  if (st.recipe) bookShown = false;
  /* UNLOAD asks for a recipe the Recipe Book doesn't have, so the book's names are read while one is loaded too: as the
     page opens, and again for each recipe loaded (by its steps). For a recipe not begun the newest five as well, for
     OTHER RECIPE's book */
  if (!PAGE && st.recipe) { const k = recipeKey(); if (k !== bookFor) { bookFor = k; loadBook(!pbFresh()); } } else bookFor = null;
  /* UNLOAD's alarm goes once the steps have gone after all */
  if (st.alarm && st.alarm.cmd === "r:unload-yes" && !M.RECIPE.steps.length) st.alarm = null;
  powerModeChanged(st.v.bk.mode);
  alarmCheck();
}
/* a running kettle logic owns its heater, and a HERMS also the pump through its coil (the mash tun's first:
   its HERMS outranks the HLT's own AUTO) */
function liveLocks() {
  for (const id of ACTS) {
    const aid = M.ACT[id].id;
    st.a[id].by = null;
    if (!aid) continue;
    for (const v of ["mt", "hlt", "bk"]) {
      const k = M.K[v];
      if (k && st.v[v].mode === "auto" && (k.heater === aid || (isHerms(k, M.HERMS_LOGICS) && k.agitator === aid))) { st.a[id].by = v; break; }
    }
  }
}
/* Is this prompt the boil's hop alert for addition n (Hop_n)? CraftBeerPi says which by its kind, "hop-3"; its words
   name only the hop. An older core sent no kind and ended the words with the number: "Please add 1.00 oz Citra (3)",
   or "Please add Hop 3" for an addition with no words. */
function hopAlertFor(q, n) {
  if (!/hop alert/i.test(q.title || "")) return false;
  if (q.kind) return q.kind === `hop-${n}`;
  const words = String(q.message || "").trim();
  return words.endsWith(`(${n})`) || words === `Please add Hop ${n}`;
}
function liveRecipe(snap) {
  const S = M.RECIPE.steps;
  if (!S.length || S.every(s => s.status === "D")) return null;
  let cur = S.findIndex(s => s.status === "A"), state = "running";
  if (cur < 0) { cur = S.findIndex(s => s.status === "S" || s.status === "E"); state = "stopped"; }
  if (cur < 0) { cur = S.findIndex(s => s.status === "I"); state = "ready"; }
  if (cur < 0) return null;
  const s = S[cur], text = String(s.text || "").trim(), left = parseLeft(text);
  const p = (snap.steps || []).find(x => x && x.id === s.id);
  const props = (p && p.props) || {}, done = new Set((props._hops_done || []).map(Number));
  /* BrewStart 1.3.0 heating the HLT itself (its _brewstart_heating, kept with the step), then holding the water for the
     move once it has asked (_brewstart_asked), until Next: its row says HEATING, then WAITING FOR YOU */
  const heat = s.type === "BrewStart" && state !== "ready" && props._brewstart_heating ? (props._brewstart_asked ? "holding" : "heating") : null;
  /* BrewStart 1.3.0.post16 waiting for the element's power (its _brewstart_problem no_watts): WAITING FOR YOU, and Brew
     Day's question in the title bar (liveBanner). Once a save gives the power it plans, and the question's line says
     "no longer needed" */
  const nowatts = s.type === "BrewStart" && state === "running" && props._brewstart_problem === "no_watts";
  if (nowatts) st.nwSeen = true;
  else if (st.nwSeen) { st.nwSeen = false; nwGone(); }
  let wait = null;
  // a question CraftBeerPi asks under the step's own name that holds the step up - the malt, a notification step,
  // the boil's hold, BrewStart's question that it didn't heat by itself, closed here or not (bsLateOk) - but not one
  // asked while the step's timer runs on (the whirlpool's "Heat and hold?")
  if (nowatts || (((state === "running" && left == null) || state === "ready") && (st.prompts.some(q => String(q.title || "") === s.n) || (st.bsShutNames || []).includes(s.n)))) wait = WAITING_FOR_YOU;
  else if (state === "running" && heat) wait = heat === "holding" ? WAITING_FOR_YOU : "HEATING";
  else if (state === "running" && s.type === "BrewStart") {
    // cbpi4_BrewStart: "Start Fri Oct 30, 07:00 · 2:35:10 to go", "Ready … · heating from Fri Oct 30, 05:30 · …", or on
    // CraftBeerPi's 12-hour clock (CLOCK_FORMAT) "… heating from Sat Nov 21, 5:53 AM · …"; STARTS says it by
    // the clock's setting, 5:53 AM or 05:53
    const at = /(?:^start|heating from)\s+[^·]*?(\d{1,2}:\d{2}(?:\s?[AP]M)?)\s*·/i.exec(text), mn = at ? clockMin(at[1]) : null;
    if (mn != null) wait = `STARTS ${tod(mn * 60)}`;
  }
  if (!wait && state === "running" && left == null && text && (s.min || s.temp != null)) {
    /* the reading against what the step's kettle is heated to now, its target in CraftBeerPi: a MashIn heating to its
       pre-heat has that above its own Temp, the rest. The step's Temp only where the kettle has no target */
    const V = st.v[s.k], pv = V ? V.pv : null, to = V && V.sv != null ? V.sv : s.temp;
    wait = /cool/i.test(s.type || "") || (/target temp/i.test(text) && pv != null && to != null && pv > to + 0.5) ? "COOLING"
      : /target temp/i.test(text) ? "HEATING" : "WAITING";
  }
  const adds = (s.adds || []).map(a => {
    const n = a[3];
    const due = st.prompts.some(q => n === "fw" ? /first wort/i.test(q.message || "") : hopAlertFor(q, n));
    return due ? "due" : (n === "fw" ? props._first_wort_done : done.has(n)) ? "done" : "";
  });
  // a SpargeStep holds the drawing on recirculating until Sparge started: its _sparge_started, kept with the step
  // held: the boil waiting for the brewer (StepController, CONFIRM_BEFORE_BOIL), not started, the profile begun, and
  // CraftBeerPi's question under its name, whose button starts it. NEXT STEP is greyed then (HELD_NEXT), and the
  // question's button takes a held press, as START does
  const held = state === "ready" && !!s.boil && S.some(x => x.status === "D") && st.prompts.some(q => String(q.title || "") === s.n);
  return {state, cur, left: left ?? (s.min ? s.min * 60 : 0), wait, adds, held, started: s.type === "SpargeStep" && !!props._sparge_started, bsHeat: heat, nowatts};
}
// The title bar: no connection first, then a command that failed, then CraftBeerPi's errors, then the rest by how urgent
// (rank, below). For its first few seconds a page that has not connected yet says so calmly. fresh: it has just arrived,
// and beeps if it takes the title bar (renderAll)
function liveBanner() {
  if (st.link === "lost") {
    st.banner = everConnected
      ? {tone: "alarm", title: "No connection", text: "Readings are {age} s old. Retrying every 5 s; controls are paused.", fresh: true}
      : connecting()
      ? {tone: "connecting", title: "Connecting", text: "Waiting for CraftBeerPi to answer."}
      : {tone: "alarm", title: "Connecting", text: "Waiting for CraftBeerPi to answer. Controls are paused until it does.", fresh: true};
    return;
  }
  const queue = [], isNew = id => newIds.has(String(id));
  if (st.alarm) queue.push(st.alarm);
  /* CraftBeerPi's errors, the same words once, as its warnings are: the count says how many presses are left, and one OK
     clears every copy. Each copy keeps its own line */
  const errs = new Set();
  st.errors.forEach(e => {
    const k = `${e.title}\n${e.message}`;
    if (errs.has(k)) return;
    errs.add(k);
    queue.push({tone: "alarm", title: ut(e.title || "Error"), text: ut(e.message || ""), act: "OK", cmd: `e:${e.id}`, fresh: isNew(e.id)});
  });
  // the held boil's question (liveRecipe, held): its button puts heat on, so it takes a held press, as START does. So
  // does BrewStart's HEAT NOW on its own question under its step's name (late after a restart, or a setting it can't
  // plan from): it heats the water at once
  const hs = st.recipe && st.recipe.held ? M.RECIPE.steps[st.recipe.cur] : null;
  const bsQ = p => M.RECIPE.steps.some(s => s.type === "BrewStart" && s.n === String(p.title || ""));
  const ask = p => {
    const t = promptTimer(p), hold = !!hs && String(p.title || "") === hs.n;
    const heats = a => bsQ(p) && /^heat now$/i.test(String(a.label || "").trim());
    /* BrewStart's question that it didn't heat by itself, back long after its time (no code, unlike its questions about
       settings it can't start from): OK beside HEAT NOW only closes it (bsLateOk) */
    const late = bsQ(p) && !p.kind && p.action.some(heats);
    return t ? {tone: "prompt", title: ut(p.title || t.name), text: ut(p.message || ""), timer: t.id, fresh: isNew(p.id),
      acts: [{label: "OK", cmd: `tm2:ok:${t.id}`, dir: "ok"}]}
      : {tone: "prompt", title: ut(p.title || "CraftBeerPi"), text: ut(p.message || ""), fresh: isNew(p.id), acts: [...p.action.map(a => ({label: String(a.label || "OK").toUpperCase(), cmd: `p:${p.id}:${a.id}`, hold: hold || heats(a), heatnow: heats(a)})),
        ...(late ? [{label: "OK", cmd: `b:bsok:${p.id}`, dir: "ok", sec: true}] : [])],
        /* for BrewScribe readings and boil additions (phOffer): the notification, its title, kind and step, and an OK that got no answer */
        pid: String(p.id), rawTitle: String(p.title || ""),
        ...(p.kind ? {kind: String(p.kind)} : {}),
        ...(p.step_id != null && p.step_id !== "" ? {step: String(p.step_id)} : {}),
        ackFailed: !!(st.phAckFailed && st.phAckFailed.has(String(p.id)))};
  };
  /* the most urgent first, then a count. Oldest first within each:
     0 a timer that has run out: it rings until answered, and its row and the frame pulse with the title bar;
     1 what the brew needs from you: a question CraftBeerPi sends as a warning or an error (a hop to add, Heating is
       not working, Resume brew?, the hold before the boil, the stand's), or the current step's own (the sparge's, a
       NotificationStep's), which the recipe column calls WAITING FOR YOU;
     then CraftBeerPi's warnings without buttons;
     3 everything else, which holds nothing up: BrewScribe's reminders, Check mash pH, Brewing Complete, other
       plugins' questions */
  const cur = st.recipe ? M.RECIPE.steps[st.recipe.cur] : null;
  const rank = p => promptTimer(p) ? 0
    : /^(warning|error)$/i.test(String(p.type || "")) || (cur && String(p.title || "") === cur.n) ? 1 : 3;
  const asks = st.prompts.map((p, i) => [rank(p), i, p]).sort((a, b) => a[0] - b[0] || a[1] - b[1])
    /* BrewStart's own question for the element's power (no_watts) stands behind Brew Day's, below */
    .filter(a => !(st.recipe && st.recipe.nowatts && a[2].kind === "no_watts"));
  /* BrewStart waiting for the element's power: Brew Day's question, its buttons ALL SETTINGS (Brew Steps at the step)
     and, where BrewStart can heat without a plan (1.3.0.post18), HEAT NOW, held; never NEXT STEP, which would move on
     with the water cold */
  if (st.recipe && st.recipe.nowatts && cur) queue.push({tone: "prompt", title: ut(cur.n), text: BS_NOWATTS_ASK, nowatts: true,
    acts: [{label: "ALL SETTINGS", cmd: "bs:watts"}, ...(bsHeatsOnAsk() ? [{label: "HEAT NOW", cmd: "b:heatnow", dir: "heatnow", hold: true, heatnow: true}] : [])]});
  asks.filter(a => a[0] < 2).forEach(a => queue.push(ask(a[2])));
  st.warnings.forEach(w => queue.push({tone: "warning", title: ut(w.title || "Warning"), text: ut(w.message || ""), act: "OK", cmd: `w:${w.id}`, fresh: isNew(w.id)}));
  asks.filter(a => a[0] > 2).forEach(a => queue.push(ask(a[2])));
  st.banner = queue.length ? {...queue[0], more: queue.length - 1} : null;
}
/* BrewStart has its element power and plans: its question's line, waiting for you, says "no longer needed" */
function nwGone() {
  let changed = false;
  for (const e of st.events) if (e[2] === "waiting for you" && e[1].endsWith(`: ${BS_NOWATTS_ASK}`)) { e[2] = "no longer needed"; e[3] = ""; changed = true; }
  if (changed) saveEvents();
}
/* a warning stays in the title bar until OK; the same one again is not shown twice. Ten at most: a newer one pushes the
   oldest out, and its line turns plain (warningsGone) */
function addWarning(id, title, message) {
  if (st.warnings.some(w => w.title === title && w.message === message)) return;
  st.warnings.push({id, title, message});
  if (st.warnings.length > 10) { st.warnings.shift(); warningsGone(); }
}
/* a warning's line is amber only while the warning waits in this screen's title bar for OK. Once it has gone (OK, or pushed
   out by newer ones), each line with its words takes the plain colour and keeps "from CraftBeerPi"; one OK'd anywhere
   also says "seen" (seenLines). Lines kept from an earlier page
   load plain: this page's title bar has no warnings yet. Errors stay red */
function warningsGone() {
  const shown = new Set((st.warnings || []).map(w => `${ut(w.title)}: ${ut(w.message)}`));
  let changed = false;
  for (const e of st.events) if (e[2] === "from CraftBeerPi" && e[3] === "wait" && !shown.has(e[1])) { e[3] = ""; changed = true; }
  if (changed) saveEvents();
}
/* CraftBeerPi's warning or error OK'd, here or on any screen or in BrewScribe (CraftBeerPi tells every page, with its
   earlier copies in the same words): each of its lines says "seen". A warning's turns plain, as it no longer
   waits; an error's stays red, as it records that something went wrong (The Amber Means Waiting Rule). A line already
   plain, its warning pushed out or kept from an earlier page, is left */
function seenLines(words) {
  st.events.forEach(e => {
    if (e[1] !== words || e[2] !== "from CraftBeerPi" || (e[3] !== "wait" && e[3] !== "bad")) return;
    e[4] = "seen";
    if (e[3] === "wait") e[3] = "";
  });
}
/* OK on CraftBeerPi's warning or error, one without buttons: every copy in its words goes from this title bar, and
   CraftBeerPi is told, so it goes from every screen's title bar and from BrewScribe too, rather than waiting there to be
   acknowledged again. No line of its own.
   Nothing waits on CraftBeerPi's answer: one from before a restart, or more than 100 ago, it no longer knows, and that
   one goes from this screen only */
function liveOk(k, id) {
  const a = (k === "e" ? st.errors : st.warnings).find(x => String(x.id) === id);
  if (a) seenHere(`${ut(a.title)}: ${ut(a.message)}`);
  api.seen(id);
  renderAll();
}
/* a warning or an error seen, by its words: each copy leaves the title bar, and their lines say "seen" */
function seenHere(words) {
  const same = x => `${ut(x.title)}: ${ut(x.message)}` === words;
  st.errors = st.errors.filter(x => !same(x));
  st.warnings = st.warnings.filter(x => !same(x));
  seenLines(words);
  warningsGone();
  saveEvents();
}
/* CraftBeerPi says warnings or errors were seen: OK'd on another screen or in BrewScribe (notification_retired, reason
   "seen"), or before this page connected (notification_seen). Each leaves the title bar with no line and no beep, and
   its lines say "seen". Each id once: a copy that comes later is news. A
   warning shown once for its copies is found by any copy's id, through that copy's own line */
function seenElsewhere(snap) {
  const s = snap.seen;
  if (!s || s.n === st.seenN) return;
  st.seenN = s.n;
  const words = new Set();
  for (const id of s.ids() || []) {
    if (st.seenDone.has(id)) continue;
    st.seenDone.add(id);
    const a = st.errors.find(x => String(x.id) === id) || st.warnings.find(x => String(x.id) === id);
    if (a) words.add(`${ut(a.title)}: ${ut(a.message)}`);
    for (const e of st.events) if (e[7] === id && e[2] === "from CraftBeerPi") words.add(e[1]);
  }
  words.forEach(seenHere);
}
/* BrewStart 1.3.0 heating the HLT itself, as CraftBeerPi's steps tell it: its heating begun (_brewstart_heating, kept
   with the step) and its status line no longer the waiting one, which it writes just after its notice ("Time to heat -
   …"); bsHadHeat, it had begun. bsOff: the step after a BrewStart that heated, as it finished, and when */
const BS_WAITING = /(?:^start|heating from)\s+[^·]*?\d{1,2}:\d{2}/i;
const bsHadHeat = x => !!x && x.type === "BrewStart" && !!(x.props || {})._brewstart_heating;
const bsHeatsNow = x => bsHadHeat(x) && !BS_WAITING.test(String(x.state_text || "").trim());
const kettleWord = k => k === "hlt" ? "HLT" : M.VNAME[k].toLowerCase();
let bsOff = null;
/* a step starting, or resuming after a Stop, for the event line. A SpargeStep says what it does as it starts: it heats
   the sparge water with the mash tun MANUAL, or with no water to heat leaves the pumps to the brewer.
   Resumed after Sparge started, it doesn't heat again, so it names no target. BrewStart sets no target as it starts: it
   waits, and its heating has a line of its own */
function stepStartLine(m, resumed, s) {
  const p = (s && s.props) || {};
  if (s && s.type === "SpargeStep") {
    if (resumed && p._sparge_started) return `${m.n} resumed`;
    if (!resumed) return p.Kettle && m.temp > 0 ? `${m.n}: heating the sparge water to ${m.temp} ${M.U}, mash tun MANUAL` : `${m.n}: mash tun MANUAL, the pumps are yours`;
  }
  if (s && s.type === "BrewStart") return `${m.n} ${resumed ? "resumed" : "started"}`;
  /* a whirlpool sets no target as it starts: it holds its temperature only after "Heat and hold" */
  if (s && s.type === "WhirlpoolStep") return `${m.n} ${resumed ? "resumed" : "started"}${m.min ? `, ${m.min} min` : ""}`;
  /* the proposed boil kettle shows a target at or above where BOIL starts as BOIL, never as a temperature, as its window
     and TARGET's editor do. An older BoilPower shows the temperature */
  /* the strike water step's target is what it heats the HLT to, its strike less the cut (bsTo) */
  const tgt = m.temp == null ? "" : m.boil && M.BKNEW && m.temp >= bkLetGo() ? "BOIL" : `${(swCutStep(m) ? bsTo(m) : m.temp).toFixed(1)} ${M.U}`;
  return `${m.n} ${resumed ? "resumed" : "started"}${tgt ? `, ${M.VNAME[m.k].toLowerCase()} target ${tgt}` : ""}`;
}
/* a question's words in the event line: a timer's alarm as "<name> finished", any other "title: message" */
function promptWords(a) {
  const tm = promptTimer(a);
  return tm ? `${tm.name} finished` : `${ut(a.title)}: ${ut(a.message)}`;
}
/* a question this tab has a line for already: CraftBeerPi shows a page the questions it keeps for every page again as the
   page connects (a reload, the wifi back), and they are the same questions, asked when the line says. A line kept from
   before the lines had ids is matched by its words, and takes the id */
function askedBefore(id, words) {
  const e = st.events.find(x => x[2] === "waiting for you" && (x[7] === id || (x[7] == null && x[1] === words)));
  if (!e) return false;
  if (e[7] == null) { e[6] = e[6] || 0; e[7] = id; saveEvents(); }
  return true;
}
/* the hold before the boil, started with this screen's START: its question offers Start as an answer, but CraftBeerPi
   takes it down as "withdrawn" when the boil starts that way, so the screen counts it as answered. START puts the
   current step in own.start; held, that is the boil, whose name is the
   question's title */
const startedHere = a => !!(own.start && Date.now() - own.start.at < 10000
  && M.RECIPE.steps.some(s => own.start.ids.includes(s.id) && s.n === ut(a.title)));
/* an answer given on another screen, in the words an answer here logs, naming the button pressed when CraftBeerPi says
   which (said). A timer's alarm: "alarm answered"; a SpargeStep's question: none, as its step's
   "sparge started" line is its answer; any other: "<title> answered", with ": <button>" */
function elsewhereLine(a, said) {
  const title = ut(a.title), b = said == null ? "" : String(said).trim();
  if (M.TIMERS && TIMER_RAN_OUT.test(String(a.message || "").trim())) return `${title}: alarm answered`;
  if (spargeQuestion(a)) return null;
  return b ? `${title} answered: ${b}` : `${title} answered`;
}
/* a SpargeStep's question: titled with the step's name, with a Sparge started button (livePrompt asks the same). Any of
   the recipe's, so it doesn't matter which of the question going and the step's flag arrives first */
const spargeQuestion = p => M.RECIPE.steps.some(s => s.type === "SpargeStep" && String(p.title || "") === s.n)
  && (p.action || []).some(b => /^sparge started$/i.test(String(b.label || "").trim()));
// What happened since the last update, for the event line: the connection, everything CraftBeerPi says, and the
// recipe's steps starting, finishing and starting their timers. Commands from this screen log themselves.
function observe(prev, snap) {
  if (!prev) return firstLines(snap);
  if (prev.connected && !snap.connected) logEvent(LOST, "trying again", "bad");
  if (!prev.connected && snap.connected && everConnected) {
    // CraftBeerPi's clock may have moved meanwhile: restarted, set by the network, or at another SIM_TIME_SCALE
    syncBrewClock(true);
    logEvent("Connection to CraftBeerPi back", "", "");
    if (!PAGE && !st.recipe) loadBook();
    // a plugin comes or goes with a restart: CraftBeerPi says again whether BrewScribe is there as it connects; ask the
    // simulator
    simvAsk();
  }
  /* What came in this update is logged in the order it happened,
     so the event line ends on what it led to: the question that waits, or that the hoses can be moved. First the questions
     that have gone, as an answer comes before what it sets going; then what a step said as it stopped; then the steps'
     lines and "Recipe finished"; then everything else CraftBeerPi said, in the order it came */
  const before = new Map((prev.alerts || []).map(a => [String(a.id), a]));
  const now = new Set((snap.alerts || []).map(a => String(a.id)));
  /* a question gone: its own line says so (questionGone): answered, here or on another screen; taken down by CraftBeerPi,
     no longer needed; or dropped as this page connected again, with no word of why, no longer waiting, as on a page
     opened later. Answered on another screen, which is news: one short line, as an answer here reads, not the question
     again. Never logged here: the question whole, to say what
     was asked */
  for (const [id, a] of before) {
    if (now.has(id) || !Array.isArray(a.action) || !a.action.length) continue;
    const why = typeof snap.retired === "function" ? snap.retired(a.id) : null;
    const here = answered.delete(id) || startedHere(a);
    const res = here || why === "answered" ? "answered" : why ? "no longer needed" : "no longer waiting";
    const found = questionGone(id, res);
    if (here || (found && why !== "answered")) continue;
    if (found) {
      const line = elsewhereLine(a, typeof snap.answer === "function" ? snap.answer(a.id) : null);
      if (line) logEvent(line, "from another screen", "");
      continue;
    }
    logEvent(`${ut(a.title)}: ${ut(a.message)}`, why === "answered" ? "answered on another screen" : res, "");
  }
  const old = new Map((prev.steps || []).filter(Boolean).map(s => [s.id, s]));
  const steps = (snap.steps || []).filter(Boolean);
  /* CraftBeerPi's new messages, in two parts. What a step says as it stops is titled with its name ("Whirlpool: Stand
     over: …"), and CraftBeerPi sends it before it marks the step done: it goes before the step's line. Everything else
     goes after the steps' lines, because their changes set it going: the runoff's pump off and the held boil's question
     after "Sparge finished", a step's own words after its start, Brewing Complete after "Recipe finished" */
  const fresh = (snap.alerts || []).filter(a => !before.has(String(a.id)) && !OWN_ALERTS.has(String(a.id)));
  /* for the title bar's beep: what has just arrived, but not the questions CraftBeerPi sends a page as it first connects,
     which were waiting already (openIds). One that arrived while the connection was down is news, and beeps if it takes
     the title bar */
  fresh.forEach(a => { if (!(openIds && openIds.has(String(a.id)))) newIds.add(String(a.id)); });
  const ending = new Set(steps.filter(s => { const o = old.get(s.id); return o && o.status === "A" && s.status !== "A"; }).map(s => String(s.name)));
  const lastWords = a => ending.has(String(a.title));
  fresh.filter(lastWords).forEach(logAlert);
  // START and NEXT STEP pressed here have logged themselves ("Recipe started", "Skipped to …"), as in the
  // mockup: the steps they start and finish are the brewer's doing, not the recipe's.
  const mine = id => ["start", "next"].some(k => own[k] && Date.now() - own[k].at < 10000 && own[k].ids.includes(id));
  /* BrewStart heating the HLT itself, seen as it begins: its line goes after BrewStart's own notice (below) */
  const heatLines = [];
  for (const s of steps) {
    const o = old.get(s.id);
    if (!o) continue;
    const m = M.RECIPE.steps.find(x => x.id === s.id) || {n: s.name}, sparge = s.type === "SpargeStep";
    // a SpargeStep's Sparge started pressed elsewhere: its timer starts at the press, not at a temperature
    if (sparge && !(o.props || {})._sparge_started && (s.props || {})._sparge_started
      && !(own.sparge && own.sparge.id === s.id && Date.now() - own.sparge.at < 10000)) logStep(spargeStartedLine(m), "from another screen", "", s.name);
    if (s.status === "A" && bsHeatsNow(s) && !bsHeatsNow(o)) heatLines.push(`${m.n}: heating${m.temp != null ? `, ${kettleWord(m.k)} target ${bsTo(m).toFixed(1)} ${M.U}` : ""}`);
    if (o.status === s.status && parseLeft(o.state_text) != null) continue;
    if (o.status !== "A" && s.status === "A") {
      /* the step after a BrewStart that heated the HLT itself starts with the strike water moved: said whoever moved on */
      const after = !!bsOff && bsOff.id === s.id && o.status === "I" && Date.now() - bsOff.at < 10000;
      if (!mine(s.id) || after) logStep(stepStartLine(m, o.status === "S", s), "by recipe", "", s.name);
    } else if (o.status === "A" && s.status === "D") {
      /* BrewStart that heated the HLT itself switches the HLT's AUTO off as it ends (BrewStart 1.3.0), NEXT pressed here
         or not: the press's own line says only what it skipped to */
      const hot = bsHadHeat(o), i = M.RECIPE.steps.findIndex(x => x.id === s.id), nx = i >= 0 ? M.RECIPE.steps[i + 1] : null;
      if (hot) bsOff = nx ? {id: nx.id, at: Date.now()} : null;
      if (!mine(s.id) || hot) logStep(`${m.n} finished${hot ? `, ${kettleWord(m.k)} AUTO off` : ""}`, "by recipe", "", s.name, true);
    }
    else if (o.status === "A" && s.status === "S" && !(Date.now() - (own.stop || 0) < 10000)) logStep(`${m.n} stopped`, "from another screen", "", s.name, true);
    else if (s.status === "E" && o.status !== "E") logStep(`${m.n}: error`, "by recipe", "bad", s.name, true);
    /* a timer that waited for a temperature. Not a SpargeStep's, which starts at the press, nor a whirlpool's, which starts
       with the step whatever the temperature (WaitStep.on_start): its start line says the minutes */
    else if (o.status === "A" && s.status === "A" && parseLeft(o.state_text) == null && parseLeft(s.state_text) != null
      && m.min && !sparge && s.type !== "WhirlpoolStep") {
      logStep(`${m.n}: ${m.temp != null ? `${m.temp} ${M.U} reached, ` : ""}${m.min} min timer started`, "by recipe", "", s.name);
    }
  }
  if (steps.length && steps.every(s => s.status === "D") && (prev.steps || []).some(s => s && s.status !== "D") && steps.every(s => old.has(s.id))) {
    logStep("Recipe finished", "by recipe", "ok", steps[steps.length - 1].name, true);
  }
  /* a reset on another screen (the Brew Steps page's, or another Brew Day's): every step waiting again, the same steps as
     before. The same recipe loaded again on another page reads the same, to the same effect; a different one has new
     steps. Not RESET or LOAD pressed here, which log themselves */
  if (steps.length && steps.length === old.size && steps.every(s => s.status === "I" && old.has(s.id))
    && (prev.steps || []).some(s => s && s.status !== "I") && !(Date.now() - Math.max(own.reset || 0, own.load || 0) < 10000)) {
    logEvent("Recipe reset to step 1", "from another screen", "");
  }
  /* an unload on another screen (the recipe pages' UNLOAD, the Brew Steps page's Clear, another Brew Day): the steps
     from some to none, the recipe named as the state before had it. Not UNLOAD pressed here, which logs itself */
  if (!steps.length && old.size && !(Date.now() - (own.unload || 0) < 10000)) {
    logEvent(`${String((prev.basic && prev.basic.name) || "") || "Brew steps"} unloaded`, "from another screen", "");
  }
  fresh.filter(a => !lastWords(a)).forEach(logAlert);
  heatLines.forEach(w => logEvent(w, "by recipe", ""));
}
/* the screen opened inside the app (back from Brew Steps, say) with questions already waiting: each gets its "waiting for
   you" line if this tab has none, as on a page loaded afresh, where CraftBeerPi sends them again as it connects. LOG's
   amber lines are where the questions behind the title bar's first one are seen. They haven't just arrived: no beep,
   and nothing said. Warnings stay as they are */
function firstLines(snap) {
  for (const a of snap.alerts || []) {
    const id = String(a.id);
    if (OWN_ALERTS.has(id) || !Array.isArray(a.action) || !a.action.length) continue;
    const words = promptWords(a);
    if (!askedBefore(id, words)) logEvent(words, "waiting for you", "wait", "", false, id);
  }
}
/* one of CraftBeerPi's new messages, for the event line, and for the title bar when it waits there: a question (a timer's
   alarm, by its name) waits for you, in amber, until it goes (questionGone); an error stays red; a warning is amber while
   it waits in the title bar for OK (warningsGone); anything else, but the routine, in the plain colour. Each is kept a
   moment too, for a refusal whose reason comes in a notice (bsHeard), and BrewStart's notice as it starts heating for
   HEAT NOW is said aloud (bsSpeak) */
function logAlert(a) {
  const id = String(a.id), type = String(a.type || "").toLowerCase(), title = ut(a.title), msg = ut(a.message), line = `${title}: ${msg}`;
  bsHear(a);
  /* BrewStart without the element's power (its code no_watts, 1.3.0.post16), in Brew Day's words in place of its own:
     saved, its warning; started, its error, which is Brew Day's question with ALL SETTINGS while the step waits for the
     power (liveRecipe, liveBanner), its line waiting for you until then */
  if (a.kind === "no_watts" && (type === "warning" || type === "error")) {
    if (type === "warning") { addWarning(id, a.title, BS_NOWATTS_SAVED); logEvent(`${title}: ${BS_NOWATTS_SAVED}`, "from CraftBeerPi", "wait", "", false, id); say(`${title}. ${BS_NOWATTS_SAVED}`); }
    else { logEvent(`${title}: ${BS_NOWATTS_ASK}`, "waiting for you", "wait", "", false, id); say(`${title}. ${BS_NOWATTS_ASK}`, true); }
    return;
  }
  const tm = Array.isArray(a.action) && a.action.length ? promptTimer(a) : null;
  /* BrewStart's notice that, for a Ready by too soon to wait for, the water will be ready later than the time set
     (notify_ready_late, 1.3.0.post18): it comes as plain news, and Brew Day keeps it in the title bar as a warning with
     OK, so the brewer sees the water will be late (design/brewday "Start now, simpler"). Only on screens open as it
     comes: CraftBeerPi doesn't keep it for a page opened later */
  if (!tm && type !== "warning" && type !== "error" && !(Array.isArray(a.action) && a.action.length) && BS_LATE.test(msg)
    && M.RECIPE.steps.some(s => s.type === "BrewStart" && s.n === title)) {
    addWarning(id, a.title, a.message); logEvent(line, "from CraftBeerPi", "wait", "", false, id); say(`${title}. ${msg}`, true);
    if (bsSpeak && String(a.title ?? "") === bsSpeak.title) bsSpeak = null;
    return;
  }
  if (tm) { if (!askedBefore(id, `${tm.name} finished`)) logEvent(`${tm.name} finished`, "waiting for you", "wait", "", false, id); say(`${tm.name}: time's up.`, true); }
  else if (Array.isArray(a.action) && a.action.length) { if (!askedBefore(id, line)) logEvent(line, "waiting for you", "wait", "", false, id); say(`${title}. ${msg}`, true); }
  else if (type === "error") { st.errors.push({id, title: a.title, message: a.message}); logEvent(line, "from CraftBeerPi", "bad", "", false, id); say(`${title}. ${msg}`, true); }
  else if (type === "warning") { addWarning(id, a.title, a.message); logEvent(line, "from CraftBeerPi", "wait", "", false, id); say(`${title}. ${msg}`); }
  else if (!ROUTINE.test(String(a.message || "").trim())) {
    logEvent(line, "from CraftBeerPi", "");
    if (bsSpeak && (type === "success" || type === "info") && String(a.title ?? "") === bsSpeak.title && Date.now() < bsSpeak.until) { bsSpeak = null; say(line); }
  }
}
/* a page opened later: the lines kept on this device can hold a question that still waited as the last page closed. Once
   CraftBeerPi's list of the questions it waits on has come (it sends it as the page connects: snap.waiting), each such
   line whose question isn't among them, nor on show, says "no longer waiting", in the plain colour: this page can't tell
   whether it was answered or taken down. Again each time the list
   comes: after the wifi, or a restart. A line kept from before the lines had ids is matched by its words, a moment later
   (oldLines): the questions CraftBeerPi keeps for every page come just after the list, and one may be the line's */
function noLongerWaiting(snap) {
  const w = snap.waiting;
  if (!w || w.n === st.waitN) return;
  st.waitN = w.n;
  const ids = w.ids(), shown = new Set(st.prompts.map(p => String(p.id)));
  let changed = false;
  for (const e of st.events) {
    if (e[2] !== "waiting for you") continue;
    if (e[7] == null) { st.oldAt = Date.now() + 1500; continue; }
    if ((ids && ids.has(e[7])) || shown.has(e[7])) continue;
    // Brew Day's own question for BrewStart's element power waits while the step does (liveRecipe's nowatts)
    if (st.recipe && st.recipe.nowatts && e[1].endsWith(`: ${BS_NOWATTS_ASK}`)) continue;
    e[2] = "no longer waiting"; e[3] = ""; changed = true;
  }
  if (changed) saveEvents();
}
function oldLines() {
  st.oldAt = 0;
  const asked = new Map(st.prompts.map(p => [promptWords(p), String(p.id)])), taken = new Set(st.events.map(x => x[7]).filter(Boolean));
  for (const e of st.events) {
    if (e[2] !== "waiting for you" || e[7] != null) continue;
    const id = asked.get(e[1]);
    if (id && !taken.has(id)) { e[6] = e[6] || 0; e[7] = id; taken.add(id); } else { e[2] = "no longer waiting"; e[3] = ""; }
  }
  saveEvents();
  renderAll();
}

/* ---------- the event log is kept on this device ---------- */
function loadEvents(text) {
  try {
    const xs = JSON.parse((text === undefined ? window.localStorage.getItem(EVENTS_KEY) : text) || "[]");
    const keep = Date.now() - EVENTS_KEEP_MS;
    return Array.isArray(xs) ? xs.filter(e => Array.isArray(e) && e.length >= 4 && e[5] > keep).slice(0, 50) : [];
  } catch (e) { return []; }
}
function saveEvents() {
  try { window.localStorage.setItem(EVENTS_KEY, JSON.stringify(st.events.slice(0, 50))); } catch (e) { /* private window: kept for this visit only */ }
}

/* ---------- the Recipe Book: its newest five when no recipe is loaded or one isn't begun, and every name, for UNLOAD ---------- */
/* names: the names alone, while a recipe that has begun is loaded (inBook); otherwise the newest five with their summaries
   too, for the column's recipe book and OTHER RECIPE's. A read that fails leaves the names unknown, so UNLOAD asks */
async function loadBook(names = false) {
  if (DEMO_MODE) return;
  /* a read already under way may have started before what is asked for now (a recipe imported on another screen just
     before OTHER RECIPE is pressed): the book is read again once it is done */
  if (bookBusy) { if (!names) bookAgain = true; return; }
  const g = gen;
  bookBusy = true;
  try {
    const res = await api.recipes();
    if (g !== gen) return;
    if (!res.ok || !Array.isArray(res.data)) { bookNames = null; return; }
    bookNames = new Set(res.data.filter(x => x && x.name != null).map(x => String(x.name)));
    if (names) {
      if (last) applyLive(last);
      schedule();
      return;
    }
    // the newest first - the one just imported or edited is the one about to be brewed - then by name
    const list = res.data.filter(x => x && x.file)
      .sort((p, q) => (num(q.modified) ?? 0) - (num(p.modified) ?? 0) || String(p.name || "").localeCompare(String(q.name || ""), undefined, {sensitivity: "base"}))
      .slice(0, 5);
    const found = await Promise.all(list.map(x => api.recipe(x.file)));
    if (g !== gen) return;
    book = list.map((x, i) => ({n: String(x.name || x.file), d: found[i].ok ? bookLine(found[i].data, M.U) : "", file: x.file}));
    if (last) applyLive(last);
    schedule();
  } finally {
    if (g === gen) {
      bookBusy = false;
      if (bookAgain) { bookAgain = false; loadBook(); }
    }
  }
}

/* ---------- press and hold (pointer and keyboard): heat only starts on a held press ---------- */
const HOLD_MS = 1000;
// The button a pointer hold has just fired from. Letting go of it makes a click, and this screen keeps the
// button between updates (the mockup draws a new one), so the click would land on it as a tap - by then a
// heater's "tap to turn off". The click is the end of the hold, not a tap.
let afterHold = null;
function holdStart(el, pointer) {
  if (hold) return;
  el.classList.add("holding");
  // START, START NOW, and START ANYWAY in the check's box, act on the recipe they were held on: which one, as the press
  // begins
  const on = ["r:start", "r:now", "pb:go"].includes(el.dataset.cmd) ? recipeOn() : null;
  hold = {el, cmd: el.dataset.cmd, timer: setTimeout(() => {
    const c = hold.cmd; el.classList.remove("holding"); hold = null;
    if (pointer) afterHold = el;
    /* started, cleared or another loaded on another screen while the finger was on it: nothing starts. START ANYWAY's
       box has said why as it closed (pbEnd) */
    const lost = on && recipeLost(on);
    if (lost) { if (c === "r:start" || c === "r:now") lostSay(lost, on); return; }
    // live: not sent if the button stopped being this hold while the finger was on it
    if (!DEMO_MODE && !(el.isConnected && el.hasAttribute("data-hold") && el.getAttribute("aria-disabled") !== "true" && el.dataset.cmd === c)) {
      noteAt(el.isConnected ? el : $("#app"), "Not sent: the screen changed while you held it. Hold it again if you still want it.");
      return;
    }
    heldOn = on;
    try { run(c); } finally { heldOn = null; }
  }, HOLD_MS)};
}
function holdEnd(early) {
  if (!hold) return;
  const el = hold.el;
  clearTimeout(hold.timer); el.classList.remove("holding"); hold = null;
  if (!early) return;
  const pl = el.closest(".plate");
  if (pl) note(pl.id.slice(3), "Keep holding for one second. Heat only comes on with a held press.");
  /* HEAT NOW in BrewStart's box and HEAT NOW AND GO, and START NOW and HEAT NOW under START: in the column's note line */
  else if (el.closest("#bs-box") || ["r:now", "r:heatnow"].includes(el.dataset.cmd)) note("r", "Keep holding for one second. Heat only comes on with a held press.");
  else if (el.closest(".recipe")) note("r", "Keep holding for one second to start the recipe.");
  // the title bar's START THE BOIL: it has no note line
  else toast("Keep holding for one second. Heat only comes on with a held press.");
}

/* ---------- the MORE tab: the screens that have no tab of their own ---------- */
function moreOpen() { const m = $("#bd-more"); return !!m && !m.hidden; }
function closeMore() {
  const m = $("#bd-more"), t = $('.tabs a[data-tab="More"]');
  if (!m || m.hidden) return;
  m.hidden = true;
  if (t) t.setAttribute("aria-expanded", "false");
}
function toggleMore(tab) {
  const m = $("#bd-more");
  if (!m) return;
  if (!m.hidden) return closeMore();
  const r = tab.getBoundingClientRect(), up = r.top > window.innerHeight / 2;
  m.style.right = `${Math.max(8, window.innerWidth - r.right)}px`;
  m.style.left = "auto";
  if (up) { m.style.top = "auto"; m.style.bottom = `${window.innerHeight - r.top + 6}px`; } else { m.style.bottom = "auto"; m.style.top = `${r.bottom + 6}px`; }
  m.hidden = false;
  tab.setAttribute("aria-expanded", "true");
  const first = m.querySelector("a");
  if (first) first.focus({preventScroll: true});
}

/* ---------- events ---------- */
const handlers = {
  pointerdown: e => {
    afterHold = null;
    unlockSound(e.target);
    const el = e.target.closest && e.target.closest("[data-hold]");
    if (!el || !root.contains(el) || e.button !== 0) return;
    // not focused, as in the mockup, where the button is drawn anew: a pointer hold leaves no focus ring
    e.preventDefault();
    try { el.setPointerCapture(e.pointerId); } catch (_) {}
    holdStart(el, true);
  },
  pointerup: e => { if (e.pointerType !== "mouse") unlockSound(e.target); holdEnd(true); },
  pointercancel: () => holdEnd(false),
  contextmenu: e => { if (e.target.closest && e.target.closest("[data-hold]")) e.preventDefault(); },
  keydown: e => {
    afterHold = null;
    // a key lets the page play sound too, except Escape, which a browser doesn't count
    if (e.key !== "Escape") unlockSound(e.target);
    const el = e.target.closest ? e.target.closest("[data-hold]") : null;
    if (el && root.contains(el) && (e.key === " " || e.key === "Enter")) { e.preventDefault(); if (!e.repeat) holdStart(el, false); return; }
    if (e.target.id === "tin" && e.key === "Enter") { e.preventDefault(); if (st.edit && st.edit.kind === "pwr") cmdPwrSet(); else cmdTgtSet(); return; }
    /* Enter in the pH box's figures is SAVE, as in the readings box's; a greyed SAVE says why, in the box's line for what
       went wrong */
    const rdIn = !!(e.target.dataset && e.target.dataset.k && e.target.closest && e.target.closest("#ph-box"));
    if ((e.target.id === "phin" || e.target.id === "phtin" || rdIn) && e.key === "Enter" && st.ph) {
      e.preventDefault();
      const go = $("#ph-box .phgo");
      if (go && go.getAttribute("aria-disabled") === "true") explain(go); else phSave();
      return;
    }
    /* a hop's units, the same way */
    if (["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(e.key) && e.target.closest && e.target.closest("#ph-box .adunit") && st.ph) {
      e.preventDefault(); adUnitStep(e.target.closest("[data-cmd]"), e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1); return;
    }
    /* the gravity's three pairs: the arrow keys move the choice, as in any group of radio buttons */
    if (["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(e.key) && e.target.closest && e.target.closest("#ph-box .rdpick") && st.ph) {
      e.preventDefault(); rdPickStep(e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1); return;
    }
    /* Enter in a timer box presses the editor's main button: START for a new timer, SET for a stopped one, DONE otherwise */
    if (["tnm", "tmin", "tsec"].includes(e.target.id) && e.key === "Enter" && st.tedit) {
      e.preventDefault();
      const go = $(".tedit .tgo"), id = e.target.id;
      if (go) { if (go.getAttribute("aria-disabled") === "true") explain(go); else run(go.dataset.cmd); }
      /* still open (a name refused, or waiting for CraftBeerPi): the box keeps the caret, at its end */
      const box = $("#" + id);
      if (box && document.activeElement !== box) { box.focus(); box.setSelectionRange(box.value.length, box.value.length); }
      return;
    }
    if (e.key === "Escape" && moreOpen()) { closeMore(); const t = $('.tabs a[data-tab="More"]'); if (t) t.focus(); return; }
    /* the strike water box's water and grain boxes: Enter sets, Escape cancels, before anything else Escape closes */
    /* Enter in a simulated vessel's temperature box is its SET TEMPERATURE; greyed, it says why */
    if (e.key === "Enter" && e.target.dataset && e.target.dataset.v && e.target.closest && e.target.closest("#spd-box")) {
      e.preventDefault();
      const go = $(`#spd-box [data-cmd="spd:vset:${e.target.dataset.v}"]`);
      if (go) { if (go.getAttribute("aria-disabled") === "true") explain(go); else run(go.dataset.cmd); }
      return;
    }
    /* Enter in BrewStart's time box, or its grain figure, is SET; a greyed SET says why. The box drawn again keeps the
       caret, at its end */
    if (e.target.id === "bstin" && e.key === "Enter" && st.bs) {
      e.preventDefault();
      const id = e.target.id, go = $("#bs-box .bsgo");
      /* HEAT NOW is held, so Enter here only says so */
      if (go && go.getAttribute("aria-disabled") === "true") explain(go);
      else if (go && go.hasAttribute("data-hold")) note("r", "Hold HEAT NOW for one second. Heat only comes on with a held press.");
      else bsSet();
      const box = $("#" + id);
      if (box && document.activeElement !== box) { box.focus(); box.setSelectionRange(box.value.length, box.value.length); }
      return;
    }
    /* the pH box: Escape closes it while focus is in it or on its reminder; from elsewhere, once nothing else open is left
       to close first (below) */
    if (e.key === "Escape" && st.ph && st.ph.open && e.target.closest && e.target.closest("#ph-box, #banner")) { phClose(); return; }
    /* the simulator's settings: Escape closes RESET ALL's question while it is open, focus back on RESET ALL; else the
       box, while focus is in it or on the SIMULATOR button, before anything else open */
    if (e.key === "Escape" && st.spdOpen && st.svAsk && e.target.closest && e.target.closest("#spd-box")) { svCmd("vall-no"); return; }
    if (e.key === "Escape" && st.spdOpen && e.target.closest && e.target.closest("#spd-box, #clock")) { spdClose(); return; }
    /* a timer's editor: with the timers in the column on one screen, a box open in the column has them make way, the editor
       with them, so Escape is for the box. Beside the drawing the editor is in a box of its own and closes first, unless
       focus is in a box open in the recipe column, which then closes first: Escape closes the box being worked in */
    const inColBox = !!(e.target.closest && e.target.closest("#recipe")) && !!(st.bsOpen || st.pbOpen || st.cmpOpen || st.swOpen || st.rbOpen || st.confirmLoad != null);
    if (e.key === "Escape" && st.tedit && (tHere() !== "col" ? !inColBox : !(ONE_SCREEN.matches && (st.pbOpen || st.cmpOpen || st.swOpen || st.rbOpen || st.bsOpen)))) { st.tedit = null; renderAll(); return; }
    if (e.key === "Escape" && st.bsOpen && st.bs && st.bs.ask && !st.pend.bs) { bsCmd("all-stay"); return; }
    if (e.key === "Escape" && st.bsOpen) { bsClose(); return; }
    if (e.key === "Escape" && st.spdOpen) { spdClose(); return; }
    if (e.key === "Escape" && st.confirmLoad != null) { st.confirmLoad = null; renderAll(); return; }
    // OTHER RECIPE's book
    if (e.key === "Escape" && st.rbOpen) { st.rbOpen = false; renderAll(); return; }
    if (e.key === "Escape" && (st.edit || st.logOpen || st.confirmNext || st.confirmReset || st.confirmUnload || st.pbOpen || st.cmpOpen || st.swOpen)) { st.edit = null; st.logOpen = false; st.confirmNext = false; st.confirmReset = false; st.confirmUnload = false; st.pbOpen = false; st.cmpOpen = false; st.swOpen = false; renderAll(); }
    else if (e.key === "Escape" && st.ph && st.ph.open) phClose();
  },
  keyup: e => { if (hold && (e.key === " " || e.key === "Enter")) { e.preventDefault(); holdEnd(true); } },
  /* BrewStart's time box left: looked at once focus has settled, as the column drawn again puts focus back in a new one.
     The gravity's box left with its SG's "1.0" alone: empty again (sgLeave) */
  focusout: e => {
    if (e.target && e.target.id === "bstin" && st && st.bs) timers.push(setTimeout(bsLeft, 0));
    if (e.target && e.target.id === "rdg" && st && st.ph) sgLeave(e.target);
  },
  /* the gravity's box: its SG's "1.0" as the caret goes in (sgStart), and a figure pasted into the "1.0" taking its
     place; each digit typed after it goes in by sgBefore */
  focusin: e => { if (e.target && e.target.id === "rdg" && st && st.ph) sgStart(e.target); },
  paste: e => { if (e.target && e.target.id === "rdg" && sgOnly(st && st.ph)) { e.target.value = ""; if (st.ph.sg) st.ph.sg.typed = null; } },
  input: e => {
    /* a figure's slider (phAdj): its figure set, the box drawn again in place, the thumb staying under the finger */
    if (e.target.classList && e.target.classList.contains("phrng") && st.ph) { phSlide(e.target); return; }
    /* a simulated vessel's temperature box: kept as typed, its SET TEMPERATURE following it in place */
    if (e.target.dataset && e.target.dataset.v && e.target.closest("#spd-box") && st.spdOpen) { st.svIn[e.target.dataset.v] = e.target.value; spdDraw(); return; }
    /* the pH box's figures: kept as typed, SAVE and the sample's range line following them in place, so the caret
       stays where it is (phDraw) */
    if ((e.target.id === "phin" || e.target.id === "phtin") && st.ph) { st.ph[e.target.id === "phin" ? "txt" : "ttxt"] = e.target.value; phDraw(); return; }
    /* the readings box's other figures, the same way. The gravity's box edited some other way than sgType: the figure
       is the brewer's own; deleted back to "1.0", however the box began, it is the "1.0" alone again, and what's typed
       next goes after it */
    if (st.ph && st.ph.f && e.target.dataset && e.target.dataset.k && e.target.closest("#ph-box")) {
      if (e.target.id === "rdg") { if (e.target.value === SG_START && sgChosen(st.ph)) st.ph.sg = {typed: ""}; else if (st.ph.sg) st.ph.sg.typed = null; }
      rdPut(st.ph, e.target.dataset.k, e.target.value); phDraw(); return;
    }
    /* BrewStart's time box: kept as typed and read (bsTyped), its words, AM and PM, and SET following it in place
       (bsPatch), and said aloud once the brewer stops typing */
    if (e.target.id === "bstin" && st.bs) { bsTyped(e.target.value); return; }
    /* the timer editor's boxes: kept as typed, the box keeping its caret. The names' buttons follow the name in place; a
       time typed follows at once in the presets and in START, SAVE or SET, greyed while the boxes make none (tePatch) */
    if (["tnm", "tmin", "tsec"].includes(e.target.id) && st.tedit) {
      if (e.target.id === "tnm") {
        st.tedit.name = e.target.value;
        root.querySelectorAll(".tsug button").forEach((x, i) => x.setAttribute("aria-pressed", String(x.getAttribute("aria-disabled") !== "true" && st.names[i] === e.target.value)));
      } else {
        st.tedit[e.target.id === "tmin" ? "mt" : "st"] = e.target.value;
        const n = teNums(st.tedit);
        if (n.m != null && n.s != null) st.tedit.set = n.m * 60 + n.s;
        tePatch();
      }
      return;
    }
    if (e.target.id !== "tin" || !st.edit) return;
    const x = parseFloat(e.target.value), pwr = st.edit.kind === "pwr", ok = $("#tok");
    if (!Number.isFinite(x)) return;
    st.edit.val = pwr ? Math.round(x) : Math.round(x * 10) / 10;
    if (!ok) return;
    /* the new boil kettle's TARGET: a typed number from the boil point less the margin up is BOIL, and SET says so before
       it is pressed; the box keeps what was typed */
    if (bkNew(st.edit.v) && st.edit.kind === "tgt") {
      const boil = st.edit.val >= bkLetGo();
      ok.textContent = boil ? "BOIL" : `${st.edit.val.toFixed(1)} ${M.U}`;
      root.querySelector(".editor .tboil")?.setAttribute("aria-pressed", String(boil));
    } else ok.textContent = pwr ? String(st.edit.val) : st.edit.val.toFixed(1);
  },
  click: e => {
    if (!root.contains(e.target)) return;
    if (moreOpen() && !e.target.closest('#bd-more, .tabs a[data-tab="More"]')) closeMore();
    if (e.target.closest("#bd-more a")) { closeMore(); return; }
    const tab = e.target.closest(".tabs a");
    if (tab) {
      if (DEMO_MODE) {
        e.preventDefault();
        if (tab.dataset.tab === "BrewScribe") toast("Mockup: this opens BrewScribe in a browser tab of its own, or goes back to that tab if it's open, without reloading it.");
        else if (tab.dataset.tab) toast(tab.dataset.tab === "More" ? "Mockup: MORE holds Fermenter Profile, Plugins, System and About." : `Mockup: this opens the existing ${tab.dataset.tab} page.`);
      } else if (tab.dataset.tab === "More") { e.preventDefault(); toggleMore(tab); }
      // the page's own tab goes nowhere: Brew day on the brew-day screen, SETTINGS, HARDWARE, RECIPE BOOK or BREW STEPS
      // on those pages
      else if (tab.getAttribute("aria-current") === "page") e.preventDefault();
      return;
    }
    const el = e.target.closest("[data-cmd]");
    const held = afterHold;
    afterHold = null;
    if (held && el === held) return;
    if (!el) {
      if (st.logOpen && !e.target.closest(".log")) { st.logOpen = false; renderAll(); }
      if (st.spdOpen && !e.target.closest("#spd-box")) spdClose();
      return;
    }
    if (el.hasAttribute("data-hold")) return;
    if (el.getAttribute("aria-disabled") === "true") { explain(el); return; }
    const cmd = el.dataset.cmd;
    if (cmd === "noop") return;
    /* a button in BrewStart's box pressed with the pointer while it shows a focus ring (the box opened at it): the
       mockup draws the box afresh, so the ring goes; drawn again here, the button stays, so its ring is dropped */
    if (e.detail > 0 && el === document.activeElement && el.closest("#bs-box") && el.matches(":focus-visible")) el.blur();
    run(cmd);
    requestAnimationFrame(() => { if (root && document.activeElement === document.body) root.querySelector(`[data-cmd="${CSS.escape(cmd)}"]`)?.focus({preventScroll: true}); });
  }
};
const onWindow = () => closeMore();
/* the pH box kept inside the window as it changes size (phFit) */
const onPhResize = () => { if (root && st) phFit(); };

/* ---------- clock, step timer, rest timer, reading age ---------- */
/* the graphs' rows: one every 10 s, none while the connection is lost (the mockup's graphTick) */
const gDriven = v => st.v[v].mode === "auto" || (v === "hlt" && hermsOn());
function gOut(v) {
  const a = v === "hlt" ? st.a.hltEl : v === "bk" ? st.a.bkEl : null;
  return a && !a.missing ? (a.on ? a.pct : 0) : null;
}
/* where a vessel should settle through the strike and the mash-in, for its graph's dashed goal line (graphs.js), where
   CraftBeerPi heats under the strike: the HLT at what BrewStart heats the strike water to, while it heats and holds it;
   the Mash Tun at MashIn's rest while MashIn runs after the move, as the mash settles there once the malt is in.
   [temperature, its words on the graph], or null */
function gGoalNow(v) {
  if (!cutsOn() || !st.recipe) return null;
  const S = M.RECIPE.steps, si = strikeIdx(), mi = mwIdx(), cur = st.recipe.cur, ph = swPhase();
  if (v === "hlt" && si >= 0 && cur === si && ph === "heat") { const h = bsTo(S[si]); return h == null ? null : [h, `HEAT TO ${h.toFixed(1)}`]; }
  if (v === "mt" && mi >= 0 && cur === mi && ph === "moved" && S[mi].temp != null) return [S[mi].temp, `REST ${stepTemp(S[mi])}`];
  return null;
}
const gRow = (v, t) => { const go = gGoalNow(v); return [t, st.v[v].pv, gDriven(v) && st.v[v].sv != null ? st.v[v].sv : null, gOut(v), null, go ? go[0] : null, go ? go[1] : null]; };
/* live, the rows read back from CraftBeerPi's logs have no goal: the goal now is drawn back over the stretch it has held,
   the HLT's while its target has been that figure, the Mash Tun's since MashIn started */
function goalBack() {
  if (DEMO_MODE || !st.hist) return;
  const mi = mwIdx(), mark = (st.hist.steps || []).filter(s => s[1] === mi + 1).map(s => s[0]).pop();
  for (const v of ["hlt", "mt"]) {
    const go = gGoalNow(v), rows = st.hist.v[v];
    if (!go || !rows) continue;
    for (let i = rows.length - 1; i >= 0; i--) {
      const p = rows[i];
      if (v === "hlt" ? p[2] == null || Math.abs(p[2] - go[0]) >= 0.05 : mark == null || p[0] < mark) break;
      if (p[5] == null) { p[5] = go[0]; p[6] = go[1]; }
    }
  }
}
function graphTick() {
  // a row every 10 real seconds, at any speed of the demo's clock, as the readings reach the live screen
  if (!st.hist || st.t % (10 * SC())) return;
  if (st.link !== "lost") ["hlt", "mt", "bk"].forEach(v => st.hist.v[v].push(gRow(v, st.t)));
  drawGraphs();
}
/* one of CraftBeerPi's seconds a tick: a real second, or a SIM_TIME_SCALE-th of one in a simulator's moment (st.sim) */
function demoTick() {
  st.t++;
  clockSet();
  /* BrewStart's box follows CraftBeerPi's clock: how long until its time, and whether it has passed */
  if (st.bsOpen) bsPatch(true);
  if (GRAPHS) graphTick();
  if (st.link === "lost") {
    // how long since the last reading is the screen's own wait, so it counts real seconds
    if (st.t % SC() === 0) st.age++;
    root.querySelectorAll(".age").forEach(n => { n.textContent = `Last reading ${st.age} s ago`; });
    const ba = $("#ban-age"); if (ba) ba.textContent = st.age;
    return;
  }
  const r = st.recipe;
  /* CraftBeerPi working the check out: its answer once it comes */
  const sww = st.swd && st.swd.work;
  if (sww && st.t - sww.since >= SW_WORK_S) swWorked();
  /* the pre-brew check's box follows CraftBeerPi while it is open: here, the Pi's clock set from the internet */
  if (st.pbOpen && st.pb.clockAt && !st.pb.clock && st.t >= st.pb.clockAt) { st.pb.clock = true; st.pb.clockWhy = null; say("The clock is set now. Every check passes."); renderAll(); }
  const pz = root.querySelector("#pz");
  if (pz && st.a.bkEl.paused) pz.textContent = mmss(pausedFor());
  /* CraftBeerPi's warning, 5 s after a kettle's AUTO started with no target. The boil kettle never gets one:
     BoilPower puts its boil point in as the target as it starts. Under the HERMS the HLT isn't in AUTO itself; the mash
     tun's warning covers it. Raised once, from 5 s on; the demo shows one prompt at a time, so behind a hop alert it waits
     its turn. */
  ["mt", "hlt"].forEach(v => {
    const V = st.v[v];
    if (!noTarget(v)) { V.noTgt = 0; V.warned = false; return; }
    V.noTgt = (V.noTgt || 0) + 1;
    if (V.noTgt < 5 || V.warned || st.banner) return;
    V.warned = true;
    st.banner = DEMO.noTargetBanner(v);
    logEvent(`No target for the ${DEMO.KNAME[v]}`, "waiting for you", "wait");
    say(`No target for the ${DEMO.KNAME[v]}. ${st.banner.text}`, true);
    renderAll();
  });
  /* the wort pump's question, its turn come once the title bar is free */
  if (st.wortWant && !st.banner) {
    wortAsk();
    if (st.banner && st.banner.pump) { say(`${st.banner.title}. ${WORT_ASK}`, true); renderAll(); }
  }
  /* BoilPower's warning after 2 brewing minutes paused, once per pause, waiting its turn as that one does */
  const pe = st.a.bkEl;
  if (M.BKNEW && pe.paused && !pe.pauseWarned && st.t - pe.pausedAt >= 120 && !st.banner) {
    pe.pauseWarned = true;
    st.banner = DEMO.pauseBanner();
    logEvent(st.banner.title, "waiting for you", "wait");
    say(`${st.banner.title}. ${st.banner.text}`, true);
    renderAll();
  }
  /* CraftBeerPi's alarm for an element on by hand: 2 °F past its
     target, or where BOIL starts, for 30 s of the brewing clock. At most twice a stretch of heating by hand: once past the
     target, once near the boil, so an OK'd alarm left unheeded comes back before the water boils. A stretch ends when the
     element is off, the vessel in AUTO, or the target changes. Behind another prompt it waits its turn here, as the others
     do; live, the title bar puts it first, as CraftBeerPi sends it as an error */
  ["hlt", "bk"].forEach(v => {
    const V = st.v[v], w = byHand(v);
    if (!w || w.t !== V.byT) { V.byFor = 0; V.byRaised = []; V.byT = w ? w.t : undefined; }
    if (!w || !w.over || (V.byRaised || []).includes(w.over)) { V.byFor = 0; return; }
    V.byFor = (V.byFor || 0) + 1;
    if (V.byFor < 30 || st.banner) return;
    V.byRaised = [...(V.byRaised || []), w.over]; V.byFor = 0;
    st.banner = DEMO.byHandBanner(v, w);
    logEvent(`${DEMO.KNAME[v]}: ${st.banner.text}`, "from CraftBeerPi", "bad");
    say(`${DEMO.KNAME[v]}. ${st.banner.text}`, true);
    renderAll();
  });
  if (r && r.state === "running" && r.left > 0 && !r.wait) {
    r.left--;
    const s = M.RECIPE.steps[r.cur], pct = s.min ? Math.round(100 * (1 - r.left / (s.min * 60))) + "%" : "0%";
    ["r-left", "now-left"].forEach(id => { const n = root.querySelector("#" + id); if (n) n.textContent = mmss(r.left); });
    ["r-bar", "now-bar"].forEach(id => { const n = root.querySelector("#" + id); if (n) n.style.width = pct; });
  }
  const t = st.timer;
  if (t && t.running) {
    t.left = Math.max(0, t.left - 1);
    const o = $("#tm-out"); if (o) o.textContent = mmss(t.left);
    if (t.left === 0) {
      t.running = false;
      st.banner = {tone: "prompt", title: "Rest timer", text: "The rest timer has finished.", act: "OK", cmd: "b:ok"};
      logEvent("Rest timer finished", "waiting for you", "wait"); say("Rest timer finished.", true); renderAll();
    }
  }
  if (M.TIMERS) tmTick();
}
function liveTick() {
  const c = clockNow();
  st.t = c ? c.t : null;
  clockSet();
  // the chooser's sentence names this computer's time now
  if (st.spdOpen) spdDraw();
  if (st.bsOpen) bsPatch(true);
  // where CraftBeerPi's clock is: once a minute while connected, and every 5 s until it first says
  if (st.link !== "lost") syncBrewClock();
  if (st.oldAt && Date.now() >= st.oldAt) oldLines();
  if (st.link === "lost") {
    // the graphs go grey, and a dark stretch grows over the time with no readings
    if (H) { H.tick(gRow, false); drawGraphs(); }
    // never connected: calm for the first few seconds, then red
    if (!everConnected) { renderAll(); return; }
    if (everConnected && st.lostAt != null) st.age = Math.floor((Date.now() - st.lostAt) / 1000);
    if (st.age != null) {
      root.querySelectorAll(".age").forEach(n => setText(n, `Last reading ${st.age} s ago`));
      const ba = $("#ban-age"); if (ba) setText(ba, String(st.age));
    }
    return;
  }
  if (last && Object.values(st.expect).some(x => Date.now() > x.until)) { applyLive(last); schedule(); }
  if (last && last.timer && last.timer.running) { st.timer = timerNow(last.timer); const o = $("#tm-out"); if (o) setText(o, mmss(st.timer.left)); }
  if (M.TIMERS) liveTmTick();
  // how long CraftBeerPi has been working USE out, counted on between its messages
  // the pre-brew check's box, and COMPARE PROBES, follow CraftBeerPi's check while open
  if ((st.pbOpen || st.cmpOpen) && !pbBusy && !(st.cmpOpen && pbNone) && Date.now() - pbAt >= PB_POLL) pbAsk();
  // a pause counts on CraftBeerPi's clock, from when BoilPower stamped it
  if (st.a.bkEl.paused) {
    const pz = $("#pz"); if (pz) setText(pz, mmss(pausedFor()));
  }
  if (H) {
    if (H.tick(gRow, true)) drawGraphs();
    loadHistory();
  }
}

/* ---------- the screen ---------- */
// root: an empty element the screen owns. o.demo: a mockup moment to show instead of CraftBeerPi.
// o.navigate(path, options): open another page, options.state what it is told. o.removeAlert(id): take an answered prompt down at once.
export function createBrewDay(el, o = {}) {
  if (root) teardown();
  const myGen = ++gen;
  root = el; opts = o; DEMO_MODE = !!o.demo; PAGE = PAGE_TAB[o.page] ? o.page : "";
  /* this tab's name, so BrewScribe's BREW DAY button (target="craftbeerpi") comes back to it rather than opening
     another */
  if (!DEMO_MODE) { try { window.name = "craftbeerpi"; } catch (_) { /* a sandboxed frame: no name */ } }
  timers = []; noteTimers = {}; hold = null; afterHold = null; heldOn = null; pbKeep = null; rigW = 0; tcornerKeep = null; last = null; everConnected = false; book = []; bookBusy = false; bookAgain = false; bookShown = false;
  bookNames = null; bookFor = null;
  tAns = null; tMsg = null; lastBannerKey = null; rangAt = 0; newIds = new Set(); openIds = null; sAns = null; swFailedAt = null; bsOff = null; clockSeen = null; stepSeen = null;
  answered.clear(); Object.keys(own).forEach(k => delete own[k]);
  const html = document.documentElement;
  // The stylesheets go in once and stay: every rule is scoped to html.bd-page, so they rest while it is off.
  if (!document.getElementById("bd-style")) {
    const s = document.createElement("style");
    s.id = "bd-style";
    s.textContent = `${BREWDAY_CSS}\n${EXTRA_CSS}`;
    document.head.appendChild(s);
  }
  html.classList.add("bd-page");
  html.dataset.layout = LAYOUT;
  if (PAGE) html.dataset.page = PAGE; else delete html.dataset.page;
  GRAPHS = PAGE || o.graphs === "none" ? "" : "face";
  if (GRAPHS) html.dataset.graphs = GRAPHS; else delete html.dataset.graphs;
  // the span: ?span= for a screenshot, else the one this device last chose (the demo always starts at 30 MIN, as the mockup)
  gSpan = "30";
  let kept = null;
  if (!DEMO_MODE) { try { kept = localStorage.getItem(GSPAN_KEY); } catch (e) { /* private mode */ } }
  for (const s of [o.span, kept]) if (GSPANS.some(x => x[0] === s)) { gSpan = s; break; }
  rigRs = 1; rigSs = ""; rigLv = ""; rigIn = ""; H = null;
  root.innerHTML = skeleton(DEMO_MODE, PAGE);
  // the name: the demo's (?name= tries another, as in the mockup); live, CraftBeerPi's once its settings arrive (applyLive)
  brewery = null;
  if (DEMO_MODE) setBrewery(o.name != null ? o.name : "CraftBeerPi Brewery");
  // BREWSCRIBE: in the demo unless ?brewscribe=none, as in the mockup; live, as this device last had it, until CraftBeerPi
  // says
  scribeIs = false;
  if (!DEMO_MODE) { try { scribeIs = localStorage.getItem(BS_KEY) === "1"; } catch (e) { /* private mode: not shown until CraftBeerPi says */ } }
  showBrewScribe(scribeOn());
  if (DEMO_MODE && PAGE) {
    /* the Settings page's mockup: a still title bar, at 14:32 with no alarms; the page hands it the last event and the
       connection (demo below) */
    M = {TIMERS: false, BKNEW: false, U: "°F"};
    st = {link: "ok", banner: null, t: 14 * 3600 + 32 * 60, pend: {}, notes: {}, edit: null, tedit: null, logOpen: false,
      confirmNext: false, confirmReset: false, tmrs: [], events: [["14:31:52", "Mash Tun at target, 149.0 °F", "confirmed", "ok"]]};
  } else if (DEMO_MODE) {
    const key = DEMO.SCENES[o.demo] || DEMO.EXTRA[o.demo] ? o.demo : "mash";
    M = {RECIPE: DEMO.RECIPE, VNAME: DEMO.VNAME, VACT: DEMO.VACT, ACT: DEMO.ACT, HERMS_DELTA: DEMO.HERMS_DELTA, BOOK: DEMO.BOOK, U: "°F", LIMITS: [32, 230],
      BOILPOWER: true, BKNEW: true, BKHAND: true, BOIL_TH: DEMO.BOIL_TH, TIMERS: true};
    /* the mash tun's probes: ?probes=, as the mockup's flag, for the moments as they are built (DEMO.setProbes) */
    Object.assign(M, DEMO.setProbes(o.probes));
  /* the strike water moments' recipe: ?sws=step, the older shape, a strike water step on the HLT after BrewStart; ?sws=hlt,
     that step alone (DEMO.setSws) */
  DEMO.setSws(DEMO_MODE ? o.sws : "");
    DEMO.setClock(fmtNow());
    st = (DEMO.SCENES[key] || DEMO.EXTRA[key])();
    /* the boil kettle's steam condenser: the moment's own (the #ss-… moments), or ?slayer=, as the mockup adds it to any
       moment; named as on the brewer's rig */
    M.SS = st.slayer || (["hand", "switched"].includes(o.slayer) ? o.slayer : "");
    M.SS_NAME = "Steam Slayer";
    delete st.slayer;
    // #unload-notinbook: steps built on Brew Steps under a name the Recipe Book doesn't have
    if (st.recipeName) { M.RECIPE = {...M.RECIPE, name: st.recipeName}; delete st.recipeName; }
    // the sparge-… moments run a recipe whose step 4 is a SpargeStep; every other moment keeps the MashStep
    if (st.sparge4) M.RECIPE = {...DEMO.RECIPE, steps: DEMO.RECIPE.steps.map((s, i) => i === 3 ? {...DEMO.SPARGE_STEP, ...st.sparge4} : s)};
    // #check-adds and #check-many: a recipe with eight boil additions, of which the boil step holds the first six
    if (st.adds5) M.RECIPE = {...M.RECIPE, steps: M.RECIPE.steps.map((s, i) => i === 4 ? {...s, adds: st.adds5} : s)};
    /* the strike water moments put the brewer's own flow in front of the recipe, BrewStart (SW_STEPS), at the strike
       water's temperature in that moment; #sw-hand has the recipe as imported, without it, and #bs-new without
       BrewStart. BrewStart is Ready by 07:00 on brew day, the moment's second day,
       and anything else a moment changes is in swd.bs. Where the grain spent the night is answered unless a moment says
       otherwise (swd.where, null for not yet): in the garage with BrewStart's grain temperature blank, so the boil
       kettle's probe stands for it, and indoors with a figure. swd.stepGrain: MashIn has its grain weight, as Test
       Recipe v5's import gave it (#sw-missing) */
    if (st.swd && !st.swd.hand) {
      const d = st.swd, where = d.where !== undefined ? d.where : d.grain == null ? "garage" : "indoors";
      M.RECIPE = {...M.RECIPE, steps: DEMO.SW_STEPS.filter(s => !(d.noBS && s.type === "BrewStart"))
        .map(s => ({...s, temp: d.plan, ...(s.type === "BrewStart" ? {vol: d.vol, grain: d.grain, where, date: dateOf(1), ...d.bs} : {})}))
        .concat(M.RECIPE.steps.map((s, i) => i === 0 && d.stepGrain ? {...s, kg: DEMO.SW_GRAIN_KG} : s))};
    }
    // a moment can open an editor (open) and borrow another moment's graph history (base)
    const open = st.open, base = st.base || key;
    delete st.open; delete st.base;
    /* with the control probe at the tun's outlet the Mash Tun's probe has no offset for a place at the HERMS outlet: its
       own reading, as COMPARE PROBES reads it, is the same */
    if (M.MT_AT === "tun" && st.poff && st.poff.mt) {
      const off = st.poff.mt;
      if (st.v.mt.pv != null) st.v.mt.pv = +(st.v.mt.pv - off).toFixed(1);
      if (st.pbLast && st.pbLast.mt != null) st.pbLast.mt = +(st.pbLast.mt - off).toFixed(1);
      st.poff = Object.assign({}, st.poff, {mt: 0});
    }
    Object.assign(st, {scene: key, pend: {}, notes: {}, edit: null, confirmNext: false, confirmReset: false, confirmUnload: false, confirmLoad: null, logOpen: false, pbOpen: false, cmpOpen: false, rbOpen: false, swOpen: false, swVol: null, swGrain: null, sx: null, bsOpen: false, bs: null, spdOpen: false, spdPend: null, svAsk: false, svPend: {}, svIn: {}}, open);
    /* the liquid in each vessel (LEVELS.md): the moment's own (the #lv-… moments) or ?levels=tint (?levels=line, a look
       not chosen, too), as the mockup's flag; its level sensors, the moment's or ?lsens=hlt,bk. With the levels, the
       kettles' Hardware page figures are the mockup's examples (DEMO.LV_HW) under any the moment gives */
    M.LV = st.levels || (["tint", "line"].includes(o.levels) ? "tint" : "");
    M.LSENS = st.lsens || String(o.lsens || "").split(",").filter(x => ["hlt", "mt", "bk"].includes(x));
    if (M.LV) st.vessels = Object.fromEntries(Object.keys(DEMO.LV_HW).map(v => [v, Object.assign({}, DEMO.LV_HW[v], (st.vessels || {})[v])]));
    /* BrewScribe as the moment has it, and Brew Day's copy of its answer (phLoad) */
    phLoad();
    /* the strike water box: CraftBeerPi's answer for the moment's numbers, worked out already, unless the moment has it
       working one out (swd.has: null) */
    if (st.swd && st.swd.has === undefined) st.swd.has = SWD.swNow(st, M);
    /* a moment can finish itself once the recipe is built and its figures are known (then): MashIn's pre-heat, and
       RAISE or LOWER STRIKE pressed */
    if (typeof st.then === "function") { const f = st.then; delete st.then; f(st, {K: () => SWD.cardK(st, M), heat: S => SWD.heatFor(st, M, S), swSet,
      /* the power saved: its plan is for what the HLT heats to, the cut CraftBeerPi's state has once it is made */
      bsWattsSaved: () => { if (st.swd) st.sw = SWD.strikeState(st, M); bsWattsSaved(); }}); }
    // a box or CHECKING… a moment opens belongs to the recipe it shows, as one START opens does
    if (st.pbOpen || st.pend["r:check"]) st.pbFor = recipeOn();
    // CraftBeerPi's answers to the pre-brew check: all pass, unless a moment says otherwise
    if (!st.pb) st.pb = {clock: true, none: {}, adds: {n: M.RECIPE.steps[4].adds.length, missed: []}};
    if (st.v.bk.bp == null) st.v.bk.bp = 45; // the boil kettle's Boil_Power setting, read from its props
    if (st.a.bkEl.lvl == null) st.a.bkEl.lvl = 100; // the boil element's own level (its power), used when it is on by hand
    if (st.v.bk.usual === undefined) st.v.bk.usual = 45; // its Usual_Boil_Power setting; null: none set
    if (st.v.bk.keep == null) st.v.bk.keep = true; // its Keep_Boiling setting, "Yes" unless the brewer unticks it
    if (st.v.bk.boilAt == null) st.v.bk.boilAt = DEMO.BOIL_TH; // its boil point, Boil_Threshold (BOIL AT)
    // the timers: the moment's own, or none; SOUND off unless the moment has it on; no editor unless the moment opens one
    st.tmrs = (st.tmrs || []).map(t => ({run: t.set, ...t}));
    if (!st.snd) st.snd = {on: false, ok: true};
    if (st.tedit === undefined) st.tedit = null;
    // BREWDAY_TIMER_NAMES: its default, or the moment's own list
    st.names = st.names || TNAMES.slice();
    // BREWDAY_ALARM_SOUND: its default, or the moment's own
    st.alarmSound = soundOf(st.alarmSound || DEFAULT_SOUND);
    // the moment's own alert was there as it opened: it doesn't beep
    lastBannerKey = bannerKey(st.banner);
    if (GRAPHS) {
      st.hist = DEMO.history(base, st.t, {pbDay: st.pbDay, pv: {hlt: st.v.hlt.pv, mt: st.v.mt.pv, bk: st.v.bk.pv}, last: st.pbLast, sw: st.swd && st.swd.g, hltSv: st.v.hlt.sv, mtSv: st.v.mt.sv});
      /* a probe that has given no reading for a while: its graph has a gap, dark, for that time */
      if (st.gap) Object.entries(st.gap).forEach(([v, s]) => st.hist.v[v].forEach(row => { if (row[0] > st.t - s) row[1] = null; }));
    }
    applyLocks();
  } else {
    st = blankMoment();
    phInit();
    M = model({book});
    // a warning's line kept from an earlier page is plain: this page's title bar has none of them (warningsGone)
    warningsGone();
    // the timers until CraftBeerPi says it has none (applyLive)
    M.TIMERS = true;
    if (GRAPHS) { H = createHistory(); st.hist = H.hist; }
    // shown until the first connection, and never kept: e[5] is 0. It has no time: CraftBeerPi hasn't said its clock yet
    if (!st.events.length) st.events.unshift(["", "Connecting to CraftBeerPi", "", "", "", 0]);
    // where CraftBeerPi's clock is, as the page opens
    syncBrewClock(true);
  }
  renderAll();
  /* a moment can show a greyed button tapped: its reason in its note line (tap: #unload-running, #unload-wait) */
  if (DEMO_MODE && st.tap) { const el = $(`[data-cmd="${st.tap}"]`); delete st.tap; if (el) explain(el); }
  /* a moment can open BrewStart's box, as its row or + Heat strike water does (bsAt: what it opens it with) */
  if (DEMO_MODE && st.bsAt) { const o = st.bsAt; delete st.bsAt; bsOpen({...o, now: true}); }
  /* a moment can open the pH box, as RECORD pH does (phAt: what it opens it with), put focus on LOG, as SAVE does once
     it is done (phLog), or on RECORD, as a SAVE that leaves the reminder up does (phRec), and have the reminder answered
     on another screen some real milliseconds on (phElse) */
  if (DEMO_MODE && st.phAt) { const o = st.phAt; delete st.phAt; phOpen(Object.assign({moment: true}, o)); }
  if (DEMO_MODE && st.phLog) { delete st.phLog; void root.offsetHeight; (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { if (gen === myGen && root) $("#event .logbtn")?.focus(); }); }
  if (DEMO_MODE && st.phRec) { delete st.phRec; void root.offsetHeight; (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { if (gen === myGen && root) $('#banner [data-cmd="ph:open"]')?.focus(); }); }
  if (DEMO_MODE && st.phElse) { const ms = st.phElse; delete st.phElse; timers.push(setTimeout(() => { if (gen === myGen && st) phElsewhere(); }, ms)); }
  /* a moment can show FORECAST's details scrolled to a part of them (swAt: #sw-levers, the sentence on what would
     raise USE most) */
  if (DEMO_MODE && st.swAt) {
    const at = st.swAt;
    delete st.swAt;
    requestAnimationFrame(() => { const el = gen === myGen && root && $(at); if (el) el.scrollIntoView({block: "center"}); });
  }
  for (const k in handlers) document.addEventListener(k, handlers[k]);
  /* each digit typed after the SG's "1.0", put in by the box itself before the browser does (capture phase) */
  document.addEventListener("beforeinput", sgBefore, true);
  window.addEventListener("resize", onWindow);
  window.addEventListener("resize", onPhResize);
  window.addEventListener("scroll", onWindow, {passive: true});
  if (window.visualViewport) window.visualViewport.addEventListener("resize", onKeyboard);
  // the Settings and Hardware pages' lines from another tab (onStorage), so a save there shows here
  if (!DEMO_MODE) window.addEventListener("storage", onStorage);
  // the Settings page's demo stands still, as its mockup's title bar does
  const tock = () => gen === myGen && st && !(DEMO_MODE && PAGE);
  /* a tick a second; a simulator's moment (st.sim) runs the demo's clock, and everything on it, SIM_TIME_SCALE times as
     fast: every 50 ms the seconds due by the real time since it began, so the page keeps up at any size. Started again
     at a new speed (retick: a speed chosen in the demo) */
  let ticker = 0, tickSc = 0;
  const startTick = () => {
    const sc = DEMO_MODE && st && st.sim ? st.sim.scale : 1;
    if (ticker && sc === tickSc) return;
    clearInterval(ticker); tickSc = sc;
    if (sc === 1) { ticker = setInterval(() => { if (tock()) (DEMO_MODE ? demoTick : liveTick)(); }, 1000); return; }
    const t0 = performance.now();
    let done = 0;
    ticker = setInterval(() => {
      if (!tock()) return;
      const due = Math.floor((performance.now() - t0) / 1000 * sc), n = Math.min(due - done, sc);
      for (let i = 0; i < n && tock(); i++) demoTick();
      done = Math.max(done + n, due - sc);
    }, 50);
  };
  startTick();
  retick = () => { if (gen === myGen) startTick(); };
  const ro = PAGE ? null : new ResizeObserver(drawRig);
  if (ro) ro.observe($("#rig"));
  /* the pH box follows its reminder as the title bar changes size, and Brew Day asks BrewScribe again on its own time
     (phPoll), every real second */
  const phro = new ResizeObserver(() => { if (gen === myGen && st) { phFit(); bxFit(); } });
  phro.observe($("#banner"));
  // a list in the title bar: the page's extra height (bxFit) worked out again as the faceplates or the window change size
  const bxro = PAGE ? null : new ResizeObserver(() => { if (gen === myGen && st) bxFit(); });
  if (bxro) bxro.observe($("#plates"));
  const onBx = () => { if (gen === myGen && st) { phFit(); bxFit(); } };
  window.addEventListener("resize", onBx);
  if (document.fonts) document.fonts.ready.then(onBx);
  const phTick = setInterval(() => { if (gen === myGen && st) phPoll(); }, 1000);
  /* the faceplates' width crossing 276 px inside moves the boil power's steps and a box's keys between one row and two;
     the recipe column going under the brewhouse, or back beside it, decides whether the steps' row keeps its place; and
     a new width for the recipe column, which changes with the faceplates', drops the check box's kept height (pbFit) */
  const pro = PAGE ? null : new ResizeObserver(() => {
    if (gen === myGen && st && (platesTight() !== TIGHT || mainStacked() !== STACKED || (pbKeep && $("#recipe").clientWidth !== pbKeep.w))) renderAll();
  });
  if (pro) pro.observe($("#plates"));
  // each graph is drawn to its box: again when the boxes change size, and when the fonts arrive, which widens them
  const gro = GRAPHS ? new ResizeObserver(() => drawGraphs()) : null;
  if (gro) gro.observe($(".brewhouse"));
  const onFonts = () => { if (gen === myGen) drawGraphs(); };
  if (GRAPHS && document.fonts) document.fonts.addEventListener("loadingdone", onFonts);
  /* the current step whole again once the fonts are in, and as the recipe column changes size; the strike water's chart
     too. BrewStart's hint is fitted again (bsFit): once the fonts are in, before the step; after a change of size, in the
     next frame, as on a phone fitting it can change the column's height again */
  const rro = PAGE ? null : new ResizeObserver(() => {
    if (gen !== myGen || !st) return;
    keepStepInView(true);
    requestAnimationFrame(() => { if (gen === myGen && st && root && bsFit()) keepStepInView(); });
  });
  if (rro) rro.observe($("#recipe"));
  const onFontsStep = () => { if (gen === myGen && st && !PAGE) { bsFit(); keepStepInView(true); } };
  if (document.fonts) document.fonts.addEventListener("loadingdone", onFontsStep);
  /* the timers move between the recipe column and their column beside the drawing as the window crosses one screen's
     width; the rows hold what fits as it changes size; + TIMER and SOUND over the drawing's corner, the rows and the mash
     tun's info-only probe's tag are worked out again once the fonts are in, which change the words' widths and the
     drawing's labels */
  const onOneScreen = () => { if (gen === myGen && st && !PAGE) renderAll(); };
  if (!PAGE) ONE_SCREEN.addEventListener("change", onOneScreen);
  const tro = PAGE ? null : new ResizeObserver(() => { if (gen === myGen && st) tPlaceFit(); });
  if (tro) tro.observe($("#app"));
  const onFontsSide = () => { if (gen === myGen && st && !PAGE) { tPlaceFit(); tsideCorner(); renderInfo(); } };
  if (document.fonts) document.fonts.addEventListener("loadingdone", onFontsSide);
  function teardownThis() {
    clearInterval(ticker);
    clearInterval(phTick);
    phro.disconnect();
    if (bxro) bxro.disconnect();
    window.removeEventListener("resize", onBx);
    document.documentElement.style.removeProperty("--bx");
    if (ro) ro.disconnect();
    if (pro) pro.disconnect();
    if (gro) gro.disconnect();
    if (rro) rro.disconnect();
    if (tro) tro.disconnect();
    if (clockRO) clockRO.disconnect();
    ONE_SCREEN.removeEventListener("change", onOneScreen);
    if (document.fonts) { document.fonts.removeEventListener("loadingdone", onFonts); document.fonts.removeEventListener("loadingdone", onFontsStep); document.fonts.removeEventListener("loadingdone", onFontsSide); }
  }
  teardown = () => {
    teardownThis();
    for (const k in handlers) document.removeEventListener(k, handlers[k]);
    document.removeEventListener("beforeinput", sgBefore, true);
    window.removeEventListener("resize", onWindow);
    window.removeEventListener("resize", onPhResize);
    window.removeEventListener("scroll", onWindow);
    if (window.visualViewport) window.visualViewport.removeEventListener("resize", onKeyboard);
    window.removeEventListener("storage", onStorage);
    timers.forEach(clearTimeout); Object.values(noteTimers).forEach(clearTimeout); clearTimeout(toastT);
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (hold) clearTimeout(hold.timer);
    hold = null;
    html.classList.remove("bd-page");
    delete html.dataset.layout;
    delete html.dataset.page;
    delete html.dataset.graphs;
    delete html.dataset.bk;
    delete html.dataset.timers;
    if (actx) { try { actx.close().catch(() => {}); } catch (e) { /* already closed */ } }
    actx = null;
    H = null; bclk = null; bclkAt = 0; bclkBusy = false; retick = () => {};
    if (root) root.innerHTML = "";
    root = null; st = null; gen++;
    teardown = () => {};
  };
  return {
    update(snap) {
      if (gen !== myGen || DEMO_MODE || !snap) return;
      const prev = last;
      last = snap;
      /* a timers command's answer stands until the websocket's word catches up with it on CraftBeerPi's clock
         (timersMsg). Connected again, CraftBeerPi may have restarted with its clock behind where it was (a simulator's
         speed, a Raspberry Pi's clock after a power cut): the timers it sends from then on are newer than the answer,
         whatever their clock says */
      if (prev && !prev.connected && snap.connected) { tAns = null; sAns = null; swSeq++; }
      // whether BrewScribe is there, as CraftBeerPi says as the page connects: the device's copy until then
      scribeAnswer(snap.brewscribe);
      applyLive(snap);
      // the graphs' step marks: when each step started, as CraftBeerPi keeps it
      if (H) H.steps(snap.steps);
      if (snap.connected && !everConnected) {
        if (st.events[0] && st.events[0][5] === 0) st.events.shift();
        // the page's own ask for CraftBeerPi's clock may have gone before CraftBeerPi could answer
        if (!bclk) syncBrewClock(true);
        /* a fresh page says it's connected when nothing is kept, or when the newest line kept is a lost connection. That
           line can come from the page this one replaced, logged as it closed, and nothing else would follow it, as this
           page never lost its own connection, and the tab would show "Connection to CraftBeerPi lost · trying again"
           while connected */
        if (!st.events.length || st.events[0][1] === LOST) logEvent("Connected to CraftBeerPi", "", "");
        if (!PAGE && !st.recipe) loadBook();
        if (simv == null) simvAsk();
      }
      /* CraftBeerPi's clock set back to the computer's time. One heard before this screen opened is old news: the
         screen asks where the clock is as it opens */
      if (snap.clock !== clockSeen) { const heard = prev != null && !!snap.clock; clockSeen = snap.clock; if (heard) clockReset(snap.clock); }
      /* the questions CraftBeerPi was waiting on as this page first connected: it sends them again then, and they haven't
         just arrived (observe). Taken before observe, as they can come in the same update as its list */
      if (openIds == null && snap.waiting && snap.waiting.n === 1) openIds = new Set(snap.waiting.ids() || []);
      observe(prev, snap);
      noLongerWaiting(snap);
      seenElsewhere(snap);
      if (snap.connected) everConnected = true;
      schedule();
    },
    /* for the Settings, Hardware and recipe pages (page "settings", "hardware", "recipes" or "brewsteps"): its host;
       the last-event line, the screen reader's line and the toast, which it shares; MORE's list; and in the Settings
       page's demo, the title bar's connection and last events, from its mockup */
    host: PAGE ? $("#sp") : null,
    log(what, res, tone, cav = "") { if (gen === myGen && st) { logEvent(what, res, tone, cav, true); schedule(); } },
    say(text, urgent) { if (gen === myGen && st) say(text, urgent); },
    toast(text) { if (gen === myGen && st) toast(text); },
    closeMore() { if (gen === myGen && st) closeMore(); },
    /* whether BrewScribe is there (scribeOn): the recipe pages and Settings name it in their words only where it is */
    brewscribe() { return gen === myGen && !!st && scribeOn(); },
    demo(x) {
      if (gen !== myGen || !st || !DEMO_MODE || !PAGE || !x) return;
      if (x.link) st.link = x.link;
      if (x.events && x.events.length) st.events = x.events.map(e => e.slice());
      if ("name" in x) setBrewery(x.name);
      renderAll();
    },
    destroy() { if (gen === myGen) teardown(); }
  };
}
/* another tab's Settings and Hardware lines, so a save there reaches a brew-day screen open in another tab: added here
   in time order, and kept with this tab's own lines from then on. Only those: every tab logs what it sees CraftBeerPi do
   (the connection, its messages, the steps), so taking the other tab's list would show each of those twice. Read from
   the event, not from storage, which this tab may already have written over */
function onStorage(e) {
  if (e.key !== EVENTS_KEY || !st || DEMO_MODE) return;
  const have = new Set(st.events.map(x => `${x[5]}|${x[1]}`));
  const add = loadEvents(e.newValue).filter(x => x[6] && !have.has(`${x[5]}|${x[1]}`));
  if (!add.length) return;
  // "Connecting to CraftBeerPi", never kept (0), stays first
  st.events = st.events.concat(add).sort((a, b) => (b[5] || Infinity) - (a[5] || Infinity)).slice(0, 50);
  schedule();
}
