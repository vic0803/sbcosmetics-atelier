import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogClient } from "@/components/CatalogClient";
import { getStorefrontProducts } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Каталог догляду",
  description:
    "Сертифікована натуральна косметика Sophie Bilynska для обличчя, тіла та волосся.",
};

export default async function CatalogPage() {
  const products = await getStorefrontProducts();

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1440px] px-5 pt-32 pb-24 text-sm text-muted">
          Loading collection…
        </div>
      }
    >
      <CatalogClient products={products} />
    </Suspense>
  );
}
