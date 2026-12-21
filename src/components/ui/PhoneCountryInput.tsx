"use client";

import {
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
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
  value: string; // E.164 or raw phone string (e.g. "+380977617444" or "")
  onChange: (nextE164: string) => void;
  lang: Lang;
  error?: string;
  variant?: "box" | "underline";
  className?: string;
}

export function PhoneCountryInput({
  id,
  value,
  onChange,
  lang,
  error,
  variant = "box",
  className = "",
}: PhoneCountryInputProps) {
  const [country, setCountry] = useState<CountryCode>("UA");
  const [localDigits, setLocalDigits] = useState("");
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [focused, setFocused] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const lastEmittedRef = useRef<string>(value);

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

  // Sync external value changes (e.g. profile hydration or reset)
  useEffect(() => {
    if (value === lastEmittedRef.current) return;
    lastEmittedRef.current = value;
    const trimmed = value.trim();
    if (!trimmed) {
      setLocalDigits("");
      return;
    }
    const parsed = parsePhoneNumberFromString(trimmed, country);
    if (parsed && parsed.country) {
      setCountry(parsed.country);
      setLocalDigits(parsed.nationalNumber);
      return;
    }
    const digits = trimmed.replace(/\D/g, "");
    const dialDigits = getCountryCallingCode(country);
    if (digits.startsWith(dialDigits)) {
      setLocalDigits(digits.slice(dialDigits.length));
    } else if (country === "UA" && digits.startsWith("0")) {
      setLocalDigits(digits.slice(1, 10));
    } else {
      setLocalDigits(digits);
    }
  }, [value, country]);

  // Close dropdown on click outside / Escape
  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      setSearch("");
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }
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

  const emitValue = (nextCountry: CountryCode, nextLocal: string) => {
    const clean = nextLocal.replace(/\D/g, "");
    if (!clean) {
      lastEmittedRef.current = "";
      onChange("");
      return;
    }
    const dial = getCountryCallingCode(nextCountry);
    const e164 = `+${dial}${clean}`;
    lastEmittedRef.current = e164;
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
    setCountry(opt.iso);
    setOpen(false);
    const trimmedLocal = opt.iso === "UA" ? localDigits.slice(0, 9) : localDigits;
    setLocalDigits(trimmedLocal);
    emitValue(opt.iso, trimmedLocal);
  };

  const displayLocal = formatLocalDigits(country, localDigits);

  const isUnderline = variant === "underline";

  return (
    <div ref={rootRef} className={`relative w-full ${className}`}>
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
            : `flex min-h-[46px] w-full items-stretch border bg-surface transition-colors ${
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
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-label={lang === "uk" ? "Код країни" : "Country code"}
          className={
            isUnderline
              ? "flex shrink-0 items-center gap-2 border-r border-line-strong/60 py-3 pr-3.5 text-[17px] font-medium text-ink transition-colors hover:text-accent"
              : "flex shrink-0 items-center gap-1.5 border-r border-parchment-line px-3 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-parchment"
          }
        >
          <span className={isUnderline ? "text-lg leading-none" : "text-base leading-none"} aria-hidden="true">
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
              ? "min-w-0 flex-1 bg-transparent py-3 pl-3.5 pr-1 text-[17px] text-ink tabular-nums placeholder:text-[var(--sb-text-placeholder)] focus:outline-none"
              : "min-w-0 flex-1 bg-transparent px-3.5 py-2.5 text-sm text-ink tabular-nums placeholder:text-[var(--sb-text-placeholder)] focus:outline-none"
          }
        />
      </div>

      {error && (
        <p
          id={id ? `${id}-error` : undefined}
          role="alert"
          className={`mt-1.5 font-medium text-danger ${isUnderline ? "text-sm" : "text-xs"}`}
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
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={lang === "uk" ? "Пошук країни або коду…" : "Search country or code…"}
                className="w-full rounded-none border border-parchment-line bg-parchment py-2 pl-9 pr-8 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none"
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

          <div role="listbox" className="max-h-64 overflow-y-auto overscroll-contain">
            {filteredCountries.length > 0 ? (
              filteredCountries.map((opt) => {
                const isSelected = opt.iso === country;
                return (
                  <button
                    key={opt.iso}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelectCountry(opt)}
                    className={`flex w-full items-center justify-between gap-3 border-b border-parchment-line/60 px-3.5 py-2.5 text-left text-sm transition-colors last:border-b-0 ${
                      isSelected
                        ? "bg-accent-soft/70 font-medium text-ink"
                        : "text-ink hover:bg-parchment"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="text-base leading-none" aria-hidden="true">
                        {opt.flag}
                      </span>
                      <span className="w-12 shrink-0 text-xs font-semibold text-muted tabular-nums">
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
              <p className="px-4 py-3 text-xs text-muted">
                {lang === "uk" ? "Країну не знайдено" : "No countries found"}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
