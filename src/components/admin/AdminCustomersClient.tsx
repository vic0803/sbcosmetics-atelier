"use client";

import { MapPin, Save, Search, UserPlus, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useMemo, useState } from "react";
import type { CustomerRow } from "./AdminCrmClient";

export function AdminCustomersClient({
  initialCustomers,
}: {
  initialCustomers: CustomerRow[];
}) {
  const router = useRouter();
  const [customerQuery, setCustomerQuery] = useState("");
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [newCustName, setNewCustName] = useState("");
  const [newCustEmail, setNewCustEmail] = useState("");
  const [newCustPhone, setNewCustPhone] = useState("");
  const [newCustNote, setNewCustNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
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

  const registeredCount = initialCustomers.filter(
    (c) => c.kind === "registered"
  ).length;
  const guestCount = initialCustomers.filter((c) => c.kind === "guest").length;
  const totalLtvUah = initialCustomers.reduce(
    (sum, c) => sum + c.totalSpentUah,
    0
  );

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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#B58E58] uppercase">
            База покупців та консультацій
          </p>
          <h1 className="mt-1 text-2xl font-medium">Клієнти (CRM)</h1>
        </div>
        <button
          type="button"
          onClick={() => setShowAddCustomer((v) => !v)}
          className="inline-flex items-center gap-2 rounded-full bg-[#12100E] px-5 py-2.5 text-xs font-medium tracking-wider text-[#FBF8F3] uppercase hover:bg-[#24201C]"
        >
          <UserPlus className="h-4 w-4" />
          <span>{showAddCustomer ? "Закрити форму" : "Додати клієнта"}</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-5">
          <div className="flex items-center justify-between text-[#24201C]/60">
            <span className="text-xs font-medium uppercase">Усього клієнтів</span>
            <Users className="h-4 w-4 text-[#B58E58]" />
          </div>
          <p className="mt-2 text-3xl font-medium">{initialCustomers.length}</p>
          <p className="mt-1 text-xs text-[#24201C]/60">
            Кабінет: {registeredCount} · Гості: {guestCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-5">
          <p className="text-xs font-medium uppercase text-[#24201C]/60">
            Сумарний LTV (оплачено)
          </p>
          <p className="mt-2 text-3xl font-medium">
            {totalLtvUah.toLocaleString("uk-UA")} ₴
          </p>
          <p className="mt-1 text-xs text-[#24201C]/60">За всією базою</p>
        </div>
        <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-5">
          <p className="text-xs font-medium uppercase text-[#24201C]/60">
            Пройшли квіз підбору
          </p>
          <p className="mt-2 text-3xl font-medium">
            {initialCustomers.filter((c) => c.hasRitualQuiz).length}
          </p>
          <p className="mt-1 text-xs text-[#24201C]/60">
            Зі збереженим профілем шкіри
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
              <label className="mb-1 block text-xs font-medium">Email *</label>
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
              <label className="mb-1 block text-xs font-medium">Телефон</label>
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

      {/* Search */}
      <div className="rounded-2xl border border-[#12100E]/10 bg-[#FBF8F3] p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#24201C]/40" />
          <input
            value={customerQuery}
            onChange={(e) => setCustomerQuery(e.target.value)}
            placeholder="Пошук клієнта за ім’ям, телефоном, email або нотаткою…"
            className="w-full rounded-xl border border-[#12100E]/15 bg-white py-2 pr-3 pl-9 text-sm outline-none focus:border-[#B58E58]"
          />
        </div>
      </div>

      {/* List */}
      <div className="space-y-4">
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
                    LTV:{" "}
                    <strong>{c.totalSpentUah.toLocaleString("uk-UA")} ₴</strong>
                  </span>
                  {c.hasRitualQuiz && (
                    <span className="rounded-full bg-[#B58E58]/20 px-3 py-1 text-[#7A5929]">
                      Пройшов квіз
                    </span>
                  )}
                </div>
              </div>

              {c.recentOrders.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-[#24201C]/55">
                    Замовлення:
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
    </div>
  );
}
