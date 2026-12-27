"use client";

import { ChevronDown, Search } from "lucide-react";
import * as React from "react";
import {
  defaultCountries,
  FlagImage,
  parseCountry,
  usePhoneInput,
} from "react-international-phone";
import { cn } from "@/lib/utils/cn";

export interface PhoneInputProps {
  value?: string;
  onChange?: (phone: string) => void;
  defaultCountry?: string;
  id?: string;
  name?: string;
  required?: boolean;
  placeholder?: string;
  className?: string;
}

const AR_REGION_NAMES = new Intl.DisplayNames(["ar"], { type: "region" });

function arabicName(iso2: string, fallback: string): string {
  try {
    return AR_REGION_NAMES.of(iso2.toUpperCase()) ?? fallback;
  } catch {
    return fallback;
  }
}

let visitorCountry: Promise<string | null> | null = null;

function detectVisitorCountry(): Promise<string | null> {
  visitorCountry ??= fetch("/api/geo", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null))
    .then((d: { country?: string | null } | null) =>
      d?.country ? d.country.toLowerCase() : null,
    )
    .catch(() => null);
  return visitorCountry;
}

const ALL_COUNTRIES = defaultCountries
  .map(parseCountry)
  .map((c) => ({ ...c, arName: arabicName(c.iso2, c.name) }));

export function PhoneInput({
  value,
  onChange,
  defaultCountry,
  id,
  name,
  required,
  placeholder,
  className,
}: PhoneInputProps) {
  const { inputValue, country, setCountry, handlePhoneValueChange, inputRef } =
    usePhoneInput({
      defaultCountry: defaultCountry ?? "eg",
      value,
      countries: defaultCountries,
      onChange: (data) => onChange?.(data.phone),
    });

  const touchedRef = React.useRef(false);
  const adoptVisitorCountry = React.useEffectEvent((iso2: string) => {
    if (touchedRef.current) return;
    if (inputValue.replace(/\D/g, "").length > country.dialCode.length) return;
    if (ALL_COUNTRIES.some((c) => c.iso2 === iso2)) setCountry(iso2);
  });

  React.useEffect(() => {
    if (defaultCountry) return;
    let live = true;
    detectVisitorCountry().then((iso2) => {
      if (live && iso2) adoptVisitorCountry(iso2);
    });
    return () => {
      live = false;
    };
  }, [defaultCountry]);

  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [dropUp, setDropUp] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);

  // Float the list over the form. Open upwards when there is no room below
  // (e.g. inside a scrolling popup), then make sure it is fully in view.
  React.useLayoutEffect(() => {
    if (!open || !rootRef.current) return;
    const field = rootRef.current.getBoundingClientRect();
    const bounds = rootRef.current
      .closest('[role="dialog"]')
      ?.getBoundingClientRect() ?? { top: 0, bottom: window.innerHeight };
    const below = Math.min(bounds.bottom, window.innerHeight) - field.bottom;
    const above = field.top - Math.max(bounds.top, 0);
    setDropUp(below < 300 && above > below);
  }, [open]);

  React.useEffect(() => {
    if (open) listRef.current?.scrollIntoView({ block: "nearest" });
  }, [open, dropUp]);

  React.useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node))
        setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const results = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ALL_COUNTRIES;
    const digits = q.replace(/\D/g, "");
    return ALL_COUNTRIES.filter(
      (c) =>
        c.arName.includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.iso2.includes(q) ||
        (digits.length > 0 && c.dialCode.includes(digits)),
    );
  }, [query]);

  return (
    <div ref={rootRef} className="relative w-full">
      <div
        dir="ltr"
        className={cn(
          "relative flex h-11 w-full items-center rounded-md border border-input bg-surface",
          className,
        )}
      >
        <button
          type="button"
          onClick={() => {
            setOpen((o) => !o);
            setQuery("");
          }}
          aria-label={`اختر رمز الدولة (+${country.dialCode})`}
          aria-expanded={open}
          className="flex h-full shrink-0 items-center gap-1.5 rounded-s-md border-e border-input px-2.5 text-base hover:bg-surface-2 sm:text-sm"
        >
          <FlagImage
            iso2={country.iso2}
            style={{ width: 24, height: 16 }}
            className="rounded-sm object-cover"
          />
          <ChevronDown className="size-3.5 text-muted-foreground" aria-hidden />
        </button>

        <input
          ref={inputRef}
          id={id}
          name={name}
          type="tel"
          required={required}
          value={inputValue}
          onChange={(e) => {
            touchedRef.current = true;
            handlePhoneValueChange(e);
          }}
          placeholder={placeholder ?? "رقم الهاتف"}
          className="h-full w-full min-w-0 rounded-e-md bg-transparent px-3 text-base text-foreground outline-none placeholder:text-muted-foreground sm:text-sm"
        />
      </div>

      {open && (
        <div
          ref={listRef}
          dir="rtl"
          className={cn(
            "absolute inset-x-0 z-50 overflow-hidden rounded-lg border border-border bg-card shadow-lg",
            dropUp ? "bottom-full mb-1" : "top-full mt-1",
          )}
        >
          <div className="relative border-b border-border p-2">
            <Search
              className="pointer-events-none absolute inset-y-0 my-auto size-4 text-muted-foreground"
              style={{ insetInlineStart: "1rem" }}
              aria-hidden
            />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث عن دولة"
              aria-label="ابحث عن دولة"
              className="h-9 w-full rounded-md border border-input bg-background pe-3 ps-9 text-sm outline-none"
            />
          </div>
          <ul className="max-h-56 overflow-y-auto p-1">
            {results.map((c) => (
              <li key={c.iso2}>
                <button
                  type="button"
                  onClick={() => {
                    touchedRef.current = true;
                    setCountry(c.iso2);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-md px-2 py-2 text-start text-sm transition-colors hover:bg-surface-2",
                    c.iso2 === country.iso2 && "bg-surface-2",
                  )}
                >
                  <FlagImage
                    iso2={c.iso2}
                    style={{ width: 24, height: 16 }}
                    className="shrink-0 rounded-sm object-cover"
                  />
                  <span className="flex-1 truncate text-foreground">
                    {c.arName}
                  </span>
                  <span dir="ltr" className="text-muted-foreground">
                    +{c.dialCode}
                  </span>
                </button>
              </li>
            ))}
            {results.length === 0 && (
              <li className="px-2 py-4 text-center text-sm text-muted-foreground">
                لا توجد نتائج
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
