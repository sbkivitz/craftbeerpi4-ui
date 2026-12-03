"use strict";
/* Brewhouse drawing. It is drawn to the width of its box, so each vessel lines up with its own faceplate.
   style "kettle" (layout A): flat steel homebrew kettles on a stand.  style "line" (layout B): line drawing. */
const RIG_H = 470;
const r1 = n => Math.round(n * 10) / 10;
const RIG_ST = {
  kettle: {
    lidY: x => { const t = (x + 117) / 234; return 103 - 64 * t * (1 - t); },
    outY: () => 311
  },
  line: {
    lidY: x => { const t = (x + 112) / 224; return 112 - 112 * t * (1 - t); },
    outY: x => { const t = (112 - x) / 224; return 286 + 60 * t * (1 - t); }
  }
};
const RIG_V = [
  {id: "hlt", name: "HOT LIQUOR TANK", coil: true, el: true, box: -1, vx: 10},
  {id: "mt", name: "MASH TUN", fb: true, vx: -10},
  {id: "bk", name: "BOIL KETTLE", el: true, box: 1, vx: 0}
];

/* ySp: the sparge line, from the HLT pump over the hot liquor tank and down into the HERMS coil's inlet, so the sparge
   water runs through the coil, flushing it, and on into the mash tun along the coil's own line.
   vCoil, vBk, vRet, vSp: the hand valves on the coil line, the boil kettle line, the HLT return and the sparge line. */
function rigGeom(W) {
  const a = W / 6, m = W / 2, k = W * 5 / 6;
  return {W, a, m, k, x: [a, m, k], yTop: 50, ySp: 22, yPump: 352, yLow: 458,
    hltPump: a - 60, wortPump: m - 70, hltValve: a + 10, mtValve: m - 10,
    hltRiser: a - 160, coilRiser: a + 160, coilTopRiser: a + 186, tee: m - 120, xferRiser: k - 165,
    hltRet: a - 70, mtRet: m - 75, bkRet: k - 95,
    vCoil: (a + 160 + m - 120) / 2, vBk: (m - 120 + k - 165) / 2, vRet: a - 115, vSp: a + 60,
    bkPump: k - 10, bkOut: k + 34, cpX: m - 124, cpY: 340};
}
function zigzag(y) {
  let d = `M-84 ${y} H-70 l7 -9`;
  for (let i = 0; i < 9; i++) d += ` l14 ${i % 2 ? -18 : 18}`;
  return d + " l7 -9 H84";
}
function coilLoops() {
  let s = "";
  for (let i = 0; i < 7; i++) s += `<ellipse cx="-4" cy="${164 + i * 13}" rx="74" ry="5.5"/>`;
  return s + '<path d="M70 164 H112 M70 242 H112"/>';
}
function bands(spec) {
  return spec.split("|").map(b => { const [c, f, t] = b.split(" "); return `<stop offset="${f}" stop-color="${c}"/><stop offset="${t}" stop-color="${c}"/>`; }).join("");
}

/* A: homebrew kettle (lid and knob, side handles, thermometer, ball valve, element box), flat steel shading */
function kettleA(v, x) {
  const ticks = [];
  for (let d = -120; d <= 120; d += 30) {
    const s = Math.sin(d * Math.PI / 180), c = -Math.cos(d * Math.PI / 180);
    ticks.push(`M${r1(s * 8)} ${r1(c * 8)} L${r1(s * 10.5)} ${r1(c * 10.5)}`);
  }
  const bx = v.box < 0 ? -131 : 112;
  return `<g class="kettle" transform="translate(${r1(x)} 0)">
<path class="k-handle" d="M-112 120 H-123 a12 12 0 0 0 -12 12 v4 a12 12 0 0 0 12 12 H-112"/><path class="k-handle" d="M112 120 H123 a12 12 0 0 1 12 12 v4 a12 12 0 0 1 -12 12 H112"/>
<rect class="k-plate" x="-117" y="115" width="8" height="11" rx="2"/><rect class="k-plate" x="-117" y="142" width="8" height="11" rx="2"/><rect class="k-plate" x="109" y="115" width="8" height="11" rx="2"/><rect class="k-plate" x="109" y="142" width="8" height="11" rx="2"/>
${v.box ? `<rect class="k-box" x="${bx}" y="238" width="19" height="42" rx="3"/><rect class="k-gland" x="${bx + 5.5}" y="280" width="8" height="7" rx="1.5"/>` : ""}
<path class="k-body" d="M-112 110 H112 V286 Q112 300 98 300 H-98 Q-112 300 -112 286 Z"/>
<path class="k-base" d="M-112 283 H112 V286 Q112 300 98 300 H-98 Q-112 300 -112 286 Z"/>
<rect class="k-rim" x="-116" y="106" width="232" height="8" rx="4"/>
<path class="k-lid" d="M-117 103 Q0 71 117 103 Z"/>
<rect class="k-lip" x="-120" y="100" width="240" height="7" rx="3.5"/>
<rect class="k-stem" x="-5" y="78" width="10" height="10"/><rect class="k-knob" x="-17" y="68" width="34" height="12" rx="6"/><rect class="k-shine" x="-12" y="70.5" width="15" height="2.5" rx="1.25"/>
${v.coil ? `<g class="coil-o">${coilLoops()}</g><g class="coil" id="coil">${coilLoops()}</g>` : ""}
${v.fb ? '<path class="k-fb" d="M-100 262 H100"/>' : ""}
${v.el ? `<rect class="el-cap" x="-96" y="262" width="12" height="12" rx="3"/><rect class="el-cap" x="84" y="262" width="12" height="12" rx="3"/><path class="element" id="el-${v.id}" d="${zigzag(268)}"/>` : ""}
<g class="therm" transform="translate(86 136)"><circle class="t-bezel" r="14"/><circle class="t-face" r="11.2"/><path class="t-tick" d="${ticks.join(" ")}"/><g id="needle-${v.id}"><path class="t-needle" d="M0 2.5 V-8.5"/></g><circle class="t-hub" r="2"/></g>
<rect class="v-neck" x="${v.vx - 5}" y="290" width="10" height="10"/><rect class="v-lever" x="${v.vx + 8}" y="294" width="30" height="5" rx="2.5"/><rect class="v-body" x="${v.vx - 12}" y="299" width="24" height="12" rx="3"/>
</g>`;
}

/* B: line drawing of a vessel. ss: the boil kettle has a steam condenser on its lid (slayerSVG), so its lid is drawn as a
   lid, a seam across the top of its walls with a rim a little wider than the kettle. lv: the liquid in it is shown
   (LEVELS.md, proposal): a group under the coil, element and name, clipped to the shell's inside, that brew-day.js fills
   (renderLevels); the figure in the dome, the one place clear in all three vessels; and the element-cover minimum's
   mark across the left wall */
const SHELL_B = "M-112 286 V112 Q0 56 112 112 V286 Q0 316 -112 286 Z";
function vesselB(v, x, ss, lv) {
  let dots = "";
  if (v.fb) for (let d = -96; d <= 90; d += 12) dots += `<circle cx="${d}" cy="256" r="2.4"/><circle cx="${d + 6}" cy="265" r="2.4"/>`;
  return `<g class="vessel" transform="translate(${r1(x)} 0)">
<rect class="v-shell" x="-13" y="70" width="26" height="18"/><path class="v-line" d="M-20 70 H20"/>
<path class="v-shell" d="${SHELL_B}"/>
${lv ? `<clipPath id="lvc-${v.id}"><path d="${SHELL_B}"/></clipPath><g class="lv" id="lv-${v.id}" clip-path="url(#lvc-${v.id})"></g><g class="lv-min" id="lvm-${v.id}"></g>` : ""}
${ss && v.id === "bk" ? '<path class="v-line ss-lid" id="ss-lid" d="M-120 112 H120"/><text class="tag ss-lidt" id="ss-lidt" y="109"></text>' : ""}
<path class="v-line" d="M-88 291 V316 M88 291 V316 M-98 316 H-78 M78 316 H98"/>
<text class="v-name" y="142">${v.name}</text>
${v.coil ? `<g class="coil" id="coil">${coilLoops()}</g>` : ""}
${v.fb ? `<g class="v-dots">${dots}</g>` : ""}
${v.el ? `<path class="element" id="el-${v.id}" d="${zigzag(268)}"/>` : ""}
${lv ? `<text class="tag lv-t" id="lvt-${v.id}" y="110"></text>` : ""}
</g>`;
}

/* rs: how much bigger to set the labels when the drawing is drawn small (with the graphs in the faceplates); 1 = as designed.
   lx: put the labels beside the pump, starting lx to its right, instead of under it (the wort pump at the boil kettle,
   whose underside the valve note already uses) */
function rigPump(id, x, y, med, name, rs = 1, lx = 0) {
  const y1 = lx ? r1(-3 - 9 * (rs - 1)) : r1(68 - 33 * (rs - 1)), y2 = r1(y1 + 22 * rs), y3 = r1(y2 + 22 * rs), tx = lx ? r1(lx) : -24;
  return `<g class="pump ${med}" id="pump-${id}" transform="translate(${r1(x)} ${y})">
<path class="p-base" d="M-20 24 L-14 15 H14 L20 24 Z"/><circle class="p-ring" r="22"/><path class="p-tri" d="M8 -11 L-11 0 L8 11 Z"/>
<text class="p-name" x="${tx}" y="${y1}">${name}</text><text class="p-st" x="${tx}" y="${y2}">OFF</text><text class="tag p-ovr" x="${tx}" y="${y3}"></text></g>`;
}
function rigLine(id, med, paths, chev) {
  const layer = c => paths.map(d => `<path class="${c}" d="${d}"/>`).join("");
  const ch = chev.map(([x, y, a]) => `<path class="ch" d="M-4.5 -5.5 L3.5 0 L-4.5 5.5" transform="translate(${r1(x)} ${r1(y)}) rotate(${a})"/>`).join("");
  return `<g class="ln ${med}" id="${id}">${layer("pf")}${layer("pd")}${ch}</g>`;
}
/* a hand valve: CraftBeerPi can't see it, so its position is drawn from the recipe step (renderRig). alt: where its tag
   goes instead while it reads SET OPEN or SET CLOSED, for a valve whose run is too short for those words.
   A tag under its valve moves down as it grows with rs (13 units is the height of its capitals at rs 1), so with graphs
   it doesn't touch the bowtie. The sparge valve's sits closest: ySp + 10 + 20 * rs, which also clears it a little more
   without graphs, so the gap stays about a third of the tag's height (at least 2 clean px from 1366 wide up, while
   the drawing is at its usual size). The HLT return's is yTop + 19 + 13 * rs: unchanged without graphs (82). The
   coil's, lower down, already has room */
function rigValve(id, x, y, med, tx, ty, anchor, alt) {
  const at = alt ? ` data-alt="${r1(alt[0])} ${alt[1]} ${alt[2]}"` : "";
  return `<g class="valve ${med}" id="vl-${id}" transform="translate(${r1(x)} ${y})"><path d="M-13 -9 L13 9 V-9 L-13 9 Z"/></g><text class="tag vtag" id="vt-${id}" x="${r1(tx)}" y="${ty}"${anchor ? ` text-anchor="${anchor}"` : ""}${at}></text>`;
}

/* the boil kettle's steam condenser (a Steam Slayer), layout B, drawn before the kettle so the kettle covers the duct's
   inner end: a duct out of the right of the lid into a column beside the kettle; the mister's water coming down into
   the column's top through its valve, a hand valve like the others (ss "hand", under the same VALVES ARE SET BY HAND)
   or a solenoid valve CraftBeerPi switches, drawn with its actuator (ss "switched", steps_boil_actor); its nozzle and,
   while it mists, its spray; and the drain at the column's foot. Its name, and the valve's tag, sit left of the valve
   over the kettle's dome and above the boil kettle's inlet line, where nothing else is drawn at any width; the name
   keeps clear of the drawing's top edge as the words grow with rs. brew-day.js draws its states (renderRig) */
function slayerSVG(k, ss, rs) {
  const n = r1, x = c => n(k + c), yN = n(3 + 15 * rs), yT = n(50 + 6 * rs);
  return `<g class="slayer ${ss}" id="slayer">
<rect class="ss-body" x="${x(70)}" y="88" width="58" height="14"/><rect class="ss-body" x="${x(124)}" y="84" width="26" height="146" rx="6"/>
${rigLine("ln-mist", "mist", [`M${x(137)} 28 V84`], [[k + 137, 72, 90]])}
<path class="ss-cap" d="M${x(129)} 28 H${x(145)}"/>
<g class="valve mist" id="vl-mist" transform="translate(${x(137)} 50) rotate(90)"><path d="M-12 -8 L12 8 V-8 L-12 8 Z"/></g>
${ss === "switched" ? `<path class="ss-cap" d="M${x(145)} 50 H${x(150)}"/><rect class="ss-act" x="${x(150)}" y="43" width="14" height="14" rx="2"/>` : ""}
<path class="ss-noz" d="M${x(130)} 92 H${x(144)} L${x(137)} 100 Z"/>
<path class="ss-spray" id="ss-spray" d="M${x(137)} 102 L${x(127)} 136 M${x(137)} 102 V140 M${x(137)} 102 L${x(147)} 136"/>
${rigLine("ln-drain", "mist", [`M${x(137)} 230 V254`], [[k + 137, 246, 90]])}
<text class="p-name ss-name" x="${x(122)}" y="${yN}" text-anchor="end">STEAM SLAYER</text>
<text class="tag ss-st" id="ss-st" x="${x(122)}" y="${yT}" text-anchor="end"></text>
</g>`;
}
/* the mash tun's info-only probe (brew-day.js, ?probes=): a dot where it sits, joined by a short line to its tag, a
   small black box with its name over its reading (and, while nothing flows past it, NO FLOW), as a plant drawing labels
   an instrument. at "coil": the HERMS outlet, a dot on the coil's line where it runs into the mash tun, just short of
   the tun's wall (cpX), the tag hanging under it, left of the wall; at "tun": the tun's outlet, a dot on the outlet's
   pipe before the pump (cpY), the tag to its right, under the tun. brew-day.js sizes and places them (renderInfo) in
   screen pixels, as the drawing is drawn at any size; the Hardware page draws its own parts in the same places
   (hardware.js) */
function infoProbeSVG(g, at) {
  const c = at === "coil", x = c ? g.cpX : g.mtValve, y = c ? g.yTop : g.cpY;
  return `<g class="infop" id="infop" data-at="${at}"><path class="ip-lead" id="ip-lead"/><rect class="ip-box" id="ip-box"/><circle class="ip-dot" cx="${r1(x)}" cy="${y}" r="5"/><text class="ip-t" id="ip-t">${c ? "HERMS OUT" : "TUN OUT"}</text><text class="ip-t" id="ip-t2"></text><text class="ip-v" id="ip-v"></text><text class="ip-s" id="ip-s"></text></g>`;
}
/* info: where the mash tun's info-only probe sits, "coil" or "tun" (infoProbeSVG), or "" for none; layout B only */
function rigSVG(style, W, rs = 1, wpo = "today", ss = "", lv = "", info = "") {
  const S = RIG_ST[style], g = rigGeom(W), A = style === "kettle";
  const {a, m, k, yTop, ySp, yPump, yLow} = g, n = r1;
  const hRet = S.lidY(g.hltRet - a) + 1, mRet = S.lidY(g.mtRet - m) + 1, bRet = S.lidY(g.bkRet - k) + 1;
  const hOut = S.outY(g.hltValve - a), mOut = S.outY(g.mtValve - m);
  const hp = g.hltPump, wp = g.wortPump;
  /* each pump's line is split where it branches, so the drawing can show either way:
     HLT pump: back round the hot liquor tank, or (layout B only) along the sparge line into the HERMS coil;
     wort pump: through the HERMS coil and back into the mash tun, or down and across to the boil kettle.
     The coil's inlet stub (coilIn) and its line out to the mash tun (coilOut) carry whichever pump feeds the coil: the
     wort pump's line comes up to the inlet from below (coilUp), the sparge line comes down to it from above. Where the
     sparge line crosses the coil's outlet stub it hops over it (HOP, the hop's radius), so the two don't read as joined */
  const HOP = 10, yOut = 164;
  const hltIn = [`M${n(g.hltValve)} ${n(hOut)} V${yPump} H${n(hp + 22)}`];
  const hltUp = [`M${n(hp - 22)} ${yPump} H${n(g.hltRiser)} V${yTop}`];
  const hltRet = [`M${n(g.hltRiser)} ${yTop} H${n(g.hltRet)} V${n(hRet)}`];
  const sparge = [`M${n(g.hltRiser)} ${yTop} V${ySp} H${n(g.coilRiser)} V${yOut - HOP} A${HOP} ${HOP} 0 0 0 ${n(g.coilRiser)} ${yOut + HOP} V242`];
  const wortIn = [`M${n(g.mtValve)} ${n(mOut)} V${yPump} H${n(wp + 22)}`];
  const wortOut = [`M${n(wp - 22)} ${yPump} H${n(g.tee)}`];
  const coilUp = [`M${n(g.tee)} ${yPump} H${n(g.coilRiser)} V242`];
  const coilIn = [`M${n(g.coilRiser)} 242 H${n(a + 112)}`];
  const coilOut = [`M${n(a + 112)} ${yOut} H${n(g.coilTopRiser)} V${yTop} H${n(g.mtRet)} V${n(mRet)}`];
  const xfer = [`M${n(g.tee)} ${yPump} V${yLow} H${n(g.xferRiser)} V${yTop} H${n(g.bkRet)} V${n(bRet)}`];
  const outline = [...(A ? [] : sparge), ...hltRet, ...hltIn, ...hltUp, ...xfer, ...coilUp, ...coilIn, ...coilOut, ...wortIn, ...wortOut];
  const chIn = [[g.hltValve, (hOut + yPump) / 2, 90]], chUp = [[g.hltRiser, (yTop + yPump) / 2, -90]];
  const chRet = [[g.hltRet, (yTop + hRet) / 2, 90]];
  const chSp = [[(g.hltRiser + g.vSp) / 2, ySp, 0], [(g.vSp + g.coilRiser) / 2, ySp, 0], [g.coilRiser, (ySp + yOut - HOP) / 2, 90], [g.coilRiser, (yOut + HOP + 242) / 2, 90]];
  const chWin = [[g.mtValve, (mOut + yPump) / 2, 90]];
  const chCoilUp = [[g.coilRiser, (242 + yPump) / 2, -90]];
  const chCoilOut = [[g.coilTopRiser, (yOut + yTop) / 2, -90], [(g.coilTopRiser + g.mtRet) / 2, yTop, 0]];
  const chX = [[g.tee, (yPump + yLow) / 2, 90], [(g.vBk + g.xferRiser) / 2, yLow, 0], [g.xferRiser, (yTop + yLow) / 2, -90], [(g.xferRiser + g.bkRet) / 2, yTop, 0]];
  const nx = g.xferRiser + 26;
  /* after the boil (wpo, from ?wp=; layout B): the wort pump's hoses are on the boil kettle (the brewer moves them in the
     hold before the boil). "move" and "chill" draw the pump there, on a short loop out of the kettle's bottom and back
     in at its top through the runoff's own inlet, with its labels beside it, as the valve note has the space under
     it; "chill" puts the chiller on the way back. "swirl" leaves the pump where it is and draws the wort turning in
     the kettle. brew-day.js shows them only once the boil has started */
  let whirl = "", bkPumpSVG = "";
  if (!A && (wpo === "move" || wpo === "chill")) {
    const bp = g.bkPump, bo = g.bkOut, oY = S.outY(bo - k), cx = (bp - 22 + g.xferRiser) / 2, cs = Math.min(rs, 1.15), cw = 64 * cs + 20, chh = 30 * cs;
    const loop = [`M${n(bo)} ${n(oY)} V${yPump} H${n(bp + 22)}`, `M${n(bp - 22)} ${yPump} H${n(g.xferRiser)} V${yTop} H${n(g.bkRet)} V${n(bRet)}`];
    const chL = [[bo, (oY + yPump) / 2, 90], [wpo === "chill" ? (bp - 22 + cx + cw / 2) / 2 : cx, yPump, 180], [g.xferRiser, (yTop + yPump) / 2, -90], [(g.xferRiser + g.bkRet) / 2, yTop, 0]];
    whirl = rigLine("ln-bk-loop", "wrt", loop, chL)
      + (wpo === "chill" ? `<g class="chiller" id="chiller"><rect x="${n(cx - cw / 2)}" y="${n(yPump - chh / 2)}" width="${n(cw)}" height="${n(chh)}" rx="3"/><text x="${n(cx)}" y="${n(yPump + 6.5 * cs)}">CHILLER</text></g>` : "");
    bkPumpSVG = rigPump("wort-bk", bp, yPump, "wrt", "WORT PUMP", rs, bo - bp + 16);
  } else if (!A && wpo === "swirl") {
    /* three quarters of a turn, open on the left, with an arrowhead bigger than a pipe's, so it reads as the wort turning
       and not as a coil in the kettle */
    const cy = 212, rx = 70, ry = 15, at = d => [k + rx * Math.cos(d * Math.PI / 180), cy + ry * Math.sin(d * Math.PI / 180)];
    const [x1, y1] = at(140), [x2, y2] = at(230), t2 = 230 * Math.PI / 180, d = `M${n(x1)} ${n(y1)} A${rx} ${ry} 0 1 0 ${n(x2)} ${n(y2)}`;
    whirl = `<g class="ln wrt" id="ln-swirl"><path class="pf" d="${d}"/><path class="pd" d="${d}"/><path class="ch" d="M-7.5 -9 L6 0 L-7.5 9" transform="translate(${n(x2)} ${n(y2)}) rotate(${n(Math.atan2(-ry * Math.cos(t2), rx * Math.sin(t2)) * 180 / Math.PI)})"/></g>`;
  }
  const legs = [10, W / 3 - 8, W * 2 / 3 - 8, W - 26];
  /* a level on its way somewhere between two figures (a move, the runoff, the boil-off): hatched in the liquid's colour */
  const hatch = k => `<pattern id="lvh-${k}" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path class="lv-hl ${k}" d="M0 0 V10"/></pattern>`;
  const defs = `<defs><filter id="glow" x="-20%" y="-80%" width="140%" height="260%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>${lv && !A ? hatch("water") + hatch("wort") : ""}${A ? `
<linearGradient id="g-body">${bands("#5d6e81 0 .05|#9cacbd .05 .15|#8596a8 .15 .74|#78899c .74 .92|#637487 .92 1")}</linearGradient>
<linearGradient id="g-lid">${bands("#6e7f92 0 .06|#b3c1ce .06 .2|#9aaaba .2 .78|#8b9bac .78 .94|#76879a .94 1")}</linearGradient>` : ""}</defs>`;
  const stand = A ? `<g class="stand">${legs.map(x => `<rect x="${n(x)}" y="314" width="16" height="76"/><rect x="${n(x - 4)}" y="390" width="24" height="6" rx="2"/>`).join("")}<rect x="10" y="300" width="${n(W - 20)}" height="14"/><rect x="10" y="376" width="${n(W - 20)}" height="14"/></g>
<g class="stand-hi"><rect x="10" y="300" width="${n(W - 20)}" height="2"/><rect x="10" y="376" width="${n(W - 20)}" height="2"/></g>
<g class="bolts">${legs.map(x => `<circle cx="${n(x + 8)}" cy="307" r="2.4"/><circle cx="${n(x + 8)}" cy="383" r="2.4"/>`).join("")}</g>` : "";
  const names = A ? RIG_V.map((v, i) => `<text class="k-name" x="${n(g.x[i])}" y="30">${v.name}</text>`).join("") : "";
  const vessels = RIG_V.map((v, i) => (A ? kettleA : vesselB)(v, g.x[i], ss, lv)).join("\n");
  const fits = A ? [[g.hltRet, hRet], [g.mtRet, mRet], [g.bkRet, bRet]].map(([x, y]) => `<rect class="fit" x="${n(x - 10)}" y="${n(y - 8)}" width="20" height="9" rx="2"/>`).join("") : "";
  return `<svg id="rigsvg" class="rig-${style}" viewBox="0 0 ${n(W)} ${RIG_H}" preserveAspectRatio="xMidYMid meet" role="img" aria-labelledby="rig-t rig-d"${rs !== 1 ? ` style="--rs:${rs}"` : ""}>
<title id="rig-t">Brewhouse drawing</title>
<desc id="rig-d"></desc>
${defs}${stand}${names}
${ss && !A ? slayerSVG(k, ss, rs) : ""}
${vessels}
<g class="ln-o">${outline.map(d => `<path class="po" d="${d}"/>`).join("")}</g>
${A ? "" : rigLine("ln-sparge", "liq", sparge, chSp)}
${rigLine("ln-hlt-ret", "liq", hltRet, chRet)}
${rigLine("ln-hlt-in", "liq", hltIn, chIn)}
${rigLine("ln-hlt-up", "liq", hltUp, chUp)}
${rigLine("ln-xfer", "wrt", xfer, chX)}
${rigLine("ln-wort-coil", "wrt", coilUp, chCoilUp)}
${rigLine("ln-coil-in", "wrt", coilIn, [])}
${rigLine("ln-coil-out", "wrt", coilOut, chCoilOut)}
${rigLine("ln-wort-in", "wrt", wortIn, chWin)}
${rigLine("ln-wort-out", "wrt", wortOut, [])}
${whirl}
${A ? "" : rigValve("sp", g.vSp, ySp, "liq", g.vSp, n(ySp + 10 + 20 * rs), "middle")}
${rigValve("ret", g.vRet, yTop, "liq", g.vRet, n(yTop + 19 + 13 * rs), "middle", A ? null : [g.hltRiser - 14, yTop + 8, "end"])}
${rigValve("coil", g.vCoil, yPump, "wrt", g.vCoil, yPump + 36, "middle")}
${rigValve("bk", g.vBk, yLow, "wrt", g.vBk + 22, yLow - 13, "")}
${fits}
${rigPump("hlt", hp, yPump, "liq", "HLT PUMP", rs)}${rigPump("wort", wp, yPump, "wrt", "WORT PUMP", rs)}${bkPumpSVG}
${info && !A ? infoProbeSVG(g, info) : ""}
<text class="tag vnote" x="${n(nx)}" y="${yPump + 68}">VALVES ARE SET BY HAND<tspan id="vnote-2" x="${n(nx)}" dy="${n(22 * rs)}"></tspan></text>
</svg>`;
}
