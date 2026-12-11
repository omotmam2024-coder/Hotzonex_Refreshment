import { createContext, useCallback, useContext, useEffect, useState } from "react";

const KEY = "hzx_theme";
const ThemeCtx = createContext({ theme: "dark", toggle: () => {} });

// Chart colours must be real values (SVG attributes can't always read CSS vars in print/export).
export const CHART = {
  dark:  { grid: "#183049", axis: "#7C93AB", teal: "#19D3B5", blue: "#5B9DF5", amber: "#F2B544", coral: "#EF6459", cursor: "rgba(25,211,181,0.08)" },
  light: { grid: "#E1E8EF", axis: "#5B6E82", teal: "#0B8A78", blue: "#2563C9", amber: "#B7791F", coral: "#D2453A", cursor: "rgba(11,138,120,0.08)" },
};

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem(KEY) || "dark"; } catch { return "dark"; } });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#0A1622" : "#F3F6F9");
    try { localStorage.setItem(KEY, theme); } catch { /* ignore */ }
  }, [theme]);
  const toggle = useCallback(() => setTheme(t => (t === "dark" ? "light" : "dark")), []);
  return <ThemeCtx.Provider value={{ theme, toggle }}>{children}</ThemeCtx.Provider>;
}
export const useTheme = () => useContext(ThemeCtx);
export const useChartColors = () => CHART[useTheme().theme];
