"use client";

import {
  ArrowUpRight,
  Check,
  Clock,
  Instagram,
  Mail,
  MapPin,
  Phone,
  Send,
  Truck,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import {
  CurtainReveal,
  LUXURY_EASE,
  MastheadRule,
} from "@/components/MotionPrimitives";
import { Price } from "@/components/Price";
import { useStore } from "@/context/StoreContext";

export function ContactsClient() {
  const { lang, showToast } = useStore();
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !contact.trim() || !message.trim()) {
      setFormError(true);
      return;
    }
    setFormError(false);
    setSent(true);
    setName("");
    setContact("");
    setMessage("");
    showToast(
      lang === "uk"
        ? "Повідомлення надіслано · відповімо найближчим часом"
        : "Message sent · we'll respond shortly"
    );
  };

  return (
    <section
      data-header-theme="parchment"
      className="min-h-[100dvh] bg-parchment pt-[124px] pb-32 lg:pt-[148px] lg:pb-24"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        {/* Top Editorial Masthead Strip */}
        <motion.div
          initial={{ clipPath: "inset(0 100% 0 0)", opacity: 0.2 }}
          animate={{ clipPath: "inset(0 0% 0 0)", opacity: 1 }}
          transition={{ duration: 0.85, ease: LUXURY_EASE }}
          className="flex items-center justify-between gap-4 pb-4"
        >
          <p className="eyebrow inline-flex items-center gap-2.5 text-accent">
            <span className="h-[1.5px] w-5 bg-accent" aria-hidden="true" />
            <span>
              {lang === "uk"
                ? "Зв'язок та доставка · Консьєрж"
                : "Concierge & Delivery · Lviv"}
            </span>
          </p>
          <span className="hidden text-[11px] font-medium tracking-[0.18em] text-muted uppercase tabular-nums sm:inline">
            {lang === "uk" ? "ПН–НД · ЛЬВІВ" : "MON–SUN · LVIV"}
          </span>
        </motion.div>
        <MastheadRule delay={0.04} />

        {/* Monumental Display Headline + Editorial Description */}
        <div className="mt-7 grid gap-6 pb-8 sm:mt-9 sm:pb-10 lg:grid-cols-12 lg:items-end lg:gap-12">
          <h1 className="font-display text-3xl leading-[1.04] font-bold tracking-[-0.025em] text-ink uppercase sm:text-5xl lg:col-span-7 lg:text-[3.75rem] xl:text-[4.25rem]">
            <CurtainReveal delay={0.08}>
              {lang === "uk" ? "Контакти ательє" : "Atelier Concierge"}
            </CurtainReveal>
          </h1>

          <motion.p
            initial={{ clipPath: "inset(0 100% 0 0)", opacity: 0.2 }}
            animate={{ clipPath: "inset(0 0% 0 0)", opacity: 1 }}
            transition={{ duration: 0.9, delay: 0.18, ease: LUXURY_EASE }}
            className="text-sm leading-relaxed text-ink-soft/80 sm:text-base lg:col-span-5 lg:pb-1 lg:text-[17px]"
          >
            {lang === "uk"
              ? "Допоможемо підібрати догляд під ваш тип шкіри, відповімо щодо замовлення або порадимо подарунковий набір."
              : "Need help choosing a routine, checking an order, or selecting a gift set? Reach our Lviv atelier directly."}
          </motion.p>
        </div>
        <MastheadRule delay={0.14} />

        {/* Main 12-Col Architectural Grid */}
        <div className="mt-10 grid gap-8 sm:mt-12 lg:grid-cols-12 lg:items-start lg:gap-12">
          {/* Left 5 Cols: Direct Contacts + Dark Shipping Monolith */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.72, delay: 0.28, ease: LUXURY_EASE }}
            className="space-y-6 lg:col-span-5"
          >
            <div className="rounded-none border border-line bg-surface p-6 sm:p-8">
              <div className="flex items-center justify-between border-b border-line pb-4">
                <p className="eyebrow text-accent">
                  {lang === "uk" ? "Прямий зв'язок" : "Direct Lines"}
                </p>
                <span className="font-display text-[11px] font-bold tracking-[0.16em] text-muted/70 tabular-nums">
                  01
                </span>
              </div>

              <ul className="divide-y divide-line text-sm text-ink-soft">
                <li className="flex items-start gap-3.5 py-4 first:pt-5">
                  <Phone
                    className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                    strokeWidth={1.7}
                  />
                  <div className="min-w-0 flex-1">
                    <a
                      href="tel:+380631790642"
                      className="font-display text-base font-bold tracking-[0.01em] text-ink tabular-nums transition-colors hover:text-accent"
                    >
                      +380 (63) 179-06-42
                    </a>
                    <p className="mt-0.5 text-xs text-muted">
                      Telegram · Viber · WhatsApp
                    </p>
                  </div>
                </li>

                <li className="flex items-start gap-3.5 py-4">
                  <Mail
                    className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                    strokeWidth={1.7}
                  />
                  <a
                    href="mailto:sb.cosm@gmail.com"
                    className="font-medium text-ink transition-colors hover:text-accent"
                  >
                    sb.cosm@gmail.com
                  </a>
                </li>

                <li className="flex items-start gap-3.5 py-4">
                  <Instagram
                    className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                    strokeWidth={1.7}
                  />
                  <a
                    href="https://www.instagram.com/sb.cosm/"
                    target="_blank"
                    rel="noreferrer"
                    className="group inline-flex items-center gap-1.5 font-medium text-ink transition-colors hover:text-accent"
                  >
                    <span>@sb.cosm (Instagram Direct)</span>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
                      strokeWidth={1.8}
                    />
                  </a>
                </li>

                <li className="flex items-start gap-3.5 py-4">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                    strokeWidth={1.7}
                  />
                  <span className="font-medium text-ink">
                    {lang === "uk" ? "Львів, Україна" : "Lviv, Ukraine"}
                  </span>
                </li>

                <li className="flex items-start gap-3.5 pt-4 pb-1">
                  <Clock
                    className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                    strokeWidth={1.7}
                  />
                  <span className="leading-relaxed tabular-nums">
                    {lang === "uk"
                      ? "Пн–Пт 9:00–21:00 · Сб 10:00–16:00 · Нд 10:00–14:00"
                      : "Mon–Fri 9:00–21:00 · Sat 10:00–16:00 · Sun 10:00–14:00"}
                  </span>
                </li>
              </ul>
            </div>

            {/* Dark Monolith: Delivery & Payment */}
            <div className="rounded-none border border-ink bg-ink p-6 text-pearl sm:p-8">
              <div className="flex items-center justify-between border-b border-pearl/15 pb-4">
                <div className="flex items-center gap-2.5 text-[#7CCBE0]">
                  <Truck className="h-4 w-4" strokeWidth={1.7} />
                  <span className="eyebrow">
                    {lang === "uk" ? "Доставка та оплата" : "Shipping & Payment"}
                  </span>
                </div>
                <span className="font-display text-[11px] font-bold tracking-[0.16em] text-pearl/45 tabular-nums">
                  02
                </span>
              </div>

              <ul className="mt-5 space-y-3.5 text-sm leading-relaxed text-pearl/80">
                <li className="flex items-start gap-3">
                  <span
                    className="mt-2 h-[1.5px] w-3 shrink-0 bg-[#7CCBE0]"
                    aria-hidden="true"
                  />
                  <span>
                    {lang === "uk"
                      ? "Нова Пошта: відділення, поштомат або адресний кур'єр по всій Україні (1–2 дні)."
                      : "Nova Poshta: branch, locker, or courier across Ukraine (1–2 days)."}
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span
                    className="mt-2 h-[1.5px] w-3 shrink-0 bg-[#7CCBE0]"
                    aria-hidden="true"
                  />
                  <span>
                    {lang === "uk" ? (
                      <>
                        Безкоштовна доставка при замовленні від{" "}
                        <strong className="font-semibold text-pearl tabular-nums">
                          <Price value={2000} lang={lang} />
                        </strong>
                        .
                      </>
                    ) : (
                      <>
                        Complimentary delivery on orders from{" "}
                        <strong className="font-semibold text-pearl tabular-nums">
                          <Price value={2000} lang={lang} />
                        </strong>
                        .
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span
                    className="mt-2 h-[1.5px] w-3 shrink-0 bg-[#7CCBE0]"
                    aria-hidden="true"
                  />
                  <span>
                    {lang === "uk"
                      ? "Онлайн-оплата карткою / Apple Pay / Monobank або післяплата."
                      : "Online card / Apple Pay / Monobank or pay on pickup."}
                  </span>
                </li>
              </ul>
            </div>
          </motion.div>

          {/* Right 7 Cols: Architectural Consultation Form */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.72, delay: 0.34, ease: LUXURY_EASE }}
            className="rounded-none border border-line bg-surface p-6 sm:p-10 lg:col-span-7"
          >
            <div className="flex items-center justify-between border-b border-line pb-4">
              <p className="eyebrow text-accent">
                {lang === "uk" ? "Запитати технолога" : "Ask Our Technologist"}
              </p>
              <span className="font-display text-[11px] font-bold tracking-[0.16em] text-muted/70 tabular-nums">
                03
              </span>
            </div>

            <h2 className="mt-5 font-display text-2xl leading-tight font-bold tracking-[-0.015em] text-ink uppercase sm:text-3xl">
              {lang === "uk" ? "Напишіть нам" : "Send Us a Note"}
            </h2>

            <AnimatePresence mode="wait">
              {sent ? (
                <motion.div
                  key="contact-sent"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.42, ease: LUXURY_EASE }}
                  className="mt-8 rounded-none border border-sage/35 bg-sage/10 p-6 sm:p-8"
                >
                  <div className="flex items-center gap-2.5 text-sage">
                    <Check className="h-4 w-4" strokeWidth={2} />
                    <span className="text-[11px] font-bold tracking-[0.16em] uppercase">
                      {lang === "uk" ? "Запит отримано" : "Note Received"}
                    </span>
                  </div>
                  <p className="mt-3 font-display text-lg font-bold text-ink">
                    {lang === "uk"
                      ? "Дякуємо! Ваше повідомлення отримано."
                      : "Thank you! Your message has been received."}
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">
                    {lang === "uk"
                      ? "Ми відповімо вам у робочі години за вказаним контактом."
                      : "We will reply during atelier hours via your preferred contact."}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSent(false)}
                    className="btn-tactile mt-6 inline-flex min-h-[44px] items-center rounded-none border border-ink px-5 py-2.5 text-xs font-bold tracking-[0.14em] text-ink uppercase transition-colors hover:bg-ink hover:text-pearl"
                  >
                    {lang === "uk" ? "Надіслати ще одне" : "Send Another Note"}
                  </button>
                </motion.div>
              ) : (
                <motion.form
                  key="contact-form"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.36, ease: LUXURY_EASE }}
                  onSubmit={handleSubmit}
                  noValidate
                  className="mt-7 space-y-5"
                >
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="mb-2 block text-[11px] font-semibold tracking-[0.14em] text-ink-soft uppercase"
                      >
                        {lang === "uk" ? "Ваше ім'я" : "Your Name"}
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          if (formError) setFormError(false);
                        }}
                        placeholder={lang === "uk" ? "Софія" : "Sophie"}
                        className="w-full rounded-none border border-line bg-parchment px-4 py-3.5 text-base text-ink placeholder:text-muted/60 transition-colors focus:border-ink"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="contact-way"
                        className="mb-2 block text-[11px] font-semibold tracking-[0.14em] text-ink-soft uppercase"
                      >
                        {lang === "uk"
                          ? "Email або Telegram / Телефон"
                          : "Email or Phone / Telegram"}
                      </label>
                      <input
                        id="contact-way"
                        type="text"
                        value={contact}
                        onChange={(e) => {
                          setContact(e.target.value);
                          if (formError) setFormError(false);
                        }}
                        placeholder="+380... / email"
                        className="w-full rounded-none border border-line bg-parchment px-4 py-3.5 text-base text-ink placeholder:text-muted/60 transition-colors focus:border-ink"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-msg"
                      className="mb-2 block text-[11px] font-semibold tracking-[0.14em] text-ink-soft uppercase"
                    >
                      {lang === "uk" ? "Ваше запитання" : "Your Message"}
                    </label>
                    <textarea
                      id="contact-msg"
                      rows={5}
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        if (formError) setFormError(false);
                      }}
                      placeholder={
                        lang === "uk"
                          ? "Розкажіть про вашу шкіру або запитання щодо замовлення..."
                          : "Tell us about your skin or your question..."
                      }
                      className="w-full rounded-none border border-line bg-parchment px-4 py-3.5 text-base text-ink placeholder:text-muted/60 transition-colors focus:border-ink"
                    />
                  </div>

                  {formError && (
                    <p className="text-xs font-medium text-ink">
                      {lang === "uk"
                        ? "Будь ласка, заповніть усі поля перед відправкою."
                        : "Please fill in all fields before sending."}
                    </p>
                  )}

                  <div className="pt-1">
                    <button
                      type="submit"
                      className="btn-tactile inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-none bg-[#7CCBE0] px-8 py-3.5 text-xs font-bold tracking-[0.16em] text-ink uppercase transition-colors hover:bg-ink hover:text-pearl sm:w-auto"
                    >
                      <Send className="h-4 w-4" strokeWidth={1.8} />
                      <span>
                        {lang === "uk" ? "Надіслати" : "Send Message"}
                      </span>
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
