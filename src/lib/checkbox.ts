import crypto from "node:crypto";

export interface FiscalItemInput {
  sku: string;
  name: string;
  quantity: number;
  unitPriceMinor: number;
}

export interface IssueFiscalReceiptInput {
  externalReceiptId: string;
  orderNumber: string;
  type: "sale" | "return";
  paymentMethod: "card" | "cash";
  amountMinor: number;
  items: FiscalItemInput[];
  customerEmail?: string | null;
}

export interface IssueFiscalReceiptResult {
  mode: "live" | "sandbox" | "mock";
  externalReceiptId: string;
  fiscalCode: string;
  receiptUrl: string;
  issuedAt: Date;
}

export function getCheckboxMode(): "live" | "sandbox" | "mock" {
  const forced = (process.env.CHECKBOX_MODE || "").toLowerCase();
  if (forced === "mock") return "mock";
  if (
    process.env.CHECKBOX_LICENSE_KEY &&
    process.env.CHECKBOX_CASHIER_LOGIN &&
    process.env.CHECKBOX_CASHIER_PASSWORD
  ) {
    const apiUrl = process.env.CHECKBOX_API_URL || "https://dev-api.checkbox.ua/api/v1";
    return apiUrl.includes("dev-api") ? "sandbox" : "live";
  }
  return "mock";
}

export async function issueCheckboxReceipt(
  input: IssueFiscalReceiptInput
): Promise<IssueFiscalReceiptResult> {
  const mode = getCheckboxMode();

  if (mode === "mock") {
    const shortHash = crypto
      .createHash("sha256")
      .update(`${input.externalReceiptId}:${input.orderNumber}`)
      .digest("hex")
      .slice(0, 10)
      .toUpperCase();
    const fiscalCode = `TEST-FN-${shortHash}`;
    return {
      mode: "mock",
      externalReceiptId: input.externalReceiptId,
      fiscalCode,
      receiptUrl: `/api/admin/orders/${encodeURIComponent(input.orderNumber)}/fiscal?receipt=${encodeURIComponent(fiscalCode)}`,
      issuedAt: new Date(),
    };
  }

  const baseUrl = (
    process.env.CHECKBOX_API_URL || "https://dev-api.checkbox.ua/api/v1"
  ).replace(/\/+$/, "");

  // 1. Cashier sign-in
  const signInRes = await fetch(`${baseUrl}/cashier/signin`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-License-Key": process.env.CHECKBOX_LICENSE_KEY!,
    },
    body: JSON.stringify({
      login: process.env.CHECKBOX_CASHIER_LOGIN!,
      password: process.env.CHECKBOX_CASHIER_PASSWORD!,
    }),
  });
  const signInData = (await signInRes.json()) as {
    access_token?: string;
    message?: string;
  };
  if (!signInRes.ok || !signInData.access_token) {
    throw new Error(
      `Checkbox auth failed: ${signInData.message || signInRes.statusText}`
    );
  }

  const token = signInData.access_token;

  // 2. Issue sale or return receipt with pre-generated UUID for idempotency
  const endpoint =
    input.type === "return" ? `${baseUrl}/receipts/sell` : `${baseUrl}/receipts/sell`;

  const receiptRes = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "X-License-Key": process.env.CHECKBOX_LICENSE_KEY!,
    },
    signal: AbortSignal.timeout(10_000),
    body: JSON.stringify((() => {
      const goodsTotalMinor = input.items.reduce(
        (sum, item) => sum + item.unitPriceMinor * item.quantity,
        0
      );
      const discountMinor = Math.max(0, goodsTotalMinor - input.amountMinor);
      return {
        id: input.externalReceiptId,
        goods: input.items.map((item) => ({
          good: {
            code: item.sku,
            name: item.name,
            price: item.unitPriceMinor,
          },
          quantity: item.quantity * 1000, // Checkbox uses thousandths (1000 = 1 unit)
          is_return: input.type === "return",
        })),
        ...(discountMinor > 0
          ? {
              discounts: [
                {
                  type: "DISCOUNT",
                  mode: "VALUE",
                  value: discountMinor,
                  name: "Знижка / Сертифікат",
                },
              ],
            }
          : {}),
        payments: [
          {
            type: input.paymentMethod === "cash" ? "CASH" : "CASHLESS",
            value: input.amountMinor,
          },
        ],
        ...(input.customerEmail
          ? { delivery: { email: input.customerEmail } }
          : {}),
      };
    })()),
  });

  const receiptText = await receiptRes.text();
  let receiptData: { id?: string; fiscal_code?: string; message?: string } = {};
  try {
    receiptData = JSON.parse(receiptText) as typeof receiptData;
  } catch {
    receiptData = { message: receiptText.slice(0, 200) };
  }

  if (!receiptRes.ok || !receiptData.id) {
    throw new Error(
      `Checkbox receipt failed: ${receiptData.message || receiptRes.statusText}`
    );
  }

  return {
    mode,
    externalReceiptId: receiptData.id,
    fiscalCode: receiptData.fiscal_code || `CB-${receiptData.id.slice(0, 8)}`,
    receiptUrl: `https://check.checkbox.ua/${receiptData.id}`,
    issuedAt: new Date(),
  };
}
