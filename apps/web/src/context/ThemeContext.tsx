import {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";
import {
  applyTheme,
  savePreference,
  initialTheme,
  watchTheme,
  type Theme,
} from "../../../shared/theme";

interface ThemeContextType {
  theme: Theme;
  isDark: boolean;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState(initialTheme);
  useLayoutEffect(() => applyTheme(theme), [theme]);
  useLayoutEffect(() => watchTheme(setTheme), []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    savePreference(next);
    setTheme(next);
  }

  return (
    <ThemeContext.Provider
      value={{ theme, isDark: theme === "dark", toggleTheme }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within a ThemeProvider");
  return context;
}
