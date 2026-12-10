import type { Metadata } from "next";
import { HomeV2Client } from "@/components/HomeV2Client";
import { getStorefrontProducts } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Головна — Редакційна версія 02",
  description:
    "Нова редакційна головна сторінка Sophie Bilynska Cosmetics з авторською фотозйомкою.",
};

export default async function HomeV2Page() {
  const products = await getStorefrontProducts();
  return <HomeV2Client products={products} />;
}
