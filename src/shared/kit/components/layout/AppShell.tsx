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
    <div className={"shell" + (wide && folded ? " is-folded" : "")}>
      {/* Desktop: in the flow, sticky. Narrow: a drawer over the page. */}
      <div className={"shell-side" + (drawer ? " is-open" : "")}>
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
        <div className={"sidebar-overlay" + (drawer ? " is-open" : "")}
          aria-hidden="true"
          onClick={() => {
            setDrawer(false);
          }}
        />
      )}

      <div className="main-area">
        <header className="topbar">
          <button className="icon-button topbar-fold"
            type="button"
            onClick={() => {
              if (wide) fold();
              else setDrawer(true);
            }}
            aria-label={wide ? words.fold : words.menu}
            aria-expanded={wide ? !folded : drawer}
            aria-keyshortcuts={wide ? "Control+B" : undefined}
          >
            {wide ? <PanelLeft size={16} aria-hidden="true" /> : <Menu size={17} aria-hidden="true" />}
          </button>
          <div className="topbar-left">{crumbs}</div>
          {bar}
        </header>
        <main className="page-content">{children}</main>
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
