/* The Recipe Book mockup's data. The simulator's (http://127.0.0.1:8012), read once and never written
   to, before the update that adds Heat strike water: its four recipes, its vessels, probes and switches, and the
   settings an import uses. Goldilocks Pale Ale is the test bench's BeerXML file (fixtures\goldilocks), as CraftBeerPi's
   importer keeps it since that update, with the grain at 60 °F, the garage's temperature, as in the brewer's own copy. Made up for the mockup, and
   saying so in their descriptions: House Pale Ale, Oatmeal Stout and Hefeweizen; the two BeerSmith files and what
   importing them gives; and the Brewfather list. */
"use strict";
window.CBPI_RECIPES = (() => {
  const MT = "oQhZqfBjSC88UNNcWE3CCv", HLT = "npqm66B5iuYbDt2KrvuDS5", BK = "b7qhSvKJ25y3qQivGZbdpi";
  const MTS = "G9je5TwkPNKDE3cRVXrSci", HLTS = "afft72Vaoj33KfkXVqyiD8", BKS = "bo8gTWBKSSJUeLfuSWUJmx";
  /* MashIn's words for the malt: the old ones the simulator's recipes have (MALT_WAS), which change 14's one-time fix
     updates; and the ones an import writes (MALT), one line that MashIn asks as a list */
  const MALT_WAS = "Target temperature reached. Please add malt.", MALT = "The mash tun is at temperature. Add the malt.";
  const mashIn = (t, extra = {}) => ({name: "MashIn", type: "MashInStep", props: {AutoMode: "Yes", Grain_Kg: 9.072, Kettle: MT, Notification: MALT_WAS, Sensor: MTS, Temp: String(t), Timer: 0, ...extra}});
  // a recipe's steps as an import gives them now: MashIn with the words it writes
  const imported = steps => steps.map(s => s.type === "MashInStep" ? {...s, props: {...s.props, Notification: MALT}} : s);
  const rest = (name, t, min) => ({name, type: "MashStep", props: {AutoMode: "Yes", Kettle: MT, Notification: "", Sensor: MTS, Temp: String(t), Timer: String(min)}});
  const sparge = (min = 40) => ({name: "Sparge", type: "SpargeStep", props: {Kettle: HLT, Mash_Tun: MT, Notification: "", Sensor: HLTS, Temp: "168", Timer: String(min)}});
  const boil = (min, adds, fw = null) => {
    const p = {AutoMode: "Yes", First_Wort: fw ? "Yes" : "No", First_Wort_text: fw || "", Kettle: BK, LidAlert: "Yes", Sensor: BKS, Temp: 210.2, Timer: String(min)};
    for (let i = 1; i <= 6; i++) { const a = adds[i - 1]; p[`Hop_${i}`] = a ? a[0] : null; p[`Hop_${i}_text`] = a ? a[1] : null; }
    return {name: "Boil Step", type: "BoilStep", props: p};
  };
  const wpHop = text => ({name: "Whirlpool Hop", type: "NotificationStep", props: {AutoNext: "No", Kettle: BK, Notification: text}});
  const wp = (t, min) => ({name: "Whirlpool", type: "WhirlpoolStep", props: {Kettle: BK, Temp: String(t), Timer: String(min)}});
  const at = s => Date.parse(s) / 1000;

  const v5steps = [mashIn(126), rest("Protein Rest", 126, 20), rest("Saccharification", 149, 40), rest("Mash Out", 168, 10), sparge(40),
    boil(90, [[60, "3.00 oz Centennial"], [15, "6.00 oz Willamette"], [15, "1 Whirlfloc Tablet"], [5, "3.00 oz Citra"]]),
    wpHop("Cool down to 170 F. Then add 1.50 oz Calypso."), wp(170, 20)];

  /* the Recipe Book, as GET /recipe/ lists it (basic data, file, modified) with each recipe's steps (GET /recipe/{file}).
     v5's mash_numbers are its BeerSmith export's, as the import keeps them in its basic data, in litres, kg and °C, with
     the three the HLT's water is worked out from (boil_l, top_up_kettle_l, lauter_dead_l: server change 7) and what
     MashIn's pre-heat is worked out from: BeerSmith's strike (infuse_temp_c, 134.6 °F), the rest it was for (rest_c,
     126 °F), the grain's and the tun's temperatures it took (65 °F, 72 °F), the tun (33 lb of steel at 0.12) and
     "Adjust Temp for Equip" (equip_adjust) */
  const BOOK = [
    {file: "YhweWUoDCyYKB887DJ9EXd", name: "Craftbeerpi Test Recipe v5", author: "John Doe", imported_from: "BeerXML", modified: at("2026-11-13T13:53:00"), steps: v5steps,
      mash_numbers: {grain_kg: 9.07184, infuse_l: 31.2675, for_grain_l: 28.390752, infusions_l: 40.731, boil_l: 87.0649728, top_up_kettle_l: 0, lauter_dead_l: 0,
        infuse_temp_c: 57.0, rest_c: 52.2222, grain_temp_c: 18.3333, tun_temp_c: 22.2222, tun_kg: 14.968536, tun_cal_g_c: 0.12, equip_adjust: true}},
    /* a 10 gal batch set up for this brewery: 21 lb of grain at 60 °F, 8.64 gal of mash water, BeerSmith's strike
       165.0 °F for a 152 °F rest, 12.21 gal before the boil. Imported since the update, so it starts with the Heat strike water the
       import adds: the recipe's strike and water, the rig's HLT, element and Campden choice, and no time yet */
    {file: "goldilocksPaleAle000001", name: "Craftbeerpi Goldilocks Pale Ale", author: "John Doe", imported_from: "BeerXML", modified: at("2026-11-12T19:05:00"),
      steps: [{name: "Heat strike water", type: "BrewStart", props: {Timing: "Ready by", Mode: "Tomorrow", StartDate: "", StartTime: "", Heat_Kettle: HLT, Ready_Temp: 165.0,
          Volume: 17.7, Volume_Unit: "gal", Grain_Temp: "", Heater_Watts: 6500, Campden_Reminder: "Yes", NotifyBefore: ""}},
        mashIn(152, {Grain_Kg: 9.525}), rest("Saccharification", 152, 60), rest("Mash Out", 168, 10), sparge(45),
        boil(60, [[60, "0.50 oz Magnum"], [15, "2.00 oz Cascade"], [15, "1 Whirlfloc Tablet"], [5, "1.00 oz Centennial"]]),
        wpHop("Cool down to 170 F. Then add 2.00 oz Citra."), wp(170, 20)],
      mash_numbers: {grain_kg: 9.525432, infuse_l: 32.687031, for_grain_l: 29.81029, infusions_l: 32.687031, boil_l: 46.213835, top_up_kettle_l: 0, lauter_dead_l: 0,
        infuse_temp_c: 73.8889, rest_c: 66.6667, grain_temp_c: 15.5556, tun_temp_c: 22.2222, tun_kg: 14.968536, tun_cal_g_c: 0.12, equip_adjust: true, lacks: []}},
    {file: "FtHtz5YsgsSFEikqEieXJb", name: "Craftbeerpi Test Recipe v4", author: "John Doe", imported_from: "BeerXML", modified: at("2026-11-05T15:50:00"),
      steps: [mashIn(126), rest("Saccharification", 126, 20), rest("Mash Step", 149, 40),
        boil(90, [[15, "6.00 oz Willamette"], [15, "1 Whirlfloc Tablet"], [5, "3.00 oz Citra"]]),
        wpHop("Cool down to 170 F. Then add 1.50 oz Calypso."), wp(170, 20)]},
    {file: "JimaSx8vJFQoZ2wjioiVRT", name: "Craftbeerpi Test Recipe v3", author: "John Doe", imported_from: "BeerXML", modified: at("2026-11-05T15:50:00"),
      steps: [mashIn(152), rest("Saccharification", 152, 60), rest("Mash Out", 168, 10),
        boil(90, [[15, "6.00 oz Willamette"], [5, "3.00 oz Citra"]]),
        wpHop("Cool down to 170 F. Then add 1.50 oz Calypso."), wp(170, 20)]},
    {file: "Sm2ziW9v2nxAMid7ft6PTr", name: "BrewStart ready-by demo", author: "John Doe", desc: "rig-update.html step 9b with the sim's vessels: hot strike water by a set time", modified: at("2026-10-27T16:26:00"),
      steps: [
        {name: "Hot water by a set time", type: "BrewStart", props: {AutoNext: "Yes", Campden_Reminder: "Yes", Heat_Kettle: HLT, Heater_Watts: 6500, Mode: "Today", Ready_Temp: 152, StartTime: "18:35", Timing: "Ready by", Volume: 10.6, Volume_Unit: "gal", NotifyBefore: ""}},
        {name: "Heat the strike water", type: "MashInStep", props: {AutoMode: "Yes", Kettle: MT, Sensor: MTS, Stop_Pump_At_Strike: "Yes", Temp: 152, Notification: ""}},
        {name: "10 minute hold", type: "MashStep", props: {AutoMode: "Yes", Kettle: MT, Sensor: MTS, Temp: 152, Timer: 10}}]},
    {file: "demoHousePaleAle0000001", name: "House Pale Ale", author: "John Doe", desc: "Demonstration recipe, made up for the mockup.", modified: at("2026-11-19T20:14:00"),
      steps: [mashIn(152), rest("Saccharification", 152, 60), rest("Mash Out", 168, 10), sparge(40),
        boil(60, [[60, "1.00 oz Magnum"], [15, "1 Whirlfloc Tablet"], [10, "1.00 oz Cascade"], [0, "2.00 oz Cascade"]])]},
    {file: "demoOatmealStout0000001", name: "Oatmeal Stout", author: "John Doe", imported_from: "Brewfather", desc: "Demonstration recipe, made up for the mockup.", modified: at("2026-11-08T18:02:00"),
      steps: [mashIn(154), rest("Saccharification", 154, 60), rest("Mash Out", 168, 10), sparge(40),
        boil(60, [[60, "1.50 oz East Kent Goldings"], [15, "1 Whirlfloc Tablet"]])]},
    {file: "demoHefeweizen000000001", name: "Hefeweizen", author: "John Doe", imported_from: "BeerXML", desc: "Demonstration recipe, made up for the mockup.", modified: at("2026-10-02T21:30:00"),
      steps: [mashIn(111), rest("Ferulic Acid Rest", 111, 15), rest("Saccharification", 152, 45), rest("Mash Out", 168, 10), sparge(30),
        boil(90, [[60, "1.00 oz Hallertau"]])]}
  ];

  /* what a BeerSmith file holds, as GET /upload/xml lists it after it is sent, and what IMPORT gives: the recipe the
     import keeps in the book (with the Mash Out it adds when a recipe has none, and MashIn's words as it writes them)
     and CraftBeerPi's own words */
  const v6steps = [mashIn(126), rest("Protein Rest", 126, 20), rest("Saccharification", 150, 45), rest("Mash Out", 168, 10), sparge(40),
    boil(90, [[60, "3.00 oz Centennial"], [30, "1.00 oz Simcoe"], [15, "6.00 oz Willamette"], [15, "1 Whirlfloc Tablet"], [10, "1 tsp Yeast Nutrient"], [5, "3.00 oz Citra"]]),
    wpHop("Cool down to 170 F. Then add 1.50 oz Calypso."), wp(170, 20)];
  const FILES = {
    v6: {name: "Craftbeerpi Test Recipe v6.xml", kind: "BeerXML", recipes: [
      /* its mash figures are made up for the mockup too: a pound more grain than v5 at the same 1.5 qt/lb, so more
         mash water, with BeerSmith's strike, rest, temperatures and tun as v5's */
      {id: "1", name: "Craftbeerpi Test Recipe v6", steps: imported(v6steps),
        mash_numbers: {grain_kg: 9.52544, infuse_l: 32.705958, for_grain_l: 29.82921, infusions_l: 42.169542, boil_l: 87.0649728, top_up_kettle_l: 0, lauter_dead_l: 0,
          infuse_temp_c: 57.0, rest_c: 52.2222, grain_temp_c: 18.3333, tun_temp_c: 22.2222, tun_kg: 14.968536, tun_cal_g_c: 0.12, equip_adjust: true},
        warn: ["Boil additions without a reminder", "This recipe has 7 boil additions, but the boil step can remind you of only six. No reminder for: 1.00 oz Citra, at the end of the boil. Watch the clock for it, or set a timer on the brew-day screen."]}]},
    export: {name: "BeerSmith export.xml", kind: "BeerXML", recipes: [
      {id: "1", name: "Craftbeerpi Test Recipe v5", steps: imported(v5steps)},
      {id: "2", name: "Rye Pale Ale", steps: imported([mashIn(152), rest("Saccharification", 152, 60), rest("Mash Out", 168, 10), sparge(40), boil(60, [[60, "1.00 oz Magnum"], [5, "2.00 oz Mosaic"]])])},
      {id: "3", name: "Dry Irish Stout", steps: imported([mashIn(150), rest("Saccharification", 150, 60), rest("Mash Out", 168, 10), sparge(40), boil(60, [[60, "2.00 oz East Kent Goldings"]])])}]},
    /* the BeerXML file CraftBeerPi kept from the last upload, which IMPORT lists as the page opens */
    kept: {name: "beer.xml", kind: "BeerXML", kept: true, recipes: [{id: "1", name: "Craftbeerpi Test Recipe v5", steps: imported(v5steps)}]}
  };

  /* Brewfather: the simulator has no user ID or API key, so its list is empty. The list here is made up */
  const BREWFATHER = ["Amber Ale", "Belgian Dubbel", "Best Bitter", "Brown Porter", "Czech Pilsner", "German Pils", "Kölsch",
    "Märzen", "Oatmeal Stout", "Rye IPA", "Saison", "Scotch Ale", "Vienna Lager", "Witbier"].map((name, i) => ({id: "bf" + i, name}));

  return {
    UNIT: "F",
    BREWERY: "EBrews - Simulator",
    /* the simulator's mash tun runs PID_HERMS, so it is a HERMS brewery: with AddStrikeWaterStep Yes (CONFIG), imports
       and LOAD add Heat strike water */
    HERMS: true,
    /* the HLT's capacity, in the brewery's volume unit, as the Hardware page gives it on the simulator; no least water
       set there, so CraftBeerPi takes 15% of the capacity */
    KETTLES: [{id: HLT, name: "HLT", capacity: 20, min_water: null}, {id: MT, name: "Mash Tun"}, {id: BK, name: "Boil Kettle"}],
    SENSORS: [{id: HLTS, name: "HLT Temp"}, {id: MTS, name: "Mash Temp"}, {id: BKS, name: "Boil Temp"}],
    ACTORS: [{id: "ekAhWurViFMGBSQHoUMEr7", name: "HLT Heater"}, {id: "BrewDayHLTPump00000001", name: "HLT Pump"}, {id: "TZf9NpePBSrStdEqr6VoTX", name: "Mash Pump"}, {id: "CPgMajE4XGucCT8fbw2xQf", name: "Boil Heater"}, {id: "TB4KRvhTsWJXEJro2VdT7k", name: "Glycol Pump"}],
    /* the settings an import goes by (UploadController.get_config_values), as the simulator has them */
    CONFIG: {MASH_TUN: MT, BoilKettle: BK, steps_boil_temp: 210.2, steps_whirlpool_temp: 170, steps_sparge: "SpargeStep", AddMashInStep: "Yes", AddMashOutStep: "Yes", AddStrikeWaterStep: "Yes", AutoMode: "Yes", AUTHOR: "John Doe", brewfather_user_id: "", brewfather_api_key: "", steps_boil_lid_alert: "Turn on the Steam Slayer mister", CONFIRM_BEFORE_BOIL: "Yes",
      /* the new setting for server change 7, in the brewery's units: gal per lb with °F (L per kg with °C) */
      GRAIN_ABSORPTION: 0.12,
      /* the new setting for times of day: "12-hour", as CraftBeerPi adds it, or "24-hour". Missing means 24-hour */
      CLOCK_FORMAT: "12-hour"},
    BOOK, FILES, BREWFATHER,
    /* today, in the mockup: brew day's morning, as on the brew-day mockup's pre-brew check */
    TODAY: "2026-11-22"
  };
})();
