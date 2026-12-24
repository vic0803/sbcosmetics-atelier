"use client";

import { Check, ChevronDown, Search, X } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";

export interface NovaPoshtaSelectOption<T = unknown> {
  key: string;
  label: string;
  sublabel?: string;
  data: T;
}

interface NovaPoshtaSelectProps<T> {
  id?: string;
  value: string;
  selectedKey: string | null;
  placeholder: string;
  searchPlaceholder: string;
  emptyMessage: string;
  loadingMessage?: string;
  clearSearchLabel?: string;
  minQueryLength?: number;
  minQueryHint?: string;
  disabled?: boolean;
  error?: string;
  variant?: "box" | "underline";
  fetchOptions: (
    query: string,
    signal: AbortSignal
  ) => Promise<NovaPoshtaSelectOption<T>[]>;
  onSelect: (option: NovaPoshtaSelectOption<T>) => void;
}

export function NovaPoshtaSelect<T>({
  id,
  value,
  selectedKey,
  placeholder,
  searchPlaceholder,
  emptyMessage,
  loadingMessage = "Пошук…",
  clearSearchLabel = "Очистити пошук",
  minQueryLength = 0,
  minQueryHint,
  disabled = false,
  error,
  variant = "box",
  fetchOptions,
  onSelect,
}: NovaPoshtaSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  // Latest fetch result, tagged with the request it answers ("<open session>|<query>")
  const [result, setResult] = useState<{ key: string | null; options: NovaPoshtaSelectOption<T>[] }>({
    key: null,
    options: [],
  });
  const [openSession, setOpenSession] = useState(0);

  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // Always calls the latest fetchOptions (it closes over the parent's selected city) from the effect
  const runFetch = useEffectEvent((q: string, signal: AbortSignal) => fetchOptions(q, signal));

  // Close on click outside or Escape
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

  // Each opening starts a fresh session: empty search and a refetch (the parent's city may have changed)
  const [prevOpen, setPrevOpen] = useState(open);
  if (prevOpen !== open) {
    setPrevOpen(open);
    if (open) {
      setQuery("");
      setOpenSession((n) => n + 1);
    }
  }

  // Focus search input when popover opens
  useEffect(() => {
    if (open) requestAnimationFrame(() => inputRef.current?.focus());
  }, [open]);

  const trimmedQuery = query.trim();
  const tooShort = trimmedQuery.length < minQueryLength;
  const requestKey = open && !tooShort ? `${openSession}|${trimmedQuery}` : null;
  const loading = requestKey !== null && result.key !== requestKey;
  const options = tooShort ? [] : result.options;

  // Fetch options when open + query changes (debounced, aborted when superseded)
  useEffect(() => {
    if (requestKey === null) return;
    const q = requestKey.slice(requestKey.indexOf("|") + 1);
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      runFetch(q, ctrl.signal)
        .then((res) => {
          if (!ctrl.signal.aborted) setResult({ key: requestKey, options: res });
        })
        .catch(() => {
          if (!ctrl.signal.aborted) setResult({ key: requestKey, options: [] });
        });
    }, q.length === 0 ? 0 : 200);

    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [requestKey]);

  const showMinHint = query.trim().length < minQueryLength && Boolean(minQueryHint);

  const triggerClass =
    variant === "underline"
      ? `flex min-h-[52px] w-full items-center justify-between gap-3 rounded-none border-0 border-b bg-transparent px-0 py-3 text-left text-[17px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sb-focus-ring)] disabled:cursor-not-allowed disabled:opacity-45 ${
          error
            ? "border-danger"
            : open
              ? "border-[var(--sb-focus-ring)]"
              : "border-[var(--sb-border-control)] hover:border-ink"
        }`
      : `flex min-h-[48px] w-full items-center justify-between gap-3 rounded-none border bg-surface px-4 py-3 text-left sb-body transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sb-focus-ring)] disabled:cursor-not-allowed disabled:opacity-50 ${
          error
            ? "border-danger"
            : open
              ? "border-[var(--sb-focus-ring)]"
              : "border-[var(--sb-border-control)] hover:border-ink"
        }`;

  return (
    <div ref={rootRef} className="relative w-full">
      {/* Read-only Rozetka-style Select trigger */}
      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => {
          if (!disabled) setOpen((prev) => !prev);
        }}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-describedby={error && id ? `${id}-error` : undefined}
        className={triggerClass}
      >
        <span className={`min-w-0 flex-1 truncate ${value ? "text-ink" : "text-[var(--sb-text-placeholder)]"}`}>
          {value || placeholder}
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {selectedKey && value && (
            <Check className="h-4 w-4 text-sage" strokeWidth={2.2} />
          )}
          <ChevronDown
            className={`h-4 w-4 text-muted transition-transform ${
              open ? "rotate-180 text-ink" : ""
            }`}
            strokeWidth={1.7}
          />
        </span>
      </button>

      {error && (
        <p
          id={id ? `${id}-error` : undefined}
          role="alert"
          className={`mt-1.5 font-medium text-danger ${variant === "underline" ? "text-(length:--sb-font-body)" : "text-(length:--sb-font-label)"}`}
        >
          {error}
        </p>
      )}

      {/* Popover with dedicated search input inside */}
      {open && (
        <div className="absolute left-0 right-0 z-40 mt-1 border border-ink/30 bg-surface shadow-xl">
          <div className="border-b border-parchment-line p-2.5">
            <div className="relative flex items-center">
              <Search
                className="pointer-events-none absolute left-3 h-4 w-4 text-muted"
                strokeWidth={1.7}
              />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full rounded-none border border-parchment-line bg-parchment py-2.5 pl-9 pr-8 sb-body text-ink placeholder:text-muted focus:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sb-focus-ring)]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    inputRef.current?.focus();
                  }}
                  className="absolute right-2.5 p-0.5 text-muted hover:text-ink"
                  aria-label={clearSearchLabel}
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.8} />
                </button>
              )}
            </div>
          </div>

          <div role="listbox" className="max-h-[320px] overflow-y-auto overscroll-contain">
            {showMinHint ? (
              <p className="px-4 py-3.5 sb-label text-muted">{minQueryHint}</p>
            ) : loading && options.length === 0 ? (
              <p className="px-4 py-3.5 sb-label text-muted">{loadingMessage}</p>
            ) : options.length > 0 ? (
              options.map((opt) => {
                const isSelected = selectedKey === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onSelect(opt);
                      setOpen(false);
                    }}
                    className={`flex w-full items-start justify-between gap-3 border-b border-parchment-line/60 px-4 py-2.5 text-left sb-body transition-colors last:border-b-0 ${
                      isSelected
                        ? "bg-accent-soft/70 font-medium text-ink"
                        : "text-ink hover:bg-parchment"
                    }`}
                  >
                    <span className="min-w-0 flex-1 leading-snug">
                      <span className="block">{opt.label}</span>
                      {opt.sublabel && (
                        <span className="mt-0.5 block sb-label text-muted">
                          {opt.sublabel}
                        </span>
                      )}
                    </span>
                    {isSelected && (
                      <Check
                        className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                        strokeWidth={2.2}
                      />
                    )}
                  </button>
                );
              })
            ) : (
              <p className="px-4 py-3.5 sb-label text-muted">{emptyMessage}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
