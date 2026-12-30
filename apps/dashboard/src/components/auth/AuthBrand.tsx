import { Moon, Sun } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";
import { ProofLogBrand } from "../ProofLogBrand";

export function AuthBrand() {
  const { isDark, toggleTheme } = useTheme();
  return (
    <header className="mb-6 flex justify-center">
      <ProofLogBrand />
      <button
        type="button"
        className="absolute right-4 top-4 grid size-10 place-items-center rounded-lg text-foreground hover:bg-secondary"
        aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
        onClick={toggleTheme}
      >
        {isDark ? <Sun size={19} /> : <Moon size={19} />}
      </button>
    </header>
  );
}
