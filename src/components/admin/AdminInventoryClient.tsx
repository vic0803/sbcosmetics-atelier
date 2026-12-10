"use client";

import {
  AlertTriangle,
  Boxes,
  History,
  Play,
  Plus,
  Radio,
  RefreshCw,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

export interface InventoryLotRow {
  id: string;
  lotCode: string;
  manufacturedAt: string;
  expiresAt: string;
  initialQty: number;
  currentQty: number;
  unitCostUah: number;
  status: string;
}

export interface InventoryVariantRow {
  id: string;
  sku: string;
  productName: string;
  variantTitle: string;
  priceUah: number;
  onHand: number;
  reserved: number;
  sellable: number;
  lots: InventoryLotRow[];
}

export interface LedgerEntryRow {
  id: string;
  lotCode: string;
  sku: string;
  productName: string;
  deltaQty: number;
  reason: string;
  note: string | null;
  createdAt: string;
}

export interface OutboxEventRow {
  id: string;
  eventType: string;
  aggregateType: string | null;
  aggregateId: string | null;
  status: string;
  attempts: number;
  lastError: string | null;
  createdAt: string;
  processedAt: string | null;
}

export function AdminInventoryClient({
  initialVariants,
  initialLedger,
  initialOutbox,
}: {
  initialVariants: InventoryVariantRow[];
  initialLedger: LedgerEntryRow[];
  initialOutbox: OutboxEventRow[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"lots" | "ledger" | "outbox">("lots");
  const [showReceiveForm, setShowReceiveForm] = useState(false);

  // Receive new lot form state
  const [variantId, setVariantId] = useState(initialVariants[0]?.id ?? "");
  const [lotCode, setLotCode] = useState(
    `SB-${new Date().toISOString().slice(0, 7)}-B`
  );
  const [manufacturedAt, setManufacturedAt] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [expiresAt, setExpiresAt] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 18);
    return d.toISOString().slice(0, 10);
  });
  const [initialQty, setInitialQty] = useState("20");
  const [unitCostUah, setUnitCostUah] = useState("250");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const totalSellable = initialVariants.reduce((s, v) => s + v.sellable, 0);
  const totalReserved = initialVariants.reduce((s, v) => s + v.reserved, 0);
  const lowStockCount = initialVariants.filter((v) => v.sellable <= 5).length;
  const outboxIssuesCount = initialOutbox.filter(
    (e) => e.status === "failed" || e.status === "unknown_outcome"
  ).length;

  async function handleReceiveLot(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/inventory/lots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variantId,
          lotCode: lotCode.trim(),
          manufacturedAt: `${manufacturedAt}T00:00:00.000Z`,
          expiresAt: `${expiresAt}T00:00:00.000Z`,
          initialQty: Number(initialQty),
          unitCostUah: Number(unitCostUah) || 0,
          note: note.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Не вдалося оприбуткувати партію");
      }
      setNotice({
        type: "ok",
        text: `Партію ${lotCode} успішно прийнято на склад (+${initialQty} шт.).`,
      });
      setShowReceiveForm(false);
      router.refresh();
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка приймання",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleAdjustLot(
    lot: InventoryLotRow,
    deltaQty: number,
    reason: "manual_adjustment" | "damage_write_off" = "manual_adjustment",
    status?: "active" | "quarantine"
  ) {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/inventory/lots/${lot.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(deltaQty !== 0 ? { deltaQty, reason } : {}),
          ...(status ? { status } : {}),
          note:
            reason === "damage_write_off"
              ? "Списання пошкодження"
              : status
                ? `Зміна статусу на ${status}`
                : "Ручне коригування в адмінці",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Не вдалося оновити партію");
      }
      setNotice({
        type: "ok",
        text: `Партію ${lot.lotCode} оновлено.`,
      });
      router.refresh();
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка оновлення",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleProcessOutbox() {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/outbox", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "process" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Помилка обробки Outbox");
      setNotice({
        type: "ok",
        text: `Чергу оброблено: всього ${data.result?.processed ?? 0}, успішно ${data.result?.succeeded ?? 0}, помилок ${data.result?.failed ?? 0}.`,
      });
      router.refresh();
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка Outbox",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleRetryEvent(eventId: string) {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/outbox", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "retry", eventId }),
      });
      if (!res.ok) throw new Error("Не вдалося поставити подію на повтор");
      setNotice({ type: "ok", text: "Подію повернуто в чергу (pending)." });
      router.refresh();
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#B58E58] uppercase">
            Складський облік FEFO & Черги
          </p>
          <h1 className="mt-1 text-2xl font-medium">
            Склад партій та Outbox
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setTab("lots");
            setShowReceiveForm((v) => !v);
          }}
          className="inline-flex items-center gap-2 rounded-full bg-[#12100E] px-5 py-2.5 text-xs font-medium tracking-wider text-[#FBF8F3] uppercase transition hover:bg-[#24201C]"
        >
          <Plus className="h-4 w-4" />
          <span>Прийняти партію</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-5">
          <p className="text-xs font-medium uppercase text-[#24201C]/60">
            Доступно до продажу
          </p>
          <p className="mt-2 text-3xl font-medium">{totalSellable}</p>
          <p className="mt-1 text-xs text-[#24201C]/60">
            Усього одиниць ({initialVariants.length} SKU)
          </p>
        </div>
        <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-5">
          <p className="text-xs font-medium uppercase text-[#24201C]/60">
            У резерві під замовлення
          </p>
          <p className="mt-2 text-3xl font-medium">{totalReserved}</p>
          <p className="mt-1 text-xs text-[#24201C]/60">
            Активні StockReservations
          </p>
        </div>
        <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-5">
          <p className="text-xs font-medium uppercase text-[#24201C]/60">
            Низький залишок (≤5)
          </p>
          <p className="mt-2 text-3xl font-medium">{lowStockCount}</p>
          <p className="mt-1 text-xs text-[#24201C]/60">
            Потребують свіжої варки
          </p>
        </div>
        <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase text-[#24201C]/60">
              Помилки Outbox
            </p>
            {outboxIssuesCount > 0 && (
              <AlertTriangle className="h-4 w-4 text-amber-600" />
            )}
          </div>
          <p className="mt-2 text-3xl font-medium">{outboxIssuesCount}</p>
          <p className="mt-1 text-xs text-[#24201C]/60">
            Всього подій: {initialOutbox.length}
          </p>
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            notice.type === "ok"
              ? "border-emerald-900/20 bg-emerald-50 text-emerald-900"
              : "border-red-900/20 bg-red-50 text-red-900"
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Receive New Batch Form */}
      {showReceiveForm && (
        <form
          onSubmit={handleReceiveLot}
          className="space-y-4 rounded-2xl border border-[#B58E58]/40 bg-[#FBF8F3] p-6"
        >
          <h2 className="text-base font-medium">
            Оприбуткування нової виробничої партії (FEFO)
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium">
                Варіант / SKU *
              </label>
              <select
                required
                value={variantId}
                onChange={(e) => setVariantId(e.target.value)}
                className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-xs"
              >
                {initialVariants.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.productName} — {v.variantTitle} ({v.sku})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">
                Код партії (Lot Code) *
              </label>
              <input
                required
                value={lotCode}
                onChange={(e) => setLotCode(e.target.value)}
                className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">
                Кількість (шт.) *
              </label>
              <input
                type="number"
                min={1}
                required
                value={initialQty}
                onChange={(e) => setInitialQty(e.target.value)}
                className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">
                Дата виробництва *
              </label>
              <input
                type="date"
                required
                value={manufacturedAt}
                onChange={(e) => setManufacturedAt(e.target.value)}
                className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">
                Придатний до *
              </label>
              <input
                type="date"
                required
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">
                Собівартість одиниці (₴)
              </label>
              <input
                type="number"
                min={0}
                value={unitCostUah}
                onChange={(e) => setUnitCostUah(e.target.value)}
                className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Коментар (наприклад, свіжа партія листопад)…"
              className="min-w-[240px] flex-1 rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-xs"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowReceiveForm(false)}
                className="rounded-full border border-[#12100E]/15 px-4 py-2 text-xs font-medium"
              >
                Скасувати
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-full bg-[#12100E] px-5 py-2 text-xs font-medium text-white disabled:opacity-50"
              >
                {busy ? "Збереження…" : "Оприбуткувати"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#12100E]/12 pb-3">
        {[
          { key: "lots" as const, label: "Партії FEFO", icon: Boxes },
          {
            key: "ledger" as const,
            label: `Журнал рухів (${initialLedger.length})`,
            icon: History,
          },
          {
            key: "outbox" as const,
            label: `Черга Outbox (${initialOutbox.length})`,
            icon: Radio,
          },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition ${
                active
                  ? "bg-[#12100E] text-[#FBF8F3]"
                  : "bg-[#FBF8F3] text-[#24201C] hover:bg-white"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: LOTS */}
      {tab === "lots" && (
        <div className="space-y-4">
          {initialVariants.map((v) => (
            <div
              key={v.id}
              className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-[#12100E]">
                    {v.productName}{" "}
                    <span className="text-[#24201C]/60">· {v.variantTitle}</span>
                  </p>
                  <p className="font-mono text-[11px] text-[#24201C]/55">
                    {v.sku} · {v.priceUah} ₴
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="rounded-full bg-white px-3 py-1">
                    Факт: <strong>{v.onHand}</strong>
                  </span>
                  <span className="rounded-full bg-amber-900/10 px-3 py-1 text-amber-900">
                    Резерв: <strong>{v.reserved}</strong>
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 font-medium ${
                      v.sellable <= 5
                        ? "bg-red-900/10 text-red-800"
                        : "bg-emerald-900/10 text-emerald-900"
                    }`}
                  >
                    Доступно: <strong>{v.sellable}</strong>
                  </span>
                </div>
              </div>

              {v.lots.length > 0 && (
                <div className="mt-3 divide-y divide-[#12100E]/10 rounded-xl border border-[#12100E]/10 bg-white text-xs">
                  {v.lots.map((lot) => (
                    <div
                      key={lot.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5"
                    >
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-mono font-semibold text-[#12100E]">
                          {lot.lotCode}
                        </span>
                        <span className="text-[#24201C]/65">
                          до {lot.expiresAt.slice(0, 10)}
                        </span>
                        <span className="text-[#24201C]/55">
                          COGS: {lot.unitCostUah} ₴
                        </span>
                        <span className="rounded bg-[#12100E]/8 px-2 py-0.5 text-[10px] font-medium uppercase">
                          {lot.status}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="font-medium">
                          {lot.currentQty} / {lot.initialQty} шт.
                        </span>
                        <button
                          type="button"
                          disabled={busy || lot.currentQty <= 0}
                          onClick={() =>
                            handleAdjustLot(lot, -1, "damage_write_off")
                          }
                          className="rounded-lg border border-[#12100E]/15 px-2 py-1 text-[11px] hover:bg-red-50 disabled:opacity-30"
                          title="Списати 1 шт."
                        >
                          −1
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleAdjustLot(lot, 1, "manual_adjustment")
                          }
                          className="rounded-lg border border-[#12100E]/15 px-2 py-1 text-[11px] hover:bg-emerald-50 disabled:opacity-30"
                          title="Додати 1 шт."
                        >
                          +1
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleAdjustLot(
                              lot,
                              0,
                              "manual_adjustment",
                              lot.status === "quarantine"
                                ? "active"
                                : "quarantine"
                            )
                          }
                          className="rounded-lg border border-[#12100E]/15 px-2 py-1 text-[11px] hover:border-[#B58E58]"
                        >
                          {lot.status === "quarantine"
                            ? "Активувати"
                            : "Карантин"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: LEDGER */}
      {tab === "ledger" && (
        <div className="overflow-hidden rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-[#12100E]/10 bg-[#12100E]/[0.03] text-[11px] uppercase text-[#24201C]/60">
                <tr>
                  <th className="px-4 py-3">Дата</th>
                  <th className="px-4 py-3">Товар / SKU</th>
                  <th className="px-4 py-3">Партія</th>
                  <th className="px-4 py-3">Зміна</th>
                  <th className="px-4 py-3">Причина</th>
                  <th className="px-4 py-3">Коментар</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#12100E]/10">
                {initialLedger.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-10 text-center text-[#24201C]/60"
                    >
                      Записів руху складу ще немає.
                    </td>
                  </tr>
                ) : (
                  initialLedger.map((entry) => (
                    <tr key={entry.id}>
                      <td className="px-4 py-2.5 text-[#24201C]/65">
                        {new Date(entry.createdAt).toLocaleString("uk-UA")}
                      </td>
                      <td className="px-4 py-2.5">
                        <p className="font-medium text-[#12100E]">
                          {entry.productName}
                        </p>
                        <p className="font-mono text-[10px] text-[#24201C]/55">
                          {entry.sku}
                        </p>
                      </td>
                      <td className="px-4 py-2.5 font-mono">{entry.lotCode}</td>
                      <td
                        className={`px-4 py-2.5 font-semibold ${
                          entry.deltaQty > 0
                            ? "text-emerald-800"
                            : "text-red-700"
                        }`}
                      >
                        {entry.deltaQty > 0
                          ? `+${entry.deltaQty}`
                          : entry.deltaQty}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px]">
                        {entry.reason}
                      </td>
                      <td className="px-4 py-2.5 text-[#24201C]/70">
                        {entry.note || "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: OUTBOX */}
      {tab === "outbox" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-4">
            <p className="text-xs text-[#24201C]/75">
              Outbox гарантує доставку листів Resend, сповіщень Telegram, чеків
              Checkbox та синхронізації CRM навіть при збоях мережі.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={handleProcessOutbox}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#12100E] px-4 py-2 text-xs font-medium text-white disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Обробити чергу зараз</span>
            </button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-xs">
                <thead className="border-b border-[#12100E]/10 bg-[#12100E]/[0.03] text-[11px] uppercase text-[#24201C]/60">
                  <tr>
                    <th className="px-4 py-3">Подія</th>
                    <th className="px-4 py-3">Об’єкт</th>
                    <th className="px-4 py-3">Статус</th>
                    <th className="px-4 py-3">Спроби</th>
                    <th className="px-4 py-3">Помилка / Час</th>
                    <th className="px-4 py-3 text-right">Дія</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#12100E]/10">
                  {initialOutbox.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-10 text-center text-[#24201C]/60"
                      >
                        Черга Outbox порожня.
                      </td>
                    </tr>
                  ) : (
                    initialOutbox.map((ev) => (
                      <tr key={ev.id}>
                        <td className="px-4 py-2.5 font-mono font-medium">
                          {ev.eventType}
                        </td>
                        <td className="px-4 py-2.5 text-[#24201C]/70">
                          {ev.aggregateType || "—"} ·{" "}
                          <span className="font-mono text-[10px]">
                            {ev.aggregateId?.slice(0, 8) || "—"}
                          </span>
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                              ev.status === "succeeded"
                                ? "bg-emerald-900/10 text-emerald-900"
                                : ev.status === "failed" ||
                                    ev.status === "unknown_outcome"
                                  ? "bg-red-900/10 text-red-800"
                                  : "bg-amber-900/10 text-amber-900"
                            }`}
                          >
                            {ev.status}
                          </span>
                        </td>
                        <td className="px-4 py-2.5">{ev.attempts}</td>
                        <td className="px-4 py-2.5">
                          {ev.lastError ? (
                            <p className="max-w-xs truncate text-red-700">
                              {ev.lastError}
                            </p>
                          ) : (
                            <span className="text-[#24201C]/55">
                              {new Date(
                                ev.processedAt || ev.createdAt
                              ).toLocaleString("uk-UA")}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          {(ev.status === "failed" ||
                            ev.status === "unknown_outcome") && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleRetryEvent(ev.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#12100E]/15 bg-white px-2.5 py-1 text-[11px] font-medium hover:border-[#B58E58]"
                            >
                              <RefreshCw className="h-3 w-3" /> Повторити
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
