import type { Metadata } from "next";
import type { ReactNode } from "react";

// Order tracking pages are private (signed ?t= token in the URL): keep them out of search indexes.
export const metadata: Metadata = {
  title: "Відстеження замовлення",
  robots: { index: false, follow: false },
};

export default function OrdersLayout({ children }: { children: ReactNode }) {
  return children;
}
