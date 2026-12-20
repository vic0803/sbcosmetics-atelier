import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UiKitClient } from "@/components/dev/UiKitClient";

export const metadata: Metadata = {
  title: "UI Kit (Dev) — Sophie Bilynska Cosmetics",
  robots: { index: false, follow: false },
};

export default function DevUiKitPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  return <UiKitClient />;
}
