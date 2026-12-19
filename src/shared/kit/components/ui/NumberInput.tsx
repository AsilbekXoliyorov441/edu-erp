import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";

import { Input } from "./Input";

const NBSP = " ";

/** `1500000` → `1 500 000`: groups of three, a no-break space between. */
export function groupDigits(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
}

type Base = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type">;

/**
 * A whole number, written in groups as it is typed (`1 500 000`), held as a
 * number. Letters never get in; the phone's keyboard is the digits.
 */
export const NumberInput = forwardRef<HTMLInputElement, Base & { value: number | null; onChange: (next: number | null) => void; end?: ReactNode; icon?: ReactNode }>(
  function NumberInput({ value, onChange, className, ...rest }, ref) {
    return (
      <Input
        ref={ref}
        inputMode="numeric"
        value={value === null ? "" : groupDigits(String(value))}
        onChange={(event) => {
          const digits = event.target.value.replace(/\D/g, "").slice(0, 15);
          onChange(digits === "" ? null : Number(digits));
        }}
        className={["num", className].filter(Boolean).join(" ")}
        {...rest}
      />
    );
  },
);

/**
 * A sum of money, typed in the currency's whole units (`150 000`) and held
 * in minor units (tiyin) the way the services keep it. The currency stands
 * at the end.
 */
export const MoneyInput = forwardRef<HTMLInputElement, Base & { value: number | null; onChange: (minor: number | null) => void; currency: string; minorPerUnit?: number }>(
  function MoneyInput({ value, onChange, currency, minorPerUnit = 100, ...rest }, ref) {
    return (
      <NumberInput
        ref={ref}
        value={value === null ? null : Math.round(value / minorPerUnit)}
        onChange={(units) => {
          onChange(units === null ? null : units * minorPerUnit);
        }}
        end={<span className="shrink-0 text-faint">{currency}</span>}
        {...rest}
      />
    );
  },
);

/** `901234567` → `90 123 45 67`. */
function groupPhone(digits: string): string {
  const parts = [digits.slice(0, 2), digits.slice(2, 5), digits.slice(5, 7), digits.slice(7, 9)];
  return parts.filter((part) => part !== "").join(" ");
}

/**
 * A phone of the market: the country code fixed in front (`+998`), the nine
 * digits grouped as they are typed (`90 123 45 67`), held as `+998901234567`.
 * A pasted number with its code or spaces is understood.
 */
export const PhoneInput = forwardRef<HTMLInputElement, Base & { value: string; onChange: (e164: string) => void; code?: string; length?: number }>(
  function PhoneInput({ value, onChange, code = "+998", length = 9, className, ...rest }, ref) {
    const local = value.startsWith(code) ? value.slice(code.length) : value.replace(/\D/g, "");
    return (
      <Input
        ref={ref}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        icon={<span className="text-sm text-faint">{code}</span>}
        value={groupPhone(local)}
        onChange={(event) => {
          let digits = event.target.value.replace(/\D/g, "");
          const bare = code.replace(/\D/g, "");
          if (digits.startsWith(bare) && digits.length > length) digits = digits.slice(bare.length);
          digits = digits.slice(0, length);
          onChange(digits === "" ? "" : `${code}${digits}`);
        }}
        className={["num", className].filter(Boolean).join(" ")}
        {...rest}
      />
    );
  },
);
