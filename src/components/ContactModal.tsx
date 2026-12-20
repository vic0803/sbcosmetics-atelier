"use client";

import { Check, Send, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { LUXURY_EASE } from "@/components/MotionPrimitives";
import { useStore } from "@/context/StoreContext";
import { formatUaPhoneDisplay } from "@/lib/phone";
import {
  contactFormSchema,
  extractFieldErrors,
  resolveValidationMessage,
} from "@/lib/validation";

interface FieldErrors {
  name?: string;
  email?: string;
  phone?: string;
  message?: string;
}

export function ContactModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { lang, showToast } = useStore();
  const [mounted, setMounted] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [sent, setSent] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const resetAndClose = () => {
    setErrors({});
    setSent(false);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = contactFormSchema.safeParse({ name, email, phone, message });
    if (!parsed.success) {
      setErrors(extractFieldErrors<keyof FieldErrors>(parsed.error));
      return;
    }

    setErrors({});
    setSent(true);
    setName("");
    setEmail("");
    setPhone("");
    setMessage("");
    showToast(
      lang === "uk"
        ? "Повідомлення надіслано · відповімо найближчим часом"
        : "Message sent · we'll respond shortly"
    );
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={resetAndClose}
          className="fixed inset-0 z-[96] flex items-center justify-center bg-ink/60 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={lang === "uk" ? "Напишіть нам" : "Write to Us"}
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.3, ease: LUXURY_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[540px] rounded-none border border-line-strong bg-parchment p-6 text-ink shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
              <div>
                <p className="eyebrow text-accent">
                  {lang === "uk" ? "Консьєрж ательє" : "Atelier Concierge"}
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold tracking-[-0.015em] text-ink uppercase sm:text-3xl">
                  {lang === "uk" ? "Напишіть нам" : "Write to Us"}
                </h2>
              </div>
              <button
                type="button"
                onClick={resetAndClose}
                aria-label={lang === "uk" ? "Закрити" : "Close"}
                className="flex h-9 w-9 shrink-0 items-center justify-center border border-line text-ink/70 transition-colors hover:border-ink hover:bg-ink hover:text-pearl"
              >
                <X className="h-4 w-4" strokeWidth={1.8} />
              </button>
            </div>

            {sent ? (
              <div className="py-8 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center bg-ink text-[#7CCBE0]">
                  <Check className="h-6 w-6" strokeWidth={2} />
                </div>
                <h3 className="mt-4 font-display text-xl font-bold uppercase text-ink">
                  {lang === "uk"
                    ? "Дякуємо, запитання отримано"
                    : "Thank you, message received"}
                </h3>
                <p className="mt-2 text-sm text-ink-soft">
                  {lang === "uk"
                    ? "Ми відповімо вам у робочі години на вказаний email або у месенджер."
                    : "We'll reply during working hours via your email or messenger."}
                </p>
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="btn-tactile mt-6 inline-flex items-center justify-center bg-ink px-7 py-3 text-xs font-bold tracking-[0.16em] text-pearl uppercase hover:bg-accent hover:text-ink"
                >
                  {lang === "uk" ? "Закрити" : "Close"}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="contact-modal-name"
                    className="block text-xs font-semibold tracking-[0.12em] text-ink/80 uppercase"
                  >
                    {lang === "uk" ? "Ім'я" : "Name"} *
                  </label>
                  <input
                    id="contact-modal-name"
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
                    }}
                    aria-invalid={Boolean(errors.name) || undefined}
                    aria-describedby={errors.name ? "contact-modal-name-error" : undefined}
                    placeholder={lang === "uk" ? "Софія" : "Sophie"}
                    className={`mt-1.5 w-full rounded-none border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-[var(--sb-text-placeholder)] ${
                      errors.name ? "border-[var(--sb-danger)]" : "border-[var(--sb-border-control)]"
                    }`}
                  />
                  {errors.name && (
                    <p id="contact-modal-name-error" role="alert" className="mt-1 text-xs text-[var(--sb-danger)]">
                      {resolveValidationMessage(errors.name, lang)}
                    </p>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-modal-email"
                      className="block text-xs font-semibold tracking-[0.12em] text-ink/80 uppercase"
                    >
                      Email *
                    </label>
                    <input
                      id="contact-modal-email"
                      type="email"
                      inputMode="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
                      }}
                      aria-invalid={Boolean(errors.email) || undefined}
                      aria-describedby={errors.email ? "contact-modal-email-error" : undefined}
                      placeholder="name@gmail.com"
                      className={`mt-1.5 w-full rounded-none border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-[var(--sb-text-placeholder)] ${
                        errors.email ? "border-[var(--sb-danger)]" : "border-[var(--sb-border-control)]"
                      }`}
                    />
                    {errors.email && (
                      <p id="contact-modal-email-error" role="alert" className="mt-1 text-xs text-[var(--sb-danger)]">
                        {resolveValidationMessage(errors.email, lang)}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-modal-phone"
                      className="block text-xs font-semibold tracking-[0.12em] text-ink/80 uppercase"
                    >
                      {lang === "uk" ? "Телефон" : "Phone"} *
                    </label>
                    <input
                      id="contact-modal-phone"
                      type="tel"
                      inputMode="tel"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
                      }}
                      onBlur={() => {
                        if (phone.trim()) setPhone(formatUaPhoneDisplay(phone));
                      }}
                      aria-invalid={Boolean(errors.phone) || undefined}
                      aria-describedby={errors.phone ? "contact-modal-phone-error" : undefined}
                      placeholder="+380 63 123 45 67"
                      className={`mt-1.5 w-full rounded-none border bg-surface px-3.5 py-2.5 text-sm text-ink tabular-nums placeholder:text-[var(--sb-text-placeholder)] ${
                        errors.phone ? "border-[var(--sb-danger)]" : "border-[var(--sb-border-control)]"
                      }`}
                    />
                    {errors.phone && (
                      <p id="contact-modal-phone-error" role="alert" className="mt-1 text-xs text-[var(--sb-danger)]">
                        {resolveValidationMessage(errors.phone, lang)}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-modal-message"
                    className="block text-xs font-semibold tracking-[0.12em] text-ink/80 uppercase"
                  >
                    {lang === "uk" ? "Ваше запитання" : "Your Question"} *
                  </label>
                  <textarea
                    id="contact-modal-message"
                    rows={4}
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      if (errors.message)
                        setErrors((p) => ({ ...p, message: undefined }));
                    }}
                    aria-invalid={Boolean(errors.message) || undefined}
                    aria-describedby={errors.message ? "contact-modal-message-error" : undefined}
                    placeholder={
                      lang === "uk"
                        ? "Підкажіть щодо замовлення, доставки або підбору догляду..."
                        : "Ask us about an order, shipping, or skincare selection..."
                    }
                    className={`mt-1.5 w-full resize-none rounded-none border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-[var(--sb-text-placeholder)] ${
                      errors.message ? "border-[var(--sb-danger)]" : "border-[var(--sb-border-control)]"
                    }`}
                  />
                  {errors.message && (
                    <p id="contact-modal-message-error" role="alert" className="mt-1 text-xs text-[var(--sb-danger)]">
                      {resolveValidationMessage(errors.message, lang)}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  className="btn-tactile flex w-full items-center justify-center gap-2.5 bg-ink px-6 py-3.5 text-xs font-bold tracking-[0.16em] text-pearl uppercase transition-colors hover:bg-accent hover:text-ink"
                >
                  <Send className="h-4 w-4" strokeWidth={1.8} />
                  <span>{lang === "uk" ? "Надіслати запитання" : "Send Message"}</span>
                </button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
