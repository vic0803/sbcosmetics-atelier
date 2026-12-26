"use client";

import {
  CreditCard,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { ContactModal } from "@/components/ContactModal";
import { CurtainReveal, LUXURY_EASE } from "@/components/MotionPrimitives";
import { Price } from "@/components/Price";
import { useStore } from "@/context/StoreContext";

export function ContactsClient() {
  const { lang } = useStore();
  const [contactOpen, setContactOpen] = useState(false);

  return (
    <section
      data-header-theme="parchment"
      className="min-h-[100dvh] bg-parchment sb-page-top pb-32 lg:pb-24"
    >
      <div className="sb-container">
        {/* Clean Single-Line Display Headline + Subtitle (matching Catalog, Ritual, Atelier, Journal) */}
        <div className="pb-6 lg:pb-8">
          <h1 className="sb-page-title font-bold text-ink uppercase">
            <CurtainReveal delay={0.06}>
              {lang === "uk"
                ? "Доставка, оплата та повернення"
                : "Shipping, Payment & Returns"}
            </CurtainReveal>
          </h1>

          <motion.p
            initial={{ clipPath: "inset(0 100% 0 0)", opacity: 0.2 }}
            animate={{ clipPath: "inset(0 0% 0 0)", opacity: 1 }}
            transition={{ duration: 0.85, delay: 0.14, ease: LUXURY_EASE }}
            className="mt-2 text-(length:--sb-font-body) leading-relaxed text-ink-soft/85 sm:text-(length:--sb-font-lead)"
          >
            {lang === "uk"
              ? "Усе про доставку Новою Поштою по Україні, безпечну оплату, умови повернення косметичних засобів та зберігання формул Sophie Bilynska."
              : "Everything about Nova Poshta delivery across Ukraine, secure payment options, cosmetic return policy, and fresh small-batch storage."}
          </motion.p>
        </div>

        {/* 2x2 Architectural Grid: 4 Essential E-Commerce Info Pillars */}
        <div className="grid gap-8 border-t border-line pt-8 lg:grid-cols-2 lg:gap-x-14 lg:gap-y-10 lg:pt-10">
          {/* 01 · SHIPPING */}
          <motion.article
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: LUXURY_EASE }}
            className="border-l-2 border-accent pl-5 sm:pl-6"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-accent">
                <Truck className="h-5 w-5 shrink-0" strokeWidth={1.7} />
                <span className="eyebrow">
                  {lang === "uk" ? "01 · Доставка по Україні" : "01 · Delivery Across Ukraine"}
                </span>
              </div>
            </div>

            <h2 className="mt-2.5 font-display text-(length:--sb-font-card-title) font-bold tracking-[-0.01em] text-ink uppercase">
              {lang === "uk" ? "Нова Пошта · 1–2 дні" : "Nova Poshta · 1–2 Days"}
            </h2>

            <ul className="mt-4 space-y-3 text-(length:--sb-font-body) leading-relaxed text-ink-soft">
              <li className="flex items-start gap-3">
                <span className="mt-2.5 h-[1.5px] w-3 shrink-0 bg-accent" aria-hidden="true" />
                <span>
                  {lang === "uk"
                    ? "Доставляємо у відділення, поштомат або адресним кур'єром Нової Пошти по всій Україні."
                    : "Delivery to any Nova Poshta branch, parcel locker, or door-to-door courier across Ukraine."}
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-2.5 h-[1.5px] w-3 shrink-0 bg-accent" aria-hidden="true" />
                <span>
                  {lang === "uk" ? (
                    <>
                      <strong className="font-semibold text-ink">Безкоштовна доставка</strong>{" "}
                      для замовлень від{" "}
                      <strong className="font-semibold text-ink tabular-nums">
                        <Price value={2000} lang={lang} />
                      </strong>
                      . Для замовлень до 2 000 ₴ вартість розраховується за тарифами Нової Пошти.
                    </>
                  ) : (
                    <>
                      <strong className="font-semibold text-ink">Complimentary shipping</strong>{" "}
                      on orders from{" "}
                      <strong className="font-semibold text-ink tabular-nums">
                        <Price value={2000} lang={lang} />
                      </strong>
                      . Orders below 2,000 ₴ follow standard Nova Poshta carrier rates.
                    </>
                  )}
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-2.5 h-[1.5px] w-3 shrink-0 bg-accent" aria-hidden="true" />
                <span>
                  {lang === "uk"
                    ? "Відправлення здійснюємо Пн–Сб. Замовлення, підтверджені до 15:00, зазвичай передаємо перевізнику в той самий день."
                    : "Dispatched Mon–Sat. Orders confirmed before 15:00 are typically handed to the carrier the same day."}
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-2.5 h-[1.5px] w-3 shrink-0 bg-accent" aria-hidden="true" />
                <span>
                  {lang === "uk"
                    ? "Кожен скляний флакон дбайливо пакуємо у захисне крафтове пакування, щоб формули доїхали у бездоганному стані."
                    : "Every glass bottle is carefully packed in protective kraft cushioning so formulas arrive intact."}
                </span>
              </li>
            </ul>
          </motion.article>

          {/* 02 · PAYMENT */}
          <motion.article
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.16, ease: LUXURY_EASE }}
            className="border-l-2 border-accent pl-5 sm:pl-6"
          >
            <div className="flex items-center gap-2.5 text-accent">
              <CreditCard className="h-5 w-5 shrink-0" strokeWidth={1.7} />
              <span className="eyebrow">
                {lang === "uk" ? "02 · Способи оплати" : "02 · Payment Methods"}
              </span>
            </div>

            <h2 className="mt-2.5 font-display text-(length:--sb-font-card-title) font-bold tracking-[-0.01em] text-ink uppercase">
              {lang === "uk" ? "Онлайн або при отриманні" : "Online or on Delivery"}
            </h2>

            <ul className="mt-4 space-y-3 text-(length:--sb-font-body) leading-relaxed text-ink-soft">
              <li className="flex items-start gap-3">
                <span className="mt-2.5 h-[1.5px] w-3 shrink-0 bg-accent" aria-hidden="true" />
                <span>
                  {lang === "uk" ? (
                    <>
                      <strong className="font-semibold text-ink">
                        Онлайн-оплата (Visa / Mastercard / Apple Pay / Google Pay):
                      </strong>{" "}
                      захищений еквайринг Monobank без додаткових комісій із нашого боку та миттєвим електронним фіскальним чеком.
                    </>
                  ) : (
                    <>
                      <strong className="font-semibold text-ink">
                        Online card, Apple Pay & Google Pay:
                      </strong>{" "}
                      secure Monobank acquiring with zero merchant surcharge and instant electronic fiscal receipt.
                    </>
                  )}
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-2.5 h-[1.5px] w-3 shrink-0 bg-accent" aria-hidden="true" />
                <span>
                  {lang === "uk" ? (
                    <>
                      <strong className="font-semibold text-ink">
                        Післяплата у відділенні Нової Пошти:
                      </strong>{" "}
                      оплата готівкою або карткою при отриманні (перевізник додатково стягує стандартну комісію 20 ₴ + 2% за переказ коштів).
                    </>
                  ) : (
                    <>
                      <strong className="font-semibold text-ink">
                        Cash / Card on Delivery (Nova Poshta):
                      </strong>{" "}
                      pay upon pickup (standard Nova Poshta COD fee of 20 ₴ + 2% applies).
                    </>
                  )}
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-2.5 h-[1.5px] w-3 shrink-0 bg-accent" aria-hidden="true" />
                <span>
                  {lang === "uk"
                    ? "Подарункові сертифікати та промокоди застосовуються безпосередньо на етапі оформлення замовлення."
                    : "Gift certificates and promo codes apply directly during checkout."}
                </span>
              </li>
            </ul>
          </motion.article>

          {/* 03 · RETURNS POLICY (UA LAW) */}
          <motion.article
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.22, ease: LUXURY_EASE }}
            className="border-l-2 border-ink pl-5 sm:pl-6"
          >
            <div className="flex items-center gap-2.5 text-ink">
              <ShieldCheck className="h-5 w-5 shrink-0 text-accent" strokeWidth={1.7} />
              <span className="eyebrow text-accent">
                {lang === "uk" ? "03 · Умови повернення та обміну" : "03 · Returns & Exchanges"}
              </span>
            </div>

            <h2 className="mt-2.5 font-display text-(length:--sb-font-card-title) font-bold tracking-[-0.01em] text-ink uppercase">
              {lang === "uk"
                ? "Відповідно до законодавства України"
                : "Per Ukrainian Consumer Law"}
            </h2>

            <div className="mt-4 space-y-3 text-(length:--sb-font-body) leading-relaxed text-ink-soft">
              <p>
                {lang === "uk" ? (
                  <>
                    Відповідно до{" "}
                    <strong className="font-semibold text-ink">
                      Постанови Кабінету Міністрів України №172 від 19.03.1994 р.
                    </strong>{" "}
                    (Додаток №3 до Закону України «Про захист прав споживачів»),{" "}
                    <strong className="font-semibold text-ink">
                      парфумерно-косметичні вироби належної якості не підлягають обміну або поверненню
                    </strong>{" "}
                    після покупки.
                  </>
                ) : (
                  <>
                    Under{" "}
                    <strong className="font-semibold text-ink">
                      Cabinet of Ministers of Ukraine Resolution No. 172 (19.03.1994)
                    </strong>
                    ,{" "}
                    <strong className="font-semibold text-ink">
                      cosmetic and perfumery products of proper quality are non-returnable and non-exchangeable
                    </strong>{" "}
                    after purchase.
                  </>
                )}
              </p>
              <p>
                {lang === "uk" ? (
                  <>
                    <strong className="font-semibold text-ink">
                      Якщо посилка пошкоджена або переплутано засіб:
                    </strong>{" "}
                    будь ласка, огляньте замовлення у відділенні Нової Пошти та напишіть нам протягом{" "}
                    <strong className="font-semibold text-ink">24 годин</strong> із фото. Ми безкоштовно замінимо товар або повернемо кошти в повному обсязі.
                  </>
                ) : (
                  <>
                    <strong className="font-semibold text-ink">
                      Damaged parcel or wrong item:
                    </strong>{" "}
                    please inspect your parcel at Nova Poshta and contact us within{" "}
                    <strong className="font-semibold text-ink">24 hours</strong> with photos. We will replace the item free of charge or issue a full refund.
                  </>
                )}
              </p>
            </div>
          </motion.article>

          {/* 04 · FRESHNESS & STORAGE */}
          <motion.article
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.28, ease: LUXURY_EASE }}
            className="border-l-2 border-ink pl-5 sm:pl-6"
          >
            <div className="flex items-center gap-2.5 text-accent">
              <Sparkles className="h-5 w-5 shrink-0" strokeWidth={1.7} />
              <span className="eyebrow">
                {lang === "uk" ? "04 · Свіжість та зберігання" : "04 · Freshness & Storage"}
              </span>
            </div>

            <h2 className="mt-2.5 font-display text-(length:--sb-font-card-title) font-bold tracking-[-0.01em] text-ink uppercase">
              {lang === "uk"
                ? "Малі партії зі львівської лабораторії"
                : "Small Batches from Our Lviv Lab"}
            </h2>

            <ul className="mt-4 space-y-3 text-(length:--sb-font-body) leading-relaxed text-ink-soft">
              <li className="flex items-start gap-3">
                <span className="mt-2.5 h-[1.5px] w-3 shrink-0 bg-accent" aria-hidden="true" />
                <span>
                  {lang === "uk"
                    ? "На кожному флаконі вказано дату виготовлення партії та термін придатності. Завдяки малим партіям ви завжди отримуєте максимально свіжі активи."
                    : "Every bottle carries its batch production date and shelf life, ensuring peak botanical potency."}
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-2.5 h-[1.5px] w-3 shrink-0 bg-accent" aria-hidden="true" />
                <span>
                  {lang === "uk"
                    ? "Зберігайте засоби при температурі +5°C…+25°C подалі від прямого сонячного світла та високої вологості."
                    : "Store between +5°C and +25°C away from direct sunlight and excess humidity."}
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-2.5 h-[1.5px] w-3 shrink-0 bg-accent" aria-hidden="true" />
                <span>
                  {lang === "uk"
                    ? "Сумніваєтесь перед покупкою? Скористайтеся безкоштовним підбором догляду або напишіть нашому технологу."
                    : "Unsure before ordering? Try our 30-second Ritual Finder or message our technologist directly."}
                </span>
              </li>
            </ul>
          </motion.article>
        </div>

        {/* Clean Bottom Concierge Strip opening the ContactModal popup */}
        <div className="mt-12 flex flex-col items-start justify-between gap-4 border border-ink bg-ink px-6 py-5 text-pearl sm:flex-row sm:items-center lg:mt-14 lg:px-8">
          <div>
            <p className="eyebrow text-aqua">
              {lang === "uk" ? "Залишилися запитання?" : "Still have questions?"}
            </p>
            <p className="mt-1 sb-body text-pearl/88">
              {lang === "uk"
                ? "Напишіть нам щодо замовлення, доставки або підбору формули — відповімо найближчим часом."
                : "Write to us about an order, delivery, or product choice — we'll get back to you shortly."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setContactOpen(true)}
            className="btn-tactile inline-flex shrink-0 items-center gap-2.5 bg-aqua px-6 py-3 sb-label font-bold tracking-[0.16em] text-ink uppercase transition-colors hover:bg-pearl"
          >
            <MessageSquare className="h-4 w-4" strokeWidth={1.8} />
            <span>{lang === "uk" ? "Напишіть нам" : "Write to Us"}</span>
          </button>
        </div>
      </div>

      <ContactModal open={contactOpen} onClose={() => setContactOpen(false)} />
    </section>
  );
}
