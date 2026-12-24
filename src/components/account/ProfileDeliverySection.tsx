"use client";

import { Check, Map as MapIcon, MapPin, Pencil, Plus } from "lucide-react";
import { useCallback, useState } from "react";
import {
  formatWarehouseSchedule,
  NovaPoshtaMapModal,
  type MapWarehouseItem,
} from "@/components/delivery/NovaPoshtaMapModal";
import {
  NovaPoshtaSelect,
  type NovaPoshtaSelectOption,
} from "@/components/delivery/NovaPoshtaSelect";
import type {
  DeliveryType,
  SaveDeliveryAddressInput,
  SavedAddress,
} from "@/context/StoreContext";
import {
  formatCourierAddress,
  isValidBuildingNumber,
  isValidFlatNumber,
  splitCourierAddress,
} from "@/lib/courier-address";
import type { Lang } from "@/lib/format";

const QUICK_CITIES = [
  { name: "Львів", ref: "db5c88f5-391c-11dd-90d9-001a92567626" },
  { name: "Київ", ref: "8d5a980d-391c-11dd-90d9-001a92567626" },
  { name: "Одеса", ref: "db5c88d0-391c-11dd-90d9-001a92567626" },
  { name: "Дніпро", ref: "db5c88f0-391c-11dd-90d9-001a92567626" },
  { name: "Харків", ref: "db5c88e0-391c-11dd-90d9-001a92567626" },
  { name: "Івано-Франківськ", ref: "db5c8904-391c-11dd-90d9-001a92567626" },
] as const;

const DELIVERY_METHODS: Array<{
  type: DeliveryType;
  titleUk: string;
  titleEn: string;
  hintUk: string;
  hintEn: string;
}> = [
  {
    type: "branch",
    titleUk: "Відділення Нової Пошти",
    titleEn: "Nova Poshta Branch",
    hintUk: "Доставка до обраного відділення",
    hintEn: "Delivery to a selected branch",
  },
  {
    type: "locker",
    titleUk: "Поштомат Нової Пошти",
    titleEn: "Nova Poshta Locker",
    hintUk: "Цілодобове отримання у поштоматі",
    hintEn: "24/7 pickup from a parcel locker",
  },
  {
    type: "courier",
    titleUk: "Кур'єр Нової Пошти",
    titleEn: "Nova Poshta Courier",
    hintUk: "Адресна доставка до дверей",
    hintEn: "Door-to-door courier delivery",
  },
];

interface ProfileDeliverySectionProps {
  lang: Lang;
  addresses: SavedAddress[];
  onSaveAddress: (input: SaveDeliveryAddressInput) => Promise<boolean>;
  onSetDefault: (addressId: string) => Promise<boolean>;
  saveLabel: string;
}

export function ProfileDeliverySection({
  lang,
  addresses,
  onSaveAddress,
  onSetDefault,
  saveLabel,
}: ProfileDeliverySectionProps) {
  const [editingType, setEditingType] = useState<DeliveryType | null>(null);
  const [cityName, setCityName] = useState("");
  const [cityRef, setCityRef] = useState<string | null>(null);
  const [warehouseName, setWarehouseName] = useState("");
  const [warehouseRef, setWarehouseRef] = useState<string | null>(null);
  const [streetName, setStreetName] = useState("");
  const [streetRef, setStreetRef] = useState<string | null>(null);
  const [buildingNumber, setBuildingNumber] = useState("");
  const [flat, setFlat] = useState("");
  const [makeDefault, setMakeDefault] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settingDefaultId, setSettingDefaultId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [mapModalOpen, setMapModalOpen] = useState(false);

  const addressByType = (type: DeliveryType): SavedAddress | undefined =>
    addresses.find((a) => a.deliveryType === type);

  const startEdit = (type: DeliveryType) => {
    const existing = addressByType(type);
    const defaultAddr = addresses.find((a) => a.isDefault) ?? addresses[0];
    setEditingType(type);
    setErrorMsg("");
    setCityName(existing?.cityName || defaultAddr?.cityName || "Львів");
    setCityRef(
      existing?.cityRef ??
        (existing?.cityName
          ? QUICK_CITIES.find((c) => c.name === existing.cityName)?.ref ?? null
          : defaultAddr?.cityRef ??
            QUICK_CITIES.find((c) => c.name === (defaultAddr?.cityName || "Львів"))?.ref ??
            null)
    );
    setWarehouseName(type === "courier" ? "" : existing?.warehouseName ?? "");
    setWarehouseRef(type === "courier" ? null : existing?.warehouseRef ?? null);
    if (type === "courier") {
      const split = splitCourierAddress(existing?.streetAddress ?? "");
      setStreetName(split.street);
      setStreetRef(existing?.warehouseRef ?? null);
      setBuildingNumber(split.building);
      setFlat(split.flat);
    } else {
      setStreetName("");
      setStreetRef(null);
      setBuildingNumber("");
      setFlat("");
    }
    setMakeDefault(existing ? existing.isDefault : addresses.length === 0);
  };

  const cancelEdit = () => {
    setEditingType(null);
    setErrorMsg("");
    setMapModalOpen(false);
  };

  const fetchCityOptions = useCallback(
    async (
      query: string,
      signal: AbortSignal
    ): Promise<NovaPoshtaSelectOption<{ ref: string; name: string; area: string }>[]> => {
      const res = await fetch(
        `/api/delivery/nova-poshta/cities?q=${encodeURIComponent(query)}`,
        { signal }
      );
      if (!res.ok) return [];
      const data = (await res.json()) as {
        cities?: Array<{ ref: string; name: string; area: string }>;
      };
      return (data.cities ?? []).map((c) => ({
        key: c.ref,
        label: c.name,
        sublabel: c.area || undefined,
        data: c,
      }));
    },
    []
  );

  const fetchWarehouseOptions = useCallback(
    async (
      query: string,
      signal: AbortSignal
    ): Promise<NovaPoshtaSelectOption<MapWarehouseItem>[]> => {
      const params = new URLSearchParams({
        type: editingType === "locker" ? "locker" : "branch",
        limit: "40",
        ...(cityRef ? { cityRef } : {}),
        ...(cityName.trim() ? { cityName: cityName.trim() } : {}),
        ...(query ? { q: query } : {}),
      });
      const res = await fetch(
        `/api/delivery/nova-poshta/warehouses?${params.toString()}`,
        { signal }
      );
      if (!res.ok) return [];
      const data = (await res.json()) as { warehouses?: MapWarehouseItem[] };
      return (data.warehouses ?? []).map((w) => {
        const sched = formatWarehouseSchedule(w.schedule, lang);
        return {
          key: w.ref,
          label: w.description,
          sublabel:
            sched.length > 0
              ? sched.map((s) => `${s.label}: ${s.hours}`).join(" · ")
              : undefined,
          data: w,
        };
      });
    },
    [cityName, cityRef, editingType, lang]
  );

  const fetchStreetOptions = useCallback(
    async (
      query: string,
      signal: AbortSignal
    ): Promise<
      NovaPoshtaSelectOption<{
        ref: string;
        name: string;
        streetsType: string;
        fullName: string;
      }>[]
    > => {
      const params = new URLSearchParams({
        q: query,
        ...(cityRef ? { cityRef } : {}),
        ...(cityName.trim() ? { cityName: cityName.trim() } : {}),
      });
      const res = await fetch(
        `/api/delivery/nova-poshta/streets?${params.toString()}`,
        { signal }
      );
      if (!res.ok) return [];
      const data = (await res.json()) as {
        streets?: Array<{
          ref: string;
          name: string;
          streetsType: string;
          fullName: string;
        }>;
      };
      return (data.streets ?? []).map((s) => ({
        key: s.ref,
        label: s.fullName,
        data: s,
      }));
    },
    [cityName, cityRef]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingType) return;
    setErrorMsg("");

    const trimmedCity = cityName.trim();
    if (!trimmedCity || !cityRef) {
      setErrorMsg(
        lang === "uk" ? "Оберіть місто зі списку Нової Пошти" : "Select a city from the list"
      );
      return;
    }

    if (editingType === "courier") {
      if (!streetName.trim() || !streetRef) {
        setErrorMsg(
          lang === "uk"
            ? "Оберіть вулицю зі списку Нової Пошти"
            : "Select a street from the Nova Poshta list"
        );
        return;
      }
      if (!buildingNumber.trim() || !isValidBuildingNumber(buildingNumber)) {
        setErrorMsg(
          lang === "uk"
            ? "Номер будинку має починатися з цифри (напр. 15, 6а, 12/2)"
            : "Building must start with a digit (e.g. 15, 6a, 12/2)"
        );
        return;
      }
      if (flat.trim() && !isValidFlatNumber(flat)) {
        setErrorMsg(
          lang === "uk"
            ? "Номер квартири має починатися з цифри (напр. 4, 1а)"
            : "Apartment must start with a digit (e.g. 4, 1a)"
        );
        return;
      }
      const formattedStreet = formatCourierAddress(streetName, buildingNumber, flat);
      setSaving(true);
      const ok = await onSaveAddress({
        deliveryType: "courier",
        cityName: trimmedCity,
        cityRef,
        warehouseRef: streetRef,
        streetAddress: formattedStreet,
        makeDefault,
      });
      setSaving(false);
      if (ok) setEditingType(null);
      return;
    }

    const trimmedWarehouse = warehouseName.trim();
    if (!trimmedWarehouse || !warehouseRef) {
      setErrorMsg(
        editingType === "locker"
          ? lang === "uk"
            ? "Оберіть поштомат зі списку Нової Пошти"
            : "Select a parcel locker from the Nova Poshta list"
          : lang === "uk"
            ? "Оберіть відділення зі списку Нової Пошти"
            : "Select a branch from the Nova Poshta list"
      );
      return;
    }

    setSaving(true);
    const ok = await onSaveAddress({
      deliveryType: editingType,
      cityName: trimmedCity,
      cityRef,
      warehouseName: trimmedWarehouse,
      warehouseRef,
      makeDefault,
    });
    setSaving(false);
    if (ok) setEditingType(null);
  };

  const handleSelectDefault = async (address: SavedAddress) => {
    if (address.isDefault || settingDefaultId) return;
    setSettingDefaultId(address.id);
    await onSetDefault(address.id);
    setSettingDefaultId(null);
  };

  return (
    <div className="border-t border-parchment-line pt-6">
      <div className="mb-1 flex items-center justify-between gap-4">
        <h2 className="sb-body font-semibold tracking-[0.08em] text-ink uppercase">
          {lang === "uk" ? "Доставка" : "Delivery"}
        </h2>
        <span className="flex items-center gap-1.5 sb-label text-muted">
          <MapPin className="h-3.5 w-3.5 text-accent" strokeWidth={1.7} />
          {lang === "uk" ? "Нова Пошта" : "Nova Poshta"}
        </span>
      </div>
      <p className="mb-4 sb-body text-muted">
        {lang === "uk"
          ? "Збережіть зручні адреси для кожного способу та позначте основний для швидкого оформлення замовлень."
          : "Save addresses for each delivery method and select your default for faster checkout."}
      </p>

      <div className="divide-y divide-parchment-line border-y border-parchment-line">
        {DELIVERY_METHODS.map((method) => {
          const saved = addressByType(method.type);
          const isEditing = editingType === method.type;
          const isDefault = Boolean(saved?.isDefault);
          const savedDetails = saved
            ? [
                saved.cityName,
                method.type === "courier" ? saved.streetAddress : saved.warehouseName,
              ]
                .filter(Boolean)
                .join(", ")
            : "";

          return (
            <div key={method.type} className="py-4">
              {/* Row summary */}
              <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <button
                    type="button"
                    disabled={!saved || isDefault || settingDefaultId === saved?.id}
                    onClick={() => {
                      if (saved) void handleSelectDefault(saved);
                    }}
                    title={
                      saved
                        ? isDefault
                          ? lang === "uk"
                            ? "Основний спосіб доставки"
                            : "Default delivery method"
                          : lang === "uk"
                            ? "Зробити основним"
                            : "Set as default"
                        : lang === "uk"
                          ? "Спочатку додайте адресу"
                          : "Add an address first"
                    }
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      isDefault
                        ? "border-ink bg-ink text-pearl"
                        : saved
                          ? "border-line-strong bg-surface text-transparent hover:border-ink cursor-pointer"
                          : "border-line bg-paper text-transparent cursor-not-allowed opacity-50"
                    }`}
                    aria-label={
                      lang === "uk"
                        ? `Обрати ${method.titleUk} за замовчуванням`
                        : `Set ${method.titleEn} as default`
                    }
                  >
                    <Check className="h-3 w-3" strokeWidth={2.5} />
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="sb-body-secondary font-semibold text-ink">
                        {lang === "uk" ? method.titleUk : method.titleEn}
                      </p>
                      {isDefault && (
                        <span className="border border-accent/40 bg-accent/10 px-2 py-0.5 text-(length:--sb-font-micro) font-semibold tracking-[0.08em] text-accent uppercase">
                          {lang === "uk" ? "За замовчуванням" : "Default"}
                        </span>
                      )}
                    </div>

                    {savedDetails ? (
                      <p className="mt-1 sb-body-secondary text-ink-soft">
                        {savedDetails}
                      </p>
                    ) : (
                      <p className="mt-0.5 sb-body text-muted">
                        {lang === "uk"
                          ? `${method.hintUk} · не вказано`
                          : `${method.hintEn} · not set`}
                      </p>
                    )}
                  </div>
                </div>

                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => startEdit(method.type)}
                    className="inline-flex shrink-0 items-center gap-1.5 py-0.5 sb-body font-semibold text-ink transition-colors hover:text-accent"
                  >
                    {saved ? (
                      <>
                        <Pencil className="h-3.5 w-3.5" strokeWidth={1.7} />
                        <span>{lang === "uk" ? "Редагувати" : "Edit"}</span>
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5" strokeWidth={1.8} />
                        <span>{lang === "uk" ? "Додати" : "Add"}</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Inline editor scoped strictly to this method */}
              {isEditing && (
                <form
                  onSubmit={handleSubmit}
                  className="mt-4 space-y-4 border-t border-parchment-line/70 pt-4 sm:pl-8"
                >
                  <div>
                    <label
                      htmlFor={`prof-city-${method.type}`}
                      className="mb-1.5 block sb-label font-semibold tracking-[0.1em] text-ink-soft uppercase"
                    >
                      {lang === "uk" ? "Місто (Нова Пошта)" : "City (Nova Poshta)"}
                    </label>
                    <NovaPoshtaSelect
                      clearSearchLabel={lang === "uk" ? "Очистити пошук" : "Clear search"}
                      id={`prof-city-${method.type}`}
                      value={cityName}
                      selectedKey={cityRef}
                      placeholder={lang === "uk" ? "Оберіть місто…" : "Select city…"}
                      searchPlaceholder={
                        lang === "uk" ? "Введіть назву міста…" : "Type city name…"
                      }
                      emptyMessage={
                        lang === "uk" ? "Місто не знайдено" : "City not found"
                      }
                      fetchOptions={fetchCityOptions}
                      onSelect={(opt) => {
                        setCityName(opt.data.name);
                        setCityRef(opt.data.ref);
                        setWarehouseName("");
                        setWarehouseRef(null);
                        setStreetName("");
                        setStreetRef(null);
                        setErrorMsg("");
                      }}
                    />

                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {QUICK_CITIES.map((qc) => (
                        <button
                          key={qc.name}
                          type="button"
                          onClick={() => {
                            setCityName(qc.name);
                            setCityRef(qc.ref);
                            setWarehouseName("");
                            setWarehouseRef(null);
                            setStreetName("");
                            setStreetRef(null);
                            setErrorMsg("");
                          }}
                          className={`border px-2.5 py-1 sb-label font-medium transition-colors ${
                            cityName === qc.name
                              ? "border-ink bg-ink text-pearl"
                              : "border-line bg-surface text-muted hover:border-ink hover:text-ink"
                          }`}
                        >
                          {qc.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {method.type === "courier" ? (
                    <div className="space-y-3">
                      <div>
                        <label
                          htmlFor={`prof-street-${method.type}`}
                          className="mb-1.5 block sb-label font-semibold tracking-[0.1em] text-ink-soft uppercase"
                        >
                          {lang === "uk"
                            ? "Вулиця (Нова Пошта)"
                            : "Street (Nova Poshta)"}
                        </label>
                        <NovaPoshtaSelect
                          clearSearchLabel={lang === "uk" ? "Очистити пошук" : "Clear search"}
                          id={`prof-street-${method.type}`}
                          value={streetName}
                          selectedKey={streetRef}
                          placeholder={
                            lang === "uk" ? "Оберіть вулицю…" : "Select a street…"
                          }
                          searchPlaceholder={
                            lang === "uk"
                              ? "Введіть назву вулиці…"
                              : "Type street name…"
                          }
                          emptyMessage={
                            lang === "uk"
                              ? "Вулицю не знайдено — перевірте правопис"
                              : "Street not found"
                          }
                          minQueryLength={2}
                          minQueryHint={
                            lang === "uk"
                              ? "Введіть щонайменше 2 літери назви вулиці"
                              : "Enter at least 2 letters"
                          }
                          disabled={!cityRef}
                          fetchOptions={fetchStreetOptions}
                          onSelect={(opt) => {
                            setStreetName(opt.data.fullName);
                            setStreetRef(opt.data.ref);
                            setErrorMsg("");
                          }}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={buildingNumber}
                          onChange={(e) => {
                            setBuildingNumber(e.target.value);
                            setErrorMsg("");
                          }}
                          placeholder={lang === "uk" ? "Будинок *" : "Building *"}
                          className="w-full rounded-none border border-line bg-surface px-3.5 py-2.5 sb-body text-ink focus:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sb-focus-ring)]"
                        />
                        <input
                          type="text"
                          value={flat}
                          onChange={(e) => {
                            setFlat(e.target.value);
                            setErrorMsg("");
                          }}
                          placeholder={lang === "uk" ? "Квартира" : "Apartment"}
                          className="w-full rounded-none border border-line bg-surface px-3.5 py-2.5 sb-body text-ink focus:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sb-focus-ring)]"
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label
                        htmlFor={`prof-target-${method.type}`}
                        className="mb-1.5 block sb-label font-semibold tracking-[0.1em] text-ink-soft uppercase"
                      >
                        {method.type === "locker"
                          ? lang === "uk"
                            ? "Поштомат Нової Пошти"
                            : "Nova Poshta Locker"
                          : lang === "uk"
                            ? "Відділення Нової Пошти"
                            : "Nova Poshta Branch"}
                      </label>
                      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start">
                        <div className="min-w-0 flex-1">
                          <NovaPoshtaSelect
                            clearSearchLabel={lang === "uk" ? "Очистити пошук" : "Clear search"}
                            id={`prof-target-${method.type}`}
                            value={warehouseName}
                            selectedKey={warehouseRef}
                            placeholder={
                              method.type === "locker"
                                ? lang === "uk"
                                  ? "Оберіть поштомат…"
                                  : "Select a locker…"
                                : lang === "uk"
                                  ? "Оберіть відділення…"
                                  : "Select a branch…"
                            }
                            searchPlaceholder={
                              method.type === "locker"
                                ? lang === "uk"
                                  ? "Введіть адресу або номер поштомату"
                                  : "Enter locker address or number"
                                : lang === "uk"
                                  ? "Введіть адресу або номер відділення"
                                  : "Enter branch address or number"
                            }
                            emptyMessage={
                              method.type === "locker"
                                ? lang === "uk"
                                  ? "Поштоматів не знайдено"
                                  : "No lockers found"
                                : lang === "uk"
                                  ? "Відділень не знайдено"
                                  : "No branches found"
                            }
                            disabled={!cityRef}
                            fetchOptions={fetchWarehouseOptions}
                            onSelect={(opt) => {
                              setWarehouseName(opt.data.description);
                              setWarehouseRef(opt.data.ref);
                              setErrorMsg("");
                            }}
                          />
                        </div>

                        <button
                          type="button"
                          disabled={!cityRef}
                          onClick={() => setMapModalOpen(true)}
                          className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-none border border-ink px-4 py-2.5 sb-label font-semibold tracking-[0.1em] text-ink uppercase transition-colors hover:bg-ink hover:text-pearl disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <MapIcon className="h-4 w-4" strokeWidth={1.7} />
                          <span>
                            {lang === "uk" ? "Обрати на мапі" : "Choose on map"}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Make default checkbox */}
                  <label className="inline-flex cursor-pointer items-center gap-2.5 sb-body text-ink">
                    <input
                      type="checkbox"
                      checked={makeDefault}
                      onChange={(e) => setMakeDefault(e.target.checked)}
                      className="h-4 w-4 accent-ink"
                    />
                    <span>
                      {lang === "uk"
                        ? "Використовувати як основний спосіб доставки"
                        : "Use as default delivery method"}
                    </span>
                  </label>

                  {errorMsg && (
                    <p className="sb-body font-medium text-red-700">{errorMsg}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="submit"
                      disabled={saving}
                      className="btn-tactile bg-ink px-6 py-3 sb-meta font-semibold tracking-[0.12em] text-pearl uppercase hover:bg-ink-soft disabled:opacity-50"
                    >
                      {saving
                        ? lang === "uk"
                          ? "Збереження…"
                          : "Saving…"
                        : saveLabel}
                    </button>
                    <button
                      type="button"
                      onClick={cancelEdit}
                      className="rounded-none border border-line-strong px-5 py-3 sb-meta font-semibold tracking-[0.12em] text-ink uppercase hover:border-ink"
                    >
                      {lang === "uk" ? "Скасувати" : "Cancel"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          );
        })}
      </div>

      {editingType && editingType !== "courier" && (
        <NovaPoshtaMapModal
          open={mapModalOpen}
          lang={lang}
          cityName={cityName}
          cityRef={cityRef}
          deliveryType={editingType}
          selectedRef={warehouseRef}
          onClose={() => setMapModalOpen(false)}
          onConfirm={(wh) => {
            setWarehouseName(wh.description);
            setWarehouseRef(wh.ref);
            setErrorMsg("");
          }}
        />
      )}
    </div>
  );
}
