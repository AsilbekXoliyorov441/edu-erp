import { UserRound } from "lucide-react";

import { cn } from "../../lib/cn";

/**
 * The initials of a name: "Bilol Momimov" → "BM". Empty for no name, and for
 * one that is not words (a phone number stands in for a name): the icon then.
 */
export function initialsOf(name: string | null | undefined): string {
  if (name == null) return "";
  return name
    .trim()
    .split(/\s+/)
    .filter((part) => /^\p{L}/u.test(part))
    .slice(0, 2)
    .map((part) => part.charAt(0).toLocaleUpperCase())
    .join("");
}

/** A person: their photo, else their initials, else a person icon. Decorative: the name is beside it. */
export function Avatar({
  name,
  src,
  size = 32,
  className,
}: {
  name?: string | null;
  src?: string | null;
  size?: 24 | 28 | 32 | 36;
  className?: string;
}) {
  const initials = initialsOf(name);
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-person text-xs font-semibold text-on-person",
        className,
      )}
    >
      {src != null ? (
        <img src={src} alt="" className="size-full object-cover" />
      ) : initials !== "" ? (
        initials
      ) : (
        <UserRound size={size * 0.5} />
      )}
    </span>
  );
}
