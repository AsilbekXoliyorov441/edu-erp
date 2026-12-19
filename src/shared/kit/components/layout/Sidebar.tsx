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
    <aside className="sidebar"
      data-collapsed={collapsed || undefined}
    >
      {/* The product. */}
      <div className="side-top">
        <span className="side-mark">
          {brand.mark}
        </span>
        {!collapsed && (
          <span className="side-brand">
            <span className="side-brand-name">{brand.name}</span>
            {brand.caption !== undefined && (
              <span className="side-brand-caption">{brand.caption}</span>
            )}
          </span>
        )}
      </div>

      {/* The search: the command palette's door. */}
      <div className="side-search">
        <button className="side-search-btn"
          type="button"
          onClick={onSearch}
          aria-label={collapsed ? words.search : undefined}
          aria-keyshortcuts="Control+K"
          {...point(words.search)}
        >
          <Search size={15} aria-hidden="true" />
          {!collapsed && (
            <>
              <span>{words.search}</span>
              <span className="side-kbd" aria-hidden="true">
                <Kbd>Ctrl</Kbd>
                <Kbd>K</Kbd>
              </span>
            </>
          )}
        </button>
      </div>

      {/* The entries: the only part that scrolls. */}
      <nav className="side-nav"
        aria-label={words.sections}
        onScroll={() => {
          setTip(null);
        }}
      >
        {groups.map((group, index) => (
          <section className="side-group" key={group.id} aria-label={group.label}>
            {collapsed ? (
              index > 0 && <div className="side-sep" aria-hidden="true" />
            ) : (
              <h2 className="side-group-label">{group.label}</h2>
            )}
            <ul className="side-list">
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
      <div className="side-bottom">
        {!collapsed && (
          <div className="side-prefs">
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
        <div className="side-user">
          <Avatar name={user.name} src={user.avatar ?? null} size={collapsed ? 28 : 32} />
          {!collapsed && (
            <span>
              <span>{user.name}</span>
              {user.caption !== undefined && (
                <span>{user.caption}</span>
              )}
            </span>
          )}
          <button className="icon-button side-signout"
            type="button"
            onClick={onSignOut}
            aria-label={words.signOut}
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
    <a className="side-nav-item"
      href={item.href}
      aria-current={current ? "page" : undefined}
      onClick={(event) => {
        // A new tab, a new window: the browser's own business.
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
          return;
        event.preventDefault();
        navigate(item.href);
      }}
      {...point}
    >
      <Icon
        size={16}
        strokeWidth={1.75}
        aria-hidden="true"
      />
      {collapsed ? (
        <span>{item.label}</span>
      ) : (
        <span>{item.label}</span>
      )}
      {waiting &&
        (collapsed ? (
          <span
            aria-hidden="true"
          />
        ) : (
          <Count tone={item.badge?.tone ?? "accent"}>{item.badge?.count}</Count>
        ))}
    </a>
  );
}
