import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountPageClient } from "@/components/account/AccountPageClient";

export const metadata: Metadata = {
  title: "Кабінет (Заповнений стан)",
  robots: { index: false, follow: false },
};

export default function AccountFilledPreviewPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-parchment pt-[132px] pb-24">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-10">
            <div className="h-8 w-52 bg-paper" />
          </div>
        </div>
      }
    >
      <AccountPageClient previewMode="filled" />
    </Suspense>
  );
}
