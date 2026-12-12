/**
 * Light, dark, or the system's: the person's choice, kept in this browser.
 * `data-theme` on <html> is what the tokens read. Put `THEME_BOOT` in a
 * <script> in index.html's <head> so the first paint is already right.
 */
import { useEffect, useState } from "react";

export type ThemeChoice = "light" | "dark" | "system";

const KEY = "ui.theme";
const DARK = "(prefers-color-scheme: dark)";

export const THEME_BOOT = `(function(){try{var c=localStorage.getItem("${KEY}")||"system";var d=c==="dark"||(c==="system"&&matchMedia("${DARK}").matches);document.documentElement.dataset.theme=d?"dark":"light"}catch(e){}})();`;

function read(): ThemeChoice {
  try {
    const value = localStorage.getItem(KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}

function apply(choice: ThemeChoice): void {
  const dark = choice === "dark" || (choice === "system" && matchMedia(DARK).matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}

export function useTheme(): [ThemeChoice, (next: ThemeChoice) => void] {
  const [choice, setChoice] = useState<ThemeChoice>(read);

  useEffect(() => {
    apply(choice);
    if (choice !== "system") return;
    // Following the system: follow it when it changes, too.
    const query = matchMedia(DARK);
    const follow = () => {
      apply("system");
    };
    query.addEventListener("change", follow);
    return () => {
      query.removeEventListener("change", follow);
    };
  }, [choice]);

  const set = (next: ThemeChoice) => {
    try {
      if (next === "system") localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, next);
    } catch {
      // A browser that keeps nothing still switches for this visit.
    }
    setChoice(next);
  };
  return [choice, set];
}
