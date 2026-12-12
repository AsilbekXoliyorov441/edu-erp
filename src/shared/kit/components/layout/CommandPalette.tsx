import { ArrowDown, ArrowUp, CornerDownLeft, Search } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";

import { cn } from "../../lib/cn";
import { Kbd } from "../ui/Kbd";
import { fold, type NavGroup } from "./nav";

/** Something the palette can do besides going to a page: "Yangi buyurtma", "Chiqish". */
export interface PaletteAction {
  id: string;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string; "aria-hidden"?: boolean }>;
  run: () => void;
  keywords?: readonly string[];
  /** Its own shortcut, shown at the right. */
  hint?: ReactNode;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  groups: readonly NavGroup[];
  actions?: readonly PaletteAction[] | undefined;
  navigate: (href: string) => void;
  words: {
    placeholder: string;
    pages: string;
    actions: string;
    nothing: string;
    move: string;
    choose: string;
    close: string;
  };
}

interface Row {
  id: string;
  label: string;
  icon: PaletteAction["icon"];
  hint?: ReactNode;
  section: "pages" | "actions";
  run: () => void;
}

/**
 * Ctrl K (⌘K): every page and every action, found by typing. Arrows move,
 * Enter opens, Escape closes; the keyboard never leaves the field. The
 * browser's own modal <dialog>: the page behind is inert, focus comes back to
 * whatever opened it.
 */
export function CommandPalette({ open, onClose, groups, actions = [], navigate, words }: CommandPaletteProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const list = useId();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const element = dialog.current;
    if (element === null) return;
    if (open && !element.open) {
      setQuery("");
      setIndex(0);
      element.showModal();
      field.current?.focus();
    } else if (!open && element.open) {
      element.close();
    }
  }, [open]);

  const rows = useMemo<Row[]>(() => {
    const words = fold(query);
    const found = (label: string, keywords: readonly string[] = []) =>
      words === "" || [label, ...keywords].some((text) => fold(text).includes(words));
    const pages: Row[] = groups.flatMap((group) =>
      group.items
        .filter((item) => found(item.label, [group.label, ...(item.keywords ?? [])]))
        .map((item) => ({
          id: `page:${item.id}`,
          label: item.label,
          icon: item.icon,
          section: "pages" as const,
          run: () => {
            navigate(item.href);
          },
        })),
    );
    const doing: Row[] = actions
      .filter((action) => found(action.label, action.keywords))
      .map((action) => ({
        id: `action:${action.id}`,
        label: action.label,
        icon: action.icon,
        hint: action.hint,
        section: "actions" as const,
        run: action.run,
      }));
    // What can be done first when something is typed; the pages first when nothing is.
    return words === "" ? [...pages, ...doing] : [...doing, ...pages];
  }, [query, groups, actions, navigate]);

  const chosen = rows[Math.min(index, rows.length - 1)];

  useEffect(() => {
    document.getElementById(`${list}-${String(index)}`)?.scrollIntoView({ block: "nearest" });
  }, [index, list]);

  const pick = (row: Row | undefined) => {
    if (row === undefined) return;
    onClose();
    row.run();
  };

  // In the order `rows` holds them, so the arrows walk down the screen.
  const order = query === "" ? (["pages", "actions"] as const) : (["actions", "pages"] as const);
  const sections = order
    .map((section) => ({ section, rows: rows.filter((row) => row.section === section) }))
    .filter((part) => part.rows.length > 0);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(event) => {
        // A press on the dimmed page under it closes it.
        if (event.target === dialog.current) onClose();
      }}
      className="ui-modal m-auto mt-[12vh] w-[min(620px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-line-strong bg-raised p-0 text-fg shadow-pop"
    >
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search size={17} aria-hidden="true" className="shrink-0 text-faint" />
        <input
          ref={field}
          role="combobox"
          aria-expanded="true"
          aria-controls={list}
          aria-activedescendant={chosen === undefined ? undefined : `${list}-${String(rows.indexOf(chosen))}`}
          aria-label={words.placeholder}
          placeholder={words.placeholder}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setIndex(0);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setIndex((at) => (rows.length === 0 ? 0 : (at + 1) % rows.length));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setIndex((at) => (rows.length === 0 ? 0 : (at - 1 + rows.length) % rows.length));
            } else if (event.key === "Enter") {
              event.preventDefault();
              pick(chosen);
            }
          }}
          className="h-13 grow bg-transparent text-base outline-none placeholder:text-faint"
        />
      </div>

      <div id={list} role="listbox" aria-label={words.placeholder} className="scrollbar-thin max-h-[min(440px,60vh)] overflow-y-auto p-2">
        {rows.length === 0 && <p className="px-3 py-8 text-center text-sm text-faint">{words.nothing}</p>}
        {sections.map(({ section, rows: part }) => (
          <div key={section} role="group" aria-label={section === "pages" ? words.pages : words.actions} className="mb-1">
            <p aria-hidden="true" className="px-2.5 pt-2 pb-1.5 text-xs font-medium text-faint">
              {section === "pages" ? words.pages : words.actions}
            </p>
            {part.map((row) => {
              const at = rows.indexOf(row);
              const on = row === chosen;
              const Icon = row.icon;
              return (
                <div
                  key={row.id}
                  id={`${list}-${String(at)}`}
                  role="option"
                  aria-selected={on}
                  onMouseMove={() => {
                    setIndex(at);
                  }}
                  onClick={() => {
                    pick(row);
                  }}
                  className={cn(
                    "flex h-10 cursor-pointer items-center gap-3 rounded-lg px-2.5 text-sm",
                    on ? "bg-control text-fg" : "text-muted",
                  )}
                >
                  <Icon size={16} aria-hidden={true} className={on ? "text-fg" : "text-faint"} />
                  <span className="grow truncate">{row.label}</span>
                  {row.hint}
                  {on && <CornerDownLeft size={15} aria-hidden="true" className="text-faint" />}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <div aria-hidden="true" className="flex items-center gap-4 border-t border-line bg-surface px-4 py-2 text-xs text-faint">
        <span className="flex items-center gap-1.5">
          <Kbd>
            <ArrowUp size={11} />
          </Kbd>
          <Kbd>
            <ArrowDown size={11} />
          </Kbd>
          {words.move}
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd>
            <CornerDownLeft size={11} />
          </Kbd>
          {words.choose}
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd>esc</Kbd>
          {words.close}
        </span>
      </div>
    </dialog>
  );
}

/** Opens the palette on Ctrl K / ⌘K anywhere on the page. */
export function usePaletteShortcut(open: () => void): void {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        open();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);
}
