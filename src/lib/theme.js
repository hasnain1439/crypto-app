// Colors needed in JavaScript (charts, SVG), per theme. Keep in sync with the CSS variables in src/index.css.
// SVG presentation attributes can't use CSS variables, so charts read these instead.
export const chartColors = {
  light: {
    up: "#03a66d",
    down: "#cf304a",
    grid: "#e2e5ea",
    axis: "#5a626e",
    cursor: "#848c98",
  },
  dark: {
    up: "#0ecb81",
    down: "#f6465d",
    grid: "#262c33",
    axis: "#929aa5",
    cursor: "#5e6673",
  },
};

// Theme setting: "system" follows the operating system.
export const THEMES = ["system", "light", "dark"];

// Browser UI color (<meta name="theme-color">) for each theme: matches --c-canvas.
export const themeColor = { light: "#f7f8fa", dark: "#0b0e11" };
