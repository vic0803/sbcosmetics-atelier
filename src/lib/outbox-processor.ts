import type { Prisma } from "@/generated/prisma/client";
import {
  sendFiscalReceiptEmail,
  sendOrderConfirmationEmail,
  type FiscalReceiptEmailPayload,
  type OrderEmailPayload,
} from "./email";
import { NovaPoshtaAmbiguousOutcomeError } from "./nova-poshta";
import { autoCreateShipmentAndNotify } from "./order-automation";
import { prisma } from "./prisma";
import { getSiteUrl } from "./seo-config";
import {
  sendTelegramIncidentAlert,
  sendTelegramLowStockAlert,
  sendTelegramOrderAlert,
  sendTelegramPaymentPaidAlert,
  sendTelegramTtnAlert,
  type TelegramIncidentPayload,
  type TelegramLowStockPayload,
  type TelegramOrderPayload,
  type TelegramPaymentPaidPayload,
  type TelegramTtnPayload,
} from "./telegram";

const MAX_ATTEMPTS = 6;

function computeBackoffMs(attempts: number): number {
  return Math.min(60 * 60_000, 15_000 * 2 ** Math.max(0, attempts - 1));
}

export async function processPendingOutboxEvents(
  limit = 20,
  depth = 0
): Promise<{
  processed: number;
  succeeded: number;
  failed: number;
}> {
  const now = new Date();
  const events = await prisma.outboxEvent.findMany({
    where: {
      status: { in: ["pending", "failed"] },
      nextRunAt: { lte: now },
      attempts: { lt: MAX_ATTEMPTS },
    },
    orderBy: { createdAt: "asc" },
    take: limit,
  });

  let succeeded = 0;
  let failed = 0;
  let enqueuedFollowUps = false;

  for (const ev of events) {
    // Optimistically claim event so concurrent workers don't double-send
    const claimed = await prisma.outboxEvent.updateMany({
      where: {
        id: ev.id,
        status: { in: ["pending", "failed"] },
      },
      data: {
        status: "processing",
        attempts: { increment: 1 },
      },
    });
    if (claimed.count === 0) continue;

    try {
      if (ev.eventType === "nova_poshta.create_ttn") {
        const payload = ev.payload as unknown as {
          orderId: string;
          orderNumber?: string;
        };
        await autoCreateShipmentAndNotify(payload.orderId, {
          isRetry: ev.attempts > 0,
        });
        enqueuedFollowUps = true;
      } else if (ev.eventType === "telegram.notify_new_order") {
        await sendTelegramOrderAlert(ev.payload as unknown as TelegramOrderPayload);
      } else if (ev.eventType === "telegram.notify_ttn_created") {
        await sendTelegramTtnAlert(ev.payload as unknown as TelegramTtnPayload);
      } else if (ev.eventType === "telegram.notify_payment_paid") {
        await sendTelegramPaymentPaidAlert(
          ev.payload as unknown as TelegramPaymentPaidPayload
        );
      } else if (ev.eventType === "telegram.notify_low_stock") {
        await sendTelegramLowStockAlert(
          ev.payload as unknown as TelegramLowStockPayload
        );
      } else if (ev.eventType === "telegram.notify_incident") {
        await sendTelegramIncidentAlert(
          ev.payload as unknown as TelegramIncidentPayload
        );
      } else if (ev.eventType === "email.order_confirmed") {
        const orderEmailPayload = ev.payload as unknown as OrderEmailPayload;
        let trackingNumber = orderEmailPayload.trackingNumber;
        if (!trackingNumber && ev.aggregateId) {
          const latestShipment = await prisma.shipment.findFirst({
            where: { orderId: ev.aggregateId },
            orderBy: { createdAt: "desc" },
            select: { trackingNumber: true },
          });
          trackingNumber = latestShipment?.trackingNumber || undefined;
        }
        await sendOrderConfirmationEmail({
          ...orderEmailPayload,
          ...(trackingNumber ? { trackingNumber } : {}),
        });
      } else if (ev.eventType === "email.fiscal_receipt") {
        await sendFiscalReceiptEmail(
          ev.payload as unknown as FiscalReceiptEmailPayload
        );
      } else if (ev.eventType === "sync_to_twenty_crm") {
        // Slice 3: Twenty CRM GraphQL sync hook (no-op until TWENTY_API_URL is configured)
        if (process.env.NODE_ENV === "development") {
          console.info(`[OUTBOX] sync_to_twenty_crm queued for ${ev.aggregateId}`);
        }
      }

      await prisma.outboxEvent.update({
        where: { id: ev.id },
        data: {
          status: "succeeded",
          lastError: null,
          processedAt: new Date(),
        },
      });
      succeeded += 1;
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);

      if (err instanceof NovaPoshtaAmbiguousOutcomeError) {
        // NEVER blindly retry an ambiguous Nova Poshta ТТН creation — could create duplicate ТТН.
        // Mark outbox as `unknown_outcome`, flag order for manual review, and alert Sofia.
        const payload = ev.payload as unknown as {
          orderId?: string;
          orderNumber?: string;
        };
        const orderId = payload.orderId ?? ev.aggregateId ?? null;
        const orderNumber = payload.orderNumber ?? orderId ?? ev.id;

        await prisma.$transaction(async (tx) => {
          await tx.outboxEvent.update({
            where: { id: ev.id },
            data: {
              status: "unknown_outcome",
              lastError: errMsg.slice(0, 1000),
            },
          });

          if (orderId) {
            await tx.order.updateMany({
              where: {
                id: orderId,
                orderStatus: { in: ["new", "confirmed"] },
              },
              data: { orderStatus: "needs_manual_review" },
            });

            await tx.outboxEvent.createMany({
              data: [
                {
                  eventType: "telegram.notify_incident",
                  aggregateType: "order",
                  aggregateId: orderId,
                  operationKey: `incident:np-ambiguous:${orderId}:${ev.id}`,
                  payload: {
                    kind: "manual_review",
                    orderId,
                    orderNumber,
                    title: "Потрібна ручна перевірка ТТН Нової Пошти",
                    details: `Запит до Нової Пошти завершився без підтвердження. Перевірте кабінет НП перед повторним створенням ТТН, щоб уникнути дубля. (${errMsg.slice(0, 240)})`,
                    adminOrderUrl: `${getSiteUrl()}/admin/orders/${orderId}`,
                  } as Prisma.InputJsonValue,
                  status: "pending",
                },
              ],
              skipDuplicates: true,
            });
          }
        });

        enqueuedFollowUps = true;
        failed += 1;
        continue;
      }

      const nextAttempts = ev.attempts + 1;
      await prisma.outboxEvent.update({
        where: { id: ev.id },
        data: {
          status: "failed",
          lastError: errMsg.slice(0, 1000),
          nextRunAt: new Date(Date.now() + computeBackoffMs(nextAttempts)),
        },
      });
      failed += 1;
    }
  }

  // Immediately flush newly enqueued follow-up events (e.g. telegram.notify_ttn_created / incident)
  if (enqueuedFollowUps && depth < 1) {
    const followUp = await processPendingOutboxEvents(limit, depth + 1);
    return {
      processed: events.length + followUp.processed,
      succeeded: succeeded + followUp.succeeded,
      failed: failed + followUp.failed,
    };
  }

  return { processed: events.length, succeeded, failed };
}
