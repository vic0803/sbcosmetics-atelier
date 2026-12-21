import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountPageClient } from "@/components/account/AccountPageClient";

export const metadata: Metadata = {
  title: "Особистий кабінет",
  description:
    "Мої замовлення, відстеження Нової Пошти, список бажань, подарункові сертифікати та персональний ритуал догляду Sophie Bilynska.",
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-parchment sb-page-top pb-24">
          <div className="mx-auto max-w-[960px] px-4 sm:px-6 lg:px-10">
            <div className="h-10 w-64 bg-paper" />
          </div>
        </div>
      }
    >
      <AccountPageClient />
    </Suspense>
  );
}
