"use client";

import { CheckCircle2, Loader2, Send, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { FormField } from "@/components/forms/FormField";
import { Button, IconButton, TextArea, TextInput } from "@/components/ui";
import { useStore } from "@/context/StoreContext";
import { formatUaPhoneDisplay } from "@/lib/phone";
import {
  contactFormSchema,
  extractFieldErrors,
  resolveValidationMessage,
  type ValidationErrorCode,
} from "@/lib/validation";

const fields = ["name", "email", "phone", "message"] as const;
type Field = (typeof fields)[number];
const address = "sb.cosm@gmail.com";

export function ContactModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { lang, showToast } = useStore();
  const uk = lang === "uk";
  const prefix = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [errors, setErrors] = useState<Partial<Record<Field, ValidationErrorCode>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const labels = {
    name: uk ? "Ім’я" : "Name",
    email: "Email",
    phone: uk ? "Телефон (необов’язково)" : "Phone (optional)",
    message: uk ? "Ваше запитання" : "Your question",
  };

  useEffect(() => {
    const el = dialog.current;
    if (!open || !el) return;
    const previous = document.body.style.overflow;
    el.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = previous;
    };
  }, [open]);

  function close() {
    if (submitting) return;
    setErrors({});
    setSubmitError(null);
    setSubmitted(false);
    onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const form = event.currentTarget;
    const result = contactFormSchema.safeParse(Object.fromEntries(new FormData(form)));
    if (!result.success) {
      const issues = extractFieldErrors<Field>(result.error);
      setErrors(issues);
      setSubmitError(null);
      const first = fields.find((field) => issues[field]);
      if (first) form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }

    setErrors({});
    setSubmitError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...result.data, lang }),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          error?: string;
          fields?: Partial<Record<Field, ValidationErrorCode>>;
        } | null;
        if (data?.fields) setErrors(data.fields);
        setSubmitError(
          res.status === 429
            ? uk
              ? "Забагато запитів. Спробуйте знову через кілька хвилин."
              : "Too many requests. Please try again in a few minutes."
            : uk
              ? "Не вдалося надіслати повідомлення. Спробуйте ще раз або напишіть на пошту нижче."
              : "Could not send your message. Please try again or email us directly below."
        );
        return;
      }

      form.reset();
      setSubmitted(true);
      showToast(uk ? "Повідомлення надіслано" : "Message sent");
    } catch {
      setSubmitError(
        uk
          ? "Помилка з’єднання. Перевірте інтернет і спробуйте ще раз."
          : "Connection error. Check your internet and try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={`${prefix}-heading`}
      onCancel={(e) => { e.preventDefault(); close(); }}
      onClick={(e) => { if (e.target === e.currentTarget) close(); }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[min(94vw,540px)] overflow-y-auto overscroll-contain bg-parchment text-ink shadow-(--sb-shadow-sheet) backdrop:bg-ink/60 backdrop:backdrop-blur-sm"
    >
      <div className="p-5 sm:p-8">
        <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
          <h2 id={`${prefix}-heading`} className="sb-subsection-title">
            {uk ? "Напишіть нам" : "Write to us"}
          </h2>
          <IconButton icon={X} aria-label={uk ? "Закрити" : "Close"} onClick={close} />
        </div>

        {submitted ? (
          <div className="mt-6 space-y-5">
            <div className="flex items-start gap-3 border-l-2 border-accent bg-paper/75 p-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent" strokeWidth={1.8} />
              <div>
                <p className="sb-body font-semibold text-ink">
                  {uk ? "Дякуємо! Ваше звернення отримано." : "Thank you! Your message has been received."}
                </p>
                <p className="mt-1 sb-body-secondary text-ink-soft">
                  {uk
                    ? "Команда ательє відповість вам у робочий час на вказану електронну пошту."
                    : "Our atelier team will reply to your email during business hours."}
                </p>
              </div>
            </div>
            <Button type="button" fullWidth onClick={close}>
              {uk ? "Закрити" : "Close"}
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-5 grid gap-4 sm:grid-cols-2">
            {fields.map((field) => (
              <FormField
                key={field}
                id={`${prefix}-${field}`}
                label={labels[field]}
                required={field !== "phone"}
                className={field === "email" || field === "phone" ? "min-w-0" : "sm:col-span-2"}
                error={resolveValidationMessage(errors[field], lang)}
              >
                {(a11y) => {
                  const props = {
                    ...a11y,
                    name: field,
                    disabled: submitting,
                    onChange: () => {
                      if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
                      if (submitError) setSubmitError(null);
                    },
                  };
                  if (field === "message") return <TextArea {...props} rows={4} />;
                  const type = field === "phone" ? "tel" : field === "email" ? "email" : "text";
                  return (
                    <TextInput
                      {...props}
                      type={type}
                      autoComplete={field === "phone" ? "tel" : field}
                      onBlur={field === "phone" ? (e) => {
                        e.currentTarget.value = formatUaPhoneDisplay(e.currentTarget.value);
                      } : undefined}
                    />
                  );
                }}
              </FormField>
            ))}

            {submitError && (
              <p
                role="alert"
                className="border-l-2 border-danger bg-danger-bg px-3.5 py-2.5 sb-label font-medium text-danger-hover sm:col-span-2"
              >
                {submitError}
              </p>
            )}

            <p className="sb-body-secondary text-ink-soft sm:col-span-2">
              {uk ? "Або напишіть напряму на " : "Or email us directly at "}
              <a href={`mailto:${address}`} className="text-accent underline">{address}</a>
            </p>
            <Button
              type="submit"
              iconLeft={submitting ? Loader2 : Send}
              disabled={submitting}
              fullWidth
              className="sm:col-span-2"
            >
              {submitting
                ? uk ? "Надсилаємо…" : "Sending…"
                : uk ? "Надіслати запитання" : "Send enquiry"}
            </Button>
          </form>
        )}
      </div>
    </dialog>
  );
}
