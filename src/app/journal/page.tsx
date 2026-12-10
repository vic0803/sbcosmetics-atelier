import type { Metadata } from "next";
import { JournalListClient } from "@/components/JournalListClient";
import { getPublishedJournalArticles } from "@/lib/journal-db";

export const metadata: Metadata = {
  title: "Журнал ательє",
  description:
    "Нотатки сертифікованого технолога Sophie Bilynska про догляд за шкірою, CO₂-екстракти та бар'єр шкіри.",
};

export default async function JournalPage() {
  const articles = await getPublishedJournalArticles();
  return <JournalListClient articles={articles} />;
}
