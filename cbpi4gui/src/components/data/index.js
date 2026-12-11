import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import CBPiWebSocket from "./websocket";
import { actorapi } from "./actorapi";
import { useEventCallback } from "@mui/material";
import { useAlert } from "../alert/AlertProvider";
import { kettleapi } from "./kettleapi";
import { fermenterapi } from "./fermenterapi";
import { sensorapi } from "./sensorapi";

export const CBPiContext = createContext({});

// The strike water helper's state as this page keeps it: the newer by CraftBeerPi's brewing clock of what it had and
// what has just come, with when this page heard it.
const newerStrike = (cur, x) => (!x || typeof x !== "object" ? cur : cur && Number(cur.now) > Number(x.now) ? cur : { ...x, received: Date.now() });

export const CBPiProvider = ({ children }) => {
  const [sensors, setSensors] = useState([]);
  const [sensorData, setSensorData] = useState({});
  const [sensorDataType, setSensorDataType] = useState({});
  const [sensorInRange, setSensorInRange] = useState({});
  const [config, setConfig] = useState({});
  const [actors, setActors] = useState([]);
  const [logic, setLogic] = useState([]);
  const [actorTypes, setActorTypes] = useState([]);
  const [sensorTypes, setSensorTypes] = useState([]);
  const [kettle, setKettle] = useState([]);
  const [mashProfile, setMashProfile] = useState([]);
  const [FermenterProfile, setFermenterProfile] = useState([]);
  const [mashBasic, setMashBasic] = useState([]);
  const [stepTypes, setStepTypes] = useState([]);
  const [stepTypesFermenter, setStepTypesFermenter] = useState([]);
  const [auth, setAuth] = useState(null);
  const [plugins, setPlugins] = useState([]);
  const [temp, setTemp] = useState("");
  const [version, setVersion] = useState("---");
  const [spindledata, setSpindledata] = useState(false);
  const [guiversion, setGUIersion] = useState("---");
  const [codename, setCodename] = useState("---");
  // The commit of the checkout CraftBeerPi runs from: null when installed by pip, or until it answers.
  const [commit, setCommit] = useState(null);
  // Whether the BrewScribe plugin loaded (core 4.7.7.post108's brewscribe, in GET /system/ and as the page connects): true
  // or false; null until CraftBeerPi says. Brew Day, the recipe pages and Settings follow it.
  const [brewscribe, setBrewscribe] = useState(null);
  const a = useAlert();
  const [notification, setNotifiaction] = useState("");
  const [allnotifications, setAllNotifiactions] = useState([]);
  const [fermenter, setFermenter] = useState([]);
  const [fermenterlogic, setFermenterLogic] = useState([]);
  const [fermentersteps, setFermenterSteps] = useState([]);
  const [connection, setConnection] = useState(false);
  const [bf_recipes,setBF_recipes] = useState([]);
  const [system, setSystem] = useState([]) ;
  // The brew-day screen's rest timer, kept by the server so every screen shows
  // the same one: {remaining, running, scale}, plus when this page heard it,
  // to count down between messages.
  const [resttimer, setRestTimer] = useState(null);
  // Its timers, up to four, kept the same way: {timers, max, names, now, scale}, plus when this page heard it.
  // null from a CraftBeerPi without them: the screen keeps its one rest timer.
  const [timers, setTimers] = useState(null);
  // The strike water helper's state (GET /step2/strike and the topic "strike"), plus when this page heard it: the newer
  // of the two by CraftBeerPi's brewing clock. null from a CraftBeerPi without the helper (404): the screen shows no box.
  const [strike, setStrike] = useState(null);
  // Generation counter incremented whenever CraftBeerPi's clock resets or the websocket reconnects after a drop, so
  // an older in-flight GET /step2/strike stamped in the future can never overwrite the refreshed state.
  const strikeEpoch = useRef(0);
  const lostConn = useRef(false);
  const fetchStrike = useCallback(() => {
    const ep = strikeEpoch.current;
    axios.get("/step2/strike").then((res) => {
      if (ep !== strikeEpoch.current) return;
      setStrike((cur) => newerStrike(cur, res.data));
    }).catch(() => {});
  }, []);
  // CraftBeerPi's clock set back to the computer's time (a simulator's change of speed, core 4.7.7.post63): the topic
  // "clock", {now, scale, was, moved}, plus when this page heard it. null until it comes.
  const [clock, setClock] = useState(null);
  // The "figures" topics ({changed, figure}: a USE, BACK TO, LEAVE OUT or a brew ended), numbered as they came: n the
  // last one's number, recent the last 20 with theirs. Topics that come together are drawn in one render, so the Figures
  // page takes every one it hasn't had from recent, not only the last. null until one comes.
  const [figures, setFigures] = useState(null);

  const onMessage = useCallback((data) => {
    //console.log("WS", data);
    switch (data.topic) {
      case "configupdate":
        // Keep the settings view honest.
        //
        // setConfig was called exactly once, in the initial bootstrap fetch,
        // and the server had no config topic at all - so a browser's idea of
        // the configuration was whatever it loaded with and never changed.
        // The settings page only appeared to work because its save path calls
        // navigate(0), a full page reload. A change from anywhere else was
        // invisible: the API, a plugin, a second browser, a phone in the
        // brewery while the laptop sits in the kitchen.
        //
        // Observed on the rig: the server was running at SIM_TIME_SCALE 60
        // while this menu showed 1. The same applies to TEMP_UNIT,
        // CONFIRM_BEFORE_BOIL and NOTIFY_ON_ERROR - settings that change what
        // the rig does and what it warns about.
        setConfig(() => data.data);
        break;
      case "kettleupdate":
        setKettle(() => data.data);
        break;
      case "fermenterupdate":
        setFermenter(() => data.data);
        //console.log(data.data);
        break;
      case "fermenterstepupdate":
        setFermenterSteps(() => data.data);
        break;
      case "actorupdate":
        setActors(() => data.data);
        break;
      case "sensorstate":
        setSensorData((current) => ({ ...current, [data.id]: data.value }));
        setSensorDataType((current) => ({ ...current, [data.id]: data.datatype }));
        setSensorInRange((current) => ({ ...current, [data.id]: data.inrange }));
        break;
      case "step_update":
        setMashProfile(() => data.data);
        break;
      case "mash_profile_update":
        setMashProfile(() => data.data.steps);
        setMashBasic(data.data.basic);
        break;
      case "sensorupdate":
        setSensors(() => data.data);
        break;
      case "connection/success":
          setConnection(true);
          if (typeof data.brewscribe === "boolean") setBrewscribe(data.brewscribe);
          if (lostConn.current) {
            lostConn.current = false;
            strikeEpoch.current += 1;
            setStrike(null);
            fetchStrike();
          }
          break;
      case "connection/lost":
          lostConn.current = true;
          setConnection(false);
          break;
      case "notifiaction":
        a.show(data.id, data.title, data.message, data.type, data.action, undefined, data.kind, data.step_id);
        break;
      case "notification_retired":
        // Answered - on this page or another - or no longer applying. With the
        // button it was answered with, when the server says.
        a.remove(data.id, data.reason, data.answer);
        break;
      case "notification_waiting":
        // Sent on connecting: the prompts whose buttons still do something.
        // Any other this page shows is left from before a server restart.
        a.keepWaiting(data.data);
        break;
      case "notification_seen":
        // Sent on connecting: the warnings and errors OK'd so far, on any page
        // or in BrewScribe.
        a.markSeen(data.data);
        break;
      case "notificationupdate":
          setAllNotifiactions(() => data.data);
          break;
      case "bfupdate":
          setBF_recipes(() => data.data);
          //console.log(data.data)
          break;
      case "systemupdate":
          setSystem(() => data.data);
          break;
      case "resttimer":
          setRestTimer(data.data ? { ...data.data, received: Date.now() } : null);
          break;
      case "timers":
          setTimers(data.data ? { ...data.data, received: Date.now() } : null);
          break;
      case "strike":
          setStrike((cur) => newerStrike(cur, data.data));
          break;
      case "clock":
          // A clock step can move CraftBeerPi's clock backward; clear cached strike state and refetch so newerStrike
          // never discards messages stamped on the new clock.
          strikeEpoch.current += 1;
          setStrike(null);
          fetchStrike();
          setClock(data.data && typeof data.data === "object" ? { ...data.data, received: Date.now() } : null);
          break;
      case "figures":
          setFigures((cur) => {
            const n = (cur ? cur.n : 0) + 1;
            return { data: data.data, n, recent: [...(cur ? cur.recent : []), { data: data.data, n }].slice(-20) };
          });
          break;
      default:
        break;
    }
  });

  useEffect(() => {
    setNotifiaction(null);
  }, [notification]);

  useEffect(() => {
    const ws = new CBPiWebSocket(onMessage, alert);
    ws.connect();

    axios.get("/system/").then((res) => {
      const data = res.data;
      console.log(data)
      setKettle(data.kettle.data);
      setFermenter(data.fermenter.data);
      setFermenterLogic(Object.values(data.fermenter.types));
      setFermenterSteps((data.fermentersteps));
      setSensors(data.sensor.data);
      setActors(data.actor.data);
      setLogic(Object.values(data.kettle.types));
      setActorTypes(Object.values(data.actor.types));
      setSensorTypes(Object.values(data.sensor.types));
      setMashProfile(data.step.steps);
      setFermenterProfile(data.fermenter.data);
      setMashBasic(data.step.basic);
      setConfig(data.config);
      setVersion(data.version);
      setSpindledata(data.spindledata);
      setGUIersion(data.guiversion);
      setCodename(data.codename);
      setCommit(data.commit || null);
      if (typeof data.brewscribe === "boolean") setBrewscribe(data.brewscribe);
      setStepTypes(Object.values(data.step.types));
      setStepTypesFermenter(Object.values(data.fermenter.steptypes));
      setAuth(true);
      setConnection(true);
      setAllNotifiactions(data.notifications);
      setBF_recipes(data.bf_recipes);
      setSystem(data.system);
      if (data.resttimer) setRestTimer({ ...data.resttimer, received: Date.now() });
      if (data.timers) setTimers({ ...data.timers, received: Date.now() });
      });
    // the strike water helper's state, which a CraftBeerPi without the helper doesn't have (404)
    fetchStrike();
  }, []);

  // Step API
  const get_step_by_id = (id) => mashProfile.find((item) => item.id === id);
  const add_kettle = (data, onSuccess = () => {}, onError = () => {}) => kettleapi.add(data, onSuccess, onError);
  const update_kettle = (id, data, onSuccess = () => {}, onError = () => {}) => kettleapi.save(id, data, onSuccess, onError);
  const delete_kettle = (id, onSuccess = () => {}, onError = () => {}) => kettleapi.remove(id, onSuccess, onError);
  const target_temp_kettle = useEventCallback((id, temp) => kettleapi.target_temp(id, temp), []);
  const kettle_action = useEventCallback((id, action, parameter = {}) => kettleapi.action(id, action, parameter), []);
  const toggle_logic = useEventCallback((id) => kettleapi.toggle(id), []);

  const get_fermentersteps_by_id = (fermenterid, id) => fermentersteps.find((item) => item.id === fermenterid);
  const add_fermenter = (data, onSuccess = () => {}, onError = () => {}) => fermenterapi.add(data, onSuccess, onError);
  const update_fermenter = (id, data, onSuccess = () => {}, onError = () => {}) => fermenterapi.save(id, data, onSuccess, onError);
  const delete_fermenter = (id, onSuccess = () => {}, onError = () => {}) => fermenterapi.remove(id, onSuccess, onError);
  const target_temp_fermenter = useEventCallback((id, temp) => fermenterapi.target_temp(id, temp), []);
  const target_pressure_fermenter = useEventCallback((id, pressure) => fermenterapi.target_pressure(id, pressure), []);
  const toggle_logic_fermenter = useEventCallback((id) => fermenterapi.toggle(id), []);

  const add_actor = (data, onSuccess = () => {}, onError = () => {}) => actorapi.add(data, onSuccess, onError);
  const update_actor = (id, data, onSuccess = () => {}, onError = () => {}) => actorapi.save(id, data, onSuccess, onError);
  const delete_actor = (id, onSuccess = () => {}, onError = () => {}) => actorapi.remove(id, onSuccess, onError);
  const get_actor_by_id = (id) => actors.find((item) => item.id === id);
  const set_actor_power = useEventCallback((id, power) => actorapi.set_power(id, power), []);
  const set_actor_output = useEventCallback((id, output) => actorapi.set_output(id, output), []);

  const toggle_actor = useEventCallback((id) => {
    const actor = get_actor_by_id(id);
    if (!actor) return;
    if (actor.state === false) {
      actorapi.on(id, (data) => setActors((current_actors) => current_actors.map((item, index) => (item.id === id ? { ...item, state: true } : item))));
    } else {
      actorapi.off(id, (data) => setActors((current_actors) => current_actors.map((item, index) => (item.id === id ? { ...item, state: false } : item))));
    }
  }, []);

  const add_sensor = (data, onSuccess = () => {}, onError = () => {}) => sensorapi.add(data, onSuccess, onError);
  const update_sensor = (id, data, onSuccess = () => {}, onError = () => {}) => sensorapi.save(id, data, onSuccess, onError);
  const delete_sensor = (id, onSuccess = () => {}, onError = () => {}) => sensorapi.remove(id, onSuccess, onError);

  const get_sensor_by_id = (id) => sensors.find((item) => item.id === id);

  const value = {
    state: { sensors, version, guiversion, codename, commit, brewscribe, actors, logic, kettle, fermenter, fermenterlogic, auth, plugins, temp, sensorData, sensorDataType, sensorInRange, spindledata,
             actorTypes, sensorTypes, config, mashProfile, fermentersteps, FermenterProfile, mashBasic, stepTypes, stepTypesFermenter, connection, allnotifications, bf_recipes, system, resttimer, timers, strike, clock, figures },
    actions: {
      delete_kettle,
      add_kettle,
      target_temp_kettle,
      kettle_action,
      toggle_logic,
      update_kettle,
      delete_fermenter,
      add_fermenter,
      target_temp_fermenter,
      target_pressure_fermenter,
      toggle_logic_fermenter,
      update_fermenter,
      add_actor,
      update_actor,
      delete_actor,
      toggle_actor,
      get_actor_by_id,
      set_actor_power,
      set_actor_output,
      add_sensor,
      update_sensor,
      delete_sensor,
      get_sensor_by_id,
      get_step_by_id,
      get_fermentersteps_by_id,
    },
  };

  return ( <>
  <CBPiContext.Provider value={value}>{children}</CBPiContext.Provider>
    </>
  );
};

export const useCBPi = () => {
  const { state, actions } = useContext(CBPiContext);
  const value = useMemo(() => {
    return {
      state,
      connection: state.connection,
      version: state.version,
      guiversion: state.guiversion,
      codename: state.codename,
      kettle: state.kettle,
      fermenter: state.fermenter,
      actor: state.actors,
      actorTypes: state.actorTypes,
      sensor: state.sensors,
      sensorTypes: state.sensorTypes,
      config: state.config,
      system: state.system,
      spindledata: state.spindledata,
      actions,
    };
  }, [state]);
  return value;
};

export const useSensor = (id = null) => {
  const { sensor } = useCBPi();
  const value = useMemo(() => {
    return id === null ? sensor : sensor.find((item) => item.id === id);
  }, [sensor, id]);
  return value;
};

export const useKettle = (id) => {
  const { kettle } = useCBPi();
  const value = useMemo(() => {
    return kettle.find((item) => item.id === id);
  }, [kettle, id,]);
  return value;
};

export const useFermenter = (id) => {
  const { fermenter } = useCBPi();
  const value = useMemo(() => {
    return fermenter.find((item) => item.id === id);
  }, [fermenter, id,]);
  return value;
};

export const useActor = (id = null) => {
  const { actor } = useCBPi();
  const value = useMemo(() => {
    return id === null ? actor : actor.find((item) => item.id === id);
  }, [actor, id]);
  return value;
};
export const useActorType = (name = null) => {
  const { actorTypes } = useCBPi();
  const value = useMemo(() => {
    return name === null ? actorTypes : actorTypes.find((item) => item.name === name);
  }, [actorTypes, name]);
  return value;
};

export const useKettleLogicType = (name = null) => {
  // The kettle counterpart of useActorType.
  //
  // The server already publishes every logic type with its declared actions
  // and their parameters - `logic` is populated from data.kettle.types - but
  // nothing read the actions, so a kettle logic could declare an action and
  // have no way to offer it. Actors and fermenter steps both already render
  // theirs; kettles were the gap.
  //
  // Read from state rather than destructured off useCBPi(): that hook exposes
  // a hand-maintained subset of state - actorTypes is on it, logic is not - so
  // `const { logic } = useCBPi()` is undefined and `logic.find` throws during
  // render. React then unmounts the whole tree and the interface goes black.
  // Defaulted to an empty array for the same reason: a component must not be
  // one missing key away from taking the dashboard down.
  const { state } = useCBPi();
  const logic = (state && state.logic) || [];
  const value = useMemo(() => {
    return name === null ? logic : logic.find((item) => item.name === name);
  }, [logic, name]);
  return value;
};

export const useSensorType = (name = null) => {
  const { sensorTypes } = useCBPi();
  const value = useMemo(() => {
    return name === null ? sensorTypes : sensorTypes.find((item) => item.name === name);
  }, [sensorTypes, name]);
  return value;
};

