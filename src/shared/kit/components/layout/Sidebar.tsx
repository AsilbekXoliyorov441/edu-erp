import { LogOut, Monitor, Moon, Search, Sun } from "lucide-react";
import { useState, type MouseEvent, type ReactNode } from "react";

import { cn } from "../../lib/cn";
import type { ThemeChoice } from "../../lib/theme";
import { Avatar } from "../ui/Avatar";
import { Count } from "../ui/Badge";
import { Kbd } from "../ui/Kbd";
import { Segmented } from "../ui/Segmented";
import type { NavGroup, NavItem } from "./nav";

export interface SidebarProps {
  /** The product's mark (an <img> or an svg, 24 px) and its name. */
  brand: { mark: ReactNode; name: string; caption?: string };
  groups: readonly NavGroup[];
  /** The entry of the page on the screen. */
  active: NavItem | null;
  /** Goes to an address the app's own way (the router's navigate). */
  navigate: (href: string) => void;
  /** Opens the command palette (the search field is its door). */
  onSearch: () => void;
  theme: ThemeChoice;
  onTheme: (next: ThemeChoice) => void;
  languages: readonly { value: string; label: string }[];
  language: string;
  onLanguage: (next: string) => void;
  user: { name: string; caption?: string; avatar?: string | null };
  onSignOut: () => void;
  /** Folded to its icons (desktop only). */
  collapsed?: boolean;
  /** The words of the few controls that have no visible text. */
  words: {
    search: string;
    sections: string;
    theme: string;
    light: string;
    dark: string;
    system: string;
    language: string;
    signOut: string;
  };
  className?: string;
}

/**
 * The console's sidebar: the mark and the product, a search that opens the
 * command palette (Ctrl K), the entries in their groups, and at its foot the
 * theme, the language and who is signed in. The current entry is lifted and
 * marked at the edge; a count says what waits. Only the entries scroll.
 *
 * Folded, it is the icons alone: each says its name beside it on hover and on
 * focus, in a card fixed to the window so no scrolling box cuts it.
 */
export function Sidebar({
  brand,
  groups,
  active,
  navigate,
  onSearch,
  theme,
  onTheme,
  languages,
  language,
  onLanguage,
  user,
  onSignOut,
  collapsed = false,
  words,
  className,
}: SidebarProps) {
  const [tip, setTip] = useState<{ text: string; top: number; left: number } | null>(null);
  const point = (text: string) =>
    collapsed
      ? {
          onMouseEnter: (event: MouseEvent<HTMLElement>) => {
            const box = event.currentTarget.getBoundingClientRect();
            setTip({ text, top: box.top + box.height / 2, left: box.right + 10 });
          },
          onMouseLeave: () => {
            setTip(null);
          },
          onFocus: (event: React.FocusEvent<HTMLElement>) => {
            const box = event.currentTarget.getBoundingClientRect();
            setTip({ text, top: box.top + box.height / 2, left: box.right + 10 });
          },
          onBlur: () => {
            setTip(null);
          },
        }
      : {};

  return (
    <aside
      data-collapsed={collapsed || undefined}
      className={cn(
        "flex h-dvh shrink-0 flex-col border-r border-line bg-surface text-fg transition-[width] duration-200",
        collapsed ? "w-[72px]" : "w-[264px]",
        className,
      )}
    >
      {/* The product. */}
      <div className={cn("flex h-16 shrink-0 items-center gap-2.5", collapsed ? "justify-center" : "px-[18px]")}>
        <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-[linear-gradient(135deg,#1d4ed8,#2563eb_45%,#3b82f6)] text-white shadow-[inset_0_1px_0_rgb(255_255_255/.35),0_3px_0_#1e40af,0_8px_14px_-6px_rgb(37_99_235/.55)]">
          {brand.mark}
        </span>
        {!collapsed && (
          <span className="flex min-w-0 flex-col leading-[1.15]">
            <span className="shrink-0 text-[15px] font-[750] tracking-[-0.02em]">{brand.name}</span>
            {brand.caption !== undefined && (
              <span className="truncate text-[13px] font-medium text-muted">{brand.caption}</span>
            )}
          </span>
        )}
      </div>

      {/* The search: the command palette's door. */}
      <div className={cn("shrink-0 pt-1 pb-1.5", collapsed ? "px-2" : "px-3.5")}>
        <button
          type="button"
          onClick={onSearch}
          aria-label={collapsed ? words.search : undefined}
          aria-keyshortcuts="Control+K"
          className={cn(
            "flex h-10 w-full items-center gap-[9px] rounded-[10px] border border-line bg-[#f7f8fa] text-[14px] font-semibold text-[#344054] transition-colors hover:border-line-strong dark:bg-raised dark:text-muted",
            collapsed ? "justify-center" : "px-3",
          )}
          {...point(words.search)}
        >
          <Search size={15} aria-hidden="true" className="shrink-0" />
          {!collapsed && (
            <>
              <span className="grow text-left">{words.search}</span>
              <span className="flex gap-0.5" aria-hidden="true">
                <Kbd>Ctrl</Kbd>
                <Kbd>K</Kbd>
              </span>
            </>
          )}
        </button>
      </div>

      {/* The entries: the only part that scrolls. */}
      <nav
        aria-label={words.sections}
        onScroll={() => {
          setTip(null);
        }}
        className={cn("scrollbar-thin min-h-0 grow overflow-y-auto pt-2 pb-4", collapsed ? "px-2" : "px-3")}
      >
        {groups.map((group, index) => (
          <section key={group.id} aria-label={group.label} className={cn(index > 0 && "mt-3")}>
            {collapsed ? (
              index > 0 && <div aria-hidden="true" className="mx-2 mb-3 border-t border-line" />
            ) : (
              <h2 className="mt-3 mb-1.5 px-2.5 text-[13px] font-bold tracking-[0.08em] text-brand uppercase">{group.label}</h2>
            )}
            <ul className="flex flex-col gap-0.5">
              {group.items.map((item) => (
                <li key={item.id}>
                  <Entry
                    item={item}
                    current={active?.id === item.id}
                    collapsed={collapsed}
                    navigate={navigate}
                    point={point(item.label)}
                  />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>

      {/* Theme, language, who is signed in. */}
      <div className={cn("flex shrink-0 flex-col gap-2.5 border-t border-line", collapsed ? "items-center px-2 py-3" : "px-3.5 pt-3 pb-3.5")}>
        {!collapsed && (
          <div className="flex items-center justify-between gap-2">
            <Segmented
              label={words.theme}
              size="sm"
                            value={theme}
              onChange={onTheme}
              options={[
                { value: "light", label: <Sun aria-label={words.light} /> },
                { value: "dark", label: <Moon aria-label={words.dark} /> },
                { value: "system", label: <Monitor aria-label={words.system} /> },
              ]}
            />
            {languages.length > 1 && <Segmented
              label={words.language}
              size="sm"
              value={language}
              onChange={onLanguage}
              options={languages}
            />}
          </div>
        )}
        <div className={cn("flex items-center gap-2.5 rounded-[10px] p-2 transition-colors hover:bg-raised", collapsed && "flex-col")}>
          <Avatar name={user.name} src={user.avatar ?? null} size={collapsed ? 28 : 32} />
          {!collapsed && (
            <span className="flex min-w-0 grow flex-col">
              <span className="num truncate text-[14.5px] font-semibold">{user.name}</span>
              {user.caption !== undefined && (
                <span className="truncate text-[13.5px] text-muted">{user.caption}</span>
              )}
            </span>
          )}
          <button
            type="button"
            onClick={onSignOut}
            aria-label={words.signOut}
            className="flex size-7 shrink-0 items-center justify-center rounded-lg text-faint transition-colors hover:bg-danger-soft hover:text-danger"
            {...point(words.signOut)}
          >
            <LogOut size={15} aria-hidden="true" />
          </button>
        </div>
      </div>

      {collapsed && tip !== null && (
        <span
          aria-hidden="true"
          style={{ top: tip.top, left: tip.left }}
          className="pointer-events-none fixed z-50 -translate-y-1/2 rounded-md border border-line bg-raised px-2 py-1 text-xs font-medium whitespace-nowrap text-fg shadow-pop"
        >
          {tip.text}
        </span>
      )}
    </aside>
  );
}

function Entry({
  item,
  current,
  collapsed,
  navigate,
  point,
}: {
  item: NavItem;
  current: boolean;
  collapsed: boolean;
  navigate: (href: string) => void;
  point: object;
}) {
  const Icon = item.icon;
  const waiting = item.badge !== undefined && item.badge.count > 0;
  return (
    <a
      href={item.href}
      aria-current={current ? "page" : undefined}
      onClick={(event) => {
        // A new tab, a new window: the browser's own business.
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
          return;
        event.preventDefault();
        navigate(item.href);
      }}
      className={cn(
        "relative flex h-[38px] items-center gap-[11px] rounded-lg border border-transparent text-[15px] transition-colors duration-150",
        collapsed ? "justify-center" : "px-2.5",
        current ? "btn3d-primary font-semibold text-on-brand" : "font-[560] text-[#344054] hover:bg-raised hover:text-fg dark:text-muted",
      )}
      {...point}
    >
      <Icon
        size={18}
        strokeWidth={1.9}
        aria-hidden="true"
        className={cn("shrink-0", current ? "text-on-brand" : "text-faint")}
      />
      {collapsed ? (
        <span className="sr-only">{item.label}</span>
      ) : (
        <span className="grow truncate">{item.label}</span>
      )}
      {waiting &&
        (collapsed ? (
          <span
            aria-hidden="true"
            className={cn(
              "absolute top-1 right-1 size-1.5 rounded-full",
              "bg-danger",
            )}
          />
        ) : (
          <Count tone={item.badge?.tone ?? "accent"} className={current ? "bg-white text-brand-deep" : item.badge?.tone === "danger" ? "bg-danger text-white" : "bg-accent-soft text-accent"}>{item.badge?.count}</Count>
        ))}
    </a>
  );
}
