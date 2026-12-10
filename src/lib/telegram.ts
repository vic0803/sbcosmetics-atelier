import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export interface TelegramOrderPayload {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  deliveryType: string;
  city: string;
  branch: string;
  paymentMethod: string;
  totalUah: number;
  items: Array<{ title: string; variant: string; qty: number; totalUah: number }>;
  isGuest: boolean;
  warningNote?: string;
}

export interface TelegramTtnPayload {
  orderId: string;
  orderNumber: string;
  trackingNumber: string;
  recipientName: string;
  recipientPhone: string;
  city: string;
  branch: string;
  codAmountUah: number;
  labelUrl: string;
  adminOrderUrl: string;
  mode: "live" | "mock";
}

export interface TelegramPaymentPaidPayload {
  orderId: string;
  orderNumber: string;
  customerName: string;
  amountUah: number;
  provider: string;
  adminOrderUrl: string;
}

export interface TelegramLowStockPayload {
  sku: string;
  productName: string;
  variantTitle: string;
  sellableQty: number;
  inventoryUrl: string;
}

export interface TelegramIncidentPayload {
  kind: "manual_review" | "return_created";
  orderId: string;
  orderNumber: string;
  title: string;
  details: string;
  adminOrderUrl: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

async function sendTelegramHtml(
  devLabel: string,
  htmlText: string
): Promise<void> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!botToken || !chatId) {
    console.info(
      `\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
        `[Sophie Bilynska ${devLabel} · DEV CONSOLE FALLBACK]\n` +
        htmlText.replace(/<[^>]+>/g, "") +
        `\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`
    );
    return;
  }

  const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
  const payload = JSON.stringify({
    chat_id: chatId,
    text: htmlText,
    parse_mode: "HTML",
    disable_web_page_preview: true,
  });

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Telegram sendMessage failed (${res.status}): ${body}`);
    }
  } catch (err) {
    const isFetchFailure =
      err instanceof Error &&
      (err.message === "fetch failed" ||
        (err.cause &&
          typeof err.cause === "object" &&
          "code" in err.cause &&
          String((err.cause as { code?: string }).code).includes("CERT")));
    if (process.env.NODE_ENV !== "production" && isFetchFailure) {
      const { stdout } = await execFileAsync(
        "curl",
        [
          "-sS",
          "-w",
          "\n%{http_code}",
          "-X",
          "POST",
          url,
          "-H",
          "Content-Type: application/json",
          "-d",
          payload,
        ],
        { maxBuffer: 1024 * 1024 }
      );
      const lines = stdout.trimEnd().split("\n");
      const statusCode = Number(lines.pop() ?? "0");
      if (statusCode < 200 || statusCode >= 300) {
        throw new Error(`Telegram sendMessage failed (${statusCode}): ${lines.join("\n")}`);
      }
      return;
    }
    throw err;
  }
}

export function formatTelegramOrderMessage(payload: TelegramOrderPayload): string {
  const deliveryLabel =
    payload.deliveryType === "locker"
      ? "Поштомат НП"
      : payload.deliveryType === "courier"
        ? "Кур'єр"
        : "Відділення НП";

  const paymentLabel =
    payload.paymentMethod === "cod"
      ? "Накладений платіж (COD)"
      : "Онлайн-оплата";

  const lines = [
    payload.warningNote
      ? `⚠️ <b>УВАГА · ${escapeHtml(payload.warningNote)}</b>`
      : `🛍 <b>Нове замовлення ${escapeHtml(payload.orderNumber)}</b>`,
    ``,
    `👤 <b>Клієнт:</b> ${escapeHtml(payload.customerName)}${payload.isGuest ? " <i>(гість)</i>" : ""}`,
    `📞 <b>Телефон:</b> ${escapeHtml(payload.customerPhone)}`,
    `✉️ <b>Email:</b> ${escapeHtml(payload.customerEmail)}`,
    ``,
    `📦 <b>Доставка (${deliveryLabel}):</b>`,
    `${escapeHtml(payload.city)}, ${escapeHtml(payload.branch)}`,
    ``,
    `🧾 <b>Склад замовлення:</b>`,
    ...payload.items.map(
      (i) =>
        `• ${escapeHtml(i.title)}${i.variant ? ` (${escapeHtml(i.variant)})` : ""} × ${i.qty} — <b>${i.totalUah} ₴</b>`
    ),
    ``,
    `💳 <b>Оплата:</b> ${paymentLabel}`,
    `💰 <b>Разом до сплати:</b> <b>${payload.totalUah} ₴</b>`,
  ];

  return lines.join("\n");
}

export async function sendTelegramOrderAlert(
  payload: TelegramOrderPayload
): Promise<void> {
  await sendTelegramHtml("TELEGRAM ORDER ALERT", formatTelegramOrderMessage(payload));
}

export function formatTelegramTtnMessage(payload: TelegramTtnPayload): string {
  const modeTag = payload.mode === "mock" ? " <i>(TEST)</i>" : "";
  const paymentLine =
    payload.codAmountUah > 0
      ? `💵 <b>Накладений платіж (COD):</b> ${payload.codAmountUah} ₴`
      : `✅ <b>Оплата:</b> Передплата (без COD)`;

  const lines = [
    `🚚 <b>Створено ТТН Нова Пошта${modeTag}</b>`,
    ``,
    `📦 <b>Замовлення:</b> ${escapeHtml(payload.orderNumber)}`,
    `🔖 <b>ТТН (натисніть, щоб скопіювати):</b> <code>${escapeHtml(payload.trackingNumber)}</code>`,
    ``,
    `👤 <b>Отримувач:</b> ${escapeHtml(payload.recipientName)}`,
    `📞 <b>Телефон:</b> ${escapeHtml(payload.recipientPhone)}`,
    `📍 <b>Адреса:</b> ${escapeHtml(payload.city)}, ${escapeHtml(payload.branch)}`,
    paymentLine,
  ];

  return lines.join("\n");
}

export async function sendTelegramTtnAlert(
  payload: TelegramTtnPayload
): Promise<void> {
  await sendTelegramHtml("TELEGRAM TTN ALERT", formatTelegramTtnMessage(payload));
}

export async function sendTelegramPaymentPaidAlert(
  payload: TelegramPaymentPaidPayload
): Promise<void> {
  const text = [
    `💳 <b>Оплату отримано!</b>`,
    ``,
    `📦 <b>Замовлення:</b> ${escapeHtml(payload.orderNumber)}`,
    `👤 <b>Клієнт:</b> ${escapeHtml(payload.customerName)}`,
    `💰 <b>Сума:</b> <b>${payload.amountUah} ₴</b> (${escapeHtml(payload.provider)})`,
  ].join("\n");

  await sendTelegramHtml("TELEGRAM PAYMENT ALERT", text);
}

export async function sendTelegramLowStockAlert(
  payload: TelegramLowStockPayload
): Promise<void> {
  const text = [
    `⚠️ <b>Низький залишок на складі (FEFO)</b>`,
    ``,
    `🧴 <b>Товар:</b> ${escapeHtml(payload.productName)} (${escapeHtml(payload.variantTitle)})`,
    `🏷 <b>SKU:</b> <code>${escapeHtml(payload.sku)}</code>`,
    `📉 <b>Доступно до продажу:</b> <b>${payload.sellableQty} шт.</b>`,
    ``,
    `Час запланувати свіжу партію.`,
  ].join("\n");

  await sendTelegramHtml("TELEGRAM LOW STOCK ALERT", text);
}

export async function sendTelegramIncidentAlert(
  payload: TelegramIncidentPayload
): Promise<void> {
  const icon = payload.kind === "return_created" ? "↩️" : "🚨";
  const text = [
    `${icon} <b>${escapeHtml(payload.title)}</b>`,
    ``,
    `📦 <b>Замовлення:</b> ${escapeHtml(payload.orderNumber)}`,
    `${escapeHtml(payload.details)}`,
  ].join("\n");

  await sendTelegramHtml("TELEGRAM INCIDENT ALERT", text);
}
