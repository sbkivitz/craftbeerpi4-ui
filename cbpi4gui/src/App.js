import { Container, GlobalStyles } from "@mui/material";
import { styled } from '@mui/material/styles';
import CssBaseline from "@mui/material/CssBaseline";
import React, {useRef, useLayoutEffect, useState} from "react";
import { HashRouter as Router, Routes, Route, Outlet } from "react-router-dom";
import "./App.css";
import About from "./components/about";
import ConnectionBanner from "./components/util/ConnectionBanner";
import CBPiSystem from "./components/system";
import {Dashboard2 , FixDashboard} from "./components/dashboard/Dashboard";
import BrewDay from "./components/brewday/BrewDay";
import Hardware from "./components/hardware";
import Fermenters from "./components/hardware/Fermenters";
import FermenterForm from "./components/hardware/FermenterForm";
import Plugins from "./components/plugins";
import FermenterProfile from "./components/fermenterprofile";
import Settings from "./components/settings";
import FermenterStepForm from "./components/fermenterprofile/FermenterStepForm";
import Recipes from "./components/recipes";
import FermenterRecipes from "./components/fermenterrecipes";
import FermenterRecipeEditor from "./components/fermenterrecipes/FermenterRecipeEditor";
import Figures from "./components/figures";
import MainMenu from "./components/MainMenu";
import { Spindledata } from "./components/spindledata";
import SpindleCalForm from "./components/spindledata/SpindleCalForm";
import CurrentSpindleData from "./components/spindledata/CurrentSpindleData";


const PREFIX = 'CraftBeerPiApp';

const classes = {
  root: `${PREFIX}-root`,
  toolbar: `${PREFIX}-toolbar`,
  toolbarIcon: `${PREFIX}-toolbarIcon`,
  appBar: `${PREFIX}-appBar`,
  appBarShift: `${PREFIX}-appBarShift`,
  menuButton: `${PREFIX}-menuButton`,
  menuButtonHidden: `${PREFIX}-menuButtonHidden`,
  title: `${PREFIX}-title`,
  drawerPaper: `${PREFIX}-drawerPaper`,
  drawerPaperClose: `${PREFIX}-drawerPaperClose`,
  appBarSpacer: `${PREFIX}-appBarSpacer`,
  content: `${PREFIX}-content`,
  container: `${PREFIX}-container`,
  paper: `${PREFIX}-paper`,
  fixedHeight: `${PREFIX}-fixedHeight`,
  dashoard: `${PREFIX}-dashoard`,
  snack: `${PREFIX}-snack`
};

const Root = styled('div')((
  {
    theme
  }
) => ({
  [`& .${classes.root}`]: {
    display: "flex",
  },

  [`& .${classes.toolbar}`]: {
    paddingRight: 24, // keep right padding when drawer closed
  },

  [`& .${classes.toolbarIcon}`]: {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    padding: "0 8px",
    ...theme.mixins.toolbar,
  },

  [`& .${classes.appBar}`]: {
    zIndex: theme.zIndex.drawer + 1,
    transition: theme.transitions.create(["width", "margin"], {
      easing: theme.transitions.easing.sharp,
      duration: theme.transitions.duration.leavingScreen,
    }),
  },

  [`& .${classes.appBarShift}`]: {
    marginLeft: drawerWidth,
    width: `calc(100% - ${drawerWidth}px)`,
    transition: theme.transitions.create(["width", "margin"], {
      easing: theme.transitions.easing.sharp,
      duration: theme.transitions.duration.enteringScreen,
    }),
  },

  [`& .${classes.menuButton}`]: {
    marginRight: 36,
  },

  [`& .${classes.menuButtonHidden}`]: {
    display: "none",
  },

  [`& .${classes.title}`]: {
    flexGrow: 1,
  },

  [`& .${classes.drawerPaper}`]: {
    position: "relative",
    whiteSpace: "nowrap",
    width: drawerWidth,
    transition: theme.transitions.create("width", {
      easing: theme.transitions.easing.sharp,
      duration: theme.transitions.duration.enteringScreen,
    }),
  },

  [`& .${classes.drawerPaperClose}`]: {
    overflowX: "hidden",
    transition: theme.transitions.create("width", {
      easing: theme.transitions.easing.sharp,
      duration: theme.transitions.duration.leavingScreen,
    }),
    width: theme.spacing(7),
    [theme.breakpoints.up("sm")]: {
      width: theme.spacing(9),
    },
  },

  [`&.${classes.appBarSpacer}`]: theme.mixins.toolbar,

  [`& .${classes.content}`]: {
    flexGrow: 1,

    height: "100vh",
//    overflow: "auto",
  },

  [`& .${classes.container}`]: {
    paddingTop: theme.spacing(1),
    paddingBottom: theme.spacing(4),
    position: "absolute",   
//	top: "64px",
	bottom: 0,
	overflowY: "auto",
  },

  [`& .${classes.paper}`]: {
    padding: theme.spacing(2),
    display: "flex",
    overflow: "auto",
    flexDirection: "column",
  },

  [`& .${classes.fixedHeight}`]: {
    height: 240,
  },

  [`& .${classes.dashoard}`]: {
    data: theme.mixins.toolbar,
  },

  [`& .${classes.snack}`]: {
    position: "absolute",
    bottom: 10,
    right: 30,
    "& > * + *": {
      marginTop: theme.spacing(1),
    },
  }
}));


const drawerWidth = 240;

// Defined at module scope, deliberately.
//
// Inside CraftBeerPiApp it would be a brand new component type on every
// render of the app. React compares element types by identity, so a fresh
// function each render is a different type - it does not update the subtree,
// it unmounts the old one and mounts a new one. Everything below the Outlet,
// including the router's matched route element, would be torn down and
// rebuilt on every app render.
//
// The symptom is navigation that changes the address and leaves the previous
// page on screen: click Settings, then Figures, and the hash reads
// #/figures while Settings is still rendered, until a manual reload. Nothing
// throws, so there is no error anywhere to find it by.
//
// appBarHeight is a prop rather than a closure variable for the same reason.
//
// CssBaseline and the page colour belong to these pages, not the whole app:
// the brew-day screen at / sits outside this frame and is styled only by its
// own stylesheet, which must not have MUI's body font, line height or bold
// weights under it (it has to look exactly like the brew-day mockup).
const AppLayout = ({ appBarHeight }) => (
  <>
    <CssBaseline />
    <GlobalStyles
        styles={{
          body: { backgroundColor: "#444444" },
        }}
      />
    <ConnectionBanner />
    <MainMenu />
    <main className={classes.content}>
      <Root className={classes.appBarSpacer}>
      <Container  maxWidth={false} className={classes.container} style={{ top: appBarHeight }}>
        <Outlet />
      </Container> 
      </Root>
      </main>
  </>
);

const CraftBeerPiApp = () => {

  const navBarRef = useRef();
  const [appBarHeight, setAppBarHeight] = useState(64);
    
  
  useLayoutEffect(() => {
    const updateNavBarHeight = () => {
      if (!navBarRef.current)
        return;
      const newHeight = navBarRef.current.clientHeight;
//	  console.log("Navbar height = " + newHeight);
      setAppBarHeight(newHeight);
    };
    window.addEventListener("resize", updateNavBarHeight);
    updateNavBarHeight();
    return () => window.removeEventListener("resize", updateNavBarHeight);
  }, []);


  return (
    <div className={classes.root}>
      <Router>
        <Routes>
          {/* The brew-day screen: the first page, with its own title bar and tabs. */}
          <Route path="/" element={<BrewDay />} />
          {/* Settings, in the brew-day screen's frame: its title bar and tabs, SETTINGS lit. */}
          <Route path="settings" element={<Settings />} />
          <Route path="settings/:source" element={<Settings />} />
          {/* Hardware, in the same frame with HARDWARE lit: the list, and each kettle, probe and switch, or a new one. */}
          <Route path="hardware" element={<Hardware />} />
          <Route path="kettle/:id" element={<Hardware />} />
          <Route path="kettle" element={<Hardware />} />
          <Route path="sensor/:id" element={<Hardware />} />
          <Route path="sensor" element={<Hardware />} />
          <Route path="actor/:id" element={<Hardware />} />
          <Route path="actor" element={<Hardware />} />
          <Route path="recipes" element={<Recipes />} />
          <Route path="recipes/:file" element={<Recipes />} />
          {/* two recipes of the book side by side */}
          <Route path="recipes/:file/compare/:other" element={<Recipes />} />
          <Route path="recipe/:id" element={<Recipes />} />
          <Route path="upload" element={<Recipes />} />
          <Route path="mashprofile" element={<Recipes />} />
          <Route path="brewsteps" element={<Recipes />} />
          <Route path="step/:id" element={<Recipes />} />
          <Route path="step" element={<Recipes />} />
          {/* Figures, in the same frame with FIGURES lit; the old Analytics address opens it too. */}
          <Route path="figures" element={<Figures />} />
          <Route path="charting" element={<Figures />} />
          <Route element={<AppLayout appBarHeight={appBarHeight} /> } >
                  <Route path="dashboard" element={<Dashboard2 />}/>   
                  <Route path="fixdash/:dashboardid" element={<FixDashboard />}/>
                  <Route path="plugins" element={<Plugins />} />
                  <Route path="about" element={<About />}/>
                  <Route path="system" element={<CBPiSystem />}/>
                  <Route path="fermenters" element={<Fermenters />}/>
                  <Route path="fermenter/:id" element={<FermenterForm />}/>
                  <Route path="fermenter" element={<FermenterForm />}/>
                  <Route path="fermenterprofile/:fermenterid" element={<FermenterProfile />}/>
                  <Route path="fermenterprofile" element={<FermenterProfile />}/>
                  <Route path="fermenterrecipes" element={<FermenterRecipes />}/>
                  <Route path="fermenterrecipe/:id" element={<FermenterRecipeEditor />}/>
                  <Route path="fermenterstep/:id/:fermenterid" element={<FermenterStepForm />}/>
                  <Route path="fermenterstep/:fermenterid" element={<FermenterStepForm />}/>
                  <Route path="fermenterstep" element={<FermenterStepForm />}/>
                  <Route path="data" element={<Spindledata />}/>                  
                  <Route path="data/:archive/:diagram" element={<Spindledata />}/> 
                  <Route path="calibrate" element={<SpindleCalForm />}/>
                  <Route path="calibrate/:id" element={<SpindleCalForm />}/>
                  <Route path="currentdata" element={<CurrentSpindleData />}/>

          </Route>
        </Routes>
      </Router>
    </div>
  );
};

export default CraftBeerPiApp;

/*

*/