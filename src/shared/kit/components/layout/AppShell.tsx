import { Menu, PanelLeft } from "lucide-react";
import { useCallback, useEffect, useState, type ReactNode } from "react";

import { cn } from "../../lib/cn";
import { CommandPalette, usePaletteShortcut, type PaletteAction } from "./CommandPalette";
import type { NavGroup, NavItem } from "./nav";
import { Sidebar, type SidebarProps } from "./Sidebar";

const FOLDED_KEY = "ui.sidebar.folded";
const WIDE = "(min-width: 1024px)";

interface AppShellProps
  extends Omit<SidebarProps, "collapsed" | "onSearch" | "className" | "words"> {
  groups: readonly NavGroup[];
  active: NavItem | null;
  /** Palette actions besides the pages. */
  actions?: readonly PaletteAction[];
  /** The top bar's left end: where the page is (`<Crumbs>`). */
  crumbs?: ReactNode;
  /** The top bar's right end: page-wide controls. */
  bar?: ReactNode;
  words: SidebarProps["words"] & {
    palette: React.ComponentProps<typeof CommandPalette>["words"];
    menu: string;
    fold: string;
  };
  children: ReactNode;
}

/**
 * The signed-in frame: the sidebar at the left, a thin bar on top saying
 * where the page is, the page under it. Ctrl K opens the command palette,
 * Ctrl B folds the sidebar to its icons (remembered in this browser). Below
 * 1024 px the sidebar is a drawer behind the bar's menu button, closed by
 * Escape, by a press beside it, or by going somewhere.
 */
export function AppShell({ actions, crumbs, bar, words, children, ...sidebar }: AppShellProps) {
  const [palette, setPalette] = useState(false);
  const [folded, setFolded] = useState(() => {
    try {
      return localStorage.getItem(FOLDED_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [drawer, setDrawer] = useState(false);
  const wide = useWide();

  const openPalette = useCallback(() => {
    setDrawer(false);
    setPalette(true);
  }, []);
  usePaletteShortcut(openPalette);

  const fold = useCallback(() => {
    setFolded((now) => {
      try {
        localStorage.setItem(FOLDED_KEY, now ? "0" : "1");
      } catch {
        // Nothing kept: folded for this visit only.
      }
      return !now;
    });
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "b" && wide) {
        event.preventDefault();
        fold();
      }
      if (event.key === "Escape") setDrawer(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [fold, wide]);

  const navigate = (href: string) => {
    setDrawer(false);
    sidebar.navigate(href);
  };

  return (
    <div className="flex min-h-dvh bg-canvas text-fg">
      {/* Desktop: in the flow, sticky. Narrow: a drawer over the page. */}
      <div className={cn(wide ? "sticky top-0 h-dvh" : "fixed inset-y-0 left-0 z-40 transition-transform duration-[260ms] ease-[cubic-bezier(0.16,1,0.3,1)]", !wide && !drawer && "-translate-x-full")}>
        <Sidebar
          {...sidebar}
          navigate={navigate}
          onSearch={openPalette}
          collapsed={wide && folded}
          words={words}
        />
      </div>
      {!wide && (
        // Always there under 1024 px, so it fades in and out with the drawer.
        <div
          aria-hidden="true"
          className={cn(
            "fixed inset-0 z-30 bg-overlay transition-opacity duration-200",
            drawer ? "opacity-100" : "pointer-events-none opacity-0",
          )}
          onClick={() => {
            setDrawer(false);
          }}
        />
      )}

      <div className="flex min-w-0 grow flex-col">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-3 border-b border-line bg-[rgb(247_248_250/0.82)] px-8 backdrop-blur-[12px] backdrop-saturate-[1.8] max-md:px-4 dark:bg-[rgb(9_14_26/0.78)]">
          <button
            type="button"
            onClick={() => {
              if (wide) fold();
              else setDrawer(true);
            }}
            aria-label={wide ? words.fold : words.menu}
            aria-expanded={wide ? !folded : drawer}
            aria-keyshortcuts={wide ? "Control+B" : undefined}
            className="-ml-2 flex size-[38px] items-center justify-center rounded-[10px] text-muted transition-colors hover:bg-raised hover:text-fg"
          >
            {wide ? <PanelLeft size={16} aria-hidden="true" /> : <Menu size={17} aria-hidden="true" />}
          </button>
          <div className="min-w-0 grow">{crumbs}</div>
          {bar}
        </header>
        <main className="min-w-0 grow">{children}</main>
      </div>

      <CommandPalette
        open={palette}
        onClose={() => {
          setPalette(false);
        }}
        groups={sidebar.groups}
        actions={actions}
        navigate={navigate}
        words={words.palette}
      />
    </div>
  );
}

function useWide(): boolean {
  const [wide, setWide] = useState(() => typeof matchMedia !== "function" || matchMedia(WIDE).matches);
  useEffect(() => {
    if (typeof matchMedia !== "function") return;
    const query = matchMedia(WIDE);
    const change = () => {
      setWide(query.matches);
    };
    query.addEventListener("change", change);
    return () => {
      query.removeEventListener("change", change);
    };
  }, []);
  return wide;
}
