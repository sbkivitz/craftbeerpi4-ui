# The strike water card: approved by the brewer (25 Nov 2026), ready to build, for the simulators first

The strike water box redrawn as one card. In the mockup it is behind `?strike=bs`, and the `#card-…` moments show it
without the flag. The brewer saw it step by step, each picture with what changed and why, and approved it: "looks
good". It is built as drawn for the simulators first: he tries it there before it goes to the rig. The recipe editor's
parts (below) aren't drawn yet, so they aren't in this build. Two wrong figures the review found are fixed with it, and
the box as built already warns instead of refusing (BUILD-NOTES).

## Why

- The brewer, stuck in the HLT WATER box with v6c: "give me the option to set the mash water too" and "I need to be
  able to get out of this screen and it doesn't seem like I can without hitting cancel."
- Earlier the same day: "Calculating the strike water temperature is done by BeerSmith - I need to hone the process of
  importing it and then being able to override it easily." He chose to keep CraftBeerPi's forecast as an optional
  check. The plan for that, `PLAN.md` ("strike from BeerSmith"), is kept with the core's work.
- An independent review of the whole flow found two dead ends, a box with no way out but CANCEL, every refusal said
  twice, and 1,303 words across 58 sentences. Its section 5 sketched one card. This is that card, worked out.

## What he sees

The `#card-…` moments, on a monitor and a phone.

**Three figures, each a button**, in one row: MASH WATER, STRIKE and HLT WATER. Each shows its name, the figure in
large, and under it where it comes from: BEERSMITH, YOURS, ADJUSTED (ADJUST STRIKE TO wrote it) or REST (a recipe without BeerSmith's
figures). HLT WATER shows the sparge water it leaves instead ("sparge 3.7 gal": the HLT water less the mash water and the 3.0
gal the HLT keeps, CraftBeerPi's `inputs.sparge`; "no sparge" below 0). A tag that needs a look is Note Amber:
BeerSmith's strike in use after the mash water or grain weight changed, and an HLT left under its minimum.

**A tap opens that figure's editor**, right under the row. The button stays lit in Selection Blue with ✕ in its corner,
and the editor is framed in the same blue, joined to it. The other two figures stay in view.
- −1 −.1 [figure] +.1 +1.
- SET, and where the figure isn't BeerSmith's any more, BEERSMITH'S beside it, with BeerSmith's figure under the word.
- Under them, one line of what the figure does: "Sparge left 3.00 gal · 1.25 qt/lb", "MashIn heats to 133.9 °F before
  the malt." Then, only when there is one, a line that needs a look, in Note Amber.
- SET takes the figure and closes, whatever the warning. An unchanged figure just closes.
- **The ways out:** ✕ (a second tap on the figure's button), Escape, or a tap anywhere outside the card. Each closes
  the editor and changes nothing.

**A warning is one short line under the figures**, said once, never a refusal: "Leaves 1.7 gal in the HLT, under its
3.0 gal minimum.", "Less than the 8.3 gal of mash water.", "More than the HLT holds (20 gal).", "BeerSmith's 134.6 °F is
for 8.26 gal." While a figure's editor is open, the editor says it instead.

**GRAIN, one plain line under them** (since 2 Dec, decision 9): CraftBeerPi's check, said as the grain against the
recipe's, never as where the mash lands. It is never tapped: nothing opens, and it has no chevron.
- "GRAIN 60.4 °F at the boil kettle's probe. The recipe assumed 65.0 °F.", quiet (Soft Steel) while the strike in use
  lands the mash within 2 °F of the rest (1 °F until 1 Dec, when it spoke up on a good recipe). The grain is always the
  boil kettle's probe less its offset.
- More than 2 °F off, in Note Amber: "GRAIN 40.0 °F, colder than the recipe's 65.0 °F." (or "warmer"), and before the
  water moves one button across the card, **ADJUST STRIKE TO 137.4 °F**: BeerSmith's own strike sum with this grain in
  place of the recipe's. STRIKE then says ADJUSTED, and the line, quiet again, "Strike adjusted for it." After the
  move, the line alone. Where the strike isn't BeerSmith's, it says "warmer than the strike allows for" instead.
- Where it can't check, the line says what it needs, in the order it needs them, and where to put it right when
  that isn't on the card: "Needs the strike.", "Needs the HLT water.", "Needs the mash water.", "Needs the grain weight:
  give it on Brew Steps.", "Needs the boil kettle's probe." A missing figure's own button says "– –" and "not given".

**MashIn's row** says its pre-heat: "132.5 °F, then malt · mash water 8.26 gal · 1.5 qt/lb". Its "change" opens the
card's MASH WATER: there is no second box. A pre-heat stalled short says so in Note Amber on the row: "0.4 °F short for
10 min: lower the strike."

**BrewStart's row and box** ask nothing about the grain: the row's hint is "set a time" or "change", and the box has
no grain question. The box's water line says where its temperature comes from and that the card changes both: "The
HLT's 6500 W element heats 15 gal to 134.6 °F, BeerSmith's strike. ALL SETTINGS changes them, and so does the strike
water card." With no water figure: "How much water isn't known yet: give it with ALL SETTINGS, or HLT WATER on the
strike water card, before you START." ADD BREWSTART on Brew Day fills BeerSmith's strike where the recipe has one.

## Decisions

1. **One card, one shape.** The three figures never move. Below them is either the open editor, or the warning lines and
   GRAIN. Six faces of the closed box, two panels, five editors and two side boxes become one card with one editor
   pattern.
2. **BeerSmith's figures are the plan** (PLAN.md). STRIKE is BeerSmith's strike, which BrewStart heats the HLT to.
   MashIn pre-heats the moved water to a little less, because BeerSmith's figure already paid for warming the tun's
   steel. The mash water is BeerSmith's. Each can be changed here, with BEERSMITH'S as the way back. The grain weight
   is changed on Brew Steps (decision 9).
3. **Warn, never refuse.** Every warning is one line, said once, where the figures are. Nothing is said again under the
   card. Only a figure CraftBeerPi can't take at all (blank, or out of its range: "0.5–100 gal only.") keeps SET
   greyed.
4. **No hidden drafts.** ✕, Escape and a tap outside all close the editor and change nothing, as CANCEL did. The review
   suggested keeping what was typed as a draft. A figure typed but not set, waiting out of sight, is a mode he would
   have to remember, and with SET never refused there's no longer a reason to leave without setting. The editor
   opens on the figure in force.
5. **The editor's title is the figure's own button**, with ✕ in its corner. That saves a title line, so the step list
   keeps more room on one screen. Its box is labelled for a screen reader with the figure's name and unit.
6. **SET sits straight under the figure**, and the lines that change as he types come after it, so nothing under his
   hand moves.
7. **While a figure is open, the warning lines and GRAIN step aside.** On a 1920 × 950 monitor the step list keeps 156
   px (two rows), and 103 px at 1180 × 860. The tallest closed state is GRAIN more than 2 °F off with ADJUST STRIKE TO:
   the step list still keeps 78 px at 1180 × 860.
8. **The check is a line, not a chart.** With BeerSmith's strike and MashIn's pre-heat, what matters is whether the
   grain suits the strike. The chart, its range and NOT MEASURED YET go from Brew Day. They belong on a rig page if
   anywhere.
9. **The grain is the boil kettle's probe, and the check is one line about it** (1 and 2 Dec). Asked to choose the
   probe or a typed figure, the brewer said: "there are too many steps and branches for such a simple task", then
   "let's just assume the grain is around garage probe temp". So nothing asks about the grain, and nothing types it:
   the check always takes the boil kettle's probe less its offset. It is never tapped ("It's not obvious that clicking
   CHECK does anything or is even in fact expected"), so CHECK's box, with GRAIN TEMP, GRAIN WEIGHT and ROOM, goes: the
   grain weight is changed on Brew Steps, and with no usable probe the line says it needs one. Shown it as a sentence
   about where the mash lands, he asked: "simplify the strike water to say something more like - adjust strike
   temperature for colder/warmer grain than recipe". So the row is GRAIN, the grain against the recipe's, and its one
   action, more than 2 °F off, is ADJUST STRIKE TO, which tags the strike ADJUSTED. Approved: "Yes, build it".
10. **Asked for in one place.** A missing figure shows "– –" and "not given" on its own button, and GRAIN says what it
    needs. MashIn's row says "mash water –", without amber.
11. **The strike is done once the malt is asked for**: STRIKE greys, and its tap says "The malt has been asked for: the
    strike is done." Before that, after the water has moved, a new strike moves only MashIn's pre-heat, and LOG says so.
12. **The closed card is no taller than today's box**: 161-164 px against 166 px on a fresh load.

## The words

Everything the card can say (the review counted 1,303 words in the flow on 25 Nov, and 431 in its rewrites).

- **Buttons:** MASH WATER, STRIKE, HLT WATER. Tags: BEERSMITH, YOURS, ADJUSTED, REST, BREWSTART, "not given", "sparge 3.7
  gal", "no sparge".
- **GRAIN:** "60.4 °F at the boil kettle's probe. The recipe assumed 65.0 °F.", "40.0 °F, colder than the recipe's
  65.0 °F." (or "warmer than"), "60.4 °F, warmer than the strike allows for." (a strike that isn't BeerSmith's), "40.0 °F
  at the boil kettle's probe. Strike adjusted for it." ("… for 40.0 °F grain." once the probe has moved on), "60.4 °F at
  the boil kettle's probe. Working out the strike for it.", "No forecast for these figures: LOG says why.", "Needs the strike.",
  "Needs the HLT water.", "Needs more HLT water.", "Needs the mash water.", "Needs the grain weight: give it on Brew
  Steps.", "Needs the boil kettle's probe." (": it reads 150.0 °F." where its reading is no room's), "MashIn needs a
  temperature: set it in Brew Steps.", "Set the mash tun's control interval to 2 or 5 s, on the Hardware page." ADJUST
  STRIKE TO 137.4 °F.
- **Warnings:** "Leaves 1.7 gal in the HLT, under its 3.0 gal minimum." (CraftBeerPi's words, `hltLowText`), "Less than
  the 8.3 gal of mash water.", "More than the HLT holds (20 gal).", "BeerSmith's 134.6 °F is for 8.26 gal." (or "for
  20.0 lb of grain", or both), "136 °F is coil water, not the mash."
- **Editor:** SET 7.00 gal, BEERSMITH'S 8.26 gal. "Sparge left 3.00 gal · 1.25
  qt/lb" (without the sparge part where a warning says it), "Mash 8.26 gal · sparge left 3.74 gal" (the sparge water less the HLT's 3.0 gal, as the tag), "MashIn heats to
  133.9 °F before the malt.", "MashIn heats to the 126 °F rest.", "3.9 qt/lb is high (most
  mashes: 0.75–3).", "0.5–100 gal only.", "Type the mash water."
- **MashIn's row:** "132.5 °F, then malt", "0.4 °F short for 10 min: lower the strike."
- **LOG:** "Mash water set to 7.00 gal, was 8.26 gal", "Mash water back to BeerSmith's 8.26 gal", "Strike set to 136.0
  °F, was 134.6 °F" (after the move, "· MashIn heats to 133.9 °F"), "Strike adjusted to 137.4 °F for 40.0 °F grain, was
  134.6 °F", "Strike back to BeerSmith's 134.6 °F", "HLT water set to 10.0 gal, was 15.0 gal · Campden ¾ tablet".

## Where the review's findings went

- **F1, F3 (dead ends):** the mash water is a button beside the HLT water, and neither is ever refused.
- **F2:** SET on a figure in force closes.
- **F4:** no grain question; the boil kettle's probe stands for the grain, and GRAIN says so (decision 9).
- **F5, F6 (ways out, the step list hidden):** ✕, Escape and a tap outside; the step list stays, at least its current
  row.
- **F7, F8:** one line, said once, on the card.
- **F9:** asked for in one place.
- **F10:** the warning shows on the closed card.
- **F11, F12:** 249 words; every line runs the card's full width, and GRAIN's words have a line of their own.
- **F13:** the ratio is the mash water in force less BeerSmith's water under the false bottom, against the grain, everywhere.
  Fixed now in the mockup and to build (BUILD-NOTES).
- **F14:** build only: "BeerSmith: 19.51 gal". To build now.
- **F15:** BEERSMITH'S for the mash water and the strike (the grain weight's is on Brew Steps).
- **F16:** one name each. MASH WATER for the water (never "STRIKE … gal"), STRIKE for the temperature only.
- **F17:** "More than the HLT holds (20 gal)." as a warning; nothing ever suggests a figure.
- **F18:** the card shows no seconds count.
- **Not taken up:** F19 (HLT WATER opening with a figure when none is given) and F20 (how the mash landed, on MashIn's
  row after the malt). F20 overlaps BrewScribe's readings, so it's a question for the brewer later.

## What each part needs

- **CraftBeerPi (core):** as PLAN.md: `strike_in_use()` with where it came from, `set` and `beersmith` commands for the
  strike, MashIn's pre-heat (`dough_in_temperature`) and its stall, and `check: {landing}` in the state. The mash water
  and grain weight changed over BeerSmith's, with `back`, already exist (core post78, `POST /step2/strike/recipe`). HLT
  water under the mash water is a warning since post73 (`hlt_under`). Since 1 Dec the check's forecast always takes the
  grain at the boil kettle's probe less its offset, whatever grain figure is saved elsewhere (BrewStart's Grain_Temp,
  the grain endpoint). Since 2 Dec it also gives the strike ADJUST STRIKE TO sets: BeerSmith's own strike sum with that
  grain in place of the recipe's (about 137.6 °F at 40 °F for Test Recipe v5, where the mockup's stand-in says 137.4).
- **Web UI:** the card in place of the box (`swHTML`): `cardHTML`, `cxTile`, `cxEdHTML`, `cardGrainRow`, `cardNeeds`,
  `cxCmd`, `cxSend`, `cardDismiss` in the mockup's `brew-day.js`, and `.swcard`, `.cfig`, `.cchk`, `.cs2`, `.cuse`,
  `.cxed` in `brew-day.css`. The click handler's tap outside the card, Escape, Enter in `#sxin`, and its typing. MashIn's row and
  its pre-heat (`bssPreheat`, `bssStall`). BrewStart's row and box without the grain question.
- **Recipe pages (their own design note):** BrewStart's "Water temperature" with the same tag and BEERSMITH'S, and
  MashIn's plate with the line it can't edit: "Heats to 155.7 °F before the malt" (PLAN.md section 5).

## Moments

`#card-plan`, `#card-low`, `#card-water`, `#card-yours`, `#card-yours-edit`, `#card-strike`, `#card-mine`,
`#card-mine-edit`, `#card-cold`, `#card-used`, `#card-hlt`, `#card-novol`,
`#card-nobs`, `#card-working`, `#card-heat`, `#card-move`, `#card-moved`, `#card-stall`, `#card-asked`, and since the
build, `#card-nostrike` (BrewStart with no temperature: no strike to check) and `#card-bs` (BrewStart's box with the
card), since 1 Dec `#card-noprobe` (no reading from the boil kettle's probe) and `#card-noweight` (no grain weight
anywhere), and since 2 Dec `#card-warm`. `#card-cold` is a cold garage: the boil kettle's probe reads 41.0 °F, 40.0 °F
without its offset; `#card-warm` a hot one, 96.0 °F. Their figures
are Test Recipe v5's: BeerSmith's strike 134.6 °F for 8.26 gal and 20 lb, the 126 °F rest, MashIn's pre-heat 132.5 °F.

## How it was checked

- `files\card\card_shots.py` (the design work's own scripts, kept outside the repository): every moment at 1920 × 1080, 1920 × 950, 1440 × 900, 1180 × 860, 1000 × 900, 701 × 900,
  390 × 844 and 360 × 740. No text cut, no line squeezed into a column (a wrapped line narrower than three quarters of
  the card), no key or field under 44 px, no sideways scroll, and on one screen the step list never under one row.
- `files\card\card_presses.py`, 97 checks at 1920 × 950 and 390 × 844, all passing: opening, typing, warning without
  refusing, SET once, BEERSMITH'S, ✕, Escape, a tap outside, another figure's button, an unchanged SET, a figure out of
  range, HLT water under the mash water, the strike and its way back, MashIn's row, GRAIN as a line that opens
  nothing, every line it can say, ADJUST STRIKE TO and ADJUSTED before the move and none after, BrewStart's box with
  no grain question, the strike after the move and after the ask, and the box as built warning once under it.
- Before choosing the layout: the interaction-design digests (errors at their source, warnings that wear out, undo over
  refusal, hidden modes, grouping and labels) and Nielsen's user control and freedom.
