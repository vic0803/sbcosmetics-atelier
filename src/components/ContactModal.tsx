"use client";

import { Mail, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { FormField } from "@/components/forms/FormField";
import { Button, IconButton, TextArea, TextInput } from "@/components/ui";
import { useStore } from "@/context/StoreContext";
import { formatUaPhoneDisplay } from "@/lib/phone";
import { contactFormSchema, extractFieldErrors, resolveValidationMessage } from "@/lib/validation";

const fields = ["name", "email", "phone", "message"] as const;
type Field = (typeof fields)[number];
const address = "sb.cosm@gmail.com";

export function ContactModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { lang } = useStore();
  const uk = lang === "uk";
  const prefix = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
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
    setErrors({});
    onClose();
  }

  function prepareEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const result = contactFormSchema.safeParse(Object.fromEntries(new FormData(form)));
    if (!result.success) {
      const issues = extractFieldErrors<Field>(result.error);
      setErrors(issues);
      const first = fields.find((field) => issues[field]);
      if (first) form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setErrors({});
    const { name, email, phone, message } = result.data;
    const subject = uk ? "Запитання до ательє" : "Atelier enquiry";
    const body = [name, email, phone, "", message].join("\r\n");
    window.location.href = `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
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
        <form onSubmit={prepareEmail} noValidate className="mt-5 grid gap-4 sm:grid-cols-2">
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
                  onChange: () => {
                    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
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
          <p className="sb-body-secondary text-ink-soft sm:col-span-2">
            {uk ? "Надішліть лист у поштовому застосунку або напишіть на " : "Send the draft in your email app or contact "}
            <a href={`mailto:${address}`} className="text-accent underline">{address}</a>
          </p>
          <Button type="submit" iconLeft={Mail} fullWidth className="sm:col-span-2">
            {uk ? "Відкрити пошту" : "Open email app"}
          </Button>
        </form>
      </div>
    </dialog>
  );
}
