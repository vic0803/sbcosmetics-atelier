"use client";

import {
  Check,
  Copy,
  Gift,
  MapPin,
  Plus,
  Save,
  Search,
  Tag,
  UserPlus,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useMemo, useState } from "react";

export interface PromoRow {
  id: string;
  code: string;
  discountType: string;
  discountValue: number;
  minOrderUah: number;
  maxUses: number | null;
  usedCount: number;
  validTo: string | null;
  isActive: boolean;
}

export interface CertificateRow {
  id: string;
  codeLast4: string;
  titleUk: string;
  initialAmountUah: number;
  balanceUah: number;
  status: string;
  ownerEmail: string | null;
  expiresAt: string;
  createdAt: string;
}

export interface CustomerRow {
  id: string;
  kind: "registered" | "guest";
  name: string;
  email: string;
  phone: string;
  ordersCount: number;
  totalSpentUah: number;
  hasRitualQuiz: boolean;
  defaultAddress: string | null;
  notesInternal: string;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    totalUah: number;
    status: string;
  }>;
  createdAt: string;
}

export function AdminCrmClient({
  initialPromos,
  initialCertificates,
  initialCustomers,
}: {
  initialPromos: PromoRow[];
  initialCertificates: CertificateRow[];
  initialCustomers: CustomerRow[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"promos" | "certificates" | "customers">(
    "promos"
  );
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  // New promo form
  const [promoCode, setPromoCode] = useState("");
  const [discountType, setDiscountType] = useState<"percent" | "fixed_minor">(
    "percent"
  );
  const [discountValue, setDiscountValue] = useState("10");
  const [minOrderUah, setMinOrderUah] = useState("0");
  const [maxUses, setMaxUses] = useState("");
  const [validTo, setValidTo] = useState("");

  // New certificate form
  const [certCustomCode, setCertCustomCode] = useState("");
  const [certTitleUk, setCertTitleUk] = useState(
    "Подарунковий сертифікат Atelier"
  );
  const [certAmountUah, setCertAmountUah] = useState("1000");
  const [certExpiresAt, setCertExpiresAt] = useState(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [issuedCode, setIssuedCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Customer notes, search & manual creation state
  const [customerQuery, setCustomerQuery] = useState("");
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [newCustName, setNewCustName] = useState("");
  const [newCustEmail, setNewCustEmail] = useState("");
  const [newCustPhone, setNewCustPhone] = useState("");
  const [newCustNote, setNewCustNote] = useState("");
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>(() =>
    Object.fromEntries(initialCustomers.map((c) => [c.id, c.notesInternal]))
  );
  const [phoneDraft, setPhoneDraft] = useState<Record<string, string>>(() =>
    Object.fromEntries(initialCustomers.map((c) => [c.id, c.phone]))
  );

  const filteredCustomers = useMemo(() => {
    const q = customerQuery.trim().toLowerCase();
    if (!q) return initialCustomers;
    return initialCustomers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.notesInternal.toLowerCase().includes(q)
    );
  }, [initialCustomers, customerQuery]);

  async function handleCreatePromo(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/promos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: promoCode.trim().toUpperCase(),
          discountType,
          discountValue: Number(discountValue),
          minOrderUah: Number(minOrderUah) || 0,
          maxUses: maxUses.trim() ? Number(maxUses) : null,
          validTo: validTo ? `${validTo}T23:59:59.000Z` : null,
          isActive: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Не вдалося створити промокод");
      setPromoCode("");
      setNotice({
        type: "ok",
        text: `Промокод ${data.promo.code} створено та активовано.`,
      });
      router.refresh();
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка створення промокоду",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleTogglePromo(promo: PromoRow) {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/promos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: promo.id, isActive: !promo.isActive }),
      });
      if (!res.ok) throw new Error("Не вдалося оновити промокод");
      setNotice({
        type: "ok",
        text: `Промокод ${promo.code} ${!promo.isActive ? "увімкнено" : "вимкнено"}.`,
      });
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

  async function handleIssueCertificate(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    setIssuedCode(null);
    try {
      const res = await fetch("/api/admin/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customCode: certCustomCode.trim() || undefined,
          titleUk: certTitleUk.trim(),
          titleEn: "Atelier Gift Certificate",
          amountUah: Number(certAmountUah),
          expiresAt: `${certExpiresAt}T23:59:59.000Z`,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok)
        throw new Error(data.error || "Не вдалося випустити сертифікат");
      setIssuedCode(data.plainCode);
      setCertCustomCode("");
      setNotice({
        type: "ok",
        text: `Сертифікат на ${certAmountUah} ₴ випущено! Скопіюйте код нижче.`,
      });
      router.refresh();
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка випуску",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleCert(cert: CertificateRow) {
    const nextStatus = cert.status === "voided" ? "active" : "voided";
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/certificates", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: cert.id, status: nextStatus }),
      });
      if (!res.ok) throw new Error("Не вдалося змінити статус сертифіката");
      setNotice({
        type: "ok",
        text: `Статус сертифіката ••••${cert.codeLast4} змінено на ${nextStatus}.`,
      });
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

  async function handleCreateCustomer(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newCustName.trim(),
          email: newCustEmail.trim(),
          phone: newCustPhone.trim(),
          notesInternal: newCustNote.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Не вдалося додати клієнта");
      setNewCustName("");
      setNewCustEmail("");
      setNewCustPhone("");
      setNewCustNote("");
      setShowAddCustomer(false);
      setNotice({
        type: "ok",
        text: `Клієнта ${data.customer.name} додано до бази CRM.`,
      });
      router.refresh();
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка додавання клієнта",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveCustomerNote(userId: string) {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/customers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          phone: phoneDraft[userId] ?? "",
          notesInternal: notesDraft[userId] ?? "",
        }),
      });
      if (!res.ok) throw new Error("Не вдалося зберегти картку клієнта");
      setNotice({ type: "ok", text: "Дані та нотатку клієнта збережено." });
      router.refresh();
    } catch (err) {
      setNotice({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка збереження",
      });
    } finally {
      setBusy(false);
    }
  }

  function copyCode(code: string) {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.2em] text-[#B58E58] uppercase">
          Лояльність і клієнти
        </p>
        <h1 className="mt-1 text-2xl font-medium">
          Промокоди, Сертифікати та Клієнти
        </h1>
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

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#12100E]/12 pb-3">
        {[
          {
            key: "promos" as const,
            label: `Промокоди (${initialPromos.length})`,
            icon: Tag,
          },
          {
            key: "certificates" as const,
            label: `Сертифікати (${initialCertificates.length})`,
            icon: Gift,
          },
          {
            key: "customers" as const,
            label: `Клієнти (${initialCustomers.length})`,
            icon: Users,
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

      {/* TAB 1: PROMO CODES */}
      {tab === "promos" && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreatePromo}
            className="space-y-4 rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-6"
          >
            <h2 className="text-base font-medium">Новий промокод</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
              <div>
                <label className="mb-1 block text-xs font-medium">Код *</label>
                <input
                  required
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  placeholder="SPRING15"
                  className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 font-mono text-xs uppercase"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Тип</label>
                <select
                  value={discountType}
                  onChange={(e) =>
                    setDiscountType(
                      e.target.value as "percent" | "fixed_minor"
                    )
                  }
                  className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-xs"
                >
                  <option value="percent">Відсоток (%)</option>
                  <option value="fixed_minor">Фіксована сума (₴)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Знижка ({discountType === "percent" ? "%" : "₴"}) *
                </label>
                <input
                  type="number"
                  min={1}
                  max={discountType === "percent" ? 100 : 50000}
                  required
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Мін. чек (₴)
                </label>
                <input
                  type="number"
                  min={0}
                  value={minOrderUah}
                  onChange={(e) => setMinOrderUah(e.target.value)}
                  className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Ліміт разів
                </label>
                <input
                  type="number"
                  min={1}
                  placeholder="Без ліміту"
                  value={maxUses}
                  onChange={(e) => setMaxUses(e.target.value)}
                  className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Діє до
                </label>
                <input
                  type="date"
                  value={validTo}
                  onChange={(e) => setValidTo(e.target.value)}
                  className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#12100E] px-5 py-2 text-xs font-medium text-[#FBF8F3] uppercase disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" /> Створити промокод
              </button>
            </div>
          </form>

          <div className="overflow-hidden rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="border-b border-[#12100E]/10 bg-[#12100E]/[0.03] text-[11px] uppercase text-[#24201C]/60">
                  <tr>
                    <th className="px-4 py-3">Код</th>
                    <th className="px-4 py-3">Знижка</th>
                    <th className="px-4 py-3">Мін. замовлення</th>
                    <th className="px-4 py-3">Використано</th>
                    <th className="px-4 py-3">Термін</th>
                    <th className="px-4 py-3 text-right">Статус</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#12100E]/10">
                  {initialPromos.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-mono text-sm font-semibold">
                        {p.code}
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {p.discountType === "percent"
                          ? `−${p.discountValue}%`
                          : `−${p.discountValue} ₴`}
                      </td>
                      <td className="px-4 py-3">
                        {p.minOrderUah > 0 ? `від ${p.minOrderUah} ₴` : "Без мін."}
                      </td>
                      <td className="px-4 py-3">
                        {p.usedCount}
                        {p.maxUses ? ` / ${p.maxUses}` : ""}
                      </td>
                      <td className="px-4 py-3 text-[#24201C]/65">
                        {p.validTo ? `до ${p.validTo.slice(0, 10)}` : "Безстроково"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleTogglePromo(p)}
                          className={`rounded-full px-3 py-1 text-[11px] font-medium ${
                            p.isActive
                              ? "bg-emerald-900/12 text-emerald-900"
                              : "bg-[#12100E]/10 text-[#24201C]/65"
                          }`}
                        >
                          {p.isActive ? "Активний" : "Вимкнено"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: GIFT CERTIFICATES */}
      {tab === "certificates" && (
        <div className="space-y-6">
          <form
            onSubmit={handleIssueCertificate}
            className="space-y-4 rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-6"
          >
            <h2 className="text-base font-medium">
              Випустити подарунковий сертифікат
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Номінал (₴) *
                </label>
                <input
                  type="number"
                  min={100}
                  required
                  value={certAmountUah}
                  onChange={(e) => setCertAmountUah(e.target.value)}
                  className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Назва (UK)
                </label>
                <input
                  value={certTitleUk}
                  onChange={(e) => setCertTitleUk(e.target.value)}
                  className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Власний код (або авто)
                </label>
                <input
                  value={certCustomCode}
                  onChange={(e) =>
                    setCertCustomCode(e.target.value.toUpperCase())
                  }
                  placeholder="Авто: SB-XXXX-XXXX"
                  className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 font-mono text-xs uppercase"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Дійсний до *
                </label>
                <input
                  type="date"
                  required
                  value={certExpiresAt}
                  onChange={(e) => setCertExpiresAt(e.target.value)}
                  className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#12100E] px-5 py-2 text-xs font-medium text-[#FBF8F3] uppercase disabled:opacity-50"
              >
                <Gift className="h-3.5 w-3.5" /> Випустити сертифікат
              </button>
            </div>
          </form>

          {issuedCode && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#B58E58] bg-[#12100E] px-5 py-4 text-[#FBF8F3]">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#B58E58]">
                  Новий код сертифіката (збережіть — у БД зберігається лише хеш)
                </p>
                <p className="mt-1 font-mono text-xl font-semibold tracking-widest">
                  {issuedCode}
                </p>
              </div>
              <button
                type="button"
                onClick={() => copyCode(issuedCode)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#B58E58] px-4 py-2 text-xs font-medium text-[#12100E]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" /> Скопійовано
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Копіювати код
                  </>
                )}
              </button>
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="border-b border-[#12100E]/10 bg-[#12100E]/[0.03] text-[11px] uppercase text-[#24201C]/60">
                  <tr>
                    <th className="px-4 py-3">Сертифікат</th>
                    <th className="px-4 py-3">Номінал / Залишок</th>
                    <th className="px-4 py-3">Власник</th>
                    <th className="px-4 py-3">Дійсний до</th>
                    <th className="px-4 py-3 text-right">Статус</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#12100E]/10">
                  {initialCertificates.map((c) => (
                    <tr key={c.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#12100E]">{c.titleUk}</p>
                        <p className="font-mono text-[11px] text-[#24201C]/55">
                          ••••{c.codeLast4}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <strong>{c.balanceUah} ₴</strong>{" "}
                        <span className="text-[#24201C]/55">
                          / {c.initialAmountUah} ₴
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[#24201C]/70">
                        {c.ownerEmail || "Не прив’язано"}
                      </td>
                      <td className="px-4 py-3 text-[#24201C]/65">
                        {c.expiresAt.slice(0, 10)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          disabled={busy || c.status === "redeemed"}
                          onClick={() => handleToggleCert(c)}
                          className={`rounded-full px-3 py-1 text-[11px] font-medium ${
                            c.status === "active"
                              ? "bg-emerald-900/12 text-emerald-900"
                              : c.status === "voided"
                                ? "bg-red-900/10 text-red-800"
                                : "bg-[#12100E]/10 text-[#24201C]/70"
                          }`}
                        >
                          {c.status === "active"
                            ? "Активний (анулювати)"
                            : c.status === "voided"
                              ? "Анульовано (повернути)"
                              : c.status}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CUSTOMERS (CRM) */}
      {tab === "customers" && (
        <div className="space-y-4">
          {/* Search + Add Customer bar */}
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-4">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#24201C]/40" />
              <input
                value={customerQuery}
                onChange={(e) => setCustomerQuery(e.target.value)}
                placeholder="Пошук клієнта за ім’ям, телефоном, email або нотаткою…"
                className="w-full rounded-xl border border-[#12100E]/15 bg-white py-2 pr-3 pl-9 text-sm outline-none focus:border-[#B58E58]"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowAddCustomer((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#12100E] px-4 py-2 text-xs font-medium tracking-wider text-[#FBF8F3] uppercase hover:bg-[#24201C]"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>{showAddCustomer ? "Закрити" : "Додати клієнта"}</span>
            </button>
          </div>

          {showAddCustomer && (
            <form
              onSubmit={handleCreateCustomer}
              className="space-y-4 rounded-2xl border border-[#B58E58]/40 bg-[#FBF8F3] p-6"
            >
              <div>
                <h2 className="text-base font-medium">
                  Новий клієнт (Instagram Direct / консультація)
                </h2>
                <p className="text-xs text-[#24201C]/65">
                  Збережіть клієнта в базу, щоб вести нотатки по типу шкіри та
                  історію покупок.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium">
                    Ім’я та прізвище *
                  </label>
                  <input
                    required
                    value={newCustName}
                    onChange={(e) => setNewCustName(e.target.value)}
                    placeholder="Марія Шевченко"
                    className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={newCustEmail}
                    onChange={(e) => setNewCustEmail(e.target.value)}
                    placeholder="maria@example.com"
                    className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">
                    Телефон
                  </label>
                  <input
                    value={newCustPhone}
                    onChange={(e) => setNewCustPhone(e.target.value)}
                    placeholder="+380 (67) 000-00-00"
                    className="w-full rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  value={newCustNote}
                  onChange={(e) => setNewCustNote(e.target.value)}
                  placeholder="Нотатка (тип шкіри, улюблені продукти, звідки прийшов)…"
                  className="min-w-[240px] flex-1 rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-full bg-[#12100E] px-5 py-2 text-xs font-medium text-white disabled:opacity-50"
                >
                  {busy ? "Збереження…" : "Зберегти в CRM"}
                </button>
              </div>
            </form>
          )}

          {filteredCustomers.length === 0 ? (
            <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-8 text-center text-sm text-[#24201C]/65">
              Клієнтів не знайдено.
            </div>
          ) : (
            filteredCustomers.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-[#12100E]">
                        {c.name || c.email}
                      </p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium uppercase ${
                          c.kind === "registered"
                            ? "bg-emerald-900/10 text-emerald-900"
                            : "bg-[#12100E]/8 text-[#24201C]/65"
                        }`}
                      >
                        {c.kind === "registered" ? "Кабінет" : "Гість"}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#24201C]/65">
                      {c.email || "без email"}
                      {c.phone ? ` · ${c.phone}` : ""}
                    </p>
                    {c.defaultAddress && (
                      <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#24201C]/60">
                        <MapPin className="h-3 w-3 text-[#B58E58]" />
                        {c.defaultAddress}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full bg-white px-3 py-1">
                      Замовлень: <strong>{c.ordersCount}</strong>
                    </span>
                    <span className="rounded-full bg-emerald-900/10 px-3 py-1 text-emerald-900">
                      LTV: <strong>{c.totalSpentUah.toLocaleString("uk-UA")} ₴</strong>
                    </span>
                    {c.hasRitualQuiz && (
                      <span className="rounded-full bg-[#B58E58]/20 px-3 py-1 text-[#7A5929]">
                        Пройшов квіз
                      </span>
                    )}
                  </div>
                </div>

                {/* Recent orders pills */}
                {c.recentOrders.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-[#24201C]/55">
                      Останні замовлення:
                    </span>
                    {c.recentOrders.map((ord) => (
                      <Link
                        key={ord.id}
                        href={`/admin/orders/${ord.id}`}
                        className="rounded-lg border border-[#12100E]/12 bg-white px-2.5 py-1 font-mono text-[11px] text-[#12100E] hover:border-[#B58E58]"
                      >
                        {ord.orderNumber} · {ord.totalUah} ₴
                      </Link>
                    ))}
                  </div>
                )}

                {c.kind === "registered" ? (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <input
                      value={phoneDraft[c.id] ?? ""}
                      onChange={(e) =>
                        setPhoneDraft((prev) => ({
                          ...prev,
                          [c.id]: e.target.value,
                        }))
                      }
                      placeholder="Телефон"
                      className="w-44 rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-xs outline-none focus:border-[#B58E58]"
                    />
                    <input
                      value={notesDraft[c.id] ?? ""}
                      onChange={(e) =>
                        setNotesDraft((prev) => ({
                          ...prev,
                          [c.id]: e.target.value,
                        }))
                      }
                      placeholder="Внутрішня нотатка (тип шкіри, улюблені засоби, побажання доставки)…"
                      className="min-w-[220px] flex-1 rounded-xl border border-[#12100E]/15 bg-white px-3 py-2 text-xs outline-none focus:border-[#B58E58]"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleSaveCustomerNote(c.id)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#12100E]/20 bg-white px-4 py-2 text-xs font-medium hover:border-[#B58E58]"
                    >
                      <Save className="h-3.5 w-3.5" /> Зберегти
                    </button>
                  </div>
                ) : (
                  c.email && (
                    <div className="mt-3 flex justify-end">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setNewCustName(c.name);
                          setNewCustEmail(c.email);
                          setNewCustPhone(c.phone);
                          setShowAddCustomer(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-[#12100E]/20 bg-white px-3.5 py-1.5 text-[11px] font-medium hover:border-[#B58E58]"
                      >
                        <UserPlus className="h-3 w-3" /> Створити картку CRM
                      </button>
                    </div>
                  )
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
