/* What the dough-in MashIn heats the moved strike water to before it asks for the malt (its pre-heat), worked out from a
   recipe's mash_numbers as CraftBeerPi works it out (cbpi.api.strike: steel_counted, steel_warmed, dough_in_limits,
   dough_in_temperature), so the recipe pages say the figure Brew Day will heat to. Temperatures in the brewery's unit
   ("F" or "C") unless named _c; water in litres, which weigh a kilogram each */

const num = v => { if (v === null || v === undefined || typeof v === "boolean" || String(v).trim() === "") return null; const n = Number(String(v).replace(",", ".")); return Number.isFinite(n) ? n : null; };
const positive = v => { const n = num(v); return n != null && n > 0 ? n : null; };
const inUnit = (c, unit) => c == null ? null : unit === "F" ? c * 1.8 + 32 : c;

/* BeerSmith's own malt heat, as kg of water per kg of grain, and the room a kilogram of grain takes in the mash, in
   litres (0.625 fl oz an ounce) */
export const MALT_HEAT = 0.38;
const GRAIN_VOLUME = 0.625 * 29.5735295625 / 28.349523125;
/* the pre-heat is held between the rest and 27 °F (15 °C) over it, and never over 179.6 °F (82 °C) */
export const DOUGH_IN_RISE = {F: 27, C: 15};
export const DOUGH_IN_MAX = {F: 82 * 1.8 + 32, C: 82};

/* BeerSmith's own mash water or grain weight: the one kept aside when it was changed, else the recipe's own unless it
   was given for the recipe (named in typed), when BeerSmith gave none */
function beerSmithOwn(mn, field, name) {
  const kept = mn.beersmith && typeof mn.beersmith === "object" ? mn.beersmith : {};
  if (positive(kept[field]) != null) return positive(kept[field]);
  return Array.isArray(mn.typed) && mn.typed.includes(name) ? null : positive(mn[field]);
}

/* the tun's steel BeerSmith counted in its strike, as kg of water: 0 with "Adjust Temp for Equip" off or no tun, null
   where a figure it needs is missing */
export function steelCounted(mn) {
  if (!mn || typeof mn !== "object") return null;
  if (mn.equip_adjust === false) return 0;
  const kg = positive(mn.tun_kg), heat = positive(mn.tun_cal_g_c), whole = kg != null && heat != null ? kg * heat : 0;
  if (whole <= 0) return 0;
  const W = beerSmithOwn(mn, "infuse_l", "water"), G = beerSmithOwn(mn, "grain_kg", "grain");
  const S = num(mn.infuse_temp_c), R = num(mn.rest_c), Tg = num(mn.grain_temp_c), Tt = num(mn.tun_temp_c);
  if ([W, G, S, R, Tg, Tt].some(x => x == null)) return null;
  if (R - Tt <= 0) return 0;
  return Math.max(0, Math.min(whole, (W * (S - R) - MALT_HEAT * G * (R - Tg)) / (R - Tt)));
}

/* the part of that steel the moved water wets, which MashIn's pre-heat has warmed by the time the malt goes in: W / (W +
   0.652 G) of it, all of it where BeerSmith counted the whole tun */
export function steelWarmed(mn) {
  const counted = steelCounted(mn);
  if (!counted) return counted;
  const whole = positive(mn.tun_kg) * positive(mn.tun_cal_g_c);
  if (counted >= whole - 1e-9) return counted;
  const W = beerSmithOwn(mn, "infuse_l", "water"), G = beerSmithOwn(mn, "grain_kg", "grain");
  return counted * W / (W + GRAIN_VOLUME * G);
}

/* [lowest, highest] the pre-heat can be for a rest, or null without one */
export function doughInLimits(rest, unit) {
  const R = num(rest);
  return R == null ? null : [R, Math.min(R + DOUGH_IN_RISE[unit], DOUGH_IN_MAX[unit])];
}

/* the pre-heat for strike S and the rest, with the mash water in force (waterL, litres; else the recipe's): S less its
   allowance for the steel the water warms, Cw (R - Tt) / W, within doughInLimits, to 0.1. Null where the recipe's
   figures for it are missing: without the file's strike Brew Day works it out from the Hardware page's mash tun at the
   room's temperature, which the recipe pages don't have */
export function doughIn(S, mn, unit, rest, waterL) {
  const m = mn && typeof mn === "object" ? mn : {}, lim = doughInLimits(rest, unit), W = waterL != null ? positive(waterL) : positive(m.infuse_l);
  if (num(S) == null || !lim || W == null || num(m.infuse_temp_c) == null) return null;
  const Cw = steelWarmed(m), Tt = inUnit(num(m.tun_temp_c), unit);
  if (Cw == null || (Cw > 0 && Tt == null)) return null;
  const v = num(S) - Cw * Math.max(0, num(rest) - (Tt || 0)) / W;
  return lim[1] < lim[0] ? null : Math.round(Math.max(lim[0], Math.min(lim[1], v)) * 10) / 10;
}

/* how far under the strike CraftBeerPi heats the HLT (cbpi.strike.cut(), core 4.7.7.post104, 0.65 from post109), so
   the heat the HLT keeps once the strike water has moved brings the mash up to its rest rather than past it: 0.65 of the
   strike's lead over the rest, times the share of the HLT's water that stays behind, d = 0.65 (S - R)(V - M) / V,
   rounded up to 0.1. The same factor as the core's StrikeController.CUT_SHARE, so the figures worked out here before
   CraftBeerPi's state has a cut are the ones it will heat to.
   V is the HLT's fill and M the mash water in force, in one unit. 0 where nothing is left above the rest (S at or under
   it, or V no more than M), without a fill or a mash water, or where it would be under 0.05 (CUT_LEAST) */
export const CUT_SHARE = 0.65;
export function strikeCut(S, rest, V, M) {
  const s = num(S), r = num(rest), v = positive(V), m = positive(M);
  if (s == null || r == null || v == null || m == null || s <= r + 1e-9 || v <= m + 1e-9) return 0;
  const d = CUT_SHARE * (s - r) * (v - m) / v;
  return d < 0.05 ? 0 : Math.ceil(d * 10 - 1e-6) / 10;
}
