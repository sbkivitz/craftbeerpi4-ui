# The strike water with the recipe's strike: no card (2 Dec 2026), ready to build

The strike water card (built in UI post78, its grain line approved on 2 Dec) is taken out. What it showed is on the step
rows, and its one action, ADJUST STRIKE TO, is a line under BrewStart's row that appears only when it has something to
say. In the mockup it is behind `?strike=bs`, and the `#card-…` moments show it without the flag. The brewer approved
the simplified flow from a sketch: "strike changes look good", "Yes, draw and build it".

## Why

- The brewer, on the strike figures typed on the card: "the main point is that I don't know where those manually
  entered strike temperatures came from - or what triggered me to want to change them". Nothing on a brew day gives a
  reason to retype the strike, the mash water or the HLT water: the recipe sets them, and Brew Steps changes them.
- On the recipe pages: "Should generalize to "recipe" instead of "beersmith"". BeerSmith is named only for the file
  that is imported.
- The one thing a brew day can call for is the grain colder or warmer than the recipe assumed (decision 9 below).

## What he sees

**No card.** The step list starts under START, STOP and NEXT STEP, as it does without the strike water.

**BrewStart's row** (named Heat strike water, as CraftBeerPi adds it), unchanged but for its water, all the HLT's (3 Dec):
"134.6 °F · ready by 7:00 AM Sat · HLT 15 gal". After ADJUST STRIKE TO: "137.4 °F adjusted · ready by 7:00 AM Sat ·
HLT 15 gal".

**Under BrewStart's row, the grain line**, before the water moves and only when there is something to say. While the
mash would land within 0.5 °F over the rest or 2 °F under it, and while CraftBeerPi works its check out, nothing shows.
- In Note Amber: "GRAIN 40 °F, colder than the recipe's 65 °F." (or "warmer than"), with ADJUST STRIKE TO 137.4 °F
  across the column under it. Where the strike isn't the recipe's (adjusted, the rest, or another figure from Brew
  Steps), "… than the strike allows for." Grain temperatures are said to the whole degree.
- Quiet (Soft Steel), why there is no check: "No reading from the boil kettle's probe, so no grain check.", "The boil
  kettle's probe reads 150.0 °F, not a garage's temperature, so no grain check.", "No grain check for these figures:
  LOG says why."
- A missing figure, the first one only, quiet: "Needs the strike: set it on Brew Steps.", "Needs the HLT water: …",
  "Needs more HLT water: …", "Needs the mash water: …", "Needs the grain weight: …", "Needs MashIn's temperature: …",
  "Needs the mash tun's control interval at 2 or 5 s: set it on the Hardware page."
- Holding water hotter than the figure ADJUST would set, the button is greyed and says why: "The water is already at
  134.6 °F, and the HLT can't cool it."

**MashIn's row**, a plain row: "133.0 °F, then malt · 8.26 gal" (no "mash water", no ratio, no "change"), the
pre-heat as the core works it out (3 Dec; `dough_in_temperature`). It follows ADJUST: "135.8 °F, then malt". While the malt is asked for with the pump stopped, its note says "The Mash Tun's 136 °F is
coil water, not the mash." beside the title bar's question.

**The jug** (2 Dec), only when CraftBeerPi gives one: BrewStart's Campden reminder ends "Then draw 1.1 gal into a jug and
leave it by the HLT: it cools the HLT after the strike."; and while MashIn asks for the malt its row says "Add the malt,
then pour the jug into the HLT." before the coil water line. The jug is the HLT's own treated water, so no chlorine comes
back with it.

**Under MashIn's row, a pre-heat stuck short** (CraftBeerPi's `preheat_stall`), in Note Amber: "Stuck 0.4 °F short of
133.0 °F for 10 min." with ADD THE MALT NOW (at 132.6 °F) under it. It ends the pre-heat where the water is; the water
is over the rest, so MashIn stops the pump and asks for the malt at once, as it would have at its figure.

**BrewStart's box**: no grain question. Its water line: "The HLT's 6500 W element heats 15 gal to 134.6 °F, the
recipe's strike." (after ADJUST: "… to 137.4 °F, adjusted for 40 °F grain."). With no water figure: "How much water
isn't known yet: give it with ALL SETTINGS before you START." Its ALL SETTINGS goes to Brew Steps, where the HLT water
is set and where the liquid level warnings are said.

## Decisions

1. **The recipe sets the figures; Brew Steps changes them.** Nothing about the strike water is typed on Brew Day.
2. **One action, ADJUST STRIKE TO**, only where the grain at the boil kettle's probe would put the mash more than
   0.5 °F over the rest or more than 2 °F under it, and only before the water moves. Over is held tighter: "the most
   important thing is to not have the mash temperature overshoot target sacchrification/rest steps". Its figure is the recipe's own strike sum with the probe's grain in
   place of the recipe's.
3. **Nothing when all is well.** No line within those limits; no tags, no back-to buttons, no warnings, no sparge figure.
4. **Level warnings where the water is set**: Brew Steps, while CraftBeerPi's WATER_LEVEL_WARNINGS is Yes. MIN stays in
   the drawing.
5. **"Recipe", not "BeerSmith",** in everything he reads.
6. **A stuck pre-heat has a way on.** Without a strike to lower, ADD THE MALT NOW is the action. NEXT STEP isn't
   offered: it would end MashIn without asking for the malt or stopping the pump.
7. **After the water moves there is nothing to adjust.** The grain line goes once MashIn starts.
8. **The coil water note stays**, on MashIn's row: it explains a misleading reading during the dough-in.
9. **The grain is the boil kettle's probe** (1 Dec): "let's just assume the grain is around garage probe temp".

## The words

- **BrewStart's row:** "134.6 °F · ready by 7:00 AM Sat · HLT 15 gal", "137.4 °F adjusted · …".
- **Grain line:** as above. ADJUST STRIKE TO 137.4 °F, ADJUSTING….
- **MashIn's row:** "133.0 °F, then malt · 8.26 gal", "The Mash Tun's 136 °F is coil water, not the mash.", "Stuck 0.4 °F
  short of 133.0 °F for 10 min.", ADD THE MALT NOW, "at 132.6 °F".
- **The jug:** "Then draw 1.1 gal into a jug and leave it by the HLT: it cools the HLT after the strike.", "Add the
  malt, then pour the jug into the HLT."
- **LOG:** "Strike adjusted to 137.4 °F for 40 °F grain, was 134.6 °F", "MashIn: pre-heat ended at 132.6 °F, 0.4 °F
  short".

## Moments

`#card-plan` (nothing to say), `#card-campden` (BrewStart's Campden reminder with the jug, LOG open), `#card-cold`, `#card-used`, `#card-warm`, `#card-noprobe`, `#card-nostrike`,
`#card-novol`, `#card-nobs`, `#card-noweight`, `#card-working` (nothing to say), `#card-bs`, `#card-heat`,
`#card-move`, `#card-moved`, `#card-stall`, `#card-asked`. The card's editor moments (`#card-low`, `#card-water`,
`#card-yours`, `#card-yours-edit`, `#card-strike`, `#card-mine`, `#card-mine-edit`, `#card-hlt`) are gone. Their
figures are Test Recipe v5's: the recipe's strike 134.6 °F for 8.26 gal and 20 lb, the 126 °F rest, MashIn's pre-heat
133.0 °F. `#card-cold` is a cold garage (the boil kettle's probe 41.0 °F, 40 °F grain: 2.4 °F under); `#card-warm` a
warm one (73.0 °F, 72 °F grain: 0.67 °F over, ADJUST STRIKE TO 133.8 °F). In the mockup's heat balance 70 °F grain lands
0.48 °F over, so 71 °F is the first that shows.

## What each part needs

BUILD-NOTES, "The strike water with the recipe's strike, no card".
