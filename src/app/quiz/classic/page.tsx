import type { Metadata } from "next";
import { RitualQuizWidgetLegacy } from "@/components/RitualQuizWidgetLegacy";

export const metadata: Metadata = {
  title: "Підбір догляду (класичний варіант)",
  description:
    "Класичний покроковий підбір персонального ритуалу Sophie Bilynska Cosmetics.",
};

export default function ClassicQuizPage() {
  return (
    <section
      data-header-theme="parchment"
      className="bg-parchment pt-[124px] pb-20 pb-safe-nav lg:pt-[144px]"
    >
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-12">
        <div className="border border-line bg-paper/50 p-6 sm:p-10 lg:p-14">
          <RitualQuizWidgetLegacy />
        </div>
      </div>
    </section>
  );
}
