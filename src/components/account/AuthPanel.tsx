"use client";

import {
  ArrowLeft,
  CheckCircle2,
  Gift,
  Heart,
  Loader2,
  Mail,
  Package,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/context/StoreContext";
import { authClient } from "@/lib/auth-client";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

interface AuthPanelProps {
  onSuccess?: () => void;
  compact?: boolean;
}

export function AuthPanel({ onSuccess, compact = false }: AuthPanelProps) {
  const { lang, t, refreshAccountAfterAuth, showToast } = useStore();

  const [step, setStep] = useState<"email" | "otp">("email");
  const [emailInput, setEmailInput] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const requestOtpCode = async (targetEmail: string) => {
    setErrorMsg("");
    setLoading(true);
    try {
      const { error } = await authClient.emailOtp.sendVerificationOtp({
        email: targetEmail,
        type: "sign-in",
      });
      if (error) {
        const msg = error.message || "";
        const lower = msg.toLowerCase();
        if (lower.includes("wait") || lower.includes("cooldown")) {
          const secsMatch = msg.match(/(\d+)\s*s/i);
          const remaining = secsMatch ? Number(secsMatch[1]) : 60;
          if (Number.isFinite(remaining) && remaining > 0) {
            setCooldown(remaining);
          }
          setErrorMsg(
            lang === "uk"
              ? `Зачекайте ${remaining} с перед повторним запитом коду.`
              : msg
          );
        } else if (lower.includes("too many") || lower.includes("limit") || lower.includes("unavailable")) {
          setErrorMsg(
            lang === "uk"
              ? "Забагато запитів. Спробуйте трохи пізніше."
              : "Too many requests. Please try again later."
          );
        } else {
          setErrorMsg(
            lang === "uk"
              ? "Не вдалося надіслати код. Перевірте email і спробуйте ще раз."
              : msg || "Could not send verification code."
          );
        }
        return false;
      }
      setCooldown(60);
      setStep("otp");
      showToast(
        lang === "uk"
          ? "6-значний код надіслано на пошту"
          : "6-digit code sent to your email"
      );
      return true;
    } catch {
      setErrorMsg(
        lang === "uk"
          ? "Помилка з'єднання із сервером. Спробуйте ще раз."
          : "Connection error. Please try again."
      );
      return false;
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = emailInput.trim().toLowerCase();
    if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setErrorMsg(
        lang === "uk"
          ? "Вкажіть коректну адресу електронної пошти"
          : "Please enter a valid email address"
      );
      return;
    }
    setEmailInput(cleaned);
    await requestOtpCode(cleaned);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = otpInput.replace(/\D/g, "").slice(0, 6);
    if (code.length !== 6) {
      setErrorMsg(
        lang === "uk"
          ? "Введіть 6 цифр із листа"
          : "Please enter the 6-digit code from your email"
      );
      return;
    }

    setErrorMsg("");
    setLoading(true);
    try {
      const { error } = await authClient.signIn.emailOtp({
        email: emailInput,
        otp: code,
      });

      if (error) {
        const msg = (error.message || "").toLowerCase();
        if (msg.includes("expired")) {
          setErrorMsg(
            lang === "uk"
              ? "Термін дії коду закінчився (10 хв). Запитайте новий код."
              : "This code has expired. Please request a new one."
          );
        } else if (msg.includes("attempt")) {
          setErrorMsg(
            lang === "uk"
              ? "Перевищено кількість спроб. Запитайте новий код."
              : "Too many invalid attempts. Please request a new code."
          );
        } else {
          setErrorMsg(
            lang === "uk"
              ? "Невірний код підтвердження. Перевірте цифри та спробуйте ще раз."
              : "Invalid verification code. Please check and try again."
          );
        }
        return;
      }

      await refreshAccountAfterAuth();
      onSuccess?.();
    } catch {
      setErrorMsg(
        lang === "uk"
          ? "Не вдалося завершити вхід. Спробуйте ще раз."
          : "Could not complete sign-in. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg("");
    setGoogleLoading(true);
    try {
      const callbackURL =
        typeof window !== "undefined" ? window.location.href : "/account";
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL,
      });
      if (error) {
        setErrorMsg(
          lang === "uk"
            ? "Вхід через Google тимчасово недоступний. Скористайтесь входом за кодом на email."
            : error.message || "Google sign-in is currently unavailable. Please use Email OTP."
        );
        setGoogleLoading(false);
      }
    } catch {
      setErrorMsg(
        lang === "uk"
          ? "Не вдалося підключитися до Google. Спробуйте вхід за кодом."
          : "Could not reach Google. Please use Email OTP."
      );
      setGoogleLoading(false);
    }
  };

  const updateOtpAt = (index: number, rawValue: string) => {
    const digits = rawValue.replace(/\D/g, "");
    if (errorMsg) setErrorMsg("");

    if (!digits) {
      const chars = Array.from({ length: 6 }, (_, i) => otpInput[i] ?? "");
      chars[index] = "";
      setOtpInput(chars.join("").replace(/\s+$/, ""));
      return;
    }

    if (digits.length > 1) {
      const next =
        index === 0 || digits.length >= 6
          ? digits.slice(0, 6)
          : `${otpInput.slice(0, index)}${digits}`.slice(0, 6);
      setOtpInput(next);
      otpRefs.current[Math.min(next.length, 5)]?.focus();
      return;
    }

    const chars = Array.from({ length: 6 }, (_, i) => otpInput[i] ?? "");
    chars[index] = digits;
    const next = chars.join("").slice(0, 6);
    setOtpInput(next);
    if (index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !otpInput[index] && index > 0) {
      e.preventDefault();
      const chars = Array.from({ length: 6 }, (_, i) => otpInput[i] ?? "");
      chars[index - 1] = "";
      setOtpInput(chars.join(""));
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      e.preventDefault();
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);
    if (!pasted) return;
    setOtpInput(pasted);
    if (errorMsg) setErrorMsg("");
    otpRefs.current[Math.min(pasted.length, 5)]?.focus();
  };

  if (step === "otp") {
    return (
      <form onSubmit={handleVerifyOtp} noValidate className="space-y-5">
        <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex items-center gap-2 sb-label font-semibold tracking-[0.1em] text-accent uppercase">
            <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.8} />
            <span>{lang === "uk" ? "Код надіслано" : "Code sent"}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setStep("email");
              setOtpInput("");
              setErrorMsg("");
            }}
            className="inline-flex items-center gap-1.5 sb-label font-medium text-muted transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{lang === "uk" ? "Змінити email" : "Change email"}</span>
          </button>
        </div>

        <div>
          <h3 className="font-display text-(length:--sb-font-subsection-title) font-semibold tracking-[-0.02em] text-ink">
            {lang === "uk" ? "Введіть 6-значний код" : "Enter 6-digit code"}
          </h3>
          <p className="mt-1.5 text-(length:--sb-font-body) leading-relaxed text-muted">
            {lang === "uk" ? (
              <>
                Ми надіслали одноразовий код на{" "}
                <span className="font-medium text-ink">{emailInput}</span>. Код діє 10 хвилин.
              </>
            ) : (
              <>
                We sent a one-time code to{" "}
                <span className="font-medium text-ink">{emailInput}</span>. Valid for 10 minutes.
              </>
            )}
          </p>
        </div>

        <div className="mx-auto max-w-[304px] pt-1">
          <label
            htmlFor="otp-code-input-0"
            className="mb-2.5 block text-center text-(length:--sb-font-micro) font-semibold tracking-[0.14em] text-ink-soft uppercase"
          >
            {lang === "uk" ? "Код підтвердження *" : "Verification code *"}
          </label>
          <div className="grid grid-cols-6 gap-2" onPaste={handleOtpPaste}>
            {Array.from({ length: 6 }, (_, index) => {
              const digit = otpInput[index] ?? "";
              return (
                <input
                  key={index}
                  ref={(el) => {
                    otpRefs.current[index] = el;
                  }}
                  id={`otp-code-input-${index}`}
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  maxLength={6}
                  autoFocus={index === 0}
                  aria-label={
                    lang === "uk"
                      ? `Цифра ${index + 1} з 6`
                      : `Digit ${index + 1} of 6`
                  }
                  value={digit}
                  onChange={(e) => updateOtpAt(index, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(index, e)}
                  onFocus={(e) => e.currentTarget.select()}
                  placeholder="·"
                  className={`h-12 w-full rounded-none border bg-surface text-center font-display text-(length:--sb-font-card-title) font-medium tabular-nums text-ink placeholder:text-[var(--sb-text-placeholder)] transition-colors focus:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sb-focus-ring)] ${
                    digit ? "border-ink/45" : "border-line"
                  }`}
                />
              );
            })}
          </div>
          {errorMsg && (
            <p className="mt-2.5 text-center sb-label font-medium text-accent">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || otpInput.length < 6}
            className="btn-tactile mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 bg-aqua px-5 py-3 sb-label font-bold tracking-[0.14em] text-ink uppercase hover:bg-ink hover:text-pearl disabled:cursor-default disabled:border disabled:border-line disabled:bg-surface-soft disabled:text-muted disabled:hover:bg-surface-soft disabled:hover:text-muted"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{lang === "uk" ? "Підтвердити та увійти" : "Verify & Sign In"}</span>
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-line pt-4 sb-label text-muted">
          <span>{lang === "uk" ? "Не отримали лист?" : "Didn't receive the email?"}</span>
          <button
            type="button"
            disabled={cooldown > 0 || loading}
            onClick={() => void requestOtpCode(emailInput)}
            className="font-semibold text-ink underline underline-offset-4 transition-colors hover:text-accent disabled:cursor-default disabled:text-muted disabled:no-underline"
          >
            {cooldown > 0
              ? lang === "uk"
                ? `Надіслати знову (${cooldown}с)`
                : `Resend in ${cooldown}s`
              : lang === "uk"
                ? "Надіслати код знову"
                : "Resend code"}
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-5">
        <p className="eyebrow text-accent">Sophie Bilynska · Atelier Club</p>
        {!compact && (
          <h1 className="mt-2 font-display text-(length:--sb-font-section-title-compact) font-semibold tracking-[-0.02em] text-ink">
            {t("auth.title")}
          </h1>
        )}
        <p className="mt-2.5 text-(length:--sb-font-body) leading-relaxed text-ink-soft">
          {lang === "uk"
            ? "Увійдіть без пароля за одноразовим кодом на email або через Google."
            : "Sign in passwordlessly with a 6-digit email code or Google."}
        </p>
      </div>

      {/* Primary: Email OTP */}
      <form onSubmit={handleSendOtp} noValidate className="space-y-5">
        <div>
          <label
            htmlFor="auth-email-input"
            className="mb-1.5 block text-(length:--sb-font-micro) font-semibold tracking-[0.12em] text-ink-soft uppercase"
          >
            {t("auth.emailLabel")} *
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              id="auth-email-input"
              type="email"
              inputMode="email"
              autoComplete="email"
              aria-invalid={Boolean(errorMsg)}
              value={emailInput}
              onChange={(e) => {
                setEmailInput(e.target.value);
                if (errorMsg) setErrorMsg("");
              }}
              placeholder="name@example.com"
              className={`w-full rounded-none border bg-surface py-3.5 pl-10 pr-4 sb-body text-ink placeholder:text-[var(--sb-text-placeholder)] transition-colors focus:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sb-focus-ring)] ${
                errorMsg ? "border-accent" : "border-line"
              }`}
            />
          </div>
          {errorMsg && (
            <p role="alert" className="mt-2 sb-label font-medium text-accent">
              {errorMsg}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-tactile flex min-h-[52px] w-full items-center justify-center gap-2.5 bg-ink px-6 py-3.5 sb-label font-semibold tracking-[0.14em] text-pearl uppercase hover:bg-ink-soft disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Mail className="h-4 w-4" strokeWidth={1.7} />
          )}
          <span>
            {lang === "uk" ? "Отримати 6-значний код" : "Send 6-digit code"}
          </span>
        </button>
      </form>

      <div className="flex items-center gap-3 text-(length:--sb-font-micro) tracking-[0.16em] text-muted uppercase">
        <span className="h-px flex-1 bg-line" />
        <span>{lang === "uk" ? "або" : "or"}</span>
        <span className="h-px flex-1 bg-line" />
      </div>

      {/* Secondary: Google OAuth */}
      <button
        type="button"
        disabled={googleLoading}
        onClick={handleGoogleSignIn}
        className="btn-tactile flex min-h-[52px] w-full items-center justify-center gap-3 border border-line-strong bg-surface px-6 py-3.5 sb-label font-semibold tracking-[0.14em] text-ink uppercase hover:border-ink disabled:cursor-not-allowed disabled:opacity-60"
      >
        {googleLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleIcon />}
        <span>{t("auth.google")}</span>
      </button>

      <div className="flex items-start gap-3 border-l-2 border-accent bg-accent-soft/60 px-4 py-3.5 text-(length:--sb-font-label) leading-relaxed text-ink-soft">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" strokeWidth={1.7} />
        <p>
          {lang === "uk"
            ? "Ваш кошик, обране та введені дані оформлення автоматично збережуться після входу."
            : "Your bag, wishlist, and checkout details are preserved automatically after sign-in."}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-px border border-line bg-line">
        {[
          {
            icon: Package,
            title: lang === "uk" ? "Замовлення та ТТН" : "Order Tracking",
            desc: lang === "uk" ? "Статуси Нової Пошти" : "Live Nova Poshta status",
          },
          {
            icon: Heart,
            title: lang === "uk" ? "Списки бажань" : "Wishlist",
            desc: lang === "uk" ? "Збережені формули" : "Saved favorite formulas",
          },
          {
            icon: Gift,
            title: lang === "uk" ? "Сертифікати" : "Gift Cards",
            desc: lang === "uk" ? "Баланс та активація" : "Balance & redemption",
          },
          {
            icon: Sparkles,
            title: lang === "uk" ? "Профіль шкіри" : "Skin Ritual",
            desc: lang === "uk" ? "Персональний протокол" : "Saved quiz routine",
          },
        ].map((perk) => (
          <div key={perk.title} className="bg-parchment p-4">
            <perk.icon className="h-4 w-4 text-accent" strokeWidth={1.6} />
            <p className="mt-2.5 sb-label font-semibold text-ink">{perk.title}</p>
            <p className="mt-0.5 text-(length:--sb-font-micro) leading-snug text-muted">{perk.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
