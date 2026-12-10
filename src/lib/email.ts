import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { Resend } from "resend";

const execFileAsync = promisify(execFile);

export function getEmailProvider(): "brevo" | "resend" | "mock" {
  if (process.env.BREVO_API_KEY?.trim()) return "brevo";
  if (process.env.RESEND_API_KEY?.trim()) return "resend";
  return "mock";
}

function parseSender(raw: string): { name: string; email: string } {
  const trimmed = raw.trim();
  const match = trimmed.match(/^(.*?)\s*<([^>]+)>$/);
  if (match) {
    return {
      name: match[1].trim().replace(/^["']|["']$/g, "") || "Sophie Bilynska",
      email: match[2].trim(),
    };
  }
  return { name: "Sophie Bilynska", email: trimmed };
}

async function sendViaBrevo(params: {
  apiKey: string;
  from: string;
  to: string;
  subject: string;
  html: string;
  text?: string;
}): Promise<void> {
  const sender = parseSender(params.from);
  const body = JSON.stringify({
    sender,
    to: [{ email: params.to }],
    subject: params.subject,
    htmlContent: params.html,
    ...(params.text ? { textContent: params.text } : {}),
  });

  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": params.apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body,
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Brevo HTTP ${res.status}: ${errText || res.statusText}`);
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
          "https://api.brevo.com/v3/smtp/email",
          "-H",
          `api-key: ${params.apiKey}`,
          "-H",
          "Content-Type: application/json",
          "-H",
          "Accept: application/json",
          "-d",
          body,
        ],
        { maxBuffer: 1024 * 1024 }
      );
      const lines = stdout.trimEnd().split("\n");
      const statusCode = Number(lines.pop() ?? "0");
      if (statusCode < 200 || statusCode >= 300) {
        throw new Error(`Brevo HTTP ${statusCode}: ${lines.join("\n")}`);
      }
      return;
    }
    throw err;
  }
}

async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  html: string;
  text?: string;
  devFallbackLog: string;
  requireInProduction?: boolean;
}): Promise<void> {
  const brevoKey = process.env.BREVO_API_KEY?.trim();
  const resendKey = process.env.RESEND_API_KEY?.trim();

  if (brevoKey) {
    const from =
      process.env.BREVO_FROM_EMAIL?.trim() ||
      process.env.EMAIL_FROM?.trim() ||
      "Sophie Bilynska <sb.cosm@gmail.com>";
    await sendViaBrevo({
      apiKey: brevoKey,
      from,
      to: params.to,
      subject: params.subject,
      html: params.html,
      text: params.text,
    });
    return;
  }

  if (resendKey) {
    const from =
      process.env.RESEND_FROM_EMAIL?.trim() ||
      process.env.EMAIL_FROM?.trim() ||
      "Sophie Bilynska <noreply@sbcosmetics.ua>";
    const resend = new Resend(resendKey);
    const { error } = await resend.emails.send({
      from,
      to: params.to,
      subject: params.subject,
      html: params.html,
      ...(params.text ? { text: params.text } : {}),
    });
    if (error) {
      throw new Error(`Resend email delivery failed: ${error.message}`);
    }
    return;
  }

  if (params.requireInProduction && process.env.NODE_ENV === "production") {
    throw new Error(
      "BREVO_API_KEY or RESEND_API_KEY is required in production to send emails."
    );
  }
  console.info(params.devFallbackLog);
}

export async function sendOtpEmail(params: {
  email: string;
  otp: string;
}): Promise<void> {
  await sendTransactionalEmail({
    to: params.email,
    subject: `${params.otp} — код входу Sophie Bilynska`,
    requireInProduction: true,
    text: [
      `Ваш одноразовий код для входу в кабінет Sophie Bilynska: ${params.otp}`,
      `Код дійсний протягом 10 хвилин. Якщо ви не запитували цей код, просто проігноруйте лист.`,
      ``,
      `Your one-time sign-in code for Sophie Bilynska: ${params.otp}`,
      `This code expires in 10 minutes.`,
    ].join("\n"),
    html: `
      <div style="background:#F4EFE9;padding:36px 20px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#16212C;">
        <div style="max-width:480px;margin:0 auto;background:#FFFFFF;border:1px solid #DFD7CD;padding:36px 32px;">
          <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#2B849E;font-weight:600;">
            SOPHIE BILYNSKA · ATELIER
          </p>
          <h1 style="margin:0 0 16px;font-size:22px;font-weight:600;color:#16212C;">
            Код підтвердження входу
          </h1>
          <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#243445;">
            Введіть цей 6-значний код на сайті, щоб увійти в особистий кабінет. Код дійсний протягом 10 хвилин.
          </p>
          <div style="background:#16212C;color:#FFFFFF;font-size:28px;font-weight:700;letter-spacing:0.28em;text-align:center;padding:18px 16px;margin:0 0 24px;">
            ${params.otp}
          </div>
          <p style="margin:0;font-size:12px;line-height:1.5;color:#5B656E;">
            Якщо ви не запитували вхід — просто ігноруйте цей лист.<br/>
            Your one-time sign-in code is valid for 10 minutes.
          </p>
        </div>
      </div>
    `,
    devFallbackLog:
      `\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
      `[Sophie Bilynska OTP · DEV CONSOLE FALLBACK]\n` +
      `To:   ${params.email}\n` +
      `Code: ${params.otp}  (valid 10 min)\n` +
      `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`,
  });
}

export interface OrderEmailPayload {
  to: string;
  orderNumber: string;
  customerName: string;
  customerFullName?: string;
  customerPhone?: string;
  deliveryType?: "branch" | "locker" | "courier" | string;
  paymentMethod?: "apple-monobank" | "card" | "cod" | string;
  totalUah: number;
  city: string;
  branch: string;
  trackingNumber?: string;
  trackingUrl: string;
  orderDate?: string;
  items: Array<{ title: string; variant: string; qty: number; totalUah: number }>;
}

function escapeEmailHtml(val: string): string {
  return val
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatUkEmailDate(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("uk-UA", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export async function sendOrderConfirmationEmail(
  payload: OrderEmailPayload
): Promise<void> {
  const siteBase = payload.trackingUrl.replace(/\/orders\/.*$/, "") || "https://sophiebilynska.com";
  const accountUrl = `${siteBase}/account`;
  const formattedDate = formatUkEmailDate(payload.orderDate);

  const deliveryMethodLabel =
    payload.deliveryType === "locker"
      ? "Поштомат Нової Пошти"
      : payload.deliveryType === "courier"
        ? "Кур'єр Нової Пошти"
        : "Відділення Нової Пошти";

  const paymentMethodLabel =
    payload.paymentMethod === "cod"
      ? "Оплата під час отримання (накладений платіж)"
      : payload.paymentMethod === "card"
        ? "Оплата карткою онлайн"
        : "Apple Pay / Google Pay / Monobank";

  const shippingCostLabel =
    payload.totalUah >= 2000 ? "Безкоштовно" : "За тарифами Нової Пошти";

  const recipientName = escapeEmailHtml(
    payload.customerFullName || payload.customerName
  );
  const greetingName = escapeEmailHtml(payload.customerName);
  const safeOrderNumber = escapeEmailHtml(payload.orderNumber);
  const safeCity = escapeEmailHtml(payload.city);
  const safeBranch = escapeEmailHtml(payload.branch);
  const safePhone = payload.customerPhone ? escapeEmailHtml(payload.customerPhone) : "";
  const safeTtn = payload.trackingNumber ? escapeEmailHtml(payload.trackingNumber) : "";

  const itemsHtml = payload.items
    .map((i) => {
      const unitPrice = i.qty > 0 ? Math.round(i.totalUah / i.qty) : i.totalUah;
      return `
        <tr>
          <td style="padding:14px 0;border-bottom:1px solid #ECEAE6;vertical-align:top;">
            <div style="font-size:14px;font-weight:600;color:#16212C;line-height:1.4;">
              ${escapeEmailHtml(i.title)}
            </div>
            ${
              i.variant
                ? `<div style="font-size:12px;color:#5B656E;margin-top:2px;">${escapeEmailHtml(i.variant)}</div>`
                : ""
            }
            <div style="font-size:12px;color:#5B656E;margin-top:4px;">
              Ціна: ${unitPrice} ₴ · Кількість: ${i.qty} шт.
            </div>
          </td>
          <td style="padding:14px 0 14px 16px;border-bottom:1px solid #ECEAE6;text-align:right;vertical-align:top;white-space:nowrap;font-size:15px;font-weight:700;color:#16212C;">
            ${i.totalUah} ₴
          </td>
        </tr>`;
    })
    .join("");

  await sendTransactionalEmail({
    to: payload.to,
    subject: `Замовлення № ${payload.orderNumber} — Sophie Bilynska`,
    html: `
      <div style="background:#F4EFE9;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#16212C;">
        <div style="max-width:580px;margin:0 auto;background:#FFFFFF;border:1px solid #DFD7CD;">
          <!-- Top Brand Bar -->
          <table style="width:100%;border-collapse:collapse;border-bottom:1px solid #ECEAE6;">
            <tr>
              <td style="padding:20px 28px;">
                <div style="font-size:15px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#16212C;">
                  SOPHIE BILYNSKA
                </div>
                <div style="font-size:10px;letter-spacing:0.2em;text-transform:uppercase;color:#2B849E;margin-top:2px;font-weight:600;">
                  COSMETICS · ATELIER
                </div>
              </td>
              <td style="padding:20px 28px;text-align:right;">
                <a href="${siteBase}" style="display:inline-block;background:#16212C;color:#FFFFFF;text-decoration:none;padding:9px 16px;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;font-weight:600;">
                  На сайт
                </a>
              </td>
            </tr>
          </table>

          <!-- Greeting -->
          <div style="padding:28px 28px 20px;">
            <h1 style="margin:0 0 10px;font-size:22px;font-weight:700;color:#16212C;line-height:1.25;">
              ${greetingName}, дякуємо за ваше замовлення!
            </h1>
            <p style="margin:0;font-size:14px;line-height:1.55;color:#5B656E;">
              Ви можете відстежити статус свого замовлення в
              <a href="${accountUrl}" style="color:#2B849E;text-decoration:underline;font-weight:500;">особистому кабінеті</a>
              або за кнопкою нижче.
            </p>
          </div>

          <!-- Order Card -->
          <div style="margin:0 28px 24px;border:1px solid #ECEAE6;">
            <table style="width:100%;border-collapse:collapse;background:#FDFCFB;border-bottom:1px solid #ECEAE6;">
              <tr>
                <td style="padding:14px 20px;font-size:15px;font-weight:700;color:#16212C;">
                  Замовлення № ${safeOrderNumber}
                </td>
                <td style="padding:14px 20px;text-align:right;font-size:12px;color:#5B656E;">
                  ${formattedDate}
                </td>
              </tr>
            </table>

            <!-- Items -->
            <div style="padding:4px 20px 0;">
              <table style="width:100%;border-collapse:collapse;">
                ${itemsHtml}
              </table>
            </div>

            <!-- Order Details -->
            <div style="padding:8px 20px 16px;">
              <table style="width:100%;border-collapse:collapse;font-size:13px;line-height:1.5;">
                <tr>
                  <td style="padding:10px 12px 10px 0;border-bottom:1px solid #ECEAE6;color:#5B656E;width:34%;vertical-align:top;">
                    Доставка
                  </td>
                  <td style="padding:10px 0;border-bottom:1px solid #ECEAE6;color:#16212C;vertical-align:top;">
                    <div style="font-weight:600;">${deliveryMethodLabel}</div>
                    <div style="color:#243445;margin-top:2px;">${safeCity}, ${safeBranch}</div>
                    ${
                      safeTtn
                        ? `<div style="margin-top:4px;font-size:12px;color:#5B656E;">ТТН: <strong style="font-family:monospace;color:#16212C;letter-spacing:0.04em;">${safeTtn}</strong></div>`
                        : ""
                    }
                    <div style="margin-top:3px;font-size:12px;color:#3F5246;font-weight:500;">${shippingCostLabel}</div>
                  </td>
                </tr>
                <tr>
                  <td style="padding:10px 12px 10px 0;border-bottom:1px solid #ECEAE6;color:#5B656E;vertical-align:top;">
                    Оплата
                  </td>
                  <td style="padding:10px 0;border-bottom:1px solid #ECEAE6;color:#16212C;vertical-align:top;">
                    ${paymentMethodLabel}
                  </td>
                </tr>
                <tr>
                  <td style="padding:10px 12px 10px 0;border-bottom:1px solid #ECEAE6;color:#5B656E;vertical-align:top;">
                    Отримувач
                  </td>
                  <td style="padding:10px 0;border-bottom:1px solid #ECEAE6;color:#16212C;vertical-align:top;">
                    <div style="font-weight:600;">${recipientName}</div>
                    ${safePhone ? `<div style="color:#243445;margin-top:2px;">${safePhone}</div>` : ""}
                  </td>
                </tr>
                <tr>
                  <td style="padding:14px 12px 4px 0;font-size:14px;font-weight:700;color:#16212C;">
                    Загальна сума замовлення
                  </td>
                  <td style="padding:14px 0 4px;text-align:right;font-size:18px;font-weight:700;color:#16212C;white-space:nowrap;">
                    ${payload.totalUah} ₴
                  </td>
                </tr>
              </table>

              <div style="margin-top:18px;text-align:center;">
                <a href="${payload.trackingUrl}" style="display:inline-block;background:#16212C;color:#FFFFFF;text-decoration:none;padding:13px 28px;font-size:12px;letter-spacing:0.14em;text-transform:uppercase;font-weight:600;">
                  Відстежити замовлення
                </a>
              </div>
            </div>
          </div>

          <!-- Automated notice -->
          <p style="margin:0 28px 18px;text-align:center;font-size:12px;color:#5B656E;">
            Цей лист створено автоматично. Будь ласка, не відповідайте на нього.
          </p>

          <!-- Support Box -->
          <div style="margin:0 28px 24px;background:#F4EFE9;border:1px solid #ECEAE6;padding:16px 20px;">
            <div style="font-size:13px;font-weight:700;color:#16212C;margin-bottom:4px;">
              Виникли додаткові запитання?
            </div>
            <div style="font-size:13px;color:#243445;line-height:1.55;">
              Телефон: <a href="tel:+380631790642" style="color:#2B849E;text-decoration:none;font-weight:500;">+380 (63) 179-06-42</a> ·
              Email: <a href="mailto:sb.cosm@gmail.com" style="color:#2B849E;text-decoration:none;font-weight:500;">sb.cosm@gmail.com</a><br/>
              <span style="font-size:12px;color:#5B656E;">Пн–Пт 9:00–21:00 · Сб 10:00–16:00 · Нд 10:00–14:00</span>
            </div>
          </div>

          <!-- Footer with Instagram -->
          <table style="width:100%;border-collapse:collapse;border-top:1px solid #ECEAE6;background:#FDFCFB;">
            <tr>
              <td style="padding:16px 28px;font-size:12px;color:#5B656E;">
                Sophie Bilynska · Львів, Україна
              </td>
              <td style="padding:16px 28px;text-align:right;font-size:12px;">
                <a href="https://www.instagram.com/sb.cosm/" style="color:#2B849E;text-decoration:none;font-weight:600;">
                  Instagram @sb.cosm
                </a>
              </td>
            </tr>
          </table>
        </div>
      </div>
    `,
    devFallbackLog:
      `\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
      `[Sophie Bilynska ORDER EMAIL · DEV CONSOLE FALLBACK]\n` +
      `To:       ${payload.to}\n` +
      `Order:    ${payload.orderNumber} (${payload.totalUah} ₴)\n` +
      `Tracking: ${payload.trackingUrl}\n` +
      `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`,
  });
}

export interface FiscalReceiptEmailPayload {
  to: string;
  orderNumber: string;
  customerName: string;
  type: "sale" | "return";
  amountUah: number;
  fiscalCode: string;
  receiptUrl: string;
  isCopy?: boolean;
  items: Array<{ name: string; quantity: number; unitPriceUah: number }>;
}

export async function sendFiscalReceiptEmail(
  payload: FiscalReceiptEmailPayload
): Promise<void> {
  const isReturn = payload.type === "return";
  const copyPrefix = payload.isCopy ? "Копія: " : "";
  const itemsHtml = payload.items
    .map(
      (i) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #ECEAE6;">${i.name} × ${i.quantity}</td><td style="padding:8px 0;border-bottom:1px solid #ECEAE6;text-align:right;font-weight:600;">${i.unitPriceUah * i.quantity} ₴</td></tr>`
    )
    .join("");

  await sendTransactionalEmail({
    to: payload.to,
    subject: isReturn
      ? `${copyPrefix}Чек повернення ${payload.fiscalCode} по замовленню ${payload.orderNumber} — Sophie Bilynska`
      : `${copyPrefix}Чек про оплату ${payload.orderNumber} — Sophie Bilynska`,
    html: `
      <div style="background:#F4EFE9;padding:36px 20px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#16212C;">
        <div style="max-width:520px;margin:0 auto;background:#FFFFFF;border:1px solid #DFD7CD;padding:36px 32px;">
          <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#2B849E;font-weight:600;">
            SOPHIE BILYNSKA · ATELIER
          </p>
          <h1 style="margin:0 0 12px;font-size:22px;font-weight:600;">
            ${copyPrefix}${isReturn ? "Чек повернення коштів" : "Чек про оплату замовлення"}
          </h1>
          <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#243445;">
            Вітаємо, ${payload.customerName}!<br/>
            ${isReturn ? "Сформовано видатковий чек" : "Оплату успішно підтверджено"} по замовленню <strong>${payload.orderNumber}</strong>.<br/>
            Фіскальний номер: <code>${payload.fiscalCode}</code>
          </p>
          <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:20px;">
            ${itemsHtml}
            <tr>
              <td style="padding:12px 0;font-weight:700;">${isReturn ? "Сума повернення" : "Сплачено"}</td>
              <td style="padding:12px 0;text-align:right;font-weight:700;font-size:16px;">${payload.amountUah} ₴</td>
            </tr>
          </table>
          <a href="${payload.receiptUrl}" style="display:inline-block;background:#16212C;color:#FFFFFF;text-decoration:none;padding:14px 24px;font-size:12px;letter-spacing:0.16em;text-transform:uppercase;font-weight:600;">
            Відкрити електронний чек
          </a>
        </div>
      </div>
    `,
    devFallbackLog:
      `\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
      `[Sophie Bilynska FISCAL RECEIPT EMAIL${payload.isCopy ? " (COPY)" : ""} · DEV CONSOLE FALLBACK]\n` +
      `To:          ${payload.to}\n` +
      `Order:       ${payload.orderNumber} (${isReturn ? "RETURN" : "SALE"} · ${payload.amountUah} ₴)\n` +
      `Fiscal Code: ${payload.fiscalCode}\n` +
      `Receipt URL: ${payload.receiptUrl}\n` +
      `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`,
  });
}
