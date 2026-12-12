/**
 * The app's map: groups of entries, each with its icon, its address, and a
 * count where something waits. The sidebar and the command palette both read
 * it, so a page is added in one place.
 */
import type { LucideIcon } from "lucide-react";

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  /** How many wait there; `danger` when they need a person now. Left out at zero. */
  badge?: { count: number; tone?: "accent" | "danger" };
  /** Other words the command palette finds it by. */
  keywords?: readonly string[];
}

export interface NavGroup {
  id: string;
  label: string;
  items: readonly NavItem[];
}

/** Which entry an address belongs to: the longest `href` it starts with. */
export function activeItem(groups: readonly NavGroup[], pathname: string): NavItem | null {
  let best: NavItem | null = null;
  for (const group of groups) {
    for (const item of group.items) {
      const match =
        pathname === item.href || (item.href !== "/" && pathname.startsWith(`${item.href}/`));
      if (match && (best === null || item.href.length > best.href.length)) best = item;
    }
  }
  return best;
}

/** Words compared as typed: case, Uzbek apostrophes (ʻ ‘ ' `) and spaces folded. */
export function fold(text: string): string {
  return text
    .toLocaleLowerCase()
    .replace(/[ʻʼ‘’'`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
