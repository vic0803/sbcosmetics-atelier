"use client";

import {
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import type { Lang } from "@/lib/format";

const PINNED_COUNTRIES: CountryCode[] = ["UA", "PL", "DE", "CZ", "GB", "US"];

function countryToFlag(iso: string): string {
  return iso
    .toUpperCase()
    .replace(/./g, (ch) => String.fromCodePoint(127397 + ch.charCodeAt(0)));
}

function formatLocalDigits(country: CountryCode, digits: string): string {
  const clean = digits.replace(/\D/g, "");
  if (!clean) return "";
  if (country === "UA") {
    const d = clean.slice(0, 9);
    const parts = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(
      Boolean
    );
    return parts.join(" ");
  }
  const d = clean.slice(0, 12);
  const parts = [d.slice(0, 3), d.slice(3, 6), d.slice(6, 9), d.slice(9, 12)].filter(
    Boolean
  );
  return parts.join(" ");
}

interface CountryOption {
  iso: CountryCode;
  dial: string;
  flag: string;
  name: string;
}

interface PhoneCountryInputProps {
  id?: string;
  required?: boolean;
  value: string; // E.164 or raw phone string (e.g. "+380977617444" or "")
  onChange: (nextE164: string) => void;
  lang: Lang;
  error?: string;
  variant?: "box" | "underline";
  className?: string;
}

/** Splits an external phone value into country + national digits (E.164, +380…, 0XX… or bare digits). */
function parseExternalPhone(
  value: string,
  fallbackCountry: CountryCode
): { country: CountryCode | null; digits: string } {
  const trimmed = value.trim();
  if (!trimmed) return { country: null, digits: "" };
  const parsed = parsePhoneNumberFromString(trimmed, fallbackCountry);
  if (parsed && parsed.country) {
    return { country: parsed.country, digits: parsed.nationalNumber };
  }
  const digits = trimmed.replace(/\D/g, "");
  const dialDigits = getCountryCallingCode(fallbackCountry);
  if (digits.startsWith(dialDigits)) return { country: null, digits: digits.slice(dialDigits.length) };
  if (fallbackCountry === "UA" && digits.startsWith("0")) return { country: null, digits: digits.slice(1, 10) };
  return { country: null, digits };
}

export function PhoneCountryInput({
  id,
  required,
  value,
  onChange,
  lang,
  error,
  variant = "box",
  className = "",
}: PhoneCountryInputProps) {
  const [country, setCountry] = useState<CountryCode>(() => parseExternalPhone(value, "UA").country ?? "UA");
  const [localDigits, setLocalDigits] = useState(() => parseExternalPhone(value, "UA").digits);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [focused, setFocused] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  // Last value this input reported (or received). Lets it tell its own echo apart from external resets.
  const [syncedValue, setSyncedValue] = useState(value);

  // Build full localized country directory via Unicode Intl.DisplayNames (100% free, UK & EN)
  const countries = useMemo<CountryOption[]>(() => {
    const displayNames =
      typeof Intl !== "undefined" && typeof Intl.DisplayNames === "function"
        ? new Intl.DisplayNames([lang === "uk" ? "uk" : "en"], { type: "region" })
        : null;

    const all: CountryOption[] = getCountries().map((iso) => ({
      iso,
      dial: `+${getCountryCallingCode(iso)}`,
      flag: countryToFlag(iso),
      name: displayNames?.of(iso) || iso,
    }));

    const pinnedSet = new Set<CountryCode>(PINNED_COUNTRIES);
    const pinned = PINNED_COUNTRIES.map((code) =>
      all.find((c) => c.iso === code)
    ).filter((c): c is CountryOption => Boolean(c));

    const rest = all
      .filter((c) => !pinnedSet.has(c.iso))
      .sort((a, b) => a.name.localeCompare(b.name, lang === "uk" ? "uk" : "en"));

    return [...pinned, ...rest];
  }, [lang]);

  const currentCountry = useMemo(
    () => countries.find((c) => c.iso === country) ?? countries[0],
    [countries, country]
  );

  // Sync external value changes (profile hydration, draft restore, reset) during render
  if (value !== syncedValue) {
    setSyncedValue(value);
    const parsed = parseExternalPhone(value, country);
    if (parsed.country) setCountry(parsed.country);
    setLocalDigits(parsed.digits);
  }

  // Close on outside clicks without moving focus back to the trigger.
  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
    };
  }, [open]);

  // Fresh search each time the list opens (state adjusted during render, focus in an effect)
  const [prevOpen, setPrevOpen] = useState(open);
  if (prevOpen !== open) {
    setPrevOpen(open);
    if (open) setSearch("");
  }
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => searchInputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const filteredCountries = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return countries;
    return countries.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.dial.includes(q) ||
        c.iso.toLowerCase().includes(q)
    );
  }, [countries, search]);

  const tabStop = filteredCountries.find((opt) => opt.iso === country) ?? filteredCountries[0];

  const emitValue = (nextCountry: CountryCode, nextLocal: string) => {
    const clean = nextLocal.replace(/\D/g, "");
    if (!clean) {
      setSyncedValue("");
      onChange("");
      return;
    }
    const dial = getCountryCallingCode(nextCountry);
    const e164 = `+${dial}${clean}`;
    setSyncedValue(e164);
    onChange(e164);
  };

  const handleLocalChange = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      setLocalDigits("");
      emitValue(country, "");
      return;
    }

    // Handle full international autofill or paste (e.g. "+380 97 761 7444" or "+48 512 345 678")
    if (trimmed.startsWith("+")) {
      const parsed = parsePhoneNumberFromString(trimmed);
      if (parsed && parsed.country) {
        setCountry(parsed.country);
        setLocalDigits(parsed.nationalNumber);
        emitValue(parsed.country, parsed.nationalNumber);
        return;
      }
    }

    let digits = trimmed.replace(/\D/g, "");
    const dialDigits = getCountryCallingCode(country);

    // Smart strip if user pasted "380977617444" or "0977617444" into UA local box
    if (country === "UA") {
      if (digits.startsWith("380") && digits.length >= 10) {
        digits = digits.slice(3);
      } else if (digits.startsWith("0") && digits.length >= 10) {
        digits = digits.slice(1);
      }
      digits = digits.slice(0, 9);
    } else {
      if (digits.startsWith(dialDigits) && digits.length > dialDigits.length + 6) {
        digits = digits.slice(dialDigits.length);
      }
      digits = digits.slice(0, 12);
    }

    setLocalDigits(digits);
    emitValue(country, digits);
  };

  const handleSelectCountry = (opt: CountryOption) => {
    triggerRef.current?.focus();
    setCountry(opt.iso);
    setOpen(false);
    const trimmedLocal = opt.iso === "UA" ? localDigits.slice(0, 9) : localDigits;
    setLocalDigits(trimmedLocal);
    emitValue(opt.iso, trimmedLocal);
  };

  const displayLocal = formatLocalDigits(country, localDigits);

  const isUnderline = variant === "underline";

  return (
    <div
      ref={rootRef}
      className={cn("relative w-full", className)}
      onBlur={(event) => {
        if (open && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}
      onKeyDown={(event) => {
        if (!open || event.nativeEvent.isComposing) return;
        if (event.key === "Escape") {
          // Keep a parent SlideSheet open when dismissing its nested picker.
          event.preventDefault();
          event.stopPropagation();
          triggerRef.current?.focus();
          setOpen(false);
          return;
        }
        const searching = event.target === searchInputRef.current;
        if (searching && event.key === "Enter") {
          event.preventDefault();
          if (filteredCountries.length === 1) handleSelectCountry(filteredCountries[0]);
          return;
        }
        const options = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="option"]'));
        const index = options.indexOf(event.target as HTMLButtonElement);
        if (!searching && index < 0) return;
        const last = options.length - 1;
        let next: number;
        if (event.key === "ArrowDown") next = Math.min(index + 1, last);
        else if (event.key === "ArrowUp") next = searching ? last : index - 1;
        else if (!searching && event.key === "Home") next = 0;
        else if (!searching && event.key === "End") next = last;
        else return;
        event.preventDefault();
        (options[next] ?? searchInputRef.current)?.focus();
      }}
    >
      <div
        className={
          isUnderline
            ? `flex min-h-[52px] w-full items-center border-0 border-b bg-transparent transition-colors ${
                error
                  ? "border-danger"
                  : focused || open
                    ? "border-ink"
                    : "border-[var(--sb-border-control)] hover:border-ink"
              }`
            : `flex min-h-[46px] w-full items-stretch rounded-(--sb-radius-input) border bg-surface transition-colors ${
                error
                  ? "border-danger"
                  : focused || open
                    ? "border-ink"
                    : "border-[var(--sb-border-control)] hover:border-ink"
              }`
        }
      >
        {/* Country code selector trigger (Privat24-style) */}
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          ref={triggerRef}
          aria-controls={open ? listId : undefined}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-label={
            lang === "uk"
              ? `Код країни ${currentCountry.dial}`
              : `Country code ${currentCountry.dial}`
          }
          className={
            isUnderline
              ? "flex shrink-0 items-center gap-2 border-r border-line-strong/60 py-3 pr-3.5 sb-body font-medium text-ink transition-colors hover:text-accent"
              : "flex shrink-0 items-center gap-1.5 border-r border-parchment-line px-3 py-2.5 sb-body font-medium text-ink transition-colors hover:bg-parchment"
          }
        >
          <span className={isUnderline ? "text-lg leading-none" : "text-(length:--sb-font-lead) leading-none"} aria-hidden="true">
            {currentCountry.flag}
          </span>
          <span className="tabular-nums">{currentCountry.dial}</span>
          <ChevronDown
            className={`h-4 w-4 text-muted transition-transform ${
              open ? "rotate-180 text-ink" : ""
            }`}
            strokeWidth={1.8}
          />
        </button>

        {/* Local number input (clean digits only, zero jumping prefix) */}
        <input
          id={id}
          type="tel"
          required={required}
          size={1}
          inputMode="tel"
          autoComplete="tel"
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error && id ? `${id}-error` : undefined}
          value={displayLocal}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(e) => handleLocalChange(e.target.value)}
          placeholder={country === "UA" ? "63 123 45 67" : "000 000 000"}
          className={
            isUnderline
              ? "min-w-0 flex-1 bg-transparent py-3 pl-3.5 pr-1 sb-body text-ink tabular-nums placeholder:text-[var(--sb-text-placeholder)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sb-focus-ring)]"
              : "min-w-0 flex-1 bg-transparent px-3.5 py-2.5 sb-body text-ink tabular-nums placeholder:text-[var(--sb-text-placeholder)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sb-focus-ring)]"
          }
        />
      </div>

      {error && (
        <p
          id={id ? `${id}-error` : undefined}
          role="alert"
          className={`mt-1.5 font-medium text-danger ${isUnderline ? "text-(length:--sb-font-body)" : "text-(length:--sb-font-label)"}`}
        >
          {error}
        </p>
      )}

      {/* Searchable country dropdown */}
      {open && (
        <div className="absolute left-0 right-0 z-40 mt-1 border border-ink/30 bg-surface shadow-xl">
          <div className="border-b border-parchment-line p-2.5">
            <div className="relative flex items-center">
              <Search
                className="pointer-events-none absolute left-3 h-4 w-4 text-muted"
                strokeWidth={1.7}
              />
              <input
                ref={searchInputRef}
                type="text"
                aria-label={lang === "uk" ? "Пошук країни або коду" : "Search country or code"}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={lang === "uk" ? "Пошук країни або коду…" : "Search country or code…"}
                className="w-full rounded-none border border-parchment-line bg-parchment py-2 pl-9 pr-8 sb-body text-ink placeholder:text-muted focus:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sb-focus-ring)]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    searchInputRef.current?.focus();
                  }}
                  className="absolute right-2.5 p-0.5 text-muted hover:text-ink"
                  aria-label={lang === "uk" ? "Очистити пошук" : "Clear search"}
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.8} />
                </button>
              )}
            </div>
          </div>

          <div
            id={listId}
            role={filteredCountries.length ? "listbox" : "status"}
            aria-label={lang === "uk" ? "Список країн" : "Country list"}
            className="max-h-64 overflow-y-auto overscroll-contain"
          >
            {filteredCountries.length > 0 ? (
              filteredCountries.map((opt) => {
                const isSelected = opt.iso === country;
                return (
                  <button
                    key={opt.iso}
                    type="button"
                    role="option"
                    tabIndex={opt === tabStop ? 0 : -1}
                    aria-selected={isSelected}
                    onClick={() => handleSelectCountry(opt)}
                    className={`flex w-full items-center justify-between gap-3 border-b border-parchment-line/60 px-3.5 py-2.5 text-left sb-body transition-colors last:border-b-0 ${
                      isSelected
                        ? "bg-accent-soft/70 font-medium text-ink"
                        : "text-ink hover:bg-parchment"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="text-(length:--sb-font-lead) leading-none" aria-hidden="true">
                        {opt.flag}
                      </span>
                      <span className="w-12 shrink-0 sb-label font-semibold text-muted tabular-nums">
                        {opt.dial}
                      </span>
                      <span className="truncate text-ink">{opt.name}</span>
                    </span>
                    {isSelected && (
                      <Check className="h-4 w-4 shrink-0 text-accent" strokeWidth={2.2} />
                    )}
                  </button>
                );
              })
            ) : (
              <p className="px-4 py-3 sb-label text-muted">
                {lang === "uk" ? "Країну не знайдено" : "No countries found"}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
