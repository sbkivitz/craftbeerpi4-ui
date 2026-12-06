# Recipes: choosing one to brew, importing, and changing steps

The design for the Recipe Book, a recipe's page, importing a recipe, and Brew Steps, made the way Settings and Hardware were: Brew Day's title bar, tabs and look. **Decided on 22 Nov, and ready to build** (see [Decided](#decided-22-nov)). How to build it, part by part, is in [`BUILD-NOTES.md`](BUILD-NOTES.md).

**The mockup** is [`recipes.html`](recipes.html). Open it in a browser and use the links along the top to see each moment. Its recipes, vessels and settings are your simulator's (8012), read once and never written to. The recipes and files I made up say so on screen. Brew Day's part (OTHER RECIPE, UNLOAD, and setting BrewStart's time the night before) is in Brew Day's own design; how the two fit together is agreed (below).

**This version** is for your review: the rest of the step catalogue's help in the short labelled style you asked for ([Short help, in labelled rows](#short-help-in-labelled-rows-3-dec-for-your-review)). Under each setting there's one short line at most, then a row for each of its choices or special values, labelled as its button or box reads (READY BY, TOMORROW, YES, BLANK, 0) with a few words for what it does; the row for what the setting does now is lit, as its button is. It has about half the sentences it had (73 to 38), with 28 labelled rows in their place, and drops nothing you need. **Also in this version, approved on 5 Dec** ("looks ok", after trying it on the test screen; [decision 24](#no-time-means-it-heats-when-the-step-starts-5-dec)): BrewStart works as before, but with no time, or with one that has passed, it heats as soon as its step starts, and a blank time is never an error. On Brew Steps, CLEAR TIME drops a time in one tap. The Recipe Book keeps no time. This takes the place of the Start now switch you turned down. The book's one-time fix also brings MashIn's old words up to date, as you asked on 4 Dec. **Also in this version, ready to build:** an older recipe whose strike water is heated by a MashIn on the HLT is now cut as CraftBeerPi cuts it, with the same rows and the HLT water the cut counts on ([decision 22](#the-hlt-a-little-under-the-strike-3-dec)). It was decided without you, as it only makes the pages agree with CraftBeerPi. **Also in this version:** the figures follow the cut you chose on 4 Dec, 0.65 of the strike's lead over the rest rather than 0.6. Goldilocks Pale Ale's HLT now heats to 160.6 °F, 4.4 °F under its 165.0 °F strike, and MashIn to 158.2 °F before the malt ([decision 22](#the-hlt-a-little-under-the-strike-3-dec)). **Before that,** approved on 3 Dec with Brew Day's part and being built now, the strike's figures became short labelled rows rather than sentences, as you asked when you reviewed the drawing ("process control not poetry"), dropping nothing. Under Heat strike water's Strike temperature: HLT HEATS TO 160.6 °F, 4.4 °F under; MASHIN 158.2 °F, before the malt; MASH REST 152 °F, the HLT's leftover heat brings it up, in the words of Brew Day's box you approved. Under its HLT water, where the water goes: MASH WATER 8.64 gal; SPARGE 6.06 gal, what's left; HLT KEEPS 3.00 gal, over the element and coil. The help lines are now "The HLT heats a little under it." and "Fill the HLT with exactly this much water." ([The HLT a little under the strike](#the-hlt-a-little-under-the-strike-3-dec)). **Before that,** the HLT was set to heat a little under the strike, in place of the jug, as you decided on 3 Dec: for Goldilocks Pale Ale, whose strike is 165.0 °F, the HLT heats to 160.6 °F, 4.4 °F under, and MashIn to 158.2 °F before the malt, by CraftBeerPi's fitted rule for how far under. The Strike temperature box keeps the recipe's 165. **Before that,** the step that heats the strike water went first in every recipe, as you decided on 2 Dec. Every import adds **Heat strike water** as step 1: a BrewStart filled in from the recipe, with its time left for you. LOAD adds it to a recipe without one, and the + line over step 1 offers it by that name ([Heat strike water first](#heat-strike-water-first-decided-2-dec)). A review of it (Impeccable's critique, then its polish) made LOAD say when it adds the step, made SAVE lead you to the time it waits for, and left an empty time box plainly empty. MashIn's pre-heat became CraftBeerPi's own figure, which allows only for the steel the moved water warms. The mockup's Recipe Book is still from before the update, so its older recipes show that + line; Goldilocks Pale Ale was imported since, so it starts with the step. Before that came the strike, drawn the simpler way you approved on 2 Dec ("strike changes look good"): BrewStart's Strike temperature is an ordinary setting, filled in from the recipe, with one line under it saying what MashIn heats to; the mash water and the grain weight are just their figures; and everything says "recipe", naming BeerSmith only for the file you import ([The strike](#the-strike-decided-2-dec)). The moments around BrewStart use Goldilocks Pale Ale, a recipe set up for your rig, with its grain at 60 °F as your copy has it. Before those came comparing two recipes ([below](#comparing-two-recipes)), the HLT's least water in a new BrewStart's water ([The HLT's water](#the-hlts-water)), moving a step and adding BrewStart (your second request), the decisions, one more question before LOAD (when the recipe it would replace isn't in the Recipe Book), what SAVE TO BOOK keeps of a brew, times of day in 12-hour, and on a simulator CraftBeerPi's own clock where BrewStart's time is set.

## What you asked (22 Nov)

> "Have the appropriate agent start working on refactoring the recipe import page, the steps editor (why is/was it called something similar to mash steps editor?) and refactor how I choose the recipe I want to brew."

Later, practising on the try-out simulator:

> "I'm practicing adding the BrewStart step to my test recipe v5. I don't like how I need to keep finding a new arrow to click to move the step up one place. In fact, I don't like that I need to go so deep into the recipe editor to add a brewStart step, it seems like something that could be added as the first step for me in a simpler more direct way. have the right agent brainstorm better options. Also need to revamp how the recipe editor works and get it onto our brewday theme"

## What's wrong today

Pictures of today's pages are in [`pictures/`](pictures/), named `today-…`.

- The Recipe Book, the recipe editor, the import page and Brew Steps are still the old green pages with the menu.
- **Choosing a recipe** means opening it, then pressing a paddle icon. Its only label is the hover tooltip "Send recipe to Kettle". A touch screen has no hover.
- **Brew Day** lists recipes with LOAD only when no recipe is loaded. On the rig a stale Test Recipe was loaded, so the list never appeared.
- **Importing also loads.** An import replaces Brew Day's recipe at once. So does the paddle icon. If a step is running when either happens, CraftBeerPi stops it (its kettle's AUTO goes off) and loads the other recipe in its place.
- **Importing takes several steps.** You upload the file, and the page reloads. Then you pick the recipe from a drop-down and press "Create Recipe from BeerXML recipe".
- **Brew Steps has its own START, NEXT, STOP and RESET** buttons, as unlabelled icons. Its START is one tap, so it gets round Brew Day's one-second held START.
- **SAVE on Brew Steps** adds another copy to the Recipe Book every time it's pressed, all with the same name.
- The editor's malt, hops, misc and yeast editors were never connected: no page uses them. A CraftBeerPi recipe has no ingredient list. The boil's additions live in its boil step.
- **Moving a step goes one place per press.** On Brew Steps, each arrow swaps a step with its neighbour and saves at once. The list redraws, so the arrow you need next has moved. + always adds a step last, so a step that belongs first needs a press for every place: 8 for BrewStart in v5.
- **Adding BrewStart is deep.** + opens a page of its own. You choose BrewStart from CraftBeerPi's own names, then Ready by, and fill up to 13 boxes, every one blank: no vessel, temperature, water or element power is filled in, though CraftBeerPi has them all. Save puts it last.
- **BrewStart's form starts on Start at**, which only waits for the time and then starts the next step. Ready by is the one that has the water hot by the time. Your practice step on the simulator is called "ready by" but is set to Start at, so it waited until 12:04 PM and then started MashIn, rather than having the HLT hot by 12:04 PM. If you meant the water to be hot by then, the form's first choice caught you out. (BrewStart 1.2.0.post9 now starts its form on Ready by.)

## Your naming question

**Why was it called something like "mash steps editor"?** CraftBeerPi began with the mash. Its first versions ran a mash schedule: a list of rests, each a temperature held for a time. Brewing software calls that a mash profile; BeerSmith still does. So the page was "Mash Profile", and the code that lists and edits a recipe's steps was named `MashStepList` and `MashStepEditor`.

Later the steps grew to cover the whole brew day: mash in, the rests, mash out, the sparge, the boil and its additions, the whirlpool and cooling. The names stayed. On 5 Nov you said the name didn't fit ("it describes the entire brew day and not just mash"), so the menu now says Brew Steps. The page's address (`#/mashprofile`) and the code kept the old names so bookmarks would keep working.

**The words I propose:**

| Today | Proposed | Why |
|---|---|---|
| Brew Steps (menu); Mash Profile (address, code) | **Brew Steps** | Unchanged: the steps of the recipe on Brew Day. |
| A recipe's "Brew Steps" | **Steps** | A recipe in the book has steps. Brew Steps are the copy Brew Day runs. Two names, because they are two copies. |
| Paddle icon, "Send recipe to Kettle" | **LOAD**, "onto Brew Day" | Brew Day's own word, on a button that says what it does. |
| Import recipe, Upload, "Create Recipe from BeerXML recipe" | **IMPORT** | One word for one act. |
| Clone | **COPY** | |
| Clear (Brew Steps) | **UNLOAD**, "brew by hand" | It undoes LOAD. |
| Save (Brew Steps to the book) | **SAVE TO BOOK** | It asks: replace the copy they came from, or save as a new recipe. |
| Basic Data | **Name and notes** | |
| Up and down arrows (Brew Steps) | **MOVE**, then **PUT IT HERE** | Two taps, however far. |
| + ADD, "Step Config" (Brew Steps) | **+ STEP**, and **+ Heat strike water** over step 1 | The step's settings open beside the steps, not on a page of their own. |
| MashInStep, MashStep, SpargeStep, BoilStep, NotificationStep, WhirlpoolStep, CooldownStep, WaitStep, ToggleStep, ActorStep, BrewStart | **Mash in, Mash rest, Sparge, Boil, Message, Whirlpool, Cool down, Wait, Switch on or off, Run a switch, BrewStart** | CraftBeerPi's own name stays under each in small type, as on Settings and Hardware. |
| A new BrewStart, named "BrewStart" | **Heat strike water** | Named for what it does in a brew. Its kind stays BrewStart, the plugin that runs it. |

In the code, the build could rename `mashprofile` to `brewsteps`, and `MashStepList` to `StepList` (one list for both pages), and delete `MashStepEditor` and the four ingredient editors. The addresses could become `#/brewsteps`, with `#/mashprofile` still working. That part is the build's choice; you'd only see it in the address bar.

## How it works

### A recipe looks the way Brew Day will show it

On a monitor, the open recipe sits on the left, **in the place and shape of Brew Day's recipe column**: its name, a line saying where it is, three buttons (four in the Recipe Book, with COMPARE), then its steps, numbered, with temperatures, minutes and the boil's additions, exactly as Brew Day lists them. What you choose is what Brew Day will show, in the same spot. Where nothing runs, the right side of each step says what kind of step it is (MASH REST, SPARGE, BOIL).

The right side holds the book, a recipe's settings, or importing.

![The Recipe Book on a monitor](pictures/01-book-monitor.png)

### The Recipe Book

- **One row per recipe, newest first** (the one just imported or changed is usually the next one brewed), with FIND A RECIPE above. FIND looks in names, where a recipe came from, step names and boil additions, so "citra" finds every recipe with Citra.
- **The numbers that tell recipes apart sit in fixed columns**: steps, mash temperatures, boil minutes and when it last changed. So v3, v4 and v5 line up, and their differences show by eye.
- **Each row ends in LOAD.** The recipe on Brew Day has no LOAD. Its row says what it is doing instead, in Brew Day's own words: READY TO START · STEP 1 OF 8, RUNNING · STEP 3 OF 8 (with a green lamp), STOPPED · STEP 3 OF 8, or FINISHED.
- **Tap a row** to open the recipe on the left. **+ NEW** writes one. **IMPORT** brings one in.

### Choosing the recipe to brew: LOAD

LOAD has the same rules everywhere: on a book row, at the top of an open recipe, and in Brew Day's own list.

1. **One tap** when nothing is loaded, or the loaded recipe hasn't begun or has finished, and the Recipe Book has it. The recipe it replaces stays in the Recipe Book. The button says LOADING… while CraftBeerPi answers, the row then says READY TO START, and the event line says "Craftbeerpi Test Recipe v4 loaded · confirmed".
2. **It asks first** once a brew has begun but no step is running (stopped, failed, or the boil waiting for you), because CraftBeerPi then forgets how far the brew got. It asks in place, as Brew Day's RESET does: "Load Craftbeerpi Test Recipe v4 in place of Craftbeerpi Test Recipe v5? It stopped at step 3, Saccharification, after 16 of its 40 min. CraftBeerPi forgets which steps are done. Kettles, pumps and timers stay as they are." The answers are LOAD INSTEAD and STAY AT STEP 3, and neither is the default.
3. **It asks first, too, when the recipe it would replace isn't in the Recipe Book**: steps built on Brew Steps, or a recipe whose book copy was deleted. Replaced, they'd be gone for good. "Load Craftbeerpi Test Recipe v4 in place of Rye Pale Ale? Rye Pale Ale isn't in the Recipe Book, so it can't be loaded again. SAVE TO BOOK on Brew Steps keeps it. Kettles, pumps and timers stay as they are." The answers are LOAD INSTEAD and DON'T LOAD. It's rare, so it won't become a habit. Brew Day's LOAD and UNLOAD ask the same way.
4. **Greyed while a step runs**, and tapped, it says why, in brewing words: "Craftbeerpi Test Recipe v5 is running: Saccharification, 23:41 left. Stop it on Brew Day first." Overnight, a BrewStart waiting for its time counts as running: "BrewStart is waiting to have the HLT at 152 °F by 6:35 PM." One that is heating, as one with no time is from START, says "BrewStart is heating the HLT to 160.6 °F."

**If CraftBeerPi refuses anyway,** because a step started on another screen just before the press, nothing changes: from CraftBeerPi 4.7.7.post51 it refuses to load while a step runs. LOADING… ends, LOAD turns grey, and CraftBeerPi's own sentence shows under it for six seconds: "Saccharification is running. Stop it before loading another recipe." It looks like the moment *LOAD while a step runs*, in CraftBeerPi's words. UNLOAD on Brew Steps works the same way: "Saccharification is running. Stop it before unloading the recipe." (CraftBeerPi 4.7.7.post58's words).

![LOAD over a stopped brew asks first](pictures/02-ask-monitor.png)

**On Brew Day** (Brew Day's design, agreed): while a recipe is loaded and not begun, its column offers **OTHER RECIPE**. That opens the five newest recipes, in the same rows, with LOAD, then ALL RECIPES (this page) and CLOSE. Once you LOAD one, the column becomes that recipe, ready to start. After a brew finishes, Brew Day goes back to "No recipe running", with every recipe and LOAD. Mid-brew, Brew Day offers no swap; that is the Recipe Book's question above.

### Importing

IMPORT opens on the right, in three parts:

- **From a file:** drop the file, or CHOOSE FILE. That's a BeerXML file from BeerSmith or most brewing programs, an MMuM file, or a Kleiner Brauhelfer database. Its recipes are listed straight away, with no page reload, each with IMPORT. Once you have chosen a file, its recipes' IMPORT buttons are blue and CHOOSE FILE is grey, so the blue button is always the next thing to press. A recipe you have imported goes grey, as IMPORT AGAIN. When every recipe in the file has been imported, CHOOSE FILE is blue again. The last file sent stays listed, so after changing a setting you can import again without sending it again; its IMPORT buttons stay grey, since you didn't just choose it. A line says how to export from BeerSmith.
- **From Brewfather:** if your Brewfather user ID and API key are in Settings, your Brewfather recipes are listed A to Z, with FIND and REFRESH LIST. Today's "50 at a time" page picker goes. If they aren't set, a line says where to set them.
- **Imports use these settings:** the mash tun, the boil kettle, the boil and whirlpool temperatures, the sparge step, and whether mash in and mash out are added. These are the things a recipe file can't say. The whirlpool temperature matters most, because a BeerXML file never gives one. On a HERMS brewery the list ends with **Heat strike water**: "Added as step 1: a recipe file never has the step that heats the strike water." Its setting is AddStrikeWaterStep, Yes to start with.

**IMPORT only adds the recipe to the Recipe Book. It no longer changes Brew Day.** So an import can never replace a brew. The result shows in place: "Imported Craftbeerpi Test Recipe v6. It's in your Recipe Book, at the top. CraftBeerPi added Heat strike water as step 1. Check its steps on the left before you brew it." CraftBeerPi's own notice, on the event line, says so too: "…Kept in your Recipe Book. It starts with Heat strike water, a BrewStart on the HLT: set its time on Brew Day." The new recipe opens on the left so you can check its steps, and its row is there with LOAD, so going from import to brewing costs one tap more than today.

Importing a BeerXML recipe whose name the book has asks first, before anything changes: UPDATE that recipe, or ADD AS A NEW RECIPE (decision 12). A recipe from another file imported again under the same name replaces the earlier import, never a recipe you've changed or saved here. CraftBeerPi's warnings show in place too, as well as in the title bar. For example: "This recipe has 7 boil additions, but the boil step can remind you of only six." A refusal says why in CraftBeerPi's words, with SETTINGS beside it.

![Imported: Heat strike water added as step 1, and CraftBeerPi's warning](pictures/09-imported-monitor.png)

### Changing a recipe (the steps editor)

EDIT, or a tap on any step, opens the recipe's settings on the right. The steps on the left become its index, as Settings' groups are: tap one to jump to it, and the one in view is marked in blue.

- **Two copies, said plainly.** The Recipe Book keeps recipes. LOAD copies one onto Brew Day. Changing a recipe in the book changes the book's copy, and the page says so at the top ("The Recipe Book's copy. Brew Day's isn't changed."). Brew Steps changes Brew Day's copy.
- **One SAVE, with UNDO, as on Settings and Hardware.** A changed setting turns blue and says what it was, with its own UNDO. The step on the left is tagged CHANGED, NEW, MOVED or REMOVED. SAVE says how many changes it will save. Leaving with changes asks: SAVE AND GO, GO WITHOUT SAVING, or STAY.
- **Each setting in plain words**, with one line on what it does and CraftBeerPi's name underneath. For example, "Minutes · Counted once the mash is at temperature · Timer", or "Switch AUTO on · No: nothing heats for it, and you run the vessel by hand · AutoMode". Settings come in groups, such as a mash in's "When the water is ready".
- **The boil's additions** are one line each: minutes left and what to add, with REMOVE. + ADDITION stops at six, because the boil step has six reminders, and says so.
- **+ STEP** lists the kinds of step in brewing order (Before the brew, Mash, Sparge, Boil, After the boil, Any time), each with what it does and where it will go: "Goes in as step 4, before Mash Out". A new step goes where its kind belongs in a brew, so it rarely needs moving (below). It starts with CraftBeerPi's own defaults for its kind (AUTO on, its vessel chosen), so it heats as it should. MOVE and REMOVE STEP sit on each step.
- **Delete** is last, apart from everything else, and asks first: "Delete Craftbeerpi Test Recipe v3 from the Recipe Book? This can't be undone."
- **Saved while it's on Brew Day.** If you change the recipe that's loaded and not begun, the page says Brew Day still has the older copy, with **LOAD AGAIN**. Once a brew has begun, it says the change is for next time.

![Changing a recipe: three changes, the step in view marked on the left](pictures/04-edit-monitor.png)

### Moving a step

**MOVE, then PUT IT HERE.** MOVE is on each step's settings. The step is marked MOVING, and PUT IT HERE fills every place it can go, each saying where the step will land ("as step 1"). One tap there puts it. FIRST and LAST sit over the steps for the long moves, which are the usual ones, so taking BrewStart from step 9 to step 1 is two taps with no scrolling.

- CANCEL, Escape, or any other button leaves the step where it was.
- While a step is being moved, only the places between the steps answer a tap, so a tap can't open another step by mistake. The bar over the steps says what is moving.
- The step then says MOVED, and its settings say where it was. SAVE keeps it; UNDO puts it back.
- On a phone, MOVE goes to the list of steps, and its bar stays at the top of the screen while the list scrolls.
- On Brew Steps, a step that has begun (done, running, stopped or failed) stays where it ran, and nothing goes above it, because CraftBeerPi runs the steps still to come in order. A step still to come that sits above one that has begun stays where it is too: "Saccharification has begun, so the steps above it stay where they are."
- **If a step starts on another screen** while a move or a new step above it isn't saved yet, the page says so, and SAVE waits: "MashIn has begun, so BrewStart can't go above it now. MOVE it below MashIn, or remove it." If SAVE reaches CraftBeerPi first, CraftBeerPi refuses the new order (from 4.7.7.post58) and keeps the one it had. SAVING… ends, and CraftBeerPi's own sentence shows under SAVE for six seconds: "MashIn has begun, so it can't move, and no step can go above it." The move stays on screen, not saved, to put right.

**Where each kind of step goes when it's added:** BrewStart first. Mash in before the first rest. A mash rest before the mash out, or after the last rest. The sparge after the mash. The boil after the sparge. The whirlpool after the boil. Cool down last. A message, a wait or a switch can't be placed by its kind, so it goes after the step you had open, or last.

![Moving a step: today, then MOVE, then moved](pictures/34-compare-moving-monitor.png)

### Heat strike water, step 1

On a HERMS brewery every recipe starts with **Heat strike water**: a BrewStart, the step that heats the HLT's water and holds it until NEXT. A recipe file never has one, so CraftBeerPi puts it in (decision 21):

- **Every import** puts it first, and the import's result says so: "CraftBeerPi added Heat strike water as step 1."
- **LOAD** puts it first in Brew Day's copy of a recipe with nothing heating its strike water (no BrewStart, and no MashIn on the HLT), and says so: "Craftbeerpi Test Recipe v4 loaded, with Heat strike water added as step 1". The Recipe Book's copy is left as it is, so its column says "On Brew Day, with Heat strike water added": that's why it counts one step more than it lists.
- **The Recipe Book's recipes** get it once, when CraftBeerPi is updated, and CraftBeerPi keeps a copy of the book from before.
- **+ Heat strike water** is for a recipe that still has none: one you took it out of, say. A dashed line over step 1 offers it, with "BrewStart · heats when the step starts · goes in as step 1" under its name, in the Recipe Book, and on Brew Steps until a brew begins. One tap puts it in as step 1 and opens its settings at **When**, the focus in the time box. A BrewStart from + STEP is named Heat strike water too. While a removed one waits for SAVE, + isn't offered: UNDO brings it back.

However it gets there, it's filled in the same way:

- **From the recipe:** its Strike temperature is the recipe's strike, 165.0 °F for Goldilocks Pale Ale, else the rest of its MashIn (decision 17). The HLT heats a little under it (decision 22). Its HLT water is what the recipe needs, never typed, and its row in the list says it as the HLT's: "HLT 17.7 gal". For Goldilocks Pale Ale that's 17.7 gal: 12.2 gal before the boil, plus 2.5 gal the grain keeps (21 lb at 0.12 gal/lb), plus the 3.0 gal the HLT keeps over its element and coil. v5's file asks for more than the HLT holds, from a mistake made when it was created, and the page says so. See [The HLT's water](#the-hlts-water).
- **From the rig:** Ready by, plus the HLT, its element's watts and the Campden choice, from the newest BrewStart CraftBeerPi has. + Heat strike water's note says where the HLT, the element and the water came from.
- **No time, unless you set one** ([decision 24](#no-time-means-it-heats-when-the-step-starts-5-dec)). With no time it heats as soon as its step starts, and holds the water until NEXT. The step's row says "160.6 °F · heats when the step starts · HLT 17.7 gal", and under When: "With no time, it heats as soon as the step starts." Nothing is needed, and SAVE waits for nothing.
  - **On Brew Steps,** type a time to have the water hot by then, or to start heating then. With no time there's no day either, so the day shows TOMORROW from noon by CraftBeerPi's clock (the night before) and TODAY before, and SAVE keeps that day with the time. **CLEAR TIME**, beside a time, drops it in one tap. SAVE sends it, and UNDO puts it back.
  - **In the Recipe Book** there's no time to set. When is one line: "With no time, it heats as soon as the step starts. A time is set for each brew, on Brew Day or Brew Steps."
- **The time in words,** worked out as BrewStart works it out, and said as Brew Day's BrewStart box says it, with how long that is: "With START pressed today, the HLT's water is hot by 7:00 AM tomorrow, Mon 23 Nov: in 10 h 20 min." On a simulator it adds the real time: "…: in 17 h 44 min, about 35 real minutes at 30×." A time that has passed isn't an error: "7:00 AM today has passed, so it heats as soon as the step starts. Choose TOMORROW to have it ready tomorrow."
- **The time box** takes "7", "7:30" or "730", with AM and PM beside it, as a phone's number keys have no letters. "7 pm" or "19" works too. The sentence under it says how long until then, so 7 PM by mistake reads "in 22 h 20 min", not "in 10 h 20 min". An empty box is plainly empty: an example time in it would look like a time already set. The help line beside it says how to type one.
- **On a simulator** running faster than real time, or on another date, the When settings start with what its clock says: "CRAFTBEERPI'S CLOCK · MON 23 NOV, 1:16 PM · 30× SPEED". Today and Tomorrow are its days, not the PC's. Change the speed and CraftBeerPi puts its clock back to the real time, and the page redraws.
- **Only the settings that apply show:** the date for DATE; the element's watts only with Ready by and a time still to come, which plans the heating from them; and the notice before heating only with a time still to come. They're grouped under When, The water, and The HLT and the notice, or just The HLT without the notice. Then (move on or wait) is gone: BrewStart never moves on by itself (decision 16).

![Step 1, Heat strike water, opened from the list the night before: no time, so it heats when the step starts](pictures/27-brewstart-added-monitor.png)

Its time set: [`28`](pictures/28-brewstart-time-set-monitor.png), and on a phone, [`31`](pictures/31-brewstart-phone.png). A time saved, with CLEAR TIME: [`58`](pictures/58-clear-time-monitor.png). Beside today's pages: [`35`](pictures/35-compare-adding-brewstart-monitor.png), and on a phone, [`36`](pictures/36-compare-phone.png).

**On Brew Day, the night before,** the time is quicker still to set, without opening a recipe at all: BrewStart's row opens its box, and a recipe without BrewStart gets the same + Heat strike water row ([agreed](#agreed-with-brew-days-design), item 11). On brew day itself, Brew Day's held START NOW starts the brew at once, with the strike water heating straight away (Brew Day's design).

### The HLT's water

BrewStart's Water is all the water in the HLT: the strike and sparge water, and the least the HLT keeps over its element and coil. You asked for it not to be typed. Heat strike water gets it in this order, however it's put in, and so does a BrewStart added on Brew Day:

1. **What the recipe needs**, worked out from its BeerSmith file: the volume before the boil (`BOIL_SIZE`), less anything topped up in the kettle (`TOP_UP_KETTLE`), plus what the grain keeps, plus what's lost under the mash (`LAUTER_DEADSPACE`), plus the least the HLT keeps over its element and coil. Every figure is BeerSmith's own except the last two. A BeerXML file has no field for what the grain keeps, so it comes from a new setting, Grain absorption, 0.12 gal/lb to start with. The HLT's least is CraftBeerPi's: the least water set for the HLT on the Hardware page, else 15% of its capacity, else 3 gal. For Goldilocks Pale Ale, a 10 gal batch set up for this brewery: 12.21 gal + 21 lb × 0.12 gal/lb + 0 + 3.0 gal = **17.7 gal**, in a 20 gal HLT. That's the strike water (8.64 gal), about 6.1 gal of sparge water, and 3.0 gal left in the HLT at the end. Its brew sheet rounds it up to 18.0 gal, which leaves 3.3 gal. For v5 the same sum comes to 28.4 gal, more than the HLT holds (below).
2. **Else the water of a brew that was brewed**: the newest past brew in CraftBeerPi's logs and BrewScribe that recorded the HLT's water, named in the note, and taken as it was: it already held the HLT's least. Never a recipe that was only loaded or kept in the book. This is for a recipe from MMuM, Kleiner Brauhelfer or Brewfather, one written here, or one without BeerSmith's mash figures (decision 13).
3. **Else nothing**: the water is left blank for you to give, and the note says so.

The note in + Heat strike water's settings says which it is, with the sum. For Goldilocks Pale Ale: "The water, 17.7 gal, is what this recipe needs, worked out from the recipe file: 12.2 gal before the boil, 2.5 gal the grain keeps (Grain absorption in Settings, 0.12 gal/lb), and 3.0 gal the HLT keeps over its element and coil (15% of its 20 gal capacity, until its least water is set on the Hardware page)."

**How far to trust it.** The parts BeerSmith exports are its own figures, so the sum is as good as your equipment profile. What the grain keeps is the guess: 0.02 gal/lb either way is 0.4 gal for v5's 20 lb. A little over is the safe side for everything that reads the figure. Ready by starts heating a little early, and the Campden dose is a little generous.

**What it can't know.** Water in the HERMS coil and hoses isn't in the file, and the HLT's least is only as right as the Hardware page: its least water, once set there, is better than 15% of its capacity.

**More than the HLT holds.** v5's file asks for 23.0 gal before the boil, a mistake made when the recipe was created, as you've said. So v5 comes to 28.4 gal (25.4 gal even before the least), and the simulator's HLT holds 20 gal. The HLT water's row says so in Brew Day's words, in the note colour, and nothing is refused for it: "28.4 gal is more than the HLT holds: 20 gal, on the Hardware page." That line is how a mistake like v5's shows before brew day. The night-before pictures use Goldilocks Pale Ale, set up for your rig, so they have no such line. The figure is still what the recipe asks for: change it here to what you put in.


### Brew Steps

The same page shape, for **Brew Day's copy**: the loaded recipe on the left as Brew Day shows it, with ✓ DONE and a running step's time left, and its settings on the right.

- Changes here are for this brew, with SAVE and UNDO. **SAVE TO BOOK** keeps them for next time. It asks whether to **replace the book's copy** it was loaded from, or **save as a new recipe** under a name you give.
- **The book keeps the recipe, not this brew.** Three things Brew Day sets for one brew go into the book as the recipe had them: BrewStart's time, as none, so it heats as soon as its step starts ([decision 24](#no-time-means-it-heats-when-the-step-starts-5-dec)); the strike, where Brew Day raised or lowered it for tonight's grain (RAISE STRIKE or LOWER STRIKE), since each brew's grain is different; and no grain temperature, as tonight's grain belongs to the brew. This brew keeps all three (change 8).
- A running step's settings are greyed, with the reason: CraftBeerPi doesn't change a step while it runs. A finished step says a change counts only after a reset to step 1.
- **UNLOAD** follows LOAD's rules, and Brew Day goes back to brewing by hand. It asks in Brew Day's own words for its UNLOAD: "Unload the recipe and brew by hand? CraftBeerPi forgets it stopped at step 3, Saccharification, after 16 of its 40 min. The Recipe Book keeps the recipe. Kettles, pumps and timers stay as they are." (UNLOAD / STAY AT STEP 3), and for a recipe the Recipe Book doesn't have, before it begins too: "Unload the recipe and brew by hand? It isn't in the Recipe Book, so it can't be loaded again. Kettles, pumps and timers stay as they are." (UNLOAD / DON'T UNLOAD). The event line says "Craftbeerpi Test Recipe v5 unloaded: Brew Day is brewing by hand".
- **No START, NEXT, STOP or RESET here any more.** They're on Brew Day, where START is held for a second. BREW DAY takes you there.

![Brew Steps while a step runs](pictures/11-brew-steps-running-monitor.png)

### On a laptop, a tablet and a phone

- **A laptop (1366 wide) or larger:** one screen. The steps and the right-hand side scroll on their own.
- **900 to 1179 px:** still side by side. The page scrolls and the recipe stays in view beside it.
- **899 px and narrower:** one thing at a time. First the book, then a recipe, then one step's settings, each with the way back at its top.
- **A phone** does everything a monitor does, with SAVE on a bar above the tabs.

Pictures: [`13-book-laptop`](pictures/13-book-laptop.png), [`14-edit-tablet`](pictures/14-edit-tablet.png), [`15-book-phone`](pictures/15-book-phone.png), [`16-recipe-phone`](pictures/16-recipe-phone.png), [`17-ask-phone`](pictures/17-ask-phone.png), [`18-step-phone`](pictures/18-step-phone.png).

## Moving a step and adding BrewStart: the options I weighed

"Web page" means only the web page changes. "CraftBeerPi" means the server changes too. The Recipe Book's copy of a recipe is saved whole in one go, so anything there is web page only.

**Moving a step**

| Way | Good and bad | Cost |
|---|---|---|
| **Today's arrows**, one place per press | Nothing new to learn. But one press, and one save, per place, and the arrow moves under your finger. | None |
| **Arrows that stay put**: the list scrolls so the arrow stays under your finger | A cheap fix to the hunting. Still 8 presses for BrewStart in v5. | Web page |
| **MOVE, then PUT IT HERE**, with FIRST and LAST (recommended) | Two taps for any distance. The same with a finger, a mouse or a keyboard, on a monitor or a phone, with nothing to hold or drag. While a step is moving, the other steps can't be opened. The bar and the marked step show that, and any other button ends the move. | Web page; on Brew Steps, change 5 below |
| **Drag a step** to its place | Familiar from phones and computers. But hard with wet hands on a touch screen, a drag fights with scrolling a long list, and drops land in the wrong place. A tap-only way is needed anyway, and that is PUT IT HERE. | Web page, the most code |
| **Type its number** | Exact, and quick with a keyboard. But you work the number out first, and on-screen keyboards make it slow. | Web page |
| **TO TOP and TO BOTTOM** on every step | BrewStart in one tap. Nothing in between, though, and two more look-alike buttons on every step. Kept as FIRST and LAST, shown only while moving. | Web page |
| **New steps go where their kind belongs** (recommended) | Most moves today come from + putting every step last. BrewStart, mash in, a rest, the sparge, the boil and the whirlpool land in place. A message, wait or switch goes after the step you had open. | Web page; on Brew Steps, change 6 below |

**Adding BrewStart first**

| Way | Good and bad | Cost |
|---|---|---|
| **+ BrewStart over step 1**, filled in, the time left for you (recommended) | Offered where you are, on any recipe without one. Nothing to move, and only the time to set. One more quiet line on such recipes. | Web page; on Brew Steps, change 6 below |
| **A time on Brew Day the night before** (recommended: Brew Day's screen) | In Brew Day's strike water box, on a recipe loaded and not begun: "HOT BY 7:00 AM tomorrow · CHANGE", or SET A TIME when there's no BrewStart, which adds one as step 1. The most direct: you're on Brew Day then anyway, the box already sets BrewStart's water and grain temperature, and the recipe in the book keeps no stale time. The time is for this brew only; SAVE TO BOOK keeps the time of day, with the day as Tomorrow. | Brew Day page, and change 6 below |
| **+ STEP puts BrewStart first** | No moving, but the whole + STEP list and its form. | Part of "new steps go where their kind belongs" |
| **Every import adds BrewStart**, as it adds mash in and mash out, with a switch in Settings | No tap at all. But every imported recipe gets a heating plan, wanted or not. Its time would be a fixed one from Settings, and Tomorrow, with START pressed after midnight, aims a day late. Not now; easy to add later. | CraftBeerPi: the import and a setting |
| **LOAD asks "Add BrewStart?"** | A question at every LOAD soon becomes a habit, and most loads wouldn't want it. Not recommended. | Web page |

**What I recommend:** new steps go where their kind belongs; MOVE, then PUT IT HERE, with FIRST and LAST; and + BrewStart over step 1, filled in, with the time left for you. And setting the time on Brew Day the night before too. That would be the shortest way of all, and a recipe would never need BrewStart in the book.

**Since 2 Dec** every import adds it after all, named Heat strike water: with no switch in Settings, and with its time left blank rather than fixed (decision 21). The + line stays for a recipe without it. Since 5 Dec, with no time it heats as soon as its step starts (decision 24).

Why not dragging: on a touch screen, NN/g advises dragging only when people expect it and there's no cheaper way, such as choosing from a list or cut and paste, and WCAG 2.5.7 asks for a tap-only way anyway. PUT IT HERE is that tap-only way, and it's as quick as a drag.

## Agreed with Brew Day's design

1. One word, LOAD, and one row look on both screens: Brew Day's own recipe-book row.
2. The loaded recipe's row uses Brew Day's status words in capitals, plus FINISHED.
3. Brew Day offers another recipe (OTHER RECIPE) only where LOAD is one tap: a recipe loaded and not begun. Where it goes in Brew Day's column waits on the column rework you asked for.
4. After LOAD on Brew Day, the column becomes the new recipe. A refusal shows its reason under the list.
5. Import only adds to the book, and its page ends on the new recipe's row, with LOAD.
6. A greyed LOAD names what is running, in brewing words.
7. A known limit, with no question for it: LOAD on a recipe not begun drops changes made to its brew steps since loading. Examples are BrewStart's ready-by time, the water and grain temperature, and a strike adjusted for the grain on Brew Day. Pressing START protects them, because BrewStart then counts as running. A question every time would become a habit.
8. UNLOAD asks in the same words on both screens (Brew Steps, above), and its line in the event log is the same: "… unloaded: Brew Day is brewing by hand". On Brew Day it's a quiet button at the end of the status line.
9. LOAD and UNLOAD ask before replacing a recipe the Recipe Book doesn't have, on both screens (LOAD's rule 3).
10. Both screens write Brew Day, Brew Steps and Recipe Book with capitals, as Brew Day's own notes do, so the event log, which every screen shares, spells them one way.
11. Setting BrewStart's time on Brew Day the night before is Brew Day's. Tapping BrewStart's row opens its box, which leads with READY BY: a time, and TODAY or TOMORROW with the date. A recipe without BrewStart gets the same row as here above step 1, "+ Heat strike water" since 2 Dec, and SET adds it as step 1, named Heat strike water and filled in by the same rules. It asked where the grain is tonight, too. It doesn't any more: the boil kettle's probe always stands for the grain, and nothing types it. Where the grain would put the mash more than 2 °F under the rest or 0.5 °F over it, a grain line under BrewStart's row says so before the water moves, with RAISE STRIKE or LOWER STRIKE (decided 2 Dec, its words 3 Dec).
12. A BrewStart's day goes with its time, on both screens (5 Dec, with item 17). With no time it has no day. A time set where there's no day takes TOMORROW from noon by CraftBeerPi's clock, the one the title bar shows, and TODAY before. Brew Day writes it as a date, so a START pressed after midnight still means the same morning.
13. SAVE TO BOOK keeps the recipe, not this brew (changes 8 and 14): BrewStart with no time or day, a strike adjusted for the grain as the recipe had it, and no grain temperature.
14. Times of day follow Brew Day's Twelve-Hour Rule, in its DESIGN.md: "7:00 AM", "11:15:40 PM", by CLOCK_FORMAT, with saved times kept 24-hour. Typed times are read the same way on both screens, with AM and PM as two buttons beside the time.
15. On a simulator, BrewStart's When settings show CraftBeerPi's clock in the words of Brew Day's BrewStart box ("CRAFTBEERPI'S CLOCK · MON 23 NOV, 1:16 PM · 30× SPEED"), and the time in words adds the real time ("about 35 real minutes at 30×").
16. Where BrewScribe isn't installed, no screen names it (4 Dec, from Brew Day's BrewScribe check). CraftBeerPi says whether BrewScribe loaded, and the BREWSCRIBE tab goes, as on Brew Day. The recipe's Name help then says "As the Recipe Book and Brew Day show it.", and a step's "As Brew Day and the event line show it." With BrewScribe, both are as before.
17. **No time means it heats when the step starts** (5 Dec; [decision 24](#no-time-means-it-heats-when-the-step-starts-5-dec)): the same words on both screens. A step's row says "160.6 °F · heats when the step starts · HLT 17.7 gal" with no time, or with a time that has passed; with a time still to come, as before. The line by the time, in the plain note colour, says "With no time, it heats as soon as the step starts." A time that has passed: "7:00 AM today has passed, so it heats as soon as the step starts. Choose TOMORROW to have it ready tomorrow." (with Start at, "Choose TOMORROW to start heating at 5:30 AM tomorrow."). The element's watts show only with Ready by and a time still to come. While BrewStart waits for its time, heating now asks first, with HEAT NOW held. The quick way to start now is Brew Day's held START NOW; Brew Steps, which has no START, has CLEAR TIME. The book's one-time fix says "In 9, BrewStart heats as soon as its step starts."

## Decided (22 Nov)

Chosen, all as recommended:

1. **Layout:** the recipe on the left, as Brew Day shows it, with the book or its settings on the right. The other two layouts stay as pictures only.
2. **An import no longer loads the recipe onto Brew Day.** It goes into the Recipe Book, and LOAD puts it on Brew Day.
3. **START, NEXT, STOP and RESET leave Brew Steps.** They're on Brew Day, where START is held for a second.
4. **The plain names** for the kinds of step, as in the table under "Your naming question".
5. **Moving a step:** MOVE, then PUT IT HERE, with FIRST and LAST. No dragging.
6. **Ready by** ("I will use ready by"). A new BrewStart starts on Ready by, and Start at is the second choice. BrewStart 1.2.0.post9 starts its own form on Ready by too. A step saved with no Timing still runs as Start at, so the page shows it as Start at.
7. **Both:** + BrewStart in a recipe, and the time set on Brew Day the night before (Brew Day's design). Imports didn't add BrewStart; since 2 Dec they do, as Heat strike water (decision 21).
8. **The HLT's water stays BrewStart's water volume, but you don't type it** ("Yes - but consider more streamlined options with less clicks required. BrewStart could/should inherit this value from somewhere else."). A new BrewStart gets the water the recipe needs, worked out from its BeerSmith file, else the last brew's figure. See [The HLT's water](#the-hlts-water).

Later that night you asked for two more:

9. **Times of day in 12-hour** ("I don't like the 24h time. Change the BrewStart to use 12-hr time."), everywhere CraftBeerPi shows a time of day: 7:00 AM, 11:15 PM. A new CraftBeerPi setting, CLOCK_FORMAT, keeps 24-hour possible. Times are still saved in 24-hour, so recipes and the rig keep working.
10. **On a simulator, setting BrewStart's time shows the simulator's clock** ("When sim_time_scale is not 1, setting brewStart ready by time needs to show current sim date/time and the current timescale."). And changing the speed puts the simulator's clock back to the real date and time ("Whenever I change the timescale, the simtime date and time need to reset to actual"), which is CraftBeerPi's part.

A recipe without mash figures from its BeerSmith file only misses what they would add; nothing waits for them:

11. **The Recipe Book says which recipes have no mash figures.** A recipe whose basic data has no `mash_numbers` (imported before they were kept, imported from another program, or written here) has a quiet line on its book row and in its column. One imported from BeerXML says "No mash figures: import the recipe's BeerSmith file again to add them."; any other, "No mash figures: they come only from a BeerSmith file." It is a note, not a warning: the recipe loads and brews as before. Figures typed for a recipe without them (in the recipe editor, or before 2 Dec in Brew Day's strike water box) are kept with it and used, but they aren't the file's, so the note stays. A new BrewStart's note says so too: "this recipe has no mash figures to work it out from, only the mash water typed for it"; where a typed grain weight goes into the water worked out, it says "worked out from the recipe file and its grain weight typed for it".
12. **Importing a BeerXML recipe whose name the book has asks first: UPDATE or ADD AS A NEW RECIPE.** The question opens in the recipe's import row before anything changes. Neither answer is the default; CANCEL, or Escape, imports nothing. Names match as CraftBeerPi matches them, whatever the accents, capitals or spaces.
    - **UPDATE "<name>"** brings that book recipe up to date with the file. A recipe changed here (saved in the book, kept with SAVE TO BOOK, copied, or written here) keeps every step, its name, author and notes, and gains the file's mash figures and the file; it stays your own, so a later import never overwrites it. A recipe still as an earlier import left it takes the file's steps too, since nothing in it was changed. Where several recipes share the name, each has its own UPDATE, with when it was changed or imported.
    - **If that recipe is the one on Brew Day**, UPDATE gives Brew Day's copy the mash figures and the file at once. Nothing is loaded again, and no step, its status or its settings change, so it works while a step runs or BrewStart waits overnight. Brew Day's copy still counts as the book's, so LOAD AGAIN isn't offered for figures it already has.
    - **ADD AS A NEW RECIPE** keeps the import as a recipe of its own beside the others, replacing none.
    - CraftBeerPi does the update: `POST /upload/xml` with `"update": <book file>` or `"new": true` (4.7.7.post72). The answer adds `"updated": true`, `"steps": "kept"` or `"file"`, and `"loaded"`. A refusal (the recipe deleted on another screen, another name, a file that isn't BeerXML) says why and ends "Nothing was changed in the Recipe Book." An older CraftBeerPi isn't asked: the import replaces an earlier import as before.
    - Files from MMuM, Kleiner Brauhelfer and Brewfather bring no mash figures, so they import as before, without the question.
13. **A new BrewStart's water, on Brew Steps and in the Recipe Book:** what the recipe needs, worked out from its BeerSmith figures; else the water of the newest past brew that was brewed and recorded the HLT's water (CraftBeerPi's past brews in the logs and BrewScribe, `GET /figures/`), its note naming that brew and its day; never the water of a recipe that was only loaded or kept in the book. With neither, the water is left blank for you to give, and the note says so. + Heat strike water waits, greyed, while CraftBeerPi's past brews come. Its HLT, element and Campden choice still come from the newest BrewStart CraftBeerPi has: they belong to the rig, not to a recipe.
14. **Brew Steps shows the recipe's author and its notes** under its name, read-only, in the column's quieter type. They are changed in the Recipe Book, under Name and notes.
15. **The recipe's mash water and grain weight are changed in the recipe editor too**, on Brew Steps for the loaded recipe and in the Recipe Book for a book recipe. They are one pair of figures, the recipe's mash figures (`mash_numbers`' `infuse_l` and `grain_kg`), from its BeerSmith file's import or typed here. Since 2 Dec each is an ordinary setting: "Mash water and grain weight: the same. Just the figures."
    - **Where they are:** on BrewStart's plate, under The water, right after its HLT water (BrewStart's Volume, called **HLT water**: all the water in the HLT, the strike and sparge water and the least the HLT keeps). **Mash water** is the strike water that goes to the mash tun, not the sparge; **Grain weight** is the recipe's grain bill. Under the HLT water's box is where its water goes, as figures that add up to it: MASH WATER 8.64 gal; SPARGE 6.06 gal, what's left, which is what the sparge can use; HLT KEEPS 3.00 gal, over the element and coil. With too little water, SPARGE gives no figure under 0: it says none, and how far short, in the note colour ("none, 1.64 gal short" for 10 gal). A recipe without BrewStart has them on the MashIn that heats the strike water on the HLT, else on the mash tun's MashIn. Every other MashIn says where they are: "The grain weight (21 lb) and the mash water (8.64 gal) are set under Heat strike water, step 1."
    - **Just the figures:** a box each, with its unit. A change turns the row blue with "was" and UNDO, as any setting does. Nothing says where a figure came from, and there's no button back to the file's figure. To change the recipe's figures for good, change the recipe in BeerSmith and import it again (UPDATE, decision 12). The ratio box beside the mash water, and the line under it ("8.26 gal · 1.5 qt/lb for 20 lb"), went too, as "1.5 qt/lb" went from Brew Day's MashIn row.
    - **What needs a look is said, never refused,** under the mash water in the note colour: a ratio few mashes take, "3.23 qt/lb is unusual: most mashes take 0.75 to 3 qt/lb. Is that the mash water alone, not all the HLT's water?" Mash water the HLT can't spare shows once, under the HLT water, as SPARGE none and how far short.
    - **SAVE:** on Brew Steps, CraftBeerPi takes the change at once, after the steps' changes; it works while BrewStart waits for its time or heats the water. In the Recipe Book, the change goes into the book recipe's file with the rest. Either way CraftBeerPi keeps the file's own figure aside, as MashIn's pre-heat is worked out from it. The Recipe Book's save keeps every part of a recipe the editor doesn't send.
    - **One copy:** a MashIn's own Grain_Kg and Mash_Water aren't shown as figures of their own any more. CraftBeerPi's MashIn works its strike out from the recipe's figures where the recipe has them, and from its own only where the recipe has none; and a figure saved clears the copy of each MashIn still to come, so no second copy can disagree. A MashIn's own grain weight, where the recipe has none, shows as the recipe's figure.
    - **A suggestion where the recipe has none:** the box is left empty, with the suggestion in grey in it and under it, saying where it came from, and **USE** with the figure puts it in, a change SAVE keeps; nothing is put in by itself. From, the first that has it: the recipe's own kept BeerSmith file ("8.26 gal suggested, from the recipe's BeerSmith file."); another Recipe Book recipe of the same name whose grain bill is within 2% of this one's ("from Test Recipe v5 imported Sat 21 Nov"); for the mash water, the recipe's mash ratio in the kept file times the grain weight ("1.5 qt/lb × 20 lb, the recipe's mash ratio"). With none, no suggestion.

BrewStart heats the strike water and holds it, and nothing moves on without you:

16. **Both timings heat the HLT and hold the water until NEXT** ("Start At means begin heating the strike water at that time. Ready by means have the strike water heated by that time. For both situations, I don't want to proceed until I am present"). Ready by: hot by the time, heating starting as early as it needs to. Start at: heating starts at the time. Either way BrewStart holds the water and asks "Hot at 160.6 °F. Move it to the Mash Tun, connect the hoses, then NEXT." (what the HLT heats to, decision 22), and only NEXT moves on (BrewStart 1.3.0.post7). The choice stays on Brew Steps, in the Recipe Book and in Brew Day's BrewStart box, each saying what it means and that the water is held until NEXT. Then (AutoNext) is gone: nothing reads it, so it isn't shown or written. A BrewStart saved with no Timing shows, and runs, as Ready by; a saved Start at stays Start at, now heating. The editors write only what you choose: a blank Timing stays blank until you pick one. The HLT pump may still run while the water heats and holds, as HLT_PUMP_WITH_HEAT has it.

### The strike (decided 2 Dec)

> "strike changes look good" · "Yes, draw and build it"

On a brew day the strike needs one thing from you: to adjust it when the grain is much colder or warmer than the recipe assumed, which Brew Day's grain line under BrewStart's row offers (RAISE STRIKE or LOWER STRIKE). Everything else comes from the recipe. So these pages show the recipe's figures as ordinary settings, with nothing about where they came from. Ready to build:

17. **BrewStart's Strike temperature is the recipe's strike, an ordinary setting.** BrewStart heats the HLT's water by it (Ready_Temp): since 3 Dec a little under it, by CraftBeerPi's rule (decision 22). CraftBeerPi takes the strike water step's figure as the strike (BrewStart's, or the Temp of a MashIn on the HLT, shown the same way). MashIn then heats the moved water to a little less before it asks for the malt, its pre-heat, worked out from what the HLT heats to: the strike paid for warming the mash tun's steel, and by then the water has warmed the steel it wets.
    - **Heat strike water is filled in** from the recipe, whether an import, LOAD or + puts it in: 165.0 °F for Goldilocks Pale Ale. A recipe without a strike gets the rest of its MashIn, as before, and Brew Day's grain line offers RAISE or LOWER STRIKE for it. It's left blank only on an old recipe written by hand, where SAVE waits for it ("Needed: how hot to heat the water."). The note says nothing about it.
    - **Under it, what it does**, a row each, following it as it's typed: HLT HEATS TO 160.6 °F, 4.4 °F under (decision 22); MASHIN 158.2 °F, before the malt, or MASHIN 152 °F, the rest; and with the HLT under the strike, MASH REST 152 °F, the HLT's leftover heat brings it up. Nothing else: no line about where it came from, and no button back to the recipe's figure. A change turns the row blue with "was 165 °F" and UNDO, as any setting does. There's no range to keep to: MashIn holds its pre-heat between the rest and 27 °F over it (179.6 °F at most) whatever the strike, and the rows say what it will do (MASHIN 179.0 °F, before the malt, for 200 °F).
    - **To change it for good,** change the recipe in BeerSmith and import it again (UPDATE). On a brew day only Brew Day's RAISE STRIKE or LOWER STRIKE changes it, for the grain, and Brew Steps then just shows that figure, without the "adjusted" Brew Day's row adds.
18. **MashIn says its pre-heat.** On the recipe's dough-in MashIn, the first step on the mash tun, Temp is the rest, so it is called **Rest temperature**: "Where the mash rests once the malt is in: the recipe's first rest." Under its box is one row it can't edit, only where the pre-heat is over the rest: HEATS TO 158.2 °F, before the malt. It follows the strike, the mash water and the rest as they're typed, whichever plate they're typed on. In the column, MashIn says it as Brew Day's row does, "158.2 °F, then malt", in place of "Add the malt when it reaches 152 °F", which is no longer when the malt is asked for.
    - **Two more of its words change with it.** "Stop the pump at strike" becomes **Stop the pump for the malt**: "Yes: the pump stops when MashIn asks for the malt, so the malt goes into still water. It starts again at NEXT STEP." And the grain probe's part becomes **Heating more for the cold grain**, which says, while MashIn has a pre-heat, "While it has a pre-heat, the grain temperature probe isn't used." CraftBeerPi puts the recipe's figures first and never adds the two together.
19. **The book keeps the recipe's strike** (change 8). SAVE TO BOOK puts a strike RAISE or LOWER STRIKE set for tonight's grain back to the recipe's, as each brew's grain is different. One you typed goes in as it is. CraftBeerPi already does this.
20. **The words say "recipe"** ("Should generalize to "recipe" instead of "beersmith""): the recipe's strike, the recipe's mash figures. BeerSmith is named only for the file you import: "No mash figures: import the recipe's BeerSmith file again to add them." The words already built change with it ([`BUILD-NOTES.md`](BUILD-NOTES.md), "The strike in the recipe editor"), and CraftBeerPi says three of its own sentences the same way (change 11).

![Heat strike water's Strike temperature, the recipe's 165 °F, with what the HLT and MashIn heat to under it, and the mash water and grain weight as plain figures](pictures/39-strike-added-monitor.png)

The other moments: MashIn's plate ([`45`](pictures/45-mashin-preheat-monitor.png)), a recipe without a strike ([`46`](pictures/46-no-strike-monitor.png)), and on a phone ([`47`](pictures/47-strike-phone.png), [`48`](pictures/48-mashin-preheat-phone.png)). The moments drawn on 25 Nov to show where a strike came from (typed, kept as yours, adjusted on Brew Day, worked out for other figures, out of range) went with it.

### Heat strike water first (decided 2 Dec)

> "It seems like BrewStart takes the place of a 'Heat Strike Water' step. Without it, the recipe I'm looking at (8012) jumps right to mashIn... that's not correct."

On a HERMS brewery the strike water is heated in the HLT before the mash. A recipe file never has a step for that, so an imported recipe went straight to MashIn. Ready to build:

21. **Every recipe starts with Heat strike water.** On a HERMS brewery (the mash tun's logic works the HLT, as PID_HERMS does), CraftBeerPi puts a BrewStart named Heat strike water first: in every recipe it imports, in a recipe LOAD puts on Brew Day, and once in every Recipe Book recipe, keeping a copy of the book from before (change 12). Only a recipe that mashes in the mash tun with nothing heating its strike water gets one: a BrewStart anywhere, or a MashIn on the HLT, already heats it, and MOVE puts an old BrewStart first. A setting, AddStrikeWaterStep (Yes), can turn it off.
    - **What's in it:** the recipe's strike and water, and the rig's HLT, element and Campden choice. It has no time, so it heats as soon as its step starts, unless you set one for a brew ([decision 24](#no-time-means-it-heats-when-the-step-starts-5-dec)).
    - **No time is needed** (since 5 Dec, decision 24). The list says "heats when the step starts", and SAVE waits for nothing.
    - **The words:** the + line over step 1 is named for what it adds, "+ Heat strike water", with "BrewStart · heats when the step starts · goes in as step 1" under it. A BrewStart added on these pages is named Heat strike water. Its row names its water as the HLT's, "160.6 °F · heats when the step starts · HLT 17.7 gal": that's the strike and sparge water together, so it can't be taken for the strike water, the mash water's 8.64 gal (decided 2 Dec). Brew Day's row takes the same words (agreed item 11).
    - **Comparing:** the HLT water has no label under it now, as the strike has none: with the step in every recipe, "BrewStart's" said nothing.
    - **For Brew Day's design to match** (Brew Day's to agree): its + row and the step it adds take the same words, "+ Heat strike water" and "Heat strike water" (item 11), its rows name a BrewStart's water "HLT 17.7 gal" (agreed 2 Dec), and its time box loses its grey "7:00" too, as an empty box here has none.

![The night before: Heat strike water is step 1, and with no time it heats when the step starts](pictures/26-brewstart-night-before-monitor.png)

The other moments: the import's result ([`09`](pictures/09-imported-monitor.png)), step 1 opened at When ([`27`](pictures/27-brewstart-added-monitor.png)), its time set ([`28`](pictures/28-brewstart-time-set-monitor.png); phone [`31`](pictures/31-brewstart-phone.png)), on a simulator ([`37`](pictures/37-brewstart-simulator-monitor.png), [`38`](pictures/38-brewstart-simulator-phone.png)), + Heat strike water on a recipe without a strike ([`46`](pictures/46-no-strike-monitor.png)), and two recipes compared, both starting with it ([`52`](pictures/52-compare-v6-monitor.png)).

### The HLT a little under the strike (3 Dec)

You dropped the jug of cold water. Instead, CraftBeerPi heats the strike water a little under the strike: the mash lands a few degrees low, and the HLT's leftover heat brings it up to the rest rather than past it. How far under is CraftBeerPi's fitted rule (change 13): 0.65 of the strike's lead over the rest, times the share of the HLT's water that stays behind once the mash water has moved, rounded up to 0.1 °F. For Goldilocks Pale Ale that's 0.65 × (165.0 − 152) × (17.7 − 8.64) ÷ 17.7 = 4.33, so 4.4 °F. The rule was approved with 0.6, and you chose 0.65 on 4 Dec (CraftBeerPi post109). On the test bench's model of your rig (Goldilocks and Test Recipe v5, in a garage from 40 to 80 °F), the most the mash went over a rest fell from 0.74 to 0.56 °F with the probe at the HERMS outlet, and from 0.61–0.79 to 0.47–0.53 °F with a checked probe in the mash. At 0.6 the model put the cost at about 7 minutes to mash out. 0.65 adds little to that, measured on the same model (medians): with the probe in the mash, the first rest's timer starts 0.1–0.4 min later for Goldilocks and 1.2–2.7 min later for Test Recipe v5, and mash out comes no later (−0.8 to +0.3 min); with the probe at the HERMS outlet, there's no difference to measure. Every figure on these pages is 0.65's. Approved on 3 Dec, with Brew Day's part, and being built:

22. **The HLT heats a little under the strike, and the pages say what it heats to.**
    - **The rows say what happens.** Heat strike water's row shows what the HLT heats to, and MashIn's row the pre-heat worked out from it. For Goldilocks Pale Ale: "160.6 °F · ready by 7:00 AM · HLT 17.7 gal", then "158.2 °F, then malt" (it was 162.6 °F). Brew Steps, the Recipe Book's column and compare's steps say the same, and so do Brew Day's rows. Compare's Strike row keeps the strike. Two recipes with the same strike can now differ a little at the HLT: v5 and v6 heat to 130.6 and 130.7 °F, as their HLT water and mash water differ, and compare marks it.
    - **The box keeps the strike.** Heat strike water's Strike temperature stays 165, the recipe's own figure, as on your brew sheet. Under it, a row each, as it's typed: HLT HEATS TO 160.6 °F, 4.4 °F under; MASHIN 158.2 °F, before the malt; MASH REST 152 °F, the HLT's leftover heat brings it up. They follow the strike, the HLT water and the mash water. Each row is a label, a figure and a few words, in the labels, type and words of Brew Day's step box, which you approved: the figure brightest, the rest in the quiet grey, nothing in amber. The figures under the strike and under the HLT water line up in one column.
    - **Why, in the figures.** The MASH REST row says it: the HLT's leftover heat brings the mash up to 152 °F. The help line only says what the box does, "The HLT heats a little under it.", while it does. Nothing in amber, no tag or button, and nothing on the step rows. Brew Day's box has the same rows: STRIKE 165.0 °F, from the recipe; HLT HEATS TO 160.6 °F, 4.4 °F under; MASH REST 152 °F, the HLT's leftover heat brings it up; HLT WATER 17.7 gal, fill exactly this. A screen reader hears the help and each row as a phrase ("HLT heats to: 160.6 °F, 4.4 °F under."), the step's row as "160.6 °F, 4.4 °F under the recipe's strike", and the rows again once a box they follow is left.
    - **Every strike is cut by the same rule:** the recipe's, one you type, or one Brew Day's RAISE or LOWER STRIKE sets. 166 typed heats to 161.3 °F. There's no cut where nothing is left above the rest (a strike that's only MashIn's rest, on a recipe without one), with no HLT water, or where it would be under 0.05 °F, as CraftBeerPi has it (from 0.05 °F it's rounded up to 0.1); then the help is the plain one, "How hot the water is heated, and held until you press NEXT.", and there's no HLT HEATS TO or MASH REST row.
    - **An older recipe's MashIn on the HLT is cut the same way (4 Dec).** Where a MashIn on the HLT heats a recipe's strike water rather than a BrewStart, CraftBeerPi cuts it too. It takes the HLT water from the recipe's BrewStart, else from the HLT water typed on Brew Day. So on Brew Steps that MashIn's Strike temperature has the same help and rows, and one more, as its plate has no HLT water of its own: HLT WATER 17.7 gal, typed on Brew Day (or "set under Heat strike water, step 1"). Its row in the steps says 160.6 °F, with "Heats the water to 160.6 °F" under it. In the Recipe Book, a recipe without a BrewStart shows no cut: its HLT water is typed on Brew Day, for that brew only, and until it is, CraftBeerPi takes nothing off either. Decided without you, as it only makes the pages agree with CraftBeerPi; ready to build.
    - **The HLT water matters.** Its help is one plain line, "Fill the HLT with exactly this much water.", as Brew Day's box says "fill exactly this". It doesn't say why; the strike's rows change as the HLT water is typed. Under its box, where the water goes, as figures: MASH WATER 8.64 gal; SPARGE 6.06 gal, what's left; HLT KEEPS 3.00 gal, over the element and coil. They say what the old sentence did, and take the place of the "Sparge water left" line under the mash figures. With too little water, SPARGE says none and how far short, in the note colour. The Campden dose it sets is said by the Campden reminder's help: "Yes: saving the step shows the Campden dose for the HLT water." Typed lower than the real fill, it cuts too little: 12 gal cuts only 2.4 °F.
    - **MashIn's plate** says its pre-heat the same way, under Rest temperature: HEATS TO 158.2 °F, before the malt.
    - **No jug.** These pages never mentioned it.

![Heat strike water's Strike temperature keeps the recipe's 165, with the HLT's 160.6 °F, MashIn's 158.2 °F and the 152 °F rest in rows under it, and where the HLT water goes under its box](pictures/39-strike-added-monitor.png)

The other moments: the night before, step 1 at 160.6 °F and MashIn at 158.2 °F ([`26`](pictures/26-brewstart-night-before-monitor.png)), MashIn's plate ([`45`](pictures/45-mashin-preheat-monitor.png)), a recipe without a strike, heated as it is ([`46`](pictures/46-no-strike-monitor.png)), on a phone ([`47`](pictures/47-strike-phone.png), [`48`](pictures/48-mashin-preheat-phone.png)), v5 beside v6 at 130.6 and 130.7 °F, with their Strike rows at 134.6 °F ([`52`](pictures/52-compare-v6-monitor.png)), and an older recipe whose strike water is heated by a MashIn on the HLT ([`57`](pictures/57-strike-hlt-mashin-monitor.png)).

### Short help, in labelled rows (3 Dec): for your review

You asked for the rest of the step catalogue's help in the strike's style: "Less sentences. This is process control not poetry", and "never sacrifice functionality or conveying necessary information".

23. **A setting's help is one short line at most, then a row for each of its choices or special values.** Each row's label reads exactly as its control does: the button's own capitals (READY BY, TODAY, YES, WAIT), or BLANK for an empty box, 0, or NONE for a list that reads None. Then a few words for what it does. A condition or a reason goes in the line, so the grey labels are only ever what the control says. The one exception is the time box's TYPE row: "7, 7:30 or 730, then tap AM or PM".
    - **The row for what the setting does now is lit, as its button is:** READY BY while Ready by is chosen; BLANK while Notice before is empty ("15 min"); 0 once 0 is typed ("none"). Colour, not size.
    - **A blank YES or NO shows what CraftBeerPi does with it,** lit as if chosen: a blank Stop the pump stops it, a blank Switch AUTO on or Lid reminder is NO, and a blank Message's Then waits. Nothing is saved until you choose.
    - **Nothing you need is gone.** 46 lines changed, with about half the sentences (73 to 38) and 28 labelled rows in their place. What went is reasons and where a figure came from ("the recipe's first rest", "so the malt goes into still water", "in the room"). Some say more than before: Stop the pump has a NO row, Day a DATE row, and Notice before says its blank is 15 min.
    - **That Heat strike water holds the water until NEXT is said once,** in the step's own line at the top of its plate, "Heats the HLT's water, at its set time if any, holding it until NEXT.", rather than again under Timing.
    - **MashIn's grain probe says in its own help when it isn't used:** "Not used: MashIn heats before the malt instead." where the recipe's strike gives MashIn its heat before the malt, as on your imports; "Not used without the mash water below." where a figure it needs is missing.
    - **CraftBeerPi's name for each setting stays in small type under its help, as on Settings,** set a little apart from the rows so it isn't read as one more choice.
    - **A running step's help stays readable;** only its controls fade.
    - **A screen reader** hears each setting's line and rows with its control, and each choice button with its own row: START AT with "heating starts at the time".

A review (Impeccable's critique, by two reviewers working separately, then its polish) scored the first draft 29 of 40 and led to these changes. Labels that weren't the control's words went into lines: BLANK on a probe whose list reads "The vessel's own", READY BY under Element, and "3.6 °F UNDER". Four lines that had lost their subject got it back, such as Timing's "Held until you press NEXT." (held what?). The grain probe's note became its own help. The lit row and the gap above CraftBeerPi's name came from it too. And on a simulator, the clock band no longer hides Timing's buttons while showing its help. Where the sections above quote a help line word for word, the table at the end of this section has its new words.

![Heat strike water's When settings on Brew Steps: Timing, Day and Time each with a row per choice, READY BY and TOMORROW lit like their buttons, and Time's TYPE row](pictures/28-brewstart-time-set-monitor.png)

The other moments: MashIn's plate, its grain probe "Not used" ([`45`](pictures/45-mashin-preheat-monitor.png)); a rest's Probe line and its lit YES on a phone ([`48`](pictures/48-mashin-preheat-phone.png)); Heat strike water on a phone ([`31`](pictures/31-brewstart-phone.png)); + STEP's kinds ([`06`](pictures/06-add-step-monitor.png)); Mash Out's settings while the brew runs ([`11`](pictures/11-brew-steps-running-monitor.png)); and on a simulator ([`37`](pictures/37-brewstart-simulator-monitor.png)).

<details>
<summary>Every line that changed, before and now (46)</summary>

| Step | Setting | Before | Now |
|---|---|---|---|
| Mash in | What it does | Heats the water until it's ready for the malt, then waits for you to add it. | Heats the water, then waits for you to add the malt. |
| Mash in | Heating more for the cold grain (a note under it) | Leave all three blank to heat to the temperature above only. (never drawn: the grain probe's note took its place) | Gone from the catalogue: the grain probe's own help says when it isn't used. |
| Mash in | Probe | Blank: the vessel's own probe. | The vessel's own unless you choose another. |
| Mash in | Strike temperature | The water is heated to this before the malt goes in. | Heated to this before the malt goes in. |
| Mash in | Rest temperature | Where the mash rests once the malt is in: the recipe's first rest. | Where the mash rests once the malt is in. |
| Mash in | Switch AUTO on | Yes: the step switches the vessel's AUTO on, and off again when it ends. No: nothing heats for it, and you run the vessel by hand. | YES · AUTO on as it starts, off as it ends<br>NO · nothing heats; you run the vessel by hand |
| Mash in | Message | What it says when the water is ready. It waits for your answer. | Shown until you answer. |
| Mash in | Stop the pump for the malt | Yes: the pump stops when MashIn asks for the malt, so the malt goes into still water. It starts again at NEXT STEP. | YES · off for the malt, on again at NEXT STEP<br>NO · keeps running |
| Mash in | Grain weight (was Grain) | With the grain's temperature and the mash water, it heats past the strike so the mash lands on it. (never drawn: the mash figures take its row's place) | (none, and still never drawn) |
| Mash in | Grain temperature | A probe in the room, where the grain sits. | A probe where the grain sits. |
| Mash rest | What it does | Heats the mash to a temperature and holds it there. Also the mash out. | Heats the mash and holds it: a rest, or the mash out. |
| Mash rest | Probe | Blank: the vessel's own probe. | The vessel's own unless you choose another. |
| Mash rest | Switch AUTO on | Yes: the step switches the vessel's AUTO on, and off again when it ends. No: nothing heats for it, and you run the vessel by hand. | YES · AUTO on as it starts, off as it ends<br>NO · nothing heats; you run the vessel by hand |
| Sparge | What it does | Heats the sparge water, waits while you set the hoses and start the sparge, then times it. | Heats the sparge water, waits while you set the hoses, then times the sparge. |
| Sparge | Probe | Blank: the HLT's own. | The HLT's own unless you choose another. |
| Sparge | Sparge water | Heated to this and held until you press Sparge started. Blank: the HLT is left alone. | Heated and held until you press SPARGE STARTED.<br>BLANK · the HLT is left alone |
| Sparge | Minutes | Counted from Sparge started. 0: until NEXT STEP. | Counted from SPARGE STARTED.<br>0 · until NEXT STEP |
| Sparge | Mash tun | Its AUTO goes off as the step starts, and its pump with it, so the pumps are yours. | Its AUTO and pump go off as it starts: the pumps are yours. |
| Sparge | Message | What it says when the water is ready. Blank: to set the hoses and start the pumps. | Shown when the water is ready.<br>BLANK · asks you to set the hoses and start the pumps |
| Boil | Probe | Blank: the vessel's own probe. | The vessel's own unless you choose another. |
| Boil | Boil temperature | Where the wort boils. The boil's minutes are counted from here. | The boil's minutes count from here. |
| Boil | Lid reminder | Yes: a reminder as the wort nears the boil. It says what Settings has for it. | YES · a reminder near the boil, worded in Settings |
| Boil | Switch AUTO on | Yes: the step switches the vessel's AUTO on, and off again when it ends. No: nothing heats for it, and you run the vessel by hand. | YES · AUTO on as it starts, off as it ends<br>NO · nothing heats; you run the vessel by hand |
| Whirlpool | Vessel | The vessel the wort stands in: the boil kettle. | Where the wort stands: the boil kettle. |
| Whirlpool | Whirlpool temperature | If the wort falls 3.6 °F below it, you're asked whether to heat it back. Blank: never asked. | If the wort falls 3.6 °F under this, asks whether to heat it back.<br>BLANK · never asks |
| Cool down | Cooling water | A switch for a valve or pump, on while it cools. | A valve or pump, on while it cools. |
| Message | Then | Wait: it waits for your answer. Move on: the next step starts at once. | WAIT · until you answer<br>MOVE ON · the next step starts at once |
| BrewStart | What it does | Heats the HLT's water as soon as the step starts, or by a time you set, and holds it until you press NEXT. | Heats the HLT's water, at its set time if any, holding it until NEXT. |
| BrewStart | Timing | Ready by: hot by the time, heating starting as early as it needs to. Start at: heating starts at the time. Either way the water is held until you press NEXT. | READY BY · hot by the time, starting as early as it needs<br>START AT · heating starts at the time |
| BrewStart | Day | Today and Tomorrow count from when START is pressed. | TODAY · the day you press START<br>TOMORROW · the day after<br>DATE · the date you pick |
| BrewStart | Time | Ready by: when the water must be hot. Start at: when heating starts. | When the water must be hot. (READY BY)<br>When heating starts. (START AT) |
| BrewStart | Vessel | The vessel with the element, holding all the strike and sparge water. | The vessel with the element and all the water. |
| BrewStart | Strike temperature | How hot the water is heated, and held until you press NEXT. | How hot the water is heated. |
| BrewStart | Water in | The unit for HLT water: gal or L. Blank: gal on a °F brewery, L on a °C one. | The unit for HLT water.<br>BLANK · gal on a °F brewery, L on a °C one |
| BrewStart | Grain temperature | Only for grain that spends the night away from the boil kettle. Blank: the boil kettle's probe. | Only for grain kept away from the boil kettle overnight.<br>BLANK · the boil kettle's probe |
| BrewStart | Element | Volts × amps, measured if you can. Ready by works out from it when to start heating. | Volts × amps, measured if you can, so READY BY knows when to start. |
| BrewStart | Notice before | A notification this long before heating starts. Blank: 15. 0: none. | A notification this long before heating starts.<br>BLANK · 15 min<br>0 · none |
| BrewStart | Campden reminder | Yes: saving the step shows the Campden dose for the HLT water. | YES · SAVE shows the Campden dose for the HLT water |
| Every step | Kind of step | What it does. Changing it keeps the settings the new kind also has. | Changing it keeps the settings both kinds have. |
| BrewStart | Time (how to type it) | Type it as 7, 7:30 or 730, and tap AM or PM. | TYPE · 7, 7:30 or 730, then tap AM or PM |
| BrewStart | Mash water | The strike water that goes to the mash tun, not the sparge. | The strike water that goes to the mash tun. |
| BrewStart | Grain weight | All the grain in the mash, as the recipe's grain bill has it. | All the grain in the mash. |
| Mash in | Grain temperature, with heat before the malt | While it has a pre-heat, the grain temperature probe isn't used. (a note after the row) | Not used: MashIn heats before the malt instead. |
| Mash in | Grain temperature, without | With no grain temperature probe, it heats to the rest temperature only. (a note after the row) | NONE · heats to the rest only |
| Mash in | Grain temperature, a probe chosen, a figure missing | (nothing said) | Not used without the mash water below. (or the grain weight, or both)<br>NONE · heats to the rest only |
| Mash in | Where the mash figures are set | The grain weight (21 lb) and the mash water (8.64 gal) are set under Heat strike water, step 1. | Set under Heat strike water, step 1:<br>GRAIN WEIGHT 21 lb<br>MASH WATER 8.64 gal |

</details>

### No time means it heats when the step starts (5 Dec)

> "I want BrewStart to keep working as-is but to default to current time unless I set a time in the future for start at or ready by. Separately, I want to be able to heat strike water and begin a brew day immediately in one click from BrewDay page."

This takes the place of the START NOW | SET A TIME switch, which you turned down as "too many layers". BrewStart keeps Ready by, Start at, the day and the time as they were. The one click is Brew Day's: a held START NOW beside START. Brew Day's box uses the same words (agreed item 17). It changes decision 21 (Heat strike water needs no time) and change 8 (the book keeps no time). You tried it on the test screen and approved it on 5 Dec ("looks ok"). Being built for UI post98:

24. **With no time, or with a time that has passed, BrewStart heats as soon as its step starts.** Only a time still to come waits. A blank time is never an error, and nothing asks for one.
    - **The step's row says it:** "160.6 °F · heats when the step starts · HLT 17.7 gal", in the plain colour, where it said "no time set" in amber. With a time still to come it reads as before: "ready by 7:00 AM".
    - **Under When,** in the plain note colour: "With no time, it heats as soon as the step starts." SAVE waits for nothing.
    - **A time that has passed isn't an error:** "7:00 AM today has passed, so it heats as soon as the step starts. Choose TOMORROW to have it ready tomorrow." With Start at it ends "Choose TOMORROW to start heating at 7:00 AM tomorrow."
    - **CLEAR TIME drops a time in one tap.** It sits beside the time on Brew Steps, only while there's one. It's a change like any other: SAVE sends it, and UNDO puts the time back. There's no button on the rows. The quick way to start now is Brew Day's START NOW.
    - **The day goes with the time.** With no time there's no day, as on Brew Day. The day shows TOMORROW from noon by CraftBeerPi's clock and TODAY before, so a time typed the night before is for the morning, and SAVE keeps that day with it.
    - **Only what the time uses shows:** the element's watts only with Ready by and a time still to come, which plans the heating from them, and the notice before heating only with a time still to come. Without the notice the last group is just The HLT.
    - **The Recipe Book keeps no time.** A time belongs to one brew day: a book recipe that kept "ready by 7:00 AM, tomorrow" would wait a whole day if it were loaded on brew-day morning. In the book, When is one line: "With no time, it heats as soon as the step starts. A time is set for each brew, on Brew Day or Brew Steps." SAVE TO BOOK says so when a time is set: "In the book, Heat strike water heats when the step starts. Ready by 7:00 AM is for this brew only."
    - **The one-time fix** clears the times already in the book. It also updates MashIn's old words, as you asked on 4 Dec: "Target temperature reached. Please add malt." becomes "The mash tun is at temperature. Add the malt.", as an import writes it now. Only those two sentences change, only on the mash tun, and a copy of the book is kept first. It says what it did as a short list: "9 recipes changed.", "In 9, BrewStart heats as soon as its step starts.", "In 8, MashIn now says "The mash tun is at temperature. Add the malt."", and where the copy is.
    - **While BrewStart waits for its time,** a change at SAVE that would have it heat at once asks first: clearing the time, a time that has passed, or a Ready by time too soon for the heating. "BrewStart heats the HLT now, not by 6:35 PM." HEAT NOW is held for a second, as every press that switches heat on is; KEEP 6:35 PM is a tap.

[`review-time.html`](review-time.html) shows the changes in eight close-ups, one line each.

![Step 1, Heat strike water, the night before: a time saved for this brew, with CLEAR TIME beside it](pictures/58-clear-time-monitor.png)

The other moments: step 1 with no time ([`27`](pictures/27-brewstart-added-monitor.png)), in the Recipe Book ([`59`](pictures/59-book-no-time-monitor.png)), the question before heating now ([`60`](pictures/60-heat-now-monitor.png)), and on a phone ([`61`](pictures/61-clear-time-phone.png), [`62`](pictures/62-heat-now-phone.png)). CraftBeerPi's part is change 14.

## Comparing two recipes

> "Compare 2 recipes in the recipe book page"

Drawn on 1 Dec, approved ("looks good") and built in UI post83. [`review-compare.html`](review-compare.html) walks through it, picture by picture.

**Today** there's no way to: you open one recipe, remember its figures, and open the other.

1. **Open one recipe and tap COMPARE** ("with another"), the fourth button in its column, after LOAD, EDIT and COPY. It's greyed when the book has no other recipe: "There's no other recipe to compare it with."
2. **Tap the other one in the book.** A bar over the list says "Comparing Craftbeerpi Test Recipe v4 with another recipe. Tap COMPARE on the other one.", with CANCEL. Each row's LOAD becomes a dashed blue **COMPARE** ("with this one"), and tapping the row does the same. The open recipe's row says COMPARING ("this one"). FIND still narrows the list. Any other button, CANCEL or Escape stops choosing, as MOVE stops after one placing.
3. **The two side by side,** on the right: the open recipe on the left, where it is in the column, and the other on the right. Their names stay at the top as the page scrolls, each with where it came from, its number of steps, and "on Brew Day" for the loaded one. The heading counts the differences: "5 differences, marked in blue."

**What's compared, in three groups:**

- **The water:** grain weight, mash water with its ratio, the strike, the water before the boil, and the HLT water. A figure that's a step's own says so (MashIn's own, BrewStart's); the strike is just its figure (since 2 Dec). A recipe without mash figures shows "–" there, and the group says so: "Craftbeerpi Test Recipe v4 has no mash figures from its BeerSmith file: import the file again to add them." (one written here, or from another program: "House Pale Ale has no mash figures: they come only from a BeerSmith file."). A figure only one recipe has isn't counted as a difference, because it can't be compared.
- **The steps,** each facing its counterpart in the other recipe, with its own number in its own recipe. They're paired by what they do, not by their place or their name: only steps of one kind face each other, and the same temperature and minutes count most. So v4's "Saccharification" at 126 °F faces v5's "Protein Rest" at 126 °F, the same rest renamed, and v4's "Mash Step" at 149 °F faces v5's "Saccharification". A step only one recipe has faces a dashed empty place, "Not in this recipe" (v5's Mash Out and Sparge). Each box shows the step's name, temperature and minutes as the column does, a message's words, and any other setting that differs, by its plain name.
- **The boil's additions,** paired by what is added, the earliest in the boil first: "60 min · 3.00 oz". One only one recipe has faces a dashed empty place (Centennial, only in v5).

**How a difference is marked:** in the blue these pages use for a change. The box gets a blue edge and a blue tint, and the part that differs (a name, a temperature, the minutes, an amount) sits on a stronger blue. So it shows without its colour too, by the edge and the highlight, and a screen reader hears "Different from the other recipe." or "Only in this recipe." What's the same stays plain, so the differences are what you see first. FIND's amber isn't used, so a difference is never taken for a search match.

**ONLY DIFFERENCES** hides what's the same and says how much it hid in each group: "4 steps the same, hidden." EVERYTHING shows it all again. CLOSE goes back to the book, with the recipe still open.

**What it doesn't do:** there's no LOAD or EDIT in the comparison. It's for looking, and LOAD stays on the rows and in the column, one tap away. And it's two recipes at a time: a third column wouldn't fit on a phone, and two is what you asked for.

**On a phone:** COMPARE shows the book with the bar. The comparison is a view of its own, each row's name above its two boxes, with the two recipes' names pinned at the top. "‹ Recipe" goes back.

**CraftBeerPi:** nothing new. It compares the book's recipes and their mash figures, which the page already reads.

![v4 beside v5 on a monitor: the water, then the steps, the renamed rests marked](pictures/50-compare-monitor.png)

The other moments: choosing the other recipe ([`49`](pictures/49-compare-choose-monitor.png); phone [`53`](pictures/53-compare-choose-phone.png)), only the differences ([`51`](pictures/51-compare-differences-only-monitor.png); phone [`56`](pictures/56-compare-differences-only-phone.png)), v5 beside v6 with mash figures in both ([`52`](pictures/52-compare-v6-monitor.png); v6 is made up), and on a phone ([`54`](pictures/54-compare-phone.png), and [`55`](pictures/55-compare-steps-phone.png) with the names pinned over the steps).

## Assumptions the build follows

1. You import mostly BeerXML from BeerSmith. MMuM, Kleiner Brauhelfer and Brewfather stay, below it.
2. You change recipes mostly at the desk, on the monitor. A phone can still do all of it.
3. The book stays small, tens of recipes, so newest first with FIND is enough. No folders or tags.
4. The malt, hops, misc and yeast editors aren't wanted: CraftBeerPi's recipes have no ingredient list, and BeerSmith keeps yours.
5. Changes are saved with one SAVE, as on Settings and Hardware, both in the book and on Brew Steps.
6. A new BrewStart has no time or day, so it heats as soon as its step starts. On Brew Steps a time typed takes Tomorrow after noon by CraftBeerPi's clock (the night before) and Today before noon, unless you choose a day, and the sentence under its time says which day that is.
7. Its HLT, element and Campden choice come from the newest BrewStart CraftBeerPi has, its water from the recipe (else from the newest brew that was brewed and recorded it, else none), and its Strike temperature is the recipe's strike, else the rest of the recipe's MashIn. Its time is never filled in: with none, it heats as soon as its step starts. The same goes for the Heat strike water an import or LOAD puts in.
8. The places for each kind of step, listed under Moving a step, match how you build recipes.
9. Grain absorption starts at 0.12 gal/lb. BeerSmith keeps yours in its equipment profile, in fl oz per oz: divide by 8 for gal/lb, and set it once in Settings.
10. An import's answer says when it added Heat strike water: `strike_water`, the step's settings (core post101).
11. LOAD adds Heat strike water to Brew Day's copy only, and only to a recipe that mashes in the mash tun with nothing heating its strike water: no BrewStart anywhere and no MashIn on the HLT, as CraftBeerPi decides it (core post101). A recipe with a BrewStart saved last keeps it there, for MOVE.
12. Every strike in use is cut by CraftBeerPi's rule: the recipe's, a typed one, or RAISE or LOWER STRIKE's. None at or under the rest, with no HLT water, or under 0.05 °F. The HLT water is the recipe's first BrewStart's, else, on Brew Steps, what was typed on Brew Day, so an older recipe's MashIn on the HLT is cut too. MashIn's pre-heat is worked out from what the HLT heats to. Brew Day draws it the same way (change 13).
13. A blank YES or NO is shown as CraftBeerPi's step reads it, from the steps' own code: Stop the pump for the malt as YES, Switch AUTO on and the Lid reminder as NO, a Message's Then as WAIT. Nothing is saved until you choose.
14. A BrewStart saved with a time and no day, which these pages and Brew Day never save, is read by BrewStart as Today. The pages show the noon rule's day for a step with no day, and always save the day with a time.

## What CraftBeerPi (the server) needs

"Web page" means only the web page changes, with no CraftBeerPi update.

| Change | Why | Where it stands |
|---|---|---|
| **1. Import without loading.** The import endpoints (`POST /upload/xml` and the rest) keep the recipe in the book and leave the brew steps alone, and answer with the book file's id, whether it replaced an earlier import, and the import's warnings: `{"name", "file", "replaced", "warnings": [{"title", "text"}]}`. A refusal ends "Nothing was added to the Recipe Book" instead of "The brew steps are unchanged". It is then never refused for a running step. | An import can't replace a brew, and the page can show the result and the warnings in place and open the new recipe. | Done: core 4.7.7.post59. |
| **2. `POST /recipe/{id}/brew` refuses with 409 while a step runs.** | The page greys LOAD then, but an older page or another screen could still send it. | Done: 4.7.7.post51, told as a notice from post53. |
| **3. `POST /step2/clear` refuses the same way.** | UNLOAD, for the same reason. | Done: post51 and post53. |
| **4. The steps on Brew Day know which book recipe they match.** Loading records it in the brew steps' basic data: `book_file`; `book_modified`, the book copy's `modified` (the file's time); and `loaded_at`, on CraftBeerPi's clock, for "loaded at 7:38 AM". All three are left out of `book_data()`. And `POST /step2/savetobook` takes `{"file": id}` to replace that book recipe, or `{"name": "…"}` to save the steps as a new one, answers `{"file": id}`, and records it as `book_file`, with its new `book_modified`, a new name becoming the steps' name too. With no body, as today. | The book marks exactly which recipe is on Brew Day (two recipes can share a name). SAVE TO BOOK replaces the right copy, and LOAD AGAIN appears only when the book's copy is newer than `book_modified`. A file's time is the PC's, so it's compared only with another file's time: on a fast simulator CraftBeerPi's clock, and so `loaded_at`, can be days ahead of the PC's. LOAD and UNLOAD know whether the steps can be loaded again (LOAD's rule 3); steps just saved as new can. | Done: core 4.7.7.post59. Before it, the page goes by names, which works until two recipes share one. |
| **5. Set the order of the brew steps in one call**: `PUT /step2/order {"ids": [...]}`, every loaded step's id in the new order. | MOVE on Brew Steps saves as one change, not one swap per place (`PUT /step2/move`, ±1). A START pressed on a screen that hasn't seen the new order is already refused (`recipe_changed`). | Done: 4.7.7.post58 (0f139e2c). Its refusals change nothing: 400 `bad_body`; 409 `steps_changed` with the loaded ids; 409 `begun` with the last step that has begun ("MashIn has begun, so it can't move, and no step can go above it."). |
| **6. Add a step at a place**: `POST /step2/` takes an optional `index` (0 is first; none or null is last). | + Heat strike water and + STEP's places on Brew Steps, and Brew Day's own BrewStart time-setting. | Done: post58, with the same refusals. |
| **7. The figures for the HLT's water.** The BeerXML import keeps three more of the file's figures in `mash_numbers`, beside the grain and strike water it keeps now: `boil_l` (`BOIL_SIZE`), `top_up_kettle_l` (the equipment's `TOP_UP_KETTLE`) and `lauter_dead_l` (`LAUTER_DEADSPACE`), with `infusions_l`, every infusion as BeerSmith shows it. And a new setting, **Grain absorption** (`GRAIN_ABSORPTION`), in the brewery's units: 0.12 gal/lb (1.0 L/kg). | A new BrewStart's water, worked out the same way on both screens (below). A BeerXML file has no grain absorption, and nothing about the HLT. | Needed (decision 8). Until it's in, a new BrewStart takes the last brew's figure. |
| **8. The book keeps the recipe, not this brew.** `book_data()`, which SAVE TO BOOK writes, puts back three things Brew Day sets for one brew. A BrewStart `Mode` of `Date` goes in as `Tomorrow`, with `StartDate` blank and its time kept. The strike water step's `Temp`, and BrewStart's `Ready_Temp`, go in as they were before the first USE, the command behind Brew Day's RAISE and LOWER STRIKE (`was` in `strike_day.json`, when its step ids are the loaded ones), while they still hold its figure (`StrikeController.recipe_temps`): The recipe's own strike, or one typed over the adjusted one, goes in as it is. And BrewStart's `Grain_Temp` goes in blank. The brew steps themselves keep all three. | Brew Day writes BrewStart's day as a date, so a START pressed after midnight still means the same morning; by the next brew that date has passed. An adjusted strike is worked out for one night's grain, and Brew Day's grain line offers RAISE or LOWER STRIKE again for the next brew's; kept, the book would drift a little with every save. Tonight's grain belongs to the brew. Agreed with Brew Day's design. | Done: core 4.7.7.post59. |
| **9. CLOCK_FORMAT,** a new setting, "12-hour" or "24-hour", which CraftBeerPi adds as "12-hour". CraftBeerPi, BrewStart and BrewScribe write the times in their messages by it. | Every screen shows a time of day the same way, and a message reads like the clock above it (decision 9). | The core's: 4.7.7.post60, by its contract (`files\plans\clock-format.md`). Until it's in, there's no setting, and the pages show 24-hour, as CraftBeerPi itself then does: a missing setting means 24-hour. |
| **10. The simulator's clock goes back to the real one when its speed changes:** changing SIM_TIME_SCALE puts CraftBeerPi's clock back to the PC's date and time, and open screens are told at once. | Decision 10. The tag and the time in words redraw at once. | The core's. Until it's in, the page shows whatever CraftBeerPi's clock says at its next clock check, within a minute. |
| **11. Three sentences in the recipe's words.** The suggestion's "1.5 qt/lb × 20 lb, BeerSmith's mash ratio" becomes "…, the recipe's mash ratio" (`strike/suggest.py`); UPDATE's refusal "Only a BeerXML file has BeerSmith's mash figures, …" becomes "Only a BeerXML file has mash figures, …"; and its event "Updated in your Recipe Book with BeerSmith's mash figures and its file. …" becomes "Updated in your Recipe Book with the file's mash figures and the file. …" (`upload_controller.py`). | Decision 20: the pages say "recipe", and BeerSmith only for the file. | Needed: words only. Until it's in, those three still say BeerSmith's. |
| **13. The HLT a little under the strike.** BrewStart heats the HLT to the strike in use less a cut, d = 0.65 × (S − rest) × (V − M) / V, rounded up to 0.1: S the strike (Ready_Temp, which stays uncut), V the HLT's fill (the first BrewStart's Volume, else the HLT water typed on Brew Day), M the mash water. No cut with S at or under the rest, V no more than M, no V, the strike heated in the mash tun, or d under 0.05. A MashIn on the HLT that heats the strike water is cut the same way. MashIn's pre-heat (`dough_in_temperature`) is worked out from S − d. `cbpi.strike.cut()` takes the place of `jug()`, and GET /step2/strike's `jug` becomes `cut` (`value`, `heat_to`, `hlt`, `mash`, `strike`, `rest`, `share`). The pages need the rule as a function they can port beside `dough_in_temperature` in `util/strike.js`, so the rows and lines follow typing, and on Brew Steps CraftBeerPi's `cut`, which knows the strike RAISE or LOWER STRIKE set. | Decision 22: the jug is dropped, and the HLT's leftover heat finishes the mash in. Approved 3 Dec. 0.65 rather than 0.6 decided 4 Dec, so the mash goes less far over a rest. | Done: core 4.7.7.post104 (the strike state's `cut`, `_cut_found`), and the pages' `strikeCut()` in `util/strike.js`, UI 0.5.1.a3.post93. The factor 0.65: core 4.7.7.post109 (`CUT_SHARE`), and the pages' copy with it (UI `0518285`). |
| **12. Heat strike water first.** On a HERMS brewery, every import puts a BrewStart named "Heat strike water" first: Timing Ready by, Mode Tomorrow, no StartTime; Ready_Temp the recipe's strike (`mash_numbers`' `infuse_temp_c`), else its MashIn's Temp; Volume what the recipe needs (change 7), else the newest past brew's, else blank; the HLT, Heater_Watts and Campden_Reminder from the newest BrewStart. LOAD does the same in Brew Day's copy, its Mode by the noon rule. And once, every Recipe Book recipe gets it, with a copy of the book kept from before. Only a recipe that mashes in the mash tun with nothing heating its strike water (no BrewStart, no MashIn on the HLT) gets one. | Decision 21: an imported recipe no longer goes straight to MashIn. | Done: core 4.7.7.post101, with a setting, AddStrikeWaterStep (Yes), to turn it off. An import's answer has `strike_water`, the step's settings, for the page's "CraftBeerPi added Heat strike water as step 1.", and its notice ends "It starts with Heat strike water, a BrewStart on the HLT: set its time on Brew Day." |
| **14. No time means it heats when the step starts.** BrewStart (1.3.0.post18) reads a blank StartTime, or a time that isn't in the future when its step starts, as "heat now", for Ready by and Start at alike. No element power is needed then, and there's no "The time is blank" error or NEXT STEP way out. A passed time is said in LOG: "7:00 AM Sat has passed, so the water heats now." While it waits, a time cleared or passed at SAVE heats at once, with nothing said of its own; a ready time too soon says "Heating now. The water will be ready about 7:40 AM, later than the 7:00 AM you set." StartTime, Mode and StartDate all blank clear the time. The core (4.7.7.post111) writes the three blank: in the Heat strike water an import or LOAD puts in, whose notice then ends "It starts with Heat strike water, a BrewStart on the HLT that heats when the step starts."; in every BrewStart in `book_data()` (change 8); and once in every BrewStart in the Recipe Book, keeping a copy of the book first. That one-time fix also updates MashIn's old words in the same pass: in the `Notification` of a MashIn on the mash tun, "Target temperature reached." becomes "The mash tun is at temperature." and "Please add malt." becomes "Add the malt.". Any other words, a blank `Notification` and a MashIn on another vessel are left as they are. It says what it did once, on every screen until OK, one fact a line: "9 recipes changed.", "In 9, BrewStart heats as soon as its step starts.", "In 8, MashIn now says "The mash tun is at temperature. Add the malt."" and where the copy of the book is. | Decision 24, as you asked on 5 Dec, and the book keeps no time. The book's MashIns ask in the words an import gives them (4 Dec). | Done: core 4.7.7.post111 and BrewStart 1.3.0.post18. The pages need both: before them, BrewStart refuses a blank time. BrewStart 1.3.0.post19 adds one sentence, for heating that has to start at once but still finishes in time: "Heating now. The water will be ready by 7:00 AM." |

Everything else is web page only. That covers the pages themselves, FIND, the plain names, SAVE and UNDO, sending a file without a reload, and finding in the Brewfather list (CraftBeerPi already sends the whole list). In the Recipe Book, + Heat strike water, MOVE and + STEP's places need nothing new, because a recipe there is saved whole (`PUT /recipe/{id}`).

## For the build

[`BUILD-NOTES.md`](BUILD-NOTES.md): the pages part by part, CraftBeerPi's calls and answers, every refusal and its words, the bench tests that change, and what in the mockup is only for the mockup.

## The other two layouts the tool dealt

The design tool picks among my own list of layouts at random, so I don't always land on the obvious one. For this page it dealt three. The lead is the one above. The other two are drawn with the same recipe open, Craftbeerpi Test Recipe v5, on a monitor and a phone. Each is one picture, not a clickable page.

- **Steps by vessel, on the drawing** ([monitor](pictures/20-other-layout-by-vessel-monitor.png), [phone](pictures/21-other-layout-by-vessel-phone.png)): Brew Day's line drawing across the top, and each step listed under the vessel it runs on, numbered in the order it runs. The sparge water is at the HLT; mash in, the rests and mash out are at the mash tun; the boil and whirlpool are at the boil kettle. The book is a list down the left. It's good for seeing which vessel does what. It's poorer for order, which matters more in a recipe: the numbers jump between columns (5 at the HLT, 1 to 4 at the mash tun). On a phone there is no drawing, as on Brew Day, so the vessels are stacked, with the HLT first.
- **A brew sheet** ([monitor](pictures/22-other-layout-brew-sheet-monitor.png), [phone](pictures/23-other-layout-brew-sheet-phone.png)): the recipe's numbers across the top in small windows (steps, mash, boil, additions, whirlpool), then one ruled table: step, kind, vessel, temperature, minutes, and what it says or the boil's additions. Each cell would change in place, with one SAVE. It's the most compact on a monitor, and the easiest to check against BeerSmith's brew sheet. It's cramped on a phone, where each row becomes a block, and the plain-word help for each setting has nowhere to go.

[`19-v5-open-phone`](pictures/19-v5-open-phone.png) is the proposed design on a phone with the same recipe open, so the three can be compared.

## What I read for this

Your standing sources, for these decisions:

- **NN/g's heuristics:** show what the system is doing (the loaded recipe's state on every row); use the user's words (LOAD, not a paddle); prevent errors (import can't replace a brew); recognition rather than recall (the import settings shown where you import, not remembered from Settings).
- **NN/g, recognition and recall:** for the same reason.
- **MIT 6.831 lecture 5, errors:** errors that destroy work are the worst kind, so confirmations are kept for acts that are hard to undo (LOAD over a begun brew, delete, replacing the book's copy). Dangerous commands sit apart from frequent ones (delete at the end), and rows of look-alike buttons are avoided.
- **Norman:** one conceptual model that matches the world: a recipe book, and the copy on today's brew day.
- **id-book:** the recipe-book metaphor.
- **GT CS 6750:** closing the gulfs of execution and evaluation: LOAD answers at its button, and the row then shows the result.
- **W3C WAI form grouping:** each step's settings grouped under headings, visibly and in the code. BrewStart's under When, The water, and The HLT and the notice.

For times of day in 12-hour:

- **NN/g, date-input fields:** let people type, accept the forms they use, don't let leading zeros change the meaning, and when what's typed is clearly wrong, say so and suggest how to fix it. Hence "7", "7:30" or "730", "07:00" read as "7:00", and "That isn't a time: type it as 7, 7:30 or 730, and tap AM or PM." https://www.nngroup.com/articles/date-input/
- **W3C WAI, form instructions:** say what form the data takes, beside the field and tied to it in the code, and don't rely on a placeholder. Hence the help line, which the box points to. https://www.w3.org/WAI/tutorials/forms/instructions/
- **W3C WAI, grouping:** AM and PM are a radio group, and with the box one group named "Time".
- **MIT 6.831 on mode errors, and Norman on slips:** AM and PM are a mode: the same "7" means two times. So the mode is shown right beside the box, and the sentence under it says how long until then, which makes a slip of twelve hours plain.

For moving a step and adding BrewStart:

- **NN/g, drag and drop:** on a touch screen, use dragging only when people expect it and nothing cheaper will do, such as choosing from a list or cut and paste; drops in the wrong place are its usual error. Hence PUT IT HERE, a cut and paste in two taps. https://www.nngroup.com/articles/drag-drop/
- **WCAG 2.2, 2.5.7 Dragging Movements:** anything done by dragging needs a single-tap way too. https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html
- **NN/g on modes, and MIT 6.831 on mode errors:** MOVE is a mode, a state in which the same tap does something else. So it is short and shown twice over (the bar, and the step marked MOVING). It ends after one placing, or at any other button, and while it lasts the steps can't be opened.
- **Norman, constraints and forcing functions:** a new step lands where its kind belongs, so the usual slip (a step in the wrong place) needs no fixing. On Brew Steps a BrewStart can't be saved without its time.
- **NN/g, recognition rather than recall:** + STEP says where each kind will go before you choose it, and PUT IT HERE says the step number it gives. Nothing has to be worked out or remembered, unlike typing a position.
- **The interaction-design checklist (settings and forms):** what changes every brew belongs where the brewing is done. BrewStart's time is that, which is why Brew Day, the night before, may be the best place to set it.

For comparing two recipes:

- **NN/g, comparison tables:** the things compared as columns and their attributes as rows; keep the column names in view as the page scrolls; say things the same way in every column; and help people see what differs, by marking the differences or hiding what's the same. Hence the pinned names, the blue marks and ONLY DIFFERENCES. https://www.nngroup.com/articles/comparison-tables/
- **NN/g, mobile tables:** two columns stay legible on a phone, and a row's name can sit above it rather than beside it. https://www.nngroup.com/articles/mobile-tables/
- **NN/g, data tables:** keep what's compared side by side, and freeze the headers. https://www.nngroup.com/articles/data-tables/
- **W3C WAI, tables with two headers:** each box is named by its column (the recipe) and its row (the figure, step or addition), and the table has a caption. https://www.w3.org/WAI/tutorials/tables/two-headers/
- **MIT 6.831, graphic design:** contrast works when most of the design is regular; what should be seen stands out only if the rest is quiet. Hence what's the same is plain, and only differences are coloured.
- **NN/g, recognition rather than recall:** the reason for the page. Nothing has to be remembered from one recipe to the other.
- **MIT 6.831 on modes:** choosing the other recipe is a short mode, shown by its bar and the changed buttons, and ended by any other button, as MOVE is.

For Heat strike water first:

- **NN/g, the power of defaults:** people keep what's filled in for them. So everything the recipe and the rig know is filled in, and the time, which changes with every brew, is left blank rather than guessed: a wrong time would be kept, and BrewStart heats on its own. https://www.nngroup.com/articles/the-power-of-defaults/
- **NN/g's heuristics, visibility of system status:** what CraftBeerPi did without being asked is said where you'll see it: in the import's result, and on the step itself (since 5 Dec, "heats when the step starts"). https://www.nngroup.com/articles/ten-usability-heuristics/
- **W3C WAI, labelling controls:** a control's name says its purpose. The + line is named for the step it adds, and a screen reader hears "Add Heat strike water: …". https://www.w3.org/WAI/tutorials/forms/labels/
- **Norman, forcing functions:** BrewStart couldn't start without a time, so Brew Steps, the copy that runs, wouldn't save one without it. Since 5 Dec there's nothing to force: with no time it heats as soon as its step starts (decision 24).
- **MIT 6.831 and NN/g on consistency:** a step's row reads and looks as Brew Day's does on both screens. Since 5 Dec both say "heats when the step starts" with no time.
- **NN/g, placeholders in form fields:** a hint inside a box can be taken for a value already there. So the empty time box has none; how to type a time is in the help line beside it. https://www.nngroup.com/articles/form-design-placeholders/
- **NN/g, error messages:** say what's wrong where it is, and help people get there. So a tap on a waiting SAVE goes to the box it waits for, whose "Needed" line says why. https://www.nngroup.com/articles/error-message-guidelines/

For short help in labelled rows:

- **NN/g, how people read on the web (Morkes and Nielsen):** in their test, concise text was 58% more usable, scannable text 47%, objective text 27%, and all three together 124%. Hence a line at most, and rows to scan. https://www.nngroup.com/articles/concise-scannable-and-objective-how-to-write-for-the-web/
- **NN/g, recognition rather than recall:** each label reads as its button or box does, so nothing has to be matched up in your head. https://www.nngroup.com/articles/recognition-and-recall/
- **NN/g's heuristics, visibility of system status:** the lit row says what the setting does now, beside the lit button. https://www.nngroup.com/articles/ten-usability-heuristics/
- **Norman, mapping:** the rows sit beside the control they explain, in its buttons' order, like the legend beside a selector switch.
- **W3C WAI, form instructions:** help is tied to its control in the code, so a screen reader hears it with the control, and each choice button with its own row. https://www.w3.org/WAI/tutorials/forms/instructions/
- **MIT 6.831, graphic design:** one way of drawing a label and its words, for help and figures alike, the labels one width so they line up.
- **The interaction-design checklist (settings and forms):** one line of help, the current value and the default. Hence the lit row and the BLANK rows.

For no time meaning it heats when the step starts:

- **NN/g, the power of defaults:** people keep what's filled in. Heating when the step starts is a safe default, as nothing heats until START, which Brew Day holds for a second. https://www.nngroup.com/articles/the-power-of-defaults/
- **NN/g's heuristics, error prevention and error messages:** a blank time isn't a mistake, so nothing calls it one; a time that has passed says what will happen and how to have it later. https://www.nngroup.com/articles/ten-usability-heuristics/
- **NN/g, user control and freedom:** a stored time goes in one visible move, CLEAR TIME, and UNDO brings it back.
- **The interaction-design checklist, actions that can't be undone:** heating the HLT now rather than at 6:35 PM is one, so it asks and HEAT NOW is held. Dropping a time before SAVE isn't, so it asks nothing.
- **Norman, feedback:** the step's row says what will happen, in your words: "heats when the step starts".

## Files

| File | What |
|---|---|
| `recipes.html` | The mockup, with a link to each moment along the top. Add `?bare` to hide the strip. |
| `BUILD-NOTES.md` | How to build it, part by part. |
| `recipes.css`, `recipes.js` | Its look and behaviour. |
| `recipes-data.js` | The simulator's recipes, vessels and import settings, and the made-up ones. |
| `recipes-catalog.js` | The plain names of each kind of step and its settings. |
| `other-layouts.html`, `.css`, `.js` | The two other layouts, drawn for their pictures: `?layout=vessel` and `?layout=sheet`. Kept as a record; not for the build. `rig.js` is Brew Day's drawing, copied from `design/brewday`. |
| `pictures/` | The moments at monitor, laptop, tablet and phone sizes; the three layouts side by side (`24-…`, `25-…`); Heat strike water and moving (`26-…` to `33-…`), today beside proposed (`34-…` to `36-…`), BrewStart's time on a simulator (`37-…`, `38-…`); the strike in the recipe editor (`39-…`, and `45-…` to `48-…`, with an older recipe's MashIn on the HLT in `57-…`); comparing two recipes (`49-…` to `56-…`); no time and CLEAR TIME (`58-…` to `62-…`), with the close-ups for `review-time.html` in `review-time/`; and today's pages (`today-…`). |
| `review-compare.html` | Comparing two recipes, step by step, for your review. |
| `review-time.html` | No time means it heats when the step starts: eight close-ups, one line each. |
