/* What the Recipe Book and Brew Steps pages know about each kind of step: its plain name (n), what it does (h), where
   + STEP lists it (g), and its settings in groups (parts). Each setting has a plain name, a short help line (h), and a
   row for each of its choices or special values (means: the label exactly as the control reads it, or BLANK or 0 for
   a box left empty or at nought, then a few words); its unit; what its control shows when blank (blank), or the choice
   the step takes for a blank one (blankAs), as CraftBeerPi's step reads it. CraftBeerPi's own names stay under each
   one in small type. A kind or a setting this page doesn't know (a plugin's) still shows, by CraftBeerPi's name and its
   own description. Every kind's settings are the ones the simulator's CraftBeerPi declares (GET /step2/). */
"use strict";
window.CBPI_STEP_CATALOG = (() => {
  const AUTO = {n: "Switch AUTO on", means: [["Yes", "AUTO on as it starts, off as it ends"], ["No", "nothing heats; you run the vessel by hand"]], opts: {Yes: "YES", No: "NO"}, blankAs: "No"};
  const VESSEL = {n: "Vessel", h: "The vessel it heats.", blank: "None chosen"};
  const PROBE = {n: "Probe", h: "The vessel's own unless you choose another.", blank: "The vessel's own"};
  return {
    /* + STEP's groups, in brewing order */
    GROUPS: [["before", "Before the brew"], ["mash", "Mash"], ["sparge", "Sparge"], ["boil", "Boil"], ["after", "After the boil"], ["any", "Any time"]],
    KINDS: {
      MashInStep: {n: "Mash in", g: "mash", h: "Heats the water, then waits for you to add the malt.",
        parts: [{rows: ["Kettle", "Sensor", "Temp", "AutoMode"]},
          {h: "When the water is ready", rows: ["Notification", "Stop_Pump_At_Strike"]},
          {h: "Heating more for the cold grain", rows: ["Grain_Kg", "Grain_Sensor", "Mash_Water"]}],
        p: {Kettle: VESSEL, Sensor: PROBE,
          Temp: {n: "Strike temperature", unit: "deg", h: "Heated to this before the malt goes in.",

            /* on the recipe's dough-in MashIn, the first step on the mash tun, Temp is the rest: the strike is the strike
               water step's (BrewStart's water temperature), and what MashIn heats to before the malt is said under it */
            rest: {n: "Rest temperature", unit: "deg", h: "Where the mash rests once the malt is in."},
            /* on a MashIn on the HLT that heats the strike water, as an older recipe's does, where the HLT heats under
               it: the same words as BrewStart's strike */
            under: {h: "The HLT heats a little under it."}},
          AutoMode: AUTO,
          Notification: {n: "Message", h: "Shown until you answer."},
          Stop_Pump_At_Strike: {n: "Stop the pump for the malt", means: [["Yes", "off for the malt, on again at NEXT STEP"], ["No", "keeps running"]], opts: {Yes: "YES", No: "NO"}, blankAs: "Yes"},
          Grain_Kg: {n: "Grain weight", unit: "kg"},
          /* its help follows the pre-heat and the mash figures (grainNote in recipes.js) */
          Grain_Sensor: {n: "Grain temperature", h: "A probe where the grain sits.", blank: "None"},
          Mash_Water: {n: "Mash water", unit: "L"}}},
      MashStep: {n: "Mash rest", g: "mash", h: "Heats the mash and holds it: a rest, or the mash out.",
        parts: [{rows: ["Kettle", "Sensor", "Temp", "Timer", "AutoMode"]}],
        p: {Kettle: VESSEL, Sensor: PROBE,
          Temp: {n: "Temperature", unit: "deg"},
          Timer: {n: "Minutes", unit: "min", h: "Counted once the mash is at temperature."},
          AutoMode: AUTO}},
      SpargeStep: {n: "Sparge", g: "sparge", h: "Heats the sparge water, waits while you set the hoses, then times the sparge.",
        parts: [{rows: ["Kettle", "Sensor", "Temp", "Timer", "Mash_Tun", "Notification"]}],
        p: {Kettle: {n: "Vessel", h: "The vessel that heats the sparge water: the HLT.", blank: "None chosen"}, Sensor: {n: "Probe", h: "The HLT's own unless you choose another.", blank: "The vessel's own"},
          Temp: {n: "Sparge water", unit: "deg", h: "Heated and held until you press SPARGE STARTED.", means: [["Blank", "the HLT is left alone"]]},
          Timer: {n: "Minutes", unit: "min", h: "Counted from SPARGE STARTED.", means: [["0", "until NEXT STEP"]]},
          Mash_Tun: {n: "Mash tun", h: "Its AUTO and pump go off as it starts: the pumps are yours.", blank: "None chosen"},
          Notification: {n: "Message", h: "Shown when the water is ready.", means: [["Blank", "asks you to set the hoses and start the pumps"]]}}},
      BoilStep: {n: "Boil", g: "boil", h: "Boils for a time and reminds you of up to six additions.",
        parts: [{rows: ["Kettle", "Sensor", "Temp", "Timer", "LidAlert", "AutoMode"]}, {h: "Additions", adds: true}],
        p: {Kettle: VESSEL, Sensor: PROBE,
          Temp: {n: "Boil temperature", unit: "deg", h: "The boil's minutes count from here."},
          Timer: {n: "Minutes", unit: "min"},
          LidAlert: {n: "Lid reminder", means: [["Yes", "a reminder near the boil, worded in Settings"]], opts: {Yes: "YES", No: "NO"}, blankAs: "No"},
          AutoMode: AUTO,
          First_Wort: {n: "First wort", opts: {Yes: "YES", No: "NO"}},
          First_Wort_text: {n: "First wort addition"}}},
      WhirlpoolStep: {n: "Whirlpool", g: "after", h: "A timed stand in the boil kettle.",
        parts: [{rows: ["Kettle", "Temp", "Timer"]}],
        p: {Kettle: {n: "Vessel", h: "Where the wort stands: the boil kettle.", blank: "None chosen"},
          Temp: {n: "Whirlpool temperature", unit: "deg", h: "If the wort falls 3.6 °F under this, asks whether to heat it back.", means: [["Blank", "never asks"]]},
          Timer: {n: "Minutes", unit: "min", h: "How long the stand lasts."}}},
      CooldownStep: {n: "Cool down", g: "after", h: "Waits until the wort has cooled to a temperature.",
        parts: [{rows: ["Kettle", "Sensor", "Temp", "Actor"]}],
        p: {Kettle: {n: "Vessel", blank: "None chosen"}, Sensor: {n: "Probe", h: "The probe it watches.", blank: "None chosen"},
          Temp: {n: "Cool to", unit: "deg", h: "A notification when the wort gets there."},
          Actor: {n: "Cooling water", h: "A valve or pump, on while it cools.", blank: "None"}}},
      NotificationStep: {n: "Message", g: "any", h: "Says something, then waits for you or moves on.",
        parts: [{rows: ["Notification", "AutoNext"]}],
        p: {Notification: {n: "Message"},
          AutoNext: {n: "Then", means: [["Wait", "until you answer"], ["Move on", "the next step starts at once"]], opts: {No: "WAIT", Yes: "MOVE ON"}, blankAs: "No"}}},
      WaitStep: {n: "Wait", g: "any", h: "Waits a number of minutes.", parts: [{rows: ["Timer"]}], p: {Timer: {n: "Minutes", unit: "min"}}},
      ToggleStep: {n: "Switch on or off", g: "any", h: "Switches a pump, valve or element on or off, and moves on.",
        parts: [{rows: ["Actor", "toggle_type"]}],
        p: {Actor: {n: "Switch", blank: "None chosen"}, toggle_type: {n: "To", opts: {On: "ON", Off: "OFF"}}}},
      ActorStep: {n: "Run a switch", g: "any", h: "Runs a switch for a number of minutes, then switches it off.",
        parts: [{rows: ["Actor", "Timer"]}],
        p: {Actor: {n: "Switch", blank: "None chosen"}, Timer: {n: "Minutes", unit: "min"}}},
      BrewStart: {n: "BrewStart", g: "before", h: "Heats the HLT's water, at its set time if any, holding it until NEXT.",
        parts: [{h: "When", rows: ["Timing", "Mode", "StartDate", "StartTime"], when: true},
          {h: "The water", rows: ["Ready_Temp", "Volume", "Volume_Unit", "Grain_Temp", "Campden_Reminder"], fill: true},
          // with no time still to come there is no notice to give, so the part is the HLT's alone (hBare)
          {h: "The HLT and the notice", hBare: "The HLT", rows: ["Heat_Kettle", "Heater_Watts", "NotifyBefore"]}],
        /* settings an older BrewStart still declares that nothing reads any more: never shown, never written. AutoNext
           went with BrewStart 1.3.0.post7, as nothing but NEXT moves BrewStart on */
        drop: ["AutoNext"],
        /* that either timing holds the water until NEXT is said once, in the step's own line at the top of its plate */
        p: {Timing: {n: "Timing", means: [["Ready by", "hot by the time, starting as early as it needs"], ["Start at", "heating starts at the time"]], opts: {"Ready by": "READY BY", "Start at": "START AT"}, blankAs: "Ready by"},
          Mode: {n: "Day", means: [["Today", "the day you press START"], ["Tomorrow", "the day after"], ["Date", "the date you pick"]], opts: {Today: "TODAY", Tomorrow: "TOMORROW", Date: "DATE"}, blankAs: "Today"},
          StartDate: {n: "Date"},
          // its line follows Timing (hBy: the setting, then a line for each of its values)
          StartTime: {n: "Time", hBy: ["Timing", {"Ready by": "When the water must be hot.", "Start at": "When heating starts."}], blank: "no time"},
          Heat_Kettle: {n: "Vessel", h: "The vessel with the element and all the water.", blank: "None chosen"},
          Ready_Temp: {n: "Strike temperature", unit: "deg", h: "How hot the water is heated.",
            /* as the strike water step's strike, where the HLT heats under it; the figures under the box say how far,
               and why */
            under: {h: "The HLT heats a little under it."}},
          Volume: {n: "HLT water", unit: "vol", h: "Fill the HLT with exactly this much water."},
          Volume_Unit: {n: "Water in", h: "The unit for HLT water.", means: [["Blank", "gal on a °F brewery, L on a °C one"]], opts: {gal: "GAL", L: "L"}},
          Grain_Temp: {n: "Grain temperature", unit: "deg", h: "Only for grain kept away from the boil kettle overnight.", means: [["Blank", "the boil kettle's probe"]], blank: "The boil kettle's probe"},
          Heater_Watts: {n: "Element", unit: "W", h: "Volts × amps, measured if you can, so READY BY knows when to start."},
          NotifyBefore: {n: "Notice before", unit: "min", h: "A notification this long before heating starts.", means: [["Blank", "15 min"], ["0", "none"]], blank: "15"},
          Campden_Reminder: {n: "Campden reminder", means: [["Yes", "SAVE shows the Campden dose for the HLT water"]], opts: {Yes: "YES", No: "NO"}, blankAs: "No"}},
        /* which settings show, as the plugin's own form shows them (its show_if): any one of the conditions is enough.
           The date only for a Date. The element and the notice show only with a time still to come (usesTime in
           recipes.js), which a form's fixed conditions can't say */
        show: {StartDate: [{Mode: ["Date"]}]}}
    },
    /* what each of a step's settings is, as CraftBeerPi declares it (its type and choices), for every kind above */
    TYPES: {
      MashInStep: {Temp: "number", Sensor: "sensor", Kettle: "kettle", Notification: "text", AutoMode: ["Yes", "No"], Grain_Kg: "number", Grain_Sensor: "sensor", Mash_Water: "number", Stop_Pump_At_Strike: ["Yes", "No"]},
      MashStep: {Timer: "number", Temp: "number", Sensor: "sensor", Kettle: "kettle", AutoMode: ["Yes", "No"]},
      SpargeStep: {Timer: "number", Temp: "number", Kettle: "kettle", Sensor: "sensor", Mash_Tun: "kettle", Notification: "text"},
      BoilStep: {Timer: "number", Temp: "number", Sensor: "sensor", Kettle: "kettle", LidAlert: ["Yes", "No"], AutoMode: ["Yes", "No"], First_Wort: ["Yes", "No"], First_Wort_text: "text",
        Hop_1: "number", Hop_1_text: "text", Hop_2: "number", Hop_2_text: "text", Hop_3: "number", Hop_3_text: "text", Hop_4: "number", Hop_4_text: "text", Hop_5: "number", Hop_5_text: "text", Hop_6: "number", Hop_6_text: "text"},
      CooldownStep: {Temp: "number", Sensor: "sensor", Actor: "actor", Kettle: "kettle"},
      WaitStep: {Timer: "number"},
      WhirlpoolStep: {Timer: "number", Temp: "number", Kettle: "kettle"},
      ToggleStep: {toggle_type: ["On", "Off"], Actor: "actor"},
      ActorStep: {Timer: "number", Actor: "actor"},
      NotificationStep: {Notification: "text", AutoNext: ["Yes", "No"]},
      BrewStart: {Timing: ["Ready by", "Start at"], Mode: ["Today", "Tomorrow", "Date"], StartDate: "date", StartTime: "time", Heat_Kettle: "kettle", Ready_Temp: "number", Volume: "number", Volume_Unit: ["gal", "L"], Grain_Temp: "number", Heater_Watts: "number", Campden_Reminder: ["No", "Yes"], NotifyBefore: "number"}
    },
    /* what a new step of each kind starts with: CraftBeerPi's own defaults for it, so a new step heats as it should.
       A new BrewStart is filled in from the rig instead (brewStartProps in recipes.js) */
    START: {MashInStep: {AutoMode: "Yes", Stop_Pump_At_Strike: "Yes"}, MashStep: {AutoMode: "Yes"}, BoilStep: {AutoMode: "Yes", LidAlert: "Yes", First_Wort: "No"},
      NotificationStep: {AutoNext: "No"}, ToggleStep: {toggle_type: "On"}}
  };
})();
