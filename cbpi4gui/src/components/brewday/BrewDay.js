import React, { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAlert } from "../alert/AlertProvider";
import { useCBPi } from "../data";
import "./fonts/barlow.css";
import { createBrewDay } from "./screen";

// CraftBeerPi's state as the screen's frame reads it, for the brew-day screen and the Settings page in its frame.
// waiting: the prompts CraftBeerPi waits on (AlertProvider), with how many times it has sent the list. retired and
// answer: why a prompt was taken down, and the button it was answered with when CraftBeerPi says. seen: the warnings
// and errors OK'd on any page or in BrewScribe, with how many times that has changed. version and commit: CraftBeerPi's
// release number and the commit of the checkout it runs from (GET /system/; "---" and null until it answers).
// brewscribe: whether the BrewScribe plugin loaded, true or false, null until CraftBeerPi says. clock:
// CraftBeerPi's clock as it was last set back to the computer's time (the topic "clock"), null until that happens
export const liveSnap = (state, alerts, retired, waiting = null, answer = null, seen = null) => ({
  connected: !!state.connection,
  version: state.version,
  commit: state.commit,
  brewscribe: state.brewscribe,
  kettles: state.kettle,
  logic: state.logic,
  stepTypes: state.stepTypes,
  actors: state.actors,
  sensors: state.sensors,
  sensorData: state.sensorData,
  config: state.config,
  steps: state.mashProfile,
  basic: state.mashBasic,
  timer: state.resttimer,
  timers: state.timers,
  strike: state.strike,
  clock: state.clock,
  alerts,
  retired,
  answer,
  waiting,
  seen,
});

// The brew-day screen: a fixed, full-window screen for brewing. It is not drawn by
// React: screen.js is the brew-day mockup's own code, so that it looks exactly like the mockup, and this
// component only hands it CraftBeerPi's state. It sits outside the app's menu bar and page frame - it has
// its own title bar and tabs - and while it is open the corner stack of notifications is hidden: its title
// bar shows CraftBeerPi's prompts instead. The buzzer (PLAY_BUZZER) is quiet too: the screen beeps for itself, two
// beeps for a new alert, question or error with SOUND on.
//
// ?demo=mash, sparge, hop, boilpower, fail, manual or offline shows one of the mockup's moments, on its demo data, instead of
// CraftBeerPi (cbpi-testbench's test_ui_brewday_identity.py compares it with the mockup). ?demo=resume and longprompt are the
// screen's own, for the title bar with two buttons and with CraftBeerPi's longest question (demo.js EXTRA).
const BrewDay = () => {
  const ref = useRef(null);
  const screen = useRef(null);
  const { state } = useCBPi();
  const alert = useAlert();
  const navigate = useNavigate();
  const go = useRef(navigate);
  go.current = navigate;
  const { remove, hideStack, quietBuzzer, alerts, retiredReason, retiredAnswer, waitingNow, waitingN, seenNow, seenN } = alert;

  useEffect(() => {
    const qs = new URLSearchParams(window.location.search);
    const demo = qs.get("demo");
    const title = document.title;
    // the screen puts the brewery's name first, once CraftBeerPi's settings arrive (screen.js, setBrewery)
    document.title = "Brew day · CraftBeerPi";
    if (hideStack) hideStack(true);
    if (quietBuzzer) quietBuzzer(true);
    screen.current = createBrewDay(ref.current, {
      demo,
      // the temperature graphs: ?graphs=none leaves them out; ?span=10, 30 or day picks the span they start at
      graphs: qs.get("graphs"),
      span: qs.get("span"),
      // with ?demo=, ?name= tries another brewery name in the title bar, as the mockup's does
      name: qs.has("name") ? qs.get("name") : null,
      // with ?demo=, ?brewscribe=none shows the screen where BrewScribe isn't installed, without its tab
      brewscribe: qs.get("brewscribe"),
      // with ?demo=, ?ver=release shows an installed release's versions, the release numbers only, and ?ver=none none
      ver: qs.get("ver"),
      // with ?demo=, ?clock=24 shows the screen with CraftBeerPi's CLOCK_FORMAT 24-hour, as the mockup's does
      clock: qs.get("clock"),
      // with ?demo=, ?slayer=hand or ?slayer=switched adds the boil kettle's steam condenser to any moment, as the mockup's does
      slayer: qs.get("slayer"),
      // with ?demo=, ?levels=tint adds the liquid in each vessel to any moment, and ?lsens=hlt,bk level sensors on those
      // vessels, as the mockup's do
      levels: qs.get("levels"),
      lsens: qs.get("lsens"),
      // with ?demo=, ?probes=two, two-coil, tun or one gives the mash tun's probes as the mockup's flag does: its control
      // probe at the tun's outlet or the HERMS outlet, and an info-only probe at the other place
      probes: qs.get("probes"),
      // with ?demo=, ?sws=step draws the strike water moments in the older shape, a strike water step (a MashIn on the HLT)
      // after BrewStart, and ?sws=hlt that step alone, as the mockup's flag does
      sws: qs.get("sws"),
      navigate: (path, options) => go.current(path, options),
      removeAlert: (id) => remove(id),
    });
    return () => {
      if (screen.current) screen.current.destroy();
      screen.current = null;
      document.title = title;
      if (hideStack) hideStack(false);
      if (quietBuzzer) quietBuzzer(false);
    };
  }, [remove, hideStack, quietBuzzer]);

  useEffect(() => {
    if (!screen.current) return;
    screen.current.update(liveSnap(state, alerts, retiredReason, waitingN ? { ids: waitingNow, n: waitingN } : null, retiredAnswer,
      seenN ? { ids: seenNow, n: seenN } : null));
  }, [state, alerts, retiredReason, retiredAnswer, waitingNow, waitingN, seenNow, seenN]);

  return <div ref={ref} className="bd-root" />;
};

export default BrewDay;
