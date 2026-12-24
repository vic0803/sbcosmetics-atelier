"use client";

import { ButtonLink } from "@/components/ui/ButtonLink";
import { useStore } from "@/context/StoreContext";

export default function NotFound() {
  const { lang } = useStore();
  const uk = lang === "uk";
  return (
    <div className="sb-container">
      <div className="sb-section-editorial flex min-h-[75vh] flex-col items-center justify-center text-center">
        <p className="sb-page-title font-bold text-accent">404</p>
        <h1 className="sb-section-title-compact mt-[var(--sb-heading-gap)] font-bold text-ink">
          {uk ? "Сторінку не знайдено" : "Page not found"}
        </h1>
        <p className="sb-body mt-[var(--sb-description-gap)] max-w-md text-muted">
          {uk ? "Перейдіть до каталогу Sophie Bilynska Cosmetics." : "Explore the Sophie Bilynska Cosmetics catalog."}
        </p>
        <ButtonLink href="/catalog" className="mt-[var(--sb-action-gap)]">
          {uk ? "Відкрити каталог" : "Open catalog"}
        </ButtonLink>
      </div>
    </div>
  );
}
