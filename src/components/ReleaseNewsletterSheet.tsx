"use client";

import { useEffect, useState } from "react";
import { Check, Mail, Sparkles } from "lucide-react";
import { SlideSheet } from "./SlideSheet";
import { useStore } from "@/context/StoreContext";

const STORAGE_KEY = "sb_release_newsletter_v1";

interface NewsletterRecord {
  email: string;
  name?: string;
  subscribedAt: string;
}

interface StoredNewsletterState {
  entries: NewsletterRecord[];
  lastEmail: string | null;
}

function readStoredState(): StoredNewsletterState {
  if (typeof window === "undefined") return { entries: [], lastEmail: null };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { entries: [], lastEmail: null };
    const parsed = JSON.parse(raw) as Partial<StoredNewsletterState>;
    const entries = Array.isArray(parsed.entries)
      ? parsed.entries.filter(
          (e): e is NewsletterRecord =>
            Boolean(e) && typeof e.email === "string"
        )
      : [];
    return {
      entries,
      lastEmail: typeof parsed.lastEmail === "string" ? parsed.lastEmail : null,
    };
  } catch {
    return { entries: [], lastEmail: null };
  }
}

function writeStoredState(next: StoredNewsletterState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export interface ReleaseNewsletterSheetProps {
  open: boolean;
  onClose: () => void;
  contextLabel?: string;
}

export function ReleaseNewsletterSheet({
  open,
  onClose,
  contextLabel,
}: ReleaseNewsletterSheetProps) {
  const { lang, user, showToast } = useStore();

  const [store, setStore] = useState<StoredNewsletterState>({
    entries: [],
    lastEmail: null,
  });
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync persisted state & prefill user profile whenever sheet opens
  useEffect(() => {
    if (!open) return;
    const loaded = readStoredState();
    setStore(loaded);
    setError(null);

    if (user?.email) {
      setEmail(user.email);
      setName(user.name || "");
    } else if (loaded.lastEmail) {
      const existing = loaded.entries.find(
        (e) => normalizeEmail(e.email) === normalizeEmail(loaded.lastEmail!)
      );
      setEmail(existing?.email ?? "");
      setName(existing?.name ?? "");
    }
  }, [open, user]);

  // Determine if the active user (logged in or guest) is already subscribed
  const activeEmailToCheck = user?.email
    ? normalizeEmail(user.email)
    : store.lastEmail
      ? normalizeEmail(store.lastEmail)
      : null;

  const activeSubscription = activeEmailToCheck
    ? store.entries.find(
        (e) => normalizeEmail(e.email) === activeEmailToCheck
      ) ?? null
    : null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!isValidEmail(trimmedEmail)) {
      setError(
        lang === "uk"
          ? "Введіть коректну адресу електронної пошти"
          : "Please enter a valid email address"
      );
      return;
    }

    if (!consent) {
      setError(
        lang === "uk"
          ? "Підтвердіть згоду на отримання розсилки"
          : "Please confirm your consent to receive release emails"
      );
      return;
    }

    const norm = normalizeEmail(trimmedEmail);
    const alreadyExists = store.entries.some(
      (item) => normalizeEmail(item.email) === norm
    );

    if (alreadyExists) {
      const updated: StoredNewsletterState = {
        entries: store.entries,
        lastEmail: trimmedEmail,
      };
      writeStoredState(updated);
      setStore(updated);
      showToast(
        lang === "uk"
          ? "Ви вже підписані на розсилку"
          : "You are already subscribed"
      );
      return;
    }

    const nextEntry: NewsletterRecord = {
      email: trimmedEmail,
      name: name.trim() || undefined,
      subscribedAt: new Date().toISOString(),
    };
    const nextState: StoredNewsletterState = {
      entries: [...store.entries, nextEntry],
      lastEmail: trimmedEmail,
    };
    writeStoredState(nextState);
    setStore(nextState);
    setConsent(false);
    showToast(
      lang === "uk"
        ? "Підписку на анонси оформлено"
        : "Subscribed to release updates"
    );
  };

  const handleUnsubscribe = () => {
    if (!activeSubscription) return;
    const norm = normalizeEmail(activeSubscription.email);
    const nextEntries = store.entries.filter(
      (item) => normalizeEmail(item.email) !== norm
    );
    const nextState: StoredNewsletterState = {
      entries: nextEntries,
      lastEmail:
        store.lastEmail && normalizeEmail(store.lastEmail) === norm
          ? null
          : store.lastEmail,
    };
    writeStoredState(nextState);
    setStore(nextState);
    setConsent(false);
    setError(null);
    if (!user?.email) {
      setEmail("");
      setName("");
    }
    showToast(
      lang === "uk"
        ? "Ви відписалися від розсилки"
        : "You have unsubscribed from releases"
    );
  };

  return (
    <SlideSheet
      open={open}
      onClose={onClose}
      surface="parchment"
      aboveMobileNav
      title={
        lang === "uk" ? "Дізнатися першою" : "Follow New Releases"
      }
      subtitle={
        contextLabel ||
        (lang === "uk"
          ? "Анонси нових формул · Малі партії зі Львова"
          : "New formula drops · Small batches from Lviv")
      }
    >
      {activeSubscription ? (
        <div className="space-y-6">
          <div className="border border-parchment-line border-l-2 border-l-accent bg-paper/75 p-5">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center bg-ink text-[#7CCBE0]">
                <Check className="h-4 w-4" strokeWidth={2.2} />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold tracking-[0.16em] text-accent uppercase">
                  {lang === "uk" ? "Підписка активна" : "Subscription Active"}
                </p>
                <h3 className="mt-1 font-display text-xl leading-snug font-bold text-ink">
                  {lang === "uk"
                    ? "Ви вже підписані на розсилку"
                    : "You're already subscribed"}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  {lang === "uk"
                    ? "Ми надішлемо лист першою, щойно нова мала партія буде готова в ательє у Львові."
                    : "We'll email you first as soon as the next small batch is ready in our Lviv atelier."}
                </p>
                <div className="mt-4 inline-flex items-center gap-2 border border-parchment-line bg-parchment px-3 py-1.5 text-xs font-medium text-ink">
                  <Mail className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} />
                  <span className="truncate">{activeSubscription.email}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-parchment-line pt-5">
            <p className="text-xs leading-relaxed text-muted">
              {lang === "uk"
                ? "Більше не хочете отримувати листи про нові релізи? Ви можете скасувати підписку в один клік."
                : "No longer want to receive release updates? You can unsubscribe in one click."}
            </p>
            <button
              type="button"
              onClick={handleUnsubscribe}
              className="btn-tactile mt-3.5 flex min-h-[46px] w-full items-center justify-center rounded-none border border-ink/30 bg-transparent px-5 py-3 text-xs font-bold tracking-[0.14em] text-ink uppercase transition-colors hover:border-ink hover:bg-ink hover:text-pearl"
            >
              {lang === "uk"
                ? "Відписатися від розсилки"
                : "Unsubscribe from Newsletter"}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div className="flex items-start gap-3 border-l-2 border-accent bg-paper/65 p-4">
            <Sparkles
              className="mt-0.5 h-4 w-4 shrink-0 text-accent"
              strokeWidth={1.75}
            />
            <p className="text-sm leading-relaxed text-ink-soft">
              {lang === "uk"
                ? "Залиште свій email, щоб першою дізнаватися про вихід нових ботанічних формул і лімітованих партій."
                : "Leave your email to be notified first when new botanical formulas and limited small batches launch."}
            </p>
          </div>

          <div>
            <label
              htmlFor="release-newsletter-name"
              className="block text-[11px] font-semibold tracking-[0.15em] text-muted uppercase"
            >
              {lang === "uk" ? "Імʼя (необовʼязково)" : "Name (optional)"}
            </label>
            <input
              id="release-newsletter-name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={lang === "uk" ? "Софія" : "Sophie"}
              className="mt-2 w-full rounded-none border border-parchment-line bg-surface px-4 py-3 text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="release-newsletter-email"
              className="block text-[11px] font-semibold tracking-[0.15em] text-muted uppercase"
            >
              {lang === "uk" ? "Електронна пошта *" : "Email address *"}
            </label>
            <input
              id="release-newsletter-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              placeholder="name@example.com"
              className="mt-2 w-full rounded-none border border-parchment-line bg-surface px-4 py-3 text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-3 pt-1">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => {
                setConsent(e.target.checked);
                if (error) setError(null);
              }}
              className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded-none border-parchment-line accent-[#24738b]"
            />
            <span className="text-xs leading-relaxed text-ink-soft">
              {lang === "uk"
                ? "Погоджуюся отримувати листи про нові формули, лімітовані партії та новини Sophie Bilynska Cosmetics. Можу відписатися в будь-який момент."
                : "I agree to receive emails about new formulas, small-batch drops, and news from Sophie Bilynska Cosmetics. I can unsubscribe at any time."}
            </span>
          </label>

          {error && (
            <p
              role="alert"
              className="border-l-2 border-red-600 bg-red-50/70 px-3.5 py-2.5 text-xs font-medium text-red-800"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            className="btn-tactile flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-none bg-[#7CCBE0] px-6 py-3.5 text-xs font-bold tracking-[0.14em] text-ink uppercase hover:bg-ink hover:text-pearl"
          >
            <span>
              {lang === "uk"
                ? "Підписатися на розсилку"
                : "Subscribe to Releases"}
            </span>
          </button>
        </form>
      )}
    </SlideSheet>
  );
}
