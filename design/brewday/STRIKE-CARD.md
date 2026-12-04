# The strike water with the recipe's strike: no card (2 Dec 2026), ready to build

The strike water card (built in UI post78, its grain line approved on 2 Dec) is taken out. What it showed is on the step
rows, and its one action, RAISE or LOWER STRIKE, is a line under BrewStart's row that appears only when it has something to
say. In the mockup it is behind `?strike=bs`, and the `#card-…` moments show it without the flag. The brewer approved
the simplified flow from a sketch: "strike changes look good", "Yes, draw and build it".

**3 Dec, approved: the HLT heated a little under the strike (its cut), and no jug.** CraftBeerPi heats
the strike water under the strike in use, so the mash lands a little low and the water the strike leaves in the HLT
brings it up to the rest, not past it; in the simulator about 7 minutes slower, and every brew within 0.5 °F. The jug,
which cooled the HLT after the strike, goes. The cut is CraftBeerPi's (`cbpi.strike.cut()`): 0.65 of the strike's
lead over the rest, times the share of the HLT's water that stays behind, d = 0.65 (S − R)(V − M) / V, rounded up to
0.1 °F (core post109; 0.6 before, which the figures below were worked out with: at 0.65 Test Recipe v5's 134.6 °F heats
to 132.0 °F, 2.6 °F under, MashIn's pre-heat 130.4 °F; after RAISE STRIKE to 137.4 °F, 134.0 °F and 132.4 °F; before
the step is added, with 25.4 gal, 130.8 °F, 3.8 °F under; Goldilocks's 165.0 °F, 160.6 °F). The strike stays the step's temperature, and the grain check and RAISE or LOWER STRIKE work on it; only the HLT's
target and MashIn's pre-heat are cut. The figures below are Test Recipe v5's with the moments' 15 gal in the HLT
(134.6 °F, heated to 132.2 °F); `?recipe=goldilocks` draws the brewer's Goldilocks Pale Ale (165.0 °F, heated to
161.0 °F); `?cut=0` is Brew Day as it is today.

**3 Dec, four follow-ups, ready to build:** a new Heat strike water's water from a past brew said in the box's rows (WATER
FROM); UNLOAD's sentence, and every line naming the HLT's target, giving what the HLT heats to, not the strike; the older
recipe shape's strike water step, a MashIn on the HLT, cut as CraftBeerPi cuts it; and Heat strike water with no element
power saying what is missing and where to give it, its way forward the power, not NEXT STEP. Each is below.

## Why

- The brewer, on the strike figures typed on the card: "the main point is that I don't know where those manually
  entered strike temperatures came from - or what triggered me to want to change them". Nothing on a brew day gives a
  reason to retype the strike, the mash water or the HLT water: the recipe sets them, and Brew Steps changes them.
- On the recipe pages: "Should generalize to "recipe" instead of "beersmith"". BeerSmith is named only for the file
  that is imported.
- The one thing a brew day can call for is the grain colder or warmer than the recipe assumed (decision 9 below).
- The brewer's first priority: "the most important thing is to not have the mash temperature overshoot target
  sacchrification/rest steps". The cut is how CraftBeerPi now keeps the HLT's leftover heat from doing it.

## What he sees

**No card.** The step list starts under START, STOP and NEXT STEP, as it does without the strike water.

**BrewStart's row** (named Heat strike water, as CraftBeerPi adds it): what the HLT heats to, the strike less its cut,
always to 0.1 °F as a strike is given, and nothing more on the row: "132.2 °F · ready by 7:00 AM Sat · HLT 15 gal"
(Goldilocks: "161.0 °F · ready by 7:00 AM Sat · HLT 17.7 gal"). Its screen-reader words add "2.4 °F under the recipe's
134.6 °F strike". After RAISE STRIKE: "134.3 °F adjusted · ready by 7:00 AM Sat · HLT 15 gal".

**The older shape, a strike water step on the HLT** (`?sws=step`: BrewStart, then a MashIn on the HLT that heats the
water; `?sws=hlt`: that MashIn alone as step 1, with no BrewStart). CraftBeerPi cuts that step, not BrewStart, which only
hands over to it; the cut takes its HLT fill from BrewStart's water, else the HLT water typed on Brew Day, and with no
fill there is no cut. So that step's figures are what the HLT heats to, as BrewStart's are in the usual shape: its row
"161.0 °F" (Goldilocks; v5 "132.2 °F"); its line, where it has no question of its own, "Heats the water to 161.0 °F" (one
with its own question keeps it: "Move the strike water to the Mash Tun, then press Next"); the HLT's target while it
heats and holds; LOG "Strike water started, HLT target 161.0 °F"; the HLT graph's goal line HEAT TO 161.0; MashIn's
pre-heat "158.6 °F, then malt"; RAISE STRIKE's "HLT 161.0 → 162.9 °F"; NEXT STEP's question "… start Strike water at
161.0 °F?". BrewStart's row there gives its own temperature, the strike ("165.0 °F · ready by 7:00 AM Sat · HLT 17.7
gal"), as it heats nothing.

**UNLOAD, greyed while the strike water is on its way**, gives what the HLT heats to: "Craftbeerpi Goldilocks Pale Ale
is running: Heat strike water, waiting to have the HLT at 161.0 °F by 7:00 AM. Stop it first." and, while it heats,
"…: Heat strike water, heating the water to 161.0 °F. Stop it first." (v5: 132.2 °F). The same figure is in BrewStart's
plan in LOG ("60.6 °F to 161.0 °F takes about 46 min") and its box's line while it heats ("Heating the HLT's water to
161.0 °F.").

**Under BrewStart's row, the grain line**, before the water moves and only when there is something to say, worked out on
the uncut strike as before: its landing is where the mash ends up once the HLT's leftover heat has brought it up. While
the mash would land within 0.5 °F over the rest or 2 °F under it, and while CraftBeerPi works its check out, nothing
shows.
- Labelled figures, the box's grid (`bsFigs`): GRAIN 40 °F "recipe 65 °F"; MASH LANDS 123.6 °F "under the 126 °F
  rest", that row in Note Amber ("over" when warm). Where the strike isn't the recipe's (adjusted, the rest, or another
  figure from Brew Steps), GRAIN has no note. Grain temperatures are said to the whole degree.
- Under them, across the column, the button says which way and from what to what: RAISE STRIKE 134.6 → 137.4 °F (LOWER
  when warm), and under its words, where a cut makes them differ, the HLT's figure from the row to its new one: "HLT
  132.2 → 134.3 °F". RAISING… or LOWERING… while it is sent.
- Goldilocks: RAISE STRIKE 165.0 → 167.8 °F, HLT 161.0 → 162.9 °F, for a 35 °F garage (the mash would land 149.6 °F);
  LOWER STRIKE 165.0 → 163.9 °F, HLT 161.0 → 160.2 °F, for a 70 °F one (152.9 °F): its brew sheet's strikes, cut.
- Quiet (Soft Steel), why there is no check: "No reading from the boil kettle's probe, so no grain check.", "The boil
  kettle's probe reads 150.0 °F, not a garage's temperature, so no grain check.", "No grain check for these figures:
  LOG says why."
- A missing figure, the first one only, quiet: "Needs the strike: set it on Brew Steps.", "Needs the HLT water: …",
  "Needs more HLT water: …", "Needs the mash water: …", "Needs the grain weight: …", "Needs MashIn's temperature: …",
  "Needs the mash tun's control interval at 2 or 5 s: set it on the Hardware page."
- Holding water hotter than the HLT would heat to after LOWER, the button is greyed and says why: "The water is already
  at 132.1 °F, and the HLT can't cool it."

**MashIn's row**, a plain row: "130.6 °F, then malt · 8.26 gal" (no "mash water", no ratio, no "change"), the
pre-heat as the core works it out (`dough_in_temperature`) from what the HLT heats to (Goldilocks: "158.6 °F, then malt
· 8.64 gal"). It follows RAISE STRIKE: "132.7 °F, then malt". While the malt is asked for, two lines beside the title bar's
question, one line led by a small label: "AFTER MALT ≈123 °F · up to 126 °F once the pump runs" (only with a cut): where
the mash lands once the malt is in, the heat balance's figure for the HLT's water and the grain (3 to 7 °F under the rest
in CraftBeerPi's model), so the low reading after NEXT isn't taken for a fault (Goldilocks: "≈149 °F · up to 152 °F").

**On the Mash Tun's window, with the pump stopped for the dough-in**: the control probe at the HERMS outlet reads the
water standing in the HLT's coil, which sits in the HLT, not the mash. In place of how far it is from target ("3.4 °F
above target"), the line under its number says so, in Prompt Amber: "Pump off: tun temp unknown". It was a line on
MashIn's row ("The Mash Tun's 134 °F is coil water, not the mash."), far from the number it is about. Not with the
control probe at the tun's outlet.

**Under MashIn's row, a pre-heat stuck short** (CraftBeerPi's `preheat_stall`), in Note Amber: "Stuck 0.4 °F short of
130.6 °F for 10 min." with ADD THE MALT NOW (at 130.2 °F) under it. It ends the pre-heat where the water is; the water
is over the rest, so MashIn stops the pump and asks for the malt at once, as it would have at its figure.

**BrewStart's box**: no grain question. With a cut, in place of a water sentence, four rows to read at a glance, each a
label, a figure and a few words (`bsFigs`, a `dl`), no sentences:

| Label | Figure | Note |
|---|---|---|
| STRIKE | 134.6 °F | from the recipe |
| HLT HEATS TO | 132.2 °F | 2.4 °F under |
| MASH REST | 126 °F | the HLT's leftover heat brings it up |
| HLT WATER | 15 gal | fill exactly this |

This is the one place the screen says why the HLT's figure is under the recipe's, and that the HLT's water must be what
it says (a fill lower than the real one under-cuts and could carry the mash past the rest). Before the step is added
(+ Heat strike water): HLT HEATS TO 131.1 °F, 3.5 °F under; HLT WATER 25.4 gal. After RAISE STRIKE: STRIKE 137.4 °F "adjusted
for 40 °F grain", HLT HEATS TO 134.3 °F, 3.1 °F under. A figure set on Brew Steps is cut too: STRIKE 140.0 °F "set on
Brew Steps". Without a cut, the water sentence as today ("The HLT's 6500 W element heats 15 gal to 134.6 °F, the
recipe's strike."). With no water figure there is no cut: "How much water isn't known yet: give it with ALL SETTINGS
before you START." Its ALL SETTINGS goes to Brew Steps,
where the HLT water is set and where the liquid level warnings are said.

**A new one's water from a past brew** (+ Heat strike water on a recipe whose mash figures can't give the HLT water): the
same rows, the cut worked out for that water, then one more row whose words take the figure's and the note's columns:

| Label | Figure and note |
|---|---|
| HLT WATER | 13.4 gal · fill exactly this |
| WATER FROM | Rye Pale Ale, brewed Sat 7 Nov, the last brew that recorded it. This recipe's mash figures lack the volume before the boil or the grain's weight. |

The second sentence is CraftBeerPi's reason (live.js `waterLacks`), with a capital and a full stop. Test Recipe v5:
STRIKE 134.6 °F, HLT HEATS TO 132.6 °F, 2.0 °F under; Goldilocks: 165.0 °F, 162.2 °F, 2.8 °F under. Without a cut, the
sentence as today: "… 13.4 gal to 134.6 °F, the recipe's strike, the water the HLT heated for Rye Pale Ale, brewed Sat 7
Nov, the last brew that recorded it: …".

**In the older shape** BrewStart's box gives the strike water step's figures, the same rows, with HLT WATER's note saying
where its fill came from: "BrewStart's water" (with no BrewStart, the recipe pages say "typed on Brew Day"; Brew Day has
no box for that step).

**No element power** (BrewStart's Element power blank, on a brewery with no figure for the HLT's element): Ready by
can't plan when to start heating without it. In the box, after the rows, ELEMENT "– –" with "not set" in Note Amber, and
under the rows, in Note Amber: "Ready by needs the HLT's element power. Give it with ALL SETTINGS for this step." With Start at, which doesn't need it, just "not set". Without a cut, under the sentence: "Ready
by needs the HLT's element power. Give it with ALL SETTINGS for this step." After SET, the
title bar's warning, with OK, in Brew Day's words in place of BrewStart's:
"Saved. Ready by needs the element's power to plan the heating. Give it with ALL SETTINGS."
After START, BrewStart waits (WAITING FOR YOU) and its question reads "Ready by needs the element's power to plan the
heating. Give it with ALL SETTINGS. BrewStart plans again once it's saved.", its button ALL
SETTINGS,
which opens Brew Steps at this step, in place of NEXT STEP, which would move on to the mash tun with the water cold. The
recipe column's NEXT STEP is as it was. Once the power is saved the question goes and the step plans: STARTS 6:17 AM, and
BrewStart's plan in LOG.

## Decisions

1. **The recipe sets the figures; Brew Steps changes them.** Nothing about the strike water is typed on Brew Day.
2. **One action, RAISE or LOWER STRIKE**, only where the grain at the boil kettle's probe would put the mash more than
   0.5 °F over the rest or more than 2 °F under it, and only before the water moves. Over is held tighter: "the most
   important thing is to not have the mash temperature overshoot target sacchrification/rest steps". Its figure is the
   recipe's own strike sum with the probe's grain in place of the recipe's, and the HLT heats to it less its cut.
3. **Nothing when all is well.** No line within those limits; no tags, no back-to buttons, no warnings, no sparge figure.
4. **Level warnings where the water is set**: Brew Steps, while CraftBeerPi's WATER_LEVEL_WARNINGS is Yes. MIN stays in
   the drawing.
5. **"Recipe", not "BeerSmith",** in everything he reads.
6. **A stuck pre-heat has a way on.** Without a strike to lower, ADD THE MALT NOW is the action. NEXT STEP isn't
   offered: it would end MashIn without asking for the malt or stopping the pump.
7. **After the water moves there is nothing to adjust.** The grain line goes once MashIn starts.
8. **The coil water note stays**, on MashIn's row: it explains a misleading reading during the dough-in.
9. **The grain is the boil kettle's probe** (1 Dec): "let's just assume the grain is around garage probe temp".
10. **The rows show what the HLT and MashIn will do** (3 Dec): the strike less its cut, and the pre-heat from it. The
    strike itself is what the recipe, RAISE or LOWER STRIKE and LOG talk about, and the step keeps it.
11. **Why it is under the strike is said once, quietly**: in Heat strike water's box, as figures with their labels, not
    sentences, so they read at a glance against the recipe's sheet; and in the row's screen-reader words. Nothing is added to the row, which
    shows it on every brew: a note there would be read once and then be clutter. RAISE or LOWER STRIKE carries the HLT's
    figure under its own, as that is the one moment the two figures meet.
12. **The low reading after the malt is said before it happens**, with the figure, on MashIn's row while it asks for the malt, where the
    jug's line was, so it isn't taken for a fault.
13. **The HLT's water must be real**: the box's HLT WATER row says "fill exactly this", as a fill typed lower than the
    real one under-cuts and could carry the mash past the rest.
14. **Short phrases, not sentences**, in the box, on MashIn's row and in the Campden reminder: the brewer reads them
    in a glance, mid-task.
15. **The screens follow the core** (3 Dec): where CraftBeerPi cuts the older shape's strike water step, a MashIn on
    the HLT, Brew Day shows the cut figure there, with the same rows, as it does for BrewStart.
16. **A step that can't start says what is missing and where to give it** (3 Dec), and its way forward fixes it: ALL
    SETTINGS, not NEXT STEP, for a Heat strike water with no element power.
17. **Nothing is lost by the rows** (3 Dec): a new one's water from a past brew keeps every fact of its sentence (the
    water, the brew, that it was the last to record it, and why the recipe's own can't be worked out).

## The words

- **BrewStart's row:** "132.2 °F · ready by 7:00 AM Sat · HLT 15 gal", "134.3 °F adjusted · …".
- **BrewStart's box:** STRIKE 134.6 °F from the recipe · HLT HEATS TO 132.2 °F 2.4 °F under · MASH REST 126 °F the
  HLT's leftover heat brings it up · HLT WATER 15 gal fill exactly this. "Leftover heat" is the recipe pages' word too.
- **Grain line:** GRAIN 40 °F recipe 65 °F · MASH LANDS 123.6 °F under the 126 °F rest; RAISE STRIKE 134.6 → 137.4 °F,
  "HLT 132.2 → 134.3 °F" under it, RAISING….
- **MashIn's row:** "130.6 °F, then malt · 8.26 gal", "AFTER MALT ≈123 °F · up to 126 °F once the pump runs", "Stuck
  0.4 °F short of
  130.6 °F for 10 min.", ADD THE MALT NOW, "at 130.2 °F".
- **The title bar while BrewStart holds the water:** "Hot at 132.2 °F. Move it to the Mash Tun, connect the hoses, then
  NEXT."
- **UNLOAD, greyed:** "… is running: Heat strike water, waiting to have the HLT at 132.2 °F by 7:00 AM. Stop it first.",
  "… Heat strike water, heating the water to 132.2 °F. …", in the older shape "… Strike water, heating to 132.2 °F. …".
- **The strike water step on the HLT:** "132.2 °F", "Heats the water to 132.2 °F" (no question of its own).
- **A new one's water from a past brew:** WATER FROM "Rye Pale Ale, brewed Sat 7 Nov, the last brew that recorded it.
  This recipe's mash figures lack the volume before the boil or the grain's weight."
- **No element power:** ELEMENT "– –" "not set"; "Ready by needs the HLT's element power. Give it with ALL SETTINGS for this step."; after SET "Saved. Ready by needs the element's power to plan the heating. Give it with ALL SETTINGS."; after START "Ready by needs the element's power to plan the heating.
  Give it with ALL SETTINGS. BrewStart plans again once it's saved.", ALL SETTINGS.
- **LOG:** "Heat strike water: heating, HLT target 132.2 °F", "Strike 134.6 → 137.4 °F for 40 °F grain · HLT
  134.3 °F", "MashIn: pre-heat ended at 130.2 °F, 0.4 °F short".

## Moments

`#card-plan` (nothing to say), `#card-campden` (BrewStart's Campden reminder, LOG open: "Heat strike water: Campden:
¾ tablet for 15 gal", the reminder alone, as BrewStart is to word it), `#card-cold`, `#card-used`,
`#card-warm`, `#card-noprobe`, `#card-nostrike`, `#card-novol`, `#card-nobs`, `#card-noweight`, `#card-working`
(nothing to say), `#card-bs`, `#card-heat`, `#card-move`, `#card-moved`, `#card-stall`, `#card-asked`. Their figures are
Test Recipe v5's: the recipe's strike 134.6 °F for 8.26 gal and 20 lb, 15 gal in the HLT, the 126 °F rest, the HLT
heating to 132.2 °F and MashIn's pre-heat 130.6 °F. `#card-cold` is a cold garage (the boil kettle's probe 41.0 °F,
40 °F grain: 2.4 °F under); `#card-warm` a warm one (73.0 °F, 72 °F grain: 0.67 °F over, LOWER STRIKE 134.6 → 133.8 °F, HLT
132.2 → 131.6 °F). In the mockup's heat balance 70 °F grain lands 0.48 °F over, so 71 °F is the first that shows. With
`?recipe=goldilocks`: Goldilocks's strike 165.0 °F for 8.64 gal and 21 lb at 60 °F, 17.7 gal in the HLT, the 152 °F rest,
the HLT heating to 161.0 °F and MashIn's pre-heat 158.6 °F; `#card-cold` a 35 °F garage and `#card-warm` a 70 °F one, as
its brew sheet gives them. `?cut=` sets the cut's factor (0.65), `?cut=0` none.

The follow-ups: `#card-wait` (BrewStart waiting overnight), `#card-unload-wait` and `#card-unload-heat` (UNLOAD tapped
while it waits and while it heats); `#bs-new-past` (+ Heat strike water's box, the water Rye Pale Ale's 13.4 gal);
`#bs-nowatts` (the box with no element power), `#bs-nowatts-set` (after SET), `#bs-nowatts-err` (after START) and
`#bs-nowatts-saved` (the power saved, the heating planned). `?sws=step` draws the `#card-…` moments in the older shape,
BrewStart then a strike water step on the HLT; `?sws=hlt` that step alone, its fill the HLT water typed on Brew Day
(`#card-plan`, `#card-heat`).

## What each part needs

BUILD-NOTES, "The strike water with the recipe's strike, no card", "The HLT heated under the strike, and no jug", and
"Strike follow-ups (3 Dec): ready to build".
