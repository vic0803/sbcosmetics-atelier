import type { Metadata } from "next";
import { ContactsClient } from "@/components/ContactsClient";

export const metadata: Metadata = {
  title: "Доставка, оплата та повернення",
  description:
    "Умови доставки Новою Поштою по Україні, способи онлайн-оплати та післяплати, правила повернення косметики відповідно до законодавства України.",
};

export default function ContactsPage() {
  return <ContactsClient />;
}
