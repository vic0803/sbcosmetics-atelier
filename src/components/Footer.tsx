"use client";

import { Mail, MessageSquare, Phone, Send } from "lucide-react";
import { InstagramIcon } from "@/components/icons/InstagramIcon";
import Link from "next/link";
import { useState } from "react";
import { ContactModal } from "@/components/ContactModal";
import { ButtonLink } from "@/components/ui";
import { useStore } from "@/context/StoreContext";
import { assetPath } from "@/lib/assets";
import { openCookieSettings } from "@/lib/cookie-consent";
import { imageSrcSet } from "@/lib/responsive-image";

export function Footer() {
  const { t, lang, openOverlay } = useStore();
  const [contactOpen, setContactOpen] = useState(false);

  return (
    <footer
      data-theme="dark"
      data-header-theme="navy"
      data-hide-mobile-header="true"
      className="flex min-h-[100dvh] flex-col border-t border-pearl/10 bg-ink pb-[calc(56px+env(safe-area-inset-bottom,0px))] text-pearl lg:block lg:min-h-0 lg:pb-0"
    >
      <div className="sb-container flex flex-1 flex-col justify-between pt-8 pb-7 lg:block lg:pt-16 lg:pb-12">
        <div>
          {/* Top Concierge Band: Personal Technologist + Message on Telegram */}
          <div className="flex flex-col items-start justify-between gap-4 border-b border-pearl/12 pb-6 lg:flex-row lg:items-center lg:gap-8 lg:pb-12">
            <div>
              <p className="eyebrow text-accent">
                {lang === "uk"
                  ? "Персональна консультація технолога"
                  : "Personal Technologist Concierge"}
              </p>
              <h2 className="mt-1.5 sb-section-title-compact font-bold text-pearl uppercase">
                {lang === "uk"
                  ? "Сумніваєтесь у виборі? Підберемо догляд разом"
                  : "Unsure what to pick? Let's build your ritual together"}
              </h2>
            </div>

            <ButtonLink
              href="https://t.me/+380631790642"
              external
              variant="inverse"
              size="lg"
              iconLeft={Send}
              className="w-full shrink-0 whitespace-nowrap sm:w-auto"
            >
              {lang === "uk" ? "Написати в Telegram" : "Message on Telegram"}
            </ButtonLink>
          </div>

          {/* Brand Crest & Wordmark Logo in White (Centered Stacked on Mobile, Horizontal on sm+) */}
          <div className="flex flex-col items-center border-b border-pearl/12 py-5 text-center lg:py-12">
            <Link
              href="/"
              className="group inline-flex flex-col items-center justify-center gap-5 transition-opacity hover:opacity-90 sm:flex-row sm:gap-6 lg:gap-8"
            >
              <img
                src={assetPath("/assets/logo/monogram-white.png")}
                srcSet={imageSrcSet(assetPath("/assets/logo/monogram-white.png"))}
                sizes="160px"
                alt="Sophie Bilynska Monogram"
                width={172}
                height={172}
                loading="lazy"
                decoding="async"
                className="h-[172px] w-[172px] shrink-0 object-contain transition-transform duration-[var(--motion-medium)] group-hover:scale-105 sm:h-36 sm:w-36 lg:h-36 lg:w-36"
              />
              <img
                src={assetPath("/assets/logo/wordmark-white.png")}
                srcSet={imageSrcSet(assetPath("/assets/logo/wordmark-white.png"))}
                sizes="320px"
                alt="Sophie Bilynska Cosmetics"
                width={618}
                height={144}
                loading="lazy"
                decoding="async"
                className="h-20 w-auto max-w-[82vw] object-contain sm:h-24 sm:max-w-none lg:h-32 xl:h-36"
              />
            </Link>
          </div>
        </div>

        {/* 4 Clean Columns (2x2 on Mobile & 768px Tablet so contact email never overflows, 4-col on lg+ Desktop) */}
        <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-4 lg:mt-12 lg:grid-cols-4 lg:gap-12">
          <div>
            <p className="sb-label font-semibold tracking-[0.14em] text-accent uppercase lg:tracking-[0.16em]">
              {t("footer.shop")}
            </p>
            <ul className="mt-2 space-y-1.5 sb-body-secondary text-pearl/85 lg:mt-4 lg:space-y-2.5">
              <li>
                <Link href="/catalog" className="hover:text-pearl">
                  {t("nav.catalog")}
                </Link>
              </li>
              <li>
                <Link href="/catalog?category=face" className="hover:text-pearl">
                  {lang === "uk" ? "Обличчя" : "Face"}
                </Link>
              </li>
              <li>
                <Link href="/catalog?category=body" className="hover:text-pearl">
                  {lang === "uk" ? "Тіло" : "Body"}
                </Link>
              </li>
              <li>
                <Link href="/catalog?category=hair" className="hover:text-pearl">
                  {lang === "uk" ? "Волосся" : "Hair"}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="sb-label font-semibold tracking-[0.14em] text-accent uppercase lg:tracking-[0.16em]">
              {t("footer.brand")}
            </p>
            <ul className="mt-2 space-y-1.5 sb-body-secondary text-pearl/85 lg:mt-4 lg:space-y-2.5">
              <li>
                <Link href="/atelier" className="hover:text-pearl">
                  {t("nav.atelier")}
                </Link>
              </li>
              <li>
                <Link href="/quiz" className="hover:text-pearl">
                  {t("nav.quiz")}
                </Link>
              </li>
              <li>
                <Link href="/journal" className="hover:text-pearl">
                  {t("nav.journal")}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="sb-label font-semibold tracking-[0.14em] text-accent uppercase lg:tracking-[0.16em]">
              {lang === "uk" ? "Клієнтам" : "Client Care"}
            </p>
            <ul className="mt-2 space-y-1.5 sb-body-secondary text-pearl/85 lg:mt-4 lg:space-y-2.5">
              <li>
                <button
                  type="button"
                  onClick={() => openOverlay("account")}
                  className="inline-flex min-h-[24px] items-center hover:text-pearl"
                >
                  {t("nav.account")}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openOverlay("cart")}
                  className="inline-flex min-h-[24px] items-center hover:text-pearl"
                >
                  {t("nav.cart")}
                </button>
              </li>
              <li>
                <Link href="/contacts" className="hover:text-pearl">
                  {lang === "uk" ? "Доставка та оплата" : "Shipping & Payment"}
                </Link>
              </li>
              <li>
                <Link href="/offer" className="hover:text-pearl">
                  {lang === "uk" ? "Публічна оферта" : "Public Offer"}
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-pearl">
                  {lang === "uk" ? "Політика конфіденційності" : "Privacy Policy"}
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={openCookieSettings}
                  className="inline-flex min-h-[24px] items-center hover:text-pearl"
                >
                  {lang === "uk" ? "Налаштування cookies" : "Cookie Settings"}
                </button>
              </li>
            </ul>
          </div>

          <div className="col-span-2 min-w-0 min-[400px]:col-span-1">
            <p className="sb-label font-semibold tracking-[0.14em] text-accent uppercase lg:tracking-[0.16em]">
              {t("footer.contact")}
            </p>
            <ul className="mt-2 space-y-1.5 sb-body-secondary text-pearl/85 lg:mt-4 lg:space-y-3">
              <li className="flex items-center gap-2">
                <Phone
                  className="h-4 w-4 shrink-0 text-accent"
                  strokeWidth={1.6}
                />
                <a
                  href="tel:+380631790642"
                  className="whitespace-nowrap hover:text-pearl"
                >
                  +380 (63) 179-06-42
                </a>
              </li>
              <li className="flex items-center gap-2">
                <InstagramIcon
                  className="h-4 w-4 shrink-0 text-accent"
                  strokeWidth={1.6}
                />
                <a
                  href="https://www.instagram.com/sb.cosm/"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-pearl"
                >
                  @sb.cosm
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Mail
                  className="h-4 w-4 shrink-0 text-accent"
                  strokeWidth={1.6}
                />
                <a
                  href="mailto:sb.cosm@gmail.com"
                  className="break-all hover:text-pearl lg:break-normal"
                >
                  sb.cosm@gmail.com
                </a>
              </li>
              <li className="pt-1">
                <button
                  type="button"
                  onClick={() => setContactOpen(true)}
                  className="group inline-flex items-center gap-2 text-accent transition-colors hover:text-pearl"
                >
                  <MessageSquare
                    className="h-4 w-4 shrink-0"
                    strokeWidth={1.7}
                  />
                  <span className="border-b border-accent/55 pb-0.5 group-hover:border-pearl">
                    {lang === "uk" ? "Напишіть нам" : "Write to Us"}
                  </span>
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Strip: Working Hours (single line) & Copyright */}
        <div className="mt-3 flex flex-col items-start justify-between gap-1 border-t border-pearl/10 pt-3 sb-meta text-pearl/60 sm:flex-row sm:items-center lg:mt-12 lg:gap-1.5 lg:pt-6">
          <p className="sb-meta tracking-[0.04em] text-pearl/75">
            {t("footer.hours")}
          </p>
          <p className="sb-meta text-pearl/60">
            © {new Date().getFullYear()} Sophie Bilynska Cosmetics®.{" "}
            {t("footer.rights")}
          </p>
        </div>
      </div>
      <ContactModal open={contactOpen} onClose={() => setContactOpen(false)} />
    </footer>
  );
}
