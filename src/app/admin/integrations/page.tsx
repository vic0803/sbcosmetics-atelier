import {
  CheckCircle2,
  Cloud,
  CreditCard,
  FileCheck2,
  Mail,
  MessageSquare,
  Sparkles,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { requireAdminPage } from "@/lib/admin-auth";
import { getGeminiModelName, isGeminiConfigured } from "@/lib/ai-content";
import { getCheckboxMode } from "@/lib/checkbox";
import { getEmailProvider } from "@/lib/email";
import { getNovaPoshtaMode } from "@/lib/nova-poshta";

export const dynamic = "force-dynamic";

interface IntegrationCard {
  name: string;
  category: string;
  mode: "LIVE" | "SANDBOX" | "MOCK / DEV";
  description: string;
  envVars: string[];
  icon: typeof Truck;
  note: string;
}

export default async function AdminIntegrationsPage() {
  const admin = await requireAdminPage(["admin"]);
  if (!admin) return null;

  const npMode = getNovaPoshtaMode();
  const cbMode = getCheckboxMode();
  const monoConfigured = Boolean(process.env.MONOBANK_TOKEN);
  const emailProvider = getEmailProvider();
  const tgConfigured = Boolean(
    process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID
  );
  const storageDriver = (process.env.MEDIA_STORAGE_DRIVER || "local").toUpperCase();
  const geminiConfigured = isGeminiConfigured();
  const geminiModel = getGeminiModelName();

  const integrations: IntegrationCard[] = [
    {
      name: "Нова Пошта (API v2)",
      category: "Логістика та ТТН",
      mode: npMode === "live" ? "LIVE" : "MOCK / DEV",
      description:
        "Автоматичне створення електронних накладних (передплата та COD), маркування 100×100, трекінг.",
      envVars: [
        "NOVA_POSHTA_API_KEY",
        "NOVA_POSHTA_SENDER_REF",
        "NOVA_POSHTA_SENDER_CONTACT_REF",
        "NOVA_POSHTA_SENDER_CITY_REF",
        "NOVA_POSHTA_SENDER_ADDRESS_REF",
      ],
      icon: Truck,
      note:
        npMode === "live"
          ? "Підключено реальний API Новой Пошти."
          : "Працює локальний Mock-генератор ТТН та макетів 100×100 без витрат.",
    },
    {
      name: "Checkbox ПРРО",
      category: "Фіскалізація чеків",
      mode:
        cbMode === "live"
          ? "LIVE"
          : cbMode === "sandbox"
            ? "SANDBOX"
            : "MOCK / DEV",
      description:
        "Видача фіскальних чеків продажу та видаткових чеків повернення з ідемпотентним UUID.",
      envVars: [
        "CHECKBOX_API_URL",
        "CHECKBOX_LICENSE_KEY",
        "CHECKBOX_CASHIER_LOGIN",
        "CHECKBOX_CASHIER_PASSWORD",
      ],
      icon: FileCheck2,
      note:
        cbMode === "mock"
          ? "Локальний тестовий чек (не відправляється в ДПС). Для пісочниці додайте ключі dev-api.checkbox.ua."
          : cbMode === "sandbox"
            ? "Підключено безкоштовну тестову касу dev-api.checkbox.ua."
            : "Підключено бойову касу Checkbox.",
    },
    {
      name: "Monobank Acquiring",
      category: "Онлайн-оплати",
      mode: monoConfigured ? "LIVE" : "MOCK / DEV",
      description:
        "Прийом оплат карткою, Apple Pay та Google Pay, вебхуки та автоматичне підтвердження резервів.",
      envVars: ["MONOBANK_TOKEN"],
      icon: CreditCard,
      note: monoConfigured
        ? "Токен Monobank налаштовано."
        : "Безкоштовний тестовий токен можна взяти на api.monobank.ua.",
    },
    {
      name:
        emailProvider === "brevo"
          ? "Brevo (Email)"
          : emailProvider === "resend"
            ? "Resend (Email)"
            : "Brevo / Resend (Email)",
      category: "Листи, OTP та чеки",
      mode: emailProvider !== "mock" ? "LIVE" : "MOCK / DEV",
      description:
        "Відправка 6-значних OTP-кодів входу, підтверджень замовлень та фіскальних чеків через outbox_events.",
      envVars: ["BREVO_API_KEY", "BREVO_FROM_EMAIL", "RESEND_API_KEY"],
      icon: Mail,
      note:
        emailProvider === "brevo"
          ? "Brevo Transactional API активний (300 листів/день безкоштовно, без логотипа)."
          : emailProvider === "resend"
            ? "Resend активний."
            : "Локально листи та OTP-коди виводяться в консоль сервера. Додайте BREVO_API_KEY у .env.",
    },
    {
      name: "Telegram Bot Alerts",
      category: "Сповіщення власниці",
      mode: tgConfigured ? "LIVE" : "MOCK / DEV",
      description:
        "Миттєві сповіщення про нові замовлення та інциденти через чергу Outbox.",
      envVars: ["TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID"],
      icon: MessageSquare,
      note: tgConfigured
        ? "Telegram-бот підключено."
        : "Локально сповіщення логуються в консоль.",
    },
    {
      name: `Media Storage (${storageDriver})`,
      category: "Фото каталогу",
      mode: storageDriver === "LOCAL" ? "MOCK / DEV" : "LIVE",
      description:
        "У БД зберігаються переносимі ключі products/<uuid>.ext. Переїзд на Cloudflare R2 через .env за 5 хв.",
      envVars: ["MEDIA_STORAGE_DRIVER", "NEXT_PUBLIC_MEDIA_BASE_URL"],
      icon: Cloud,
      note:
        storageDriver === "LOCAL"
          ? "Локальне сховище public/uploads/ (додано в .gitignore)."
          : `Підключено віддалене сховище ${storageDriver}.`,
    },
    {
      name: `Google Gemini AI (${geminiModel})`,
      category: "Переклад · Граматика · SEO",
      mode: geminiConfigured ? "LIVE" : "MOCK / DEV",
      description:
        "Авто-переклад UK ↔ EN усіх полів товару, перевірка граматики та генерація SEO-тегів, AI-резюме й FAQ.",
      envVars: ["GEMINI_API_KEY", "GEMINI_MODEL"],
      icon: Sparkles,
      note: geminiConfigured
        ? `Підключено модель ${geminiModel}. Кнопки активні в редакторі товару.`
        : "Додайте безкоштовний GEMINI_API_KEY з aistudio.google.com/apikey у .env.",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#B58E58] uppercase">
            Інфраструктура та API
          </p>
          <h1 className="mt-1 text-2xl font-medium">
            Інтеграції: Нова Пошта, Checkbox, Оплати
          </h1>
          <p className="mt-1 text-xs text-[#24201C]/70">
            Усі сервіси підтримують безкоштовний тестовий режим. Бойові ключі
            підключаються через змінні середовища <code>.env</code> без змін у
            коді.
          </p>
        </div>
        <Link
          href="/admin/orders"
          className="rounded-full bg-[#12100E] px-5 py-2.5 text-xs font-medium tracking-wider text-[#FBF8F3] uppercase hover:bg-[#24201C]"
        >
          Тестувати в замовленнях →
        </Link>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {integrations.map((item) => {
          const Icon = item.icon;
          const badgeClass =
            item.mode === "LIVE"
              ? "bg-emerald-900/12 text-emerald-900"
              : item.mode === "SANDBOX"
                ? "bg-sky-900/12 text-sky-900"
                : "bg-[#B58E58]/20 text-[#7A5929]";

          return (
            <div
              key={item.name}
              className="flex flex-col justify-between rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-6"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#12100E] text-[#B58E58]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold tracking-wider text-[#24201C]/55 uppercase">
                        {item.category}
                      </p>
                      <h2 className="text-base font-medium text-[#12100E]">
                        {item.name}
                      </h2>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-wider uppercase ${badgeClass}`}
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    {item.mode}
                  </span>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-[#24201C]/75">
                  {item.description}
                </p>

                <p className="mt-3 rounded-xl bg-white px-3 py-2 text-xs text-[#12100E]">
                  {item.note}
                </p>
              </div>

              <div className="mt-4 border-t border-[#12100E]/10 pt-3">
                <p className="text-[10px] font-semibold tracking-wider text-[#24201C]/50 uppercase">
                  Змінні .env
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {item.envVars.map((envVar) => (
                    <code
                      key={envVar}
                      className="rounded bg-[#12100E]/8 px-2 py-0.5 text-[10px] text-[#12100E]"
                    >
                      {envVar}
                    </code>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
