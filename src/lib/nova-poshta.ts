import { execFile } from "node:child_process";
import crypto from "node:crypto";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const NOVA_POSHTA_TIMEOUT_MS = 10_000;

/**
 * Thrown when a state-mutating Nova Poshta request (or pre-retry reconciliation)
 * ends with an unknown outcome (timeout, connection drop, 5xx), so a blind retry
 * could create a duplicate ТТН. Callers must NOT blindly retry.
 */
export class NovaPoshtaAmbiguousOutcomeError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "NovaPoshtaAmbiguousOutcomeError";
  }
}

function isAmbiguousTransportError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as {
    name?: string;
    message?: string;
    code?: string | number;
    killed?: boolean;
    signal?: string;
    cause?: { code?: string; name?: string };
  };
  if (e.name === "TimeoutError" || e.name === "AbortError") return true;
  if (e.killed || e.signal === "SIGTERM") return true;
  if (e.code === 28 || e.code === 52 || e.code === 56) return true; // curl timeout / network drop
  const code = String(e.code ?? e.cause?.code ?? "");
  if (
    code === "ETIMEDOUT" ||
    code === "ECONNRESET" ||
    code === "EPIPE" ||
    code.startsWith("UND_ERR_")
  ) {
    return true;
  }
  const msg = String(e.message ?? "");
  if (/Nova Poshta HTTP 5\d\d/.test(msg) || /timeout|aborted|socket hang up/i.test(msg)) {
    return true;
  }
  return false;
}

async function postNovaPoshtaJson<T>(
  body: Record<string, unknown>,
  timeoutMs = NOVA_POSHTA_TIMEOUT_MS
): Promise<T> {
  const jsonBody = JSON.stringify(body);
  try {
    const res = await fetch("https://api.novaposhta.ua/v2.0/json/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: jsonBody,
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) {
      throw new Error(`Nova Poshta HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } catch (err) {
    // On macOS dev machines with a system-trusted proxy CA, Node's undici may fail
    // with SELF_SIGNED_CERT_IN_CHAIN while macOS curl validates against System Keychain.
    const causeCode =
      err && typeof err === "object" && "cause" in err
        ? (err as { cause?: { code?: string } }).cause?.code
        : undefined;
    if (
      process.env.NODE_ENV !== "production" &&
      causeCode === "SELF_SIGNED_CERT_IN_CHAIN"
    ) {
      const maxSeconds = String(Math.max(1, Math.ceil(timeoutMs / 1000)));
      const { stdout } = await execFileAsync(
        "curl",
        [
          "-sS",
          "--connect-timeout",
          maxSeconds,
          "--max-time",
          maxSeconds,
          "-X",
          "POST",
          "https://api.novaposhta.ua/v2.0/json/",
          "-H",
          "Content-Type: application/json",
          "-d",
          jsonBody,
        ],
        { maxBuffer: 4 * 1024 * 1024, timeout: timeoutMs + 2_000 }
      );
      return JSON.parse(stdout) as T;
    }
    throw err;
  }
}

export interface CreateWaybillInput {
  orderNumber: string;
  recipientName: string;
  recipientPhone: string;
  deliveryType?: "branch" | "locker" | "courier";
  cityName: string;
  cityRef?: string | null;
  warehouseName: string;
  warehouseRef?: string | null;
  streetRef?: string | null;
  buildingNumber?: string | null;
  flat?: string | null;
  weightKg?: number;
  declaredValueUah: number;
  codAmountUah?: number;
  description?: string;
}

export interface CreateWaybillResult {
  mode: "live" | "mock";
  trackingNumber: string;
  npDocumentRef: string;
  labelPdfUrl: string;
  rawPayload: Record<string, unknown>;
}

export interface NovaPoshtaCityOption {
  ref: string;
  name: string;
  area: string;
  settlementType: string;
}

export interface NovaPoshtaWarehouseSchedule {
  weekdays?: string;
  saturday?: string;
  sunday?: string;
}

export interface NovaPoshtaWarehouseOption {
  ref: string;
  number: string;
  description: string;
  shortAddress: string;
  isPostomat: boolean;
  latitude?: number | null;
  longitude?: number | null;
  schedule?: NovaPoshtaWarehouseSchedule | null;
}

export interface NovaPoshtaStreetOption {
  ref: string;
  name: string;
  streetsType: string;
  fullName: string;
}

const FALLBACK_CITIES: NovaPoshtaCityOption[] = [
  { ref: "8d5a980d-391c-11dd-90d9-001a92567626", name: "Київ", area: "Київська", settlementType: "місто" },
  { ref: "db5c88f5-391c-11dd-90d9-001a92567626", name: "Львів", area: "Львівська", settlementType: "місто" },
  { ref: "db5c88d0-391c-11dd-90d9-001a92567626", name: "Одеса", area: "Одеська", settlementType: "місто" },
  { ref: "db5c88f0-391c-11dd-90d9-001a92567626", name: "Дніпро", area: "Дніпропетровська", settlementType: "місто" },
  { ref: "db5c88e0-391c-11dd-90d9-001a92567626", name: "Харків", area: "Харківська", settlementType: "місто" },
  { ref: "db5c8904-391c-11dd-90d9-001a92567626", name: "Івано-Франківськ", area: "Івано-Франківська", settlementType: "місто" },
  { ref: "db5c8902-391c-11dd-90d9-001a92567626", name: "Тернопіль", area: "Тернопільська", settlementType: "місто" },
  { ref: "db5c88de-391c-11dd-90d9-001a92567626", name: "Вінниця", area: "Вінницька", settlementType: "місто" },
];

export async function searchNovaPoshtaCities(
  query: string
): Promise<{ mode: "live" | "fallback"; cities: NovaPoshtaCityOption[] }> {
  const q = query.trim();
  const apiKey = process.env.NOVA_POSHTA_API_KEY;

  if (!apiKey) {
    const lower = q.toLowerCase();
    return {
      mode: "fallback",
      cities: lower
        ? FALLBACK_CITIES.filter((c) => c.name.toLowerCase().includes(lower))
        : FALLBACK_CITIES,
    };
  }

  try {
    const payload = await postNovaPoshtaJson<{
      success?: boolean;
      data?: Array<{
        Ref: string;
        Description: string;
        AreaDescription?: string;
        SettlementTypeDescription?: string;
      }>;
    }>({
      apiKey,
      modelName: "Address",
      calledMethod: "getCities",
      methodProperties: {
        FindByString: q,
        Limit: "15",
        Page: "1",
      },
    });

    if (!payload.success || !Array.isArray(payload.data)) {
      throw new Error("Nova Poshta getCities failed");
    }

    return {
      mode: "live",
      cities: payload.data.map((c) => ({
        ref: c.Ref,
        name: c.Description,
        area: c.AreaDescription ?? "",
        settlementType: c.SettlementTypeDescription ?? "",
      })),
    };
  } catch {
    const lower = q.toLowerCase();
    return {
      mode: "fallback",
      cities: lower
        ? FALLBACK_CITIES.filter((c) => c.name.toLowerCase().includes(lower))
        : FALLBACK_CITIES,
    };
  }
}

export async function searchNovaPoshtaWarehouses(input: {
  cityRef?: string;
  cityName?: string;
  query?: string;
  type: "branch" | "locker";
  limit?: number;
}): Promise<{ mode: "live" | "fallback"; warehouses: NovaPoshtaWarehouseOption[] }> {
  const apiKey = process.env.NOVA_POSHTA_API_KEY;
  const q = (input.query ?? "").trim();

  if (!apiKey) {
    const cityLabel = input.cityName || "Львів";
    const fallbackList: NovaPoshtaWarehouseOption[] =
      input.type === "locker"
        ? [
            {
              ref: "mock-locker-1",
              number: "1042",
              description: `Поштомат "Нова Пошта" №1042 (${cityLabel})`,
              shortAddress: cityLabel,
              isPostomat: true,
            },
            {
              ref: "mock-locker-2",
              number: "2085",
              description: `Поштомат "Нова Пошта" №2085 (${cityLabel})`,
              shortAddress: cityLabel,
              isPostomat: true,
            },
          ]
        : [
            {
              ref: "mock-branch-1",
              number: "1",
              description: `Відділення №1 (${cityLabel})`,
              shortAddress: cityLabel,
              isPostomat: false,
            },
            {
              ref: "mock-branch-2",
              number: "12",
              description: `Відділення №12 (${cityLabel})`,
              shortAddress: cityLabel,
              isPostomat: false,
            },
          ];
    return { mode: "fallback", warehouses: fallbackList };
  }

  // Nova Poshta Postomat TypeOfWarehouseRef
  const POSTOMAT_TYPE_REF = "f9316480-5f2d-425d-bc2c-ac7cd29decf0";

  const limit = Math.min(Math.max(input.limit ?? 50, 10), 250);
  // In big cities Nova Poshta returns many postomats interleaved with branches;
  // fetch a larger batch for branches so after filtering out postomats we still
  // have a full, numerically sorted list (#1, #2, #3, #4, #5...).
  const fetchLimit =
    input.type === "branch" ? Math.min(Math.max(limit * 5, 250), 500) : limit;

  try {
    const payload = await postNovaPoshtaJson<{
      success?: boolean;
      data?: Array<{
        Ref: string;
        Number?: string;
        Description: string;
        ShortAddress?: string;
        CategoryOfWarehouse?: string;
        TypeOfWarehouse?: string;
        Latitude?: string | number;
        Longitude?: string | number;
        Schedule?: {
          Monday?: string;
          Tuesday?: string;
          Wednesday?: string;
          Thursday?: string;
          Friday?: string;
          Saturday?: string;
          Sunday?: string;
        };
      }>;
    }>({
      apiKey,
      modelName: "Address",
      calledMethod: "getWarehouses",
      methodProperties: {
        ...(input.cityRef
          ? { CityRef: input.cityRef }
          : input.cityName
            ? { CityName: input.cityName }
            : {}),
        ...(q ? { FindByString: q } : {}),
        ...(input.type === "locker"
          ? { TypeOfWarehouseRef: POSTOMAT_TYPE_REF }
          : {}),
        Limit: String(fetchLimit),
        Page: "1",
      },
    });

    if (!payload.success || !Array.isArray(payload.data)) {
      throw new Error("Nova Poshta getWarehouses failed");
    }

    const filtered = payload.data
      .map((w) => {
        const isPostomat =
          w.CategoryOfWarehouse === "Postomat" ||
          w.TypeOfWarehouse === POSTOMAT_TYPE_REF ||
          w.Description.toLowerCase().includes("поштомат");
        const lat =
          w.Latitude !== undefined && w.Latitude !== null && String(w.Latitude).trim() !== ""
            ? Number(w.Latitude)
            : null;
        const lng =
          w.Longitude !== undefined && w.Longitude !== null && String(w.Longitude).trim() !== ""
            ? Number(w.Longitude)
            : null;
        const schedule: NovaPoshtaWarehouseSchedule | null = w.Schedule
          ? {
              weekdays: w.Schedule.Monday || w.Schedule.Tuesday || undefined,
              saturday: w.Schedule.Saturday || undefined,
              sunday: w.Schedule.Sunday || undefined,
            }
          : null;
        return {
          ref: w.Ref,
          number: w.Number ?? "",
          description: w.Description,
          shortAddress: w.ShortAddress ?? "",
          isPostomat,
          latitude: lat !== null && Number.isFinite(lat) ? lat : null,
          longitude: lng !== null && Number.isFinite(lng) ? lng : null,
          schedule,
        };
      })
      .filter((w) => (input.type === "locker" ? w.isPostomat : !w.isPostomat))
      .sort((a, b) => {
        const na = Number.parseInt(a.number, 10);
        const nb = Number.parseInt(b.number, 10);
        if (Number.isFinite(na) && Number.isFinite(nb) && na !== nb) {
          return na - nb;
        }
        return a.description.localeCompare(b.description, "uk");
      })
      .slice(0, limit);

    return { mode: "live", warehouses: filtered };
  } catch {
    return { mode: "fallback", warehouses: [] };
  }
}

export async function searchNovaPoshtaStreets(input: {
  cityRef?: string;
  cityName?: string;
  query: string;
}): Promise<{ mode: "live" | "fallback"; streets: NovaPoshtaStreetOption[] }> {
  const apiKey = process.env.NOVA_POSHTA_API_KEY?.trim();
  const q = input.query
    .trim()
    .replace(/^(вул\.?|просп\.?|пр-т\.?|пл\.?|б-р\.?|бульв\.?|пров\.?|ул\.?)\s*/i, "")
    .trim();

  if (!apiKey || q.length < 2) {
    return { mode: apiKey ? "live" : "fallback", streets: [] };
  }

  let resolvedCityRef = input.cityRef?.trim() || "";
  if (!resolvedCityRef && input.cityName?.trim()) {
    const citySearch = await searchNovaPoshtaCities(input.cityName);
    resolvedCityRef = citySearch.cities[0]?.ref ?? "";
  }
  if (!resolvedCityRef) {
    return { mode: "live", streets: [] };
  }

  try {
    const res = await postNovaPoshtaJson<{
      success?: boolean;
      data?: Array<{
        Ref?: string;
        Description?: string;
        StreetsType?: string;
      }>;
    }>({
      apiKey,
      modelName: "Address",
      calledMethod: "getStreet",
      methodProperties: {
        CityRef: resolvedCityRef,
        FindByString: q,
        Limit: "20",
        Page: "1",
      },
    });

    if (!res.success || !Array.isArray(res.data)) {
      return { mode: "live", streets: [] };
    }

    const streets: NovaPoshtaStreetOption[] = res.data
      .filter((s): s is { Ref: string; Description: string; StreetsType?: string } =>
        Boolean(s.Ref && s.Description)
      )
      .map((s) => {
        const stType = (s.StreetsType ?? "вул.").trim();
        return {
          ref: s.Ref,
          name: s.Description,
          streetsType: stType,
          fullName: `${stType} ${s.Description}`.trim(),
        };
      });

    return { mode: "live", streets };
  } catch {
    return { mode: "fallback", streets: [] };
  }
}

export function getNovaPoshtaMode(): "live" | "mock" {
  const forced = (process.env.NOVA_POSHTA_MODE || "").toLowerCase();
  if (forced === "mock") return "mock";
  if (
    process.env.NOVA_POSHTA_API_KEY &&
    process.env.NOVA_POSHTA_SENDER_REF &&
    process.env.NOVA_POSHTA_SENDER_CONTACT_REF &&
    process.env.NOVA_POSHTA_SENDER_CITY_REF &&
    process.env.NOVA_POSHTA_SENDER_ADDRESS_REF
  ) {
    return "live";
  }
  return "mock";
}

function generateMockTrackingNumber(): string {
  const digits = Array.from({ length: 10 }, () =>
    Math.floor(Math.random() * 10)
  ).join("");
  return `2045${digits}`;
}

function toNovaPoshtaCyrillic(raw: string, fallback: string): string {
  const map: Array<[RegExp, string]> = [
    [/shch/gi, "щ"],
    [/zh/gi, "ж"],
    [/kh/gi, "х"],
    [/ts/gi, "ц"],
    [/ch/gi, "ч"],
    [/sh/gi, "ш"],
    [/yu|iu/gi, "ю"],
    [/ya|ia/gi, "я"],
    [/ye|ie/gi, "є"],
    [/yi/gi, "ї"],
    [/a/gi, "а"],
    [/b/gi, "б"],
    [/v|w/gi, "в"],
    [/g/gi, "г"],
    [/d/gi, "д"],
    [/e/gi, "е"],
    [/z/gi, "з"],
    [/y/gi, "и"],
    [/i/gi, "і"],
    [/j/gi, "й"],
    [/k|c|q/gi, "к"],
    [/l/gi, "л"],
    [/m/gi, "м"],
    [/n/gi, "н"],
    [/o/gi, "о"],
    [/p/gi, "п"],
    [/r/gi, "р"],
    [/s/gi, "с"],
    [/t/gi, "т"],
    [/u/gi, "у"],
    [/f/gi, "ф"],
    [/h/gi, "г"],
    [/x/gi, "кс"],
  ];
  let out = raw.trim();
  if (/[a-z]/i.test(out)) {
    for (const [re, rep] of map) {
      out = out.replace(re, rep);
    }
  }
  out = out.replace(/[^А-Яа-яІіЇїЄєҐґ'\-\s]/g, "").trim();
  if (!out) return fallback;
  return out.charAt(0).toUpperCase() + out.slice(1);
}

function normalizeCityQuery(raw: string): string {
  return raw
    .trim()
    .replace(/^(м\.|г\.|с\.|смт\.?)\s*/i, "")
    .trim();
}

function parseStreetAddress(raw: string): {
  streetQuery: string;
  building: string;
  flat: string;
} {
  let cleaned = raw
    .trim()
    .replace(/^(вул\.?|просп\.?|пр-т\.?|пл\.?|б-р\.?|бульв\.?|пров\.?|ул\.?)\s*/i, "")
    .trim();

  let flat = "";
  const flatMatch = cleaned.match(/(?:кв\.?|apt\.?)\s*([0-9]+[а-яa-z]?)/i);
  if (flatMatch) {
    flat = flatMatch[1];
    cleaned = cleaned.replace(flatMatch[0], "").trim();
  }

  let building = "1";
  const bldMatch = cleaned.match(/(?:буд\.?|д\.?)?\s*([0-9]+[а-яa-z/0-9-]*)\s*,?\s*$/i);
  if (bldMatch) {
    building = bldMatch[1];
    cleaned = cleaned.slice(0, bldMatch.index).replace(/,\s*$/, "").trim();
  }

  return {
    streetQuery: cleaned || raw.trim(),
    building,
    flat,
  };
}

export async function createNovaPoshtaWaybill(
  input: CreateWaybillInput
): Promise<CreateWaybillResult> {
  const mode = getNovaPoshtaMode();

  if (mode === "mock") {
    const trackingNumber = generateMockTrackingNumber();
    const npDocumentRef = crypto.randomUUID();
    return {
      mode: "mock",
      trackingNumber,
      npDocumentRef,
      labelPdfUrl: `/api/admin/orders/${encodeURIComponent(input.orderNumber)}/shipment?preview=${trackingNumber}`,
      rawPayload: {
        mock: true,
        orderNumber: input.orderNumber,
        trackingNumber,
        recipientName: input.recipientName,
        cityName: input.cityName,
        warehouseName: input.warehouseName,
        declaredValueUah: input.declaredValueUah,
        codAmountUah: input.codAmountUah ?? 0,
        createdAt: new Date().toISOString(),
      },
    };
  }

  const apiKey = process.env.NOVA_POSHTA_API_KEY!;
  const cleanPhone = input.recipientPhone.replace(/[^\d]/g, "");
  const normalizedPhone = cleanPhone.startsWith("380")
    ? cleanPhone
    : cleanPhone.startsWith("0")
      ? `38${cleanPhone}`
      : cleanPhone;

  const nameParts = input.recipientName.trim().split(/\s+/).filter(Boolean);
  const firstName = toNovaPoshtaCyrillic(nameParts[0] || "", "Отримувач");
  const lastName = toNovaPoshtaCyrillic(
    nameParts.slice(1).join(" ") || "",
    "Клієнт"
  );

  // Resolve cityRef automatically (stripping "м. "/"с. " prefixes if user typed them)
  let resolvedCityRef = input.cityRef || "";
  const cleanCity = normalizeCityQuery(input.cityName || "");
  if (!resolvedCityRef && cleanCity) {
    const cityRes = await searchNovaPoshtaCities(cleanCity);
    resolvedCityRef =
      cityRes.cities.find(
        (c) => c.name.toLowerCase() === cleanCity.toLowerCase()
      )?.ref ??
      cityRes.cities[0]?.ref ??
      "";
  }

  const isCourier = input.deliveryType === "courier";
  let resolvedWarehouseRef = input.warehouseRef || "";
  let isPostomat =
    input.deliveryType === "locker" ||
    input.warehouseName.toLowerCase().includes("поштомат");

  if (!isCourier && !resolvedWarehouseRef && resolvedCityRef) {
    const whRes = await searchNovaPoshtaWarehouses({
      cityRef: resolvedCityRef,
      cityName: cleanCity,
      query: input.warehouseName,
      type: isPostomat ? "locker" : "branch",
    });
    const matched = whRes.warehouses[0];
    if (matched) {
      resolvedWarehouseRef = matched.ref;
      isPostomat = matched.isPostomat;
    } else {
      const anyRes = await searchNovaPoshtaWarehouses({
        cityRef: resolvedCityRef,
        cityName: cleanCity,
        query: "",
        type: "branch",
      });
      if (anyRes.warehouses[0]) {
        resolvedWarehouseRef = anyRes.warehouses[0].ref;
        isPostomat = anyRes.warehouses[0].isPostomat;
      }
    }
  }

  // Step 1: Create/find PrivatePerson Recipient counterparty & contact person
  const recipientRes = await postNovaPoshtaJson<{
    success?: boolean;
    errors?: string[];
    data?: Array<{
      Ref?: string;
      ContactPerson?: { data?: Array<{ Ref?: string }> };
    }>;
  }>({
    apiKey,
    modelName: "Counterparty",
    calledMethod: "save",
    methodProperties: {
      FirstName: firstName,
      LastName: lastName,
      MiddleName: "",
      Phone: normalizedPhone,
      Email: "",
      CounterpartyType: "PrivatePerson",
      CounterpartyProperty: "Recipient",
    },
  });

  const recipientRef = recipientRes.data?.[0]?.Ref;
  const contactRecipientRef =
    recipientRes.data?.[0]?.ContactPerson?.data?.[0]?.Ref;

  if (!recipientRes.success || !recipientRef || !contactRecipientRef) {
    throw new Error(
      `Nova Poshta Recipient error: ${(recipientRes.errors ?? ["Missing recipient Ref"]).join("; ")}`
    );
  }

  // Step 1B: For Courier ("WarehouseDoors"), resolve street & save door address for recipient
  let serviceType: "WarehouseWarehouse" | "WarehouseDoors" = "WarehouseWarehouse";
  if (isCourier && resolvedCityRef) {
    serviceType = "WarehouseDoors";
    let streetRef = input.streetRef?.trim() || undefined;
    let building = input.buildingNumber?.trim() || "";
    let flat = input.flat?.trim() || "";

    if (!streetRef || !building) {
      const parsed = parseStreetAddress(input.warehouseName);
      if (!building) building = parsed.building;
      if (!flat) flat = parsed.flat;
      if (!streetRef) {
        const streetRes = await postNovaPoshtaJson<{
          success?: boolean;
          data?: Array<{ Ref?: string; Description?: string }>;
        }>({
          apiKey,
          modelName: "Address",
          calledMethod: "getStreet",
          methodProperties: {
            CityRef: resolvedCityRef,
            FindByString: parsed.streetQuery,
            Limit: "10",
            Page: "1",
          },
        });
        streetRef = streetRes.data?.[0]?.Ref;
        if (!streetRef) {
          throw new Error(
            `Nova Poshta street not found in ${cleanCity}: "${parsed.streetQuery}"`
          );
        }
      }
    }

    const saveAddrRes = await postNovaPoshtaJson<{
      success?: boolean;
      errors?: string[];
      data?: Array<{ Ref?: string }>;
    }>({
      apiKey,
      modelName: "Address",
      calledMethod: "save",
      methodProperties: {
        CounterpartyRef: recipientRef,
        StreetRef: streetRef,
        BuildingNumber: building,
        Flat: flat,
        Note: input.warehouseName,
      },
    });
    const addrRef = saveAddrRes.data?.[0]?.Ref;
    if (!saveAddrRes.success || !addrRef) {
      throw new Error(
        `Nova Poshta courier address error: ${(saveAddrRes.errors ?? ["Failed to save street address"]).join("; ")}`
      );
    }
    resolvedWarehouseRef = addrRef;
  }

  // Format today's date as DD.MM.YYYY for Nova Poshta
  const now = new Date();
  const dateTime = formatNpDate(now);
  const weight = input.weightKg ?? 0.5;

  // Step 2: Create InternetDocument (ТТН)
  let payload: {
    success?: boolean;
    errors?: string[];
    data?: Array<{ Ref?: string; IntDocNumber?: string }>;
  };

  try {
    payload = await postNovaPoshtaJson<{
      success?: boolean;
      errors?: string[];
      data?: Array<{ Ref?: string; IntDocNumber?: string }>;
    }>({
      apiKey,
      modelName: "InternetDocument",
      calledMethod: "save",
      methodProperties: {
        PayerType: input.declaredValueUah >= 2000 ? "Sender" : "Recipient",
        PaymentMethod: "Cash",
        DateTime: dateTime,
        CargoType: "Parcel",
        Weight: String(weight),
        ServiceType: serviceType,
        SeatsAmount: "1",
        Description:
          input.description || `Косметика Sophie Bilynska (${input.orderNumber})`,
        InfoRegClientBarcodes: input.orderNumber,
        Cost: String(Math.max(200, Math.round(input.declaredValueUah))),
        CitySender: process.env.NOVA_POSHTA_SENDER_CITY_REF,
        Sender: process.env.NOVA_POSHTA_SENDER_REF,
        SenderAddress: process.env.NOVA_POSHTA_SENDER_ADDRESS_REF,
        ContactSender: process.env.NOVA_POSHTA_SENDER_CONTACT_REF,
        SendersPhone: process.env.NOVA_POSHTA_SENDER_PHONE || "380631790642",
        CityRecipient: resolvedCityRef,
        Recipient: recipientRef,
        RecipientAddress: resolvedWarehouseRef,
        ContactRecipient: contactRecipientRef,
        RecipientsPhone: normalizedPhone,
        ...(isPostomat
          ? {
              OptionsSeat: [
                {
                  volumetricVolume: "0.003",
                  volumetricWidth: "15",
                  volumetricLength: "20",
                  volumetricHeight: "10",
                  weight: String(weight),
                },
              ],
            }
          : {}),
        ...(input.codAmountUah && input.codAmountUah > 0
          ? {
              BackwardDeliveryData: [
                {
                  PayerType: "Recipient",
                  CargoType: "Money",
                  RedeliveryString: String(Math.round(input.codAmountUah)),
                },
              ],
            }
          : {}),
      },
    });
  } catch (err) {
    if (isAmbiguousTransportError(err)) {
      // Response was lost/timed out after sending InternetDocument.save.
      // Try reconciling once before escalating to manual review to prevent duplicate ТТН.
      try {
        const existing = await findNovaPoshtaWaybillByOrderNumber(input.orderNumber);
        if (existing) {
          return existing;
        }
      } catch {
        // Reconciliation also failed — fall through to ambiguous outcome error.
      }
      throw new NovaPoshtaAmbiguousOutcomeError(
        `Nova Poshta InternetDocument.save outcome unknown for ${input.orderNumber} (${err instanceof Error ? err.message : String(err)})`,
        { cause: err }
      );
    }
    throw err;
  }

  if (!payload.success || !payload.data?.[0]?.IntDocNumber) {
    throw new Error(
      `Nova Poshta API error: ${(payload.errors ?? ["Unknown error"]).join("; ")}`
    );
  }

  const doc = payload.data[0];
  const trackingNumber = doc.IntDocNumber!;
  const npDocumentRef = doc.Ref ?? crypto.randomUUID();
  const labelPdfUrl = `/api/admin/orders/${encodeURIComponent(input.orderNumber)}/shipment/label?ttn=${encodeURIComponent(trackingNumber)}`;

  return {
    mode: "live",
    trackingNumber,
    npDocumentRef,
    labelPdfUrl,
    rawPayload: payload as Record<string, unknown>,
  };
}

function formatNpDate(date: Date): string {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
}

/**
 * Queries Nova Poshta for an already-created ТТН matching `orderNumber` via
 * `InfoRegClientBarcodes`. Used before retrying ТТН creation or after a timeout
 * so we never create duplicate waybills. Throws `NovaPoshtaAmbiguousOutcomeError`
 * if reconciliation itself fails.
 */
export async function findNovaPoshtaWaybillByOrderNumber(
  orderNumber: string
): Promise<CreateWaybillResult | null> {
  if (getNovaPoshtaMode() !== "live") return null;

  const apiKey = process.env.NOVA_POSHTA_API_KEY!;
  const now = new Date();
  const from = new Date(now.getTime() - 24 * 60 * 60_000);
  const target = orderNumber.trim().toUpperCase();

  let res: {
    success?: boolean;
    errors?: string[];
    data?: Array<{
      Ref?: string;
      IntDocNumber?: string;
      InfoRegClientBarcodes?: string;
    }>;
  };

  try {
    res = await postNovaPoshtaJson({
      apiKey,
      modelName: "InternetDocument",
      calledMethod: "getDocumentList",
      methodProperties: {
        DateTimeFrom: formatNpDate(from),
        DateTimeTo: formatNpDate(now),
        GetFullList: "1",
      },
    });
  } catch (err) {
    throw new NovaPoshtaAmbiguousOutcomeError(
      `Nova Poshta reconciliation failed for ${orderNumber}: ${err instanceof Error ? err.message : String(err)}`,
      { cause: err }
    );
  }

  if (!res.success || !Array.isArray(res.data)) {
    throw new NovaPoshtaAmbiguousOutcomeError(
      `Nova Poshta reconciliation unsuccessful for ${orderNumber}: ${(res.errors ?? ["Unknown error"]).join("; ")}`
    );
  }

  const matched = res.data.find(
    (d) =>
      d.IntDocNumber &&
      (d.InfoRegClientBarcodes ?? "").trim().toUpperCase() === target
  );

  if (!matched?.IntDocNumber) {
    return null;
  }

  const trackingNumber = matched.IntDocNumber;
  return {
    mode: "live",
    trackingNumber,
    npDocumentRef: matched.Ref ?? crypto.randomUUID(),
    labelPdfUrl: `/api/admin/orders/${encodeURIComponent(orderNumber)}/shipment/label?ttn=${encodeURIComponent(trackingNumber)}`,
    rawPayload: { reconciled: true, document: matched },
  };
}
