"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { Clock, List, LocateFixed, Map as MapIcon, MapPin, Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Lang } from "@/lib/format";

export interface MapWarehouseItem {
  ref: string;
  number: string;
  description: string;
  shortAddress?: string;
  latitude?: number | null;
  longitude?: number | null;
  schedule?: {
    weekdays?: string;
    saturday?: string;
    sunday?: string;
  } | null;
}

export function formatWarehouseSchedule(
  schedule: MapWarehouseItem["schedule"],
  lang: Lang
): Array<{ label: string; hours: string }> {
  if (!schedule) return [];
  const rows: Array<{ label: string; hours: string }> = [];
  if (schedule.weekdays) {
    rows.push({
      label: lang === "uk" ? "Пн–Пт" : "Mon–Fri",
      hours: schedule.weekdays,
    });
  }
  if (schedule.saturday && schedule.sunday && schedule.saturday === schedule.sunday) {
    rows.push({
      label: lang === "uk" ? "Сб–Нд" : "Sat–Sun",
      hours: schedule.saturday,
    });
  } else {
    if (schedule.saturday) {
      rows.push({
        label: lang === "uk" ? "Сб" : "Sat",
        hours: schedule.saturday,
      });
    }
    if (schedule.sunday) {
      rows.push({
        label: lang === "uk" ? "Нд" : "Sun",
        hours: schedule.sunday,
      });
    }
  }
  return rows;
}

function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatDistance(meters: number, lang: Lang): string {
  if (meters < 1000) {
    return lang === "uk" ? `${Math.round(meters)} м` : `${Math.round(meters)} m`;
  }
  const km = (meters / 1000).toFixed(1);
  return lang === "uk" ? `${km} км` : `${km} km`;
}

interface NovaPoshtaMapModalProps {
  open: boolean;
  lang: Lang;
  cityName: string;
  cityRef: string | null;
  deliveryType: "branch" | "locker";
  selectedRef: string | null;
  onClose: () => void;
  onConfirm: (warehouse: MapWarehouseItem) => void;
}

export function NovaPoshtaMapModal({
  open,
  lang,
  cityName,
  cityRef,
  deliveryType,
  selectedRef,
  onClose,
  onConfirm,
}: NovaPoshtaMapModalProps) {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<MapWarehouseItem[]>([]);
  // Which request the current list answers; `loading` is derived from it below
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [openSession, setOpenSession] = useState(0);
  const [activeItem, setActiveItem] = useState<MapWarehouseItem | null>(null);
  const [mobileTab, setMobileTab] = useState<"map" | "list">("map");
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState("");

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<import("maplibre-gl").Map | null>(null);
  const markersRef = useRef<import("maplibre-gl").Marker[]>([]);
  const userMarkerRef = useRef<import("maplibre-gl").Marker | null>(null);
  const maplibreRef = useRef<typeof import("maplibre-gl") | null>(null);
  const [mapReady, setMapReady] = useState(false);

  // Lock body scroll & Escape close
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  // Open / close transitions adjust state during render; DOM + map cleanup stays in an effect
  const [prevOpen, setPrevOpen] = useState(open);
  if (prevOpen !== open) {
    setPrevOpen(open);
    if (open) {
      setOpenSession((n) => n + 1);
    } else {
      setMapReady(false);
      setGeoError("");
      setQuery("");
    }
  }

  const requestKey = open
    ? JSON.stringify([openSession, cityRef, cityName.trim(), deliveryType, query.trim(), selectedRef])
    : null;
  const loading = requestKey !== null && loadedKey !== requestKey;

  // Fetch warehouses (up to 200 with coordinates) when modal opens or query changes
  useEffect(() => {
    if (requestKey === null) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      const params = new URLSearchParams({
        type: deliveryType,
        limit: "150",
        ...(cityRef ? { cityRef } : {}),
        ...(cityName.trim() ? { cityName: cityName.trim() } : {}),
        ...(query.trim() ? { q: query.trim() } : {}),
      });
      fetch(`/api/delivery/nova-poshta/warehouses?${params.toString()}`, {
        signal: ctrl.signal,
      })
        .then((r) => (r.ok ? r.json() : { warehouses: [] }))
        .then((data: { warehouses?: MapWarehouseItem[] }) => {
          const list = data.warehouses ?? [];
          setItems(list);
          setActiveItem((prev) => {
            if (prev && list.some((w) => w.ref === prev.ref)) return prev;
            if (selectedRef) {
              const matched = list.find((w) => w.ref === selectedRef);
              if (matched) return matched;
            }
            return list[0] ?? null;
          });
        })
        .catch(() => {})
        .finally(() => {
          if (!ctrl.signal.aborted) setLoadedKey(requestKey);
        });
    }, query.trim() ? 240 : 0);

    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
    // requestKey already changes whenever any of the other inputs change
  }, [requestKey, cityRef, cityName, deliveryType, query, selectedRef]);

  const sortedItems = useMemo(() => {
    if (!userCoords) {
      return items.map((w) => ({ item: w, distanceMeters: null as number | null }));
    }
    return items
      .map((w) => {
        const dist =
          typeof w.latitude === "number" &&
          typeof w.longitude === "number" &&
          w.latitude !== 0 &&
          w.longitude !== 0
            ? haversineMeters(userCoords.lat, userCoords.lng, w.latitude, w.longitude)
            : null;
        return { item: w, distanceMeters: dist };
      })
      .sort((a, b) => {
        if (a.distanceMeters !== null && b.distanceMeters !== null) {
          return a.distanceMeters - b.distanceMeters;
        }
        if (a.distanceMeters !== null) return -1;
        if (b.distanceMeters !== null) return 1;
        return 0;
      });
  }, [items, userCoords]);

  const itemsWithCoords = useMemo(
    () =>
      items.filter(
        (w): w is MapWarehouseItem & { latitude: number; longitude: number } =>
          typeof w.latitude === "number" &&
          typeof w.longitude === "number" &&
          w.latitude !== 0 &&
          w.longitude !== 0
      ),
    [items]
  );

  const handleLocateMe = () => {
    setGeoError("");
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoError(
        lang === "uk"
          ? "Ваш браузер не підтримує геолокацію"
          : "Geolocation is not supported by your browser"
      );
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setUserCoords(coords);
        setLocating(false);

        // Select nearest warehouse automatically if available
        let nearest: MapWarehouseItem | null = null;
        let minDist = Infinity;
        for (const wh of itemsWithCoords) {
          const d = haversineMeters(coords.lat, coords.lng, wh.latitude, wh.longitude);
          if (d < minDist) {
            minDist = d;
            nearest = wh;
          }
        }
        if (nearest) {
          setActiveItem(nearest);
        }

        if (mapInstanceRef.current) {
          mapInstanceRef.current.easeTo({
            center: [coords.lng, coords.lat],
            zoom: 15,
            duration: 450,
          });
        }
      },
      () => {
        setLocating(false);
        setGeoError(
          lang === "uk"
            ? "Доступ до геолокації заборонено. Дозвольте його в налаштуваннях браузера."
            : "Location access denied. Please enable it in browser settings."
        );
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  };

  // Initialize MapLibre GL + OpenFreeMap Positron (clean, zero clutter, 100% free)
  useEffect(() => {
    if (!open || !mapContainerRef.current) return;
    let cancelled = false;

    void import("maplibre-gl").then((maplibregl) => {
      if (cancelled || !mapContainerRef.current) return;
      maplibreRef.current = maplibregl;
      // MapLibre 6 derives its worker URL from its own module URL at runtime, which breaks once
      // the bundler renames the file. A static `new URL(..., import.meta.url)` lets the bundler
      // emit the worker and hand us its real (hashed) URL.
      maplibregl.setWorkerUrl(
        new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString()
      );

      if (!mapInstanceRef.current) {
        const map = new maplibregl.Map({
          container: mapContainerRef.current,
          style: {
            version: 8,
            sources: {
              esri: {
                type: "raster",
                tiles: [
                  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
                ],
                tileSize: 256,
                attribution: "&copy; Esri, HERE, Garmin, OpenStreetMap",
                maxzoom: 19,
              },
            },
            layers: [
              {
                id: "esri-streets",
                type: "raster",
                source: "esri",
                paint: {
                  "raster-saturation": -0.35,
                  "raster-brightness-min": 0.05,
                  "raster-contrast": -0.05,
                },
              },
            ],
          },
          center: [24.0297, 49.8397],
          zoom: 12,
          attributionControl: { compact: true },
        });

        map.on("load", () => {
          map.resize();
        });

        map.addControl(
          new maplibregl.NavigationControl({ showCompass: false }),
          "top-right"
        );

        mapInstanceRef.current = map;
        setMapReady(true);
      }

      setTimeout(() => {
        mapInstanceRef.current?.resize();
      }, 120);
    });

    return () => {
      cancelled = true;
    };
  }, [open]);

  // Destroy map when modal closes
  useEffect(() => {
    if (open) return;
    for (const m of markersRef.current) m.remove();
    markersRef.current = [];
    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }
  }, [open]);

  // Render user's blue geolocation dot on the map
  useEffect(() => {
    const maplibregl = maplibreRef.current;
    const map = mapInstanceRef.current;
    if (!open || !mapReady || !maplibregl || !map) return;

    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }
    if (!userCoords) return;

    const el = document.createElement("div");
    el.style.width = "18px";
    el.style.height = "18px";
    el.style.borderRadius = "9999px";
    el.style.background = "var(--sb-aqua-dark)";
    el.style.border = "3px solid var(--sb-white)";
    el.style.boxShadow = "0 0 0 6px rgba(36,115,139,0.28)";

    userMarkerRef.current = new maplibregl.Marker({ element: el })
      .setLngLat([userCoords.lng, userCoords.lat])
      .addTo(map);
  }, [open, mapReady, userCoords]);

  // Resize MapLibre canvas when switching back to Map tab on mobile
  useEffect(() => {
    if (open && mobileTab === "map") {
      setTimeout(() => {
        mapInstanceRef.current?.resize();
      }, 60);
    }
  }, [open, mobileTab]);

  // Render markers & pan/fit bounds when items or activeItem change
  useEffect(() => {
    const maplibregl = maplibreRef.current;
    const map = mapInstanceRef.current;
    if (!open || !mapReady || !maplibregl || !map) return;

    for (const m of markersRef.current) m.remove();
    markersRef.current = [];

    if (itemsWithCoords.length === 0) return;

    const bounds = new maplibregl.LngLatBounds();
    for (const wh of itemsWithCoords) {
      const isSelected = activeItem?.ref === wh.ref;
      const size = isSelected ? 30 : 22;

      const el = document.createElement("button");
      el.type = "button";
      el.ariaLabel = wh.description;
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      el.style.borderRadius = "9999px";
      el.style.cursor = "pointer";
      el.style.display = "flex";
      el.style.alignItems = "center";
      el.style.justifyContent = "center";
      el.style.padding = "0";
      el.style.zIndex = isSelected ? "10" : "1";

      if (isSelected) {
        el.style.background = "var(--sb-aqua-dark)";
        el.style.border = "3px solid var(--sb-navy)";
        el.style.boxShadow = "0 4px 14px rgba(36,115,139,0.45)";
        el.innerHTML = `<span style="width:8px;height:8px;border-radius:9999px;background:var(--sb-white);display:block;"></span>`;
      } else {
        el.style.background = "var(--sb-navy)";
        el.style.border = "2px solid var(--sb-white)";
        el.style.boxShadow = "0 2px 6px rgba(15,25,34,0.3)";
        el.innerHTML = `<span style="width:6px;height:6px;border-radius:9999px;background:var(--sb-aqua-light);display:block;"></span>`;
      }

      el.addEventListener("click", (e) => {
        e.stopPropagation();
        setActiveItem(wh);
      });

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([wh.longitude, wh.latitude])
        .addTo(map);
      markersRef.current.push(marker);
      bounds.extend([wh.longitude, wh.latitude]);
    }

    if (
      activeItem &&
      typeof activeItem.latitude === "number" &&
      typeof activeItem.longitude === "number"
    ) {
      map.easeTo({
        center: [activeItem.longitude, activeItem.latitude],
        zoom: Math.max(map.getZoom(), 14),
        duration: 380,
      });
    } else if (!bounds.isEmpty()) {
      map.fitBounds(bounds, { padding: 48, maxZoom: 14, duration: 300 });
    }
  }, [open, mapReady, itemsWithCoords, activeItem]);

  if (!open || typeof document === "undefined") return null;

  const scheduleRows = formatWarehouseSchedule(activeItem?.schedule, lang);

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/55 p-0 backdrop-blur-[2px] lg:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={lang === "uk" ? "Точки самовивозу Нової Пошти" : "Nova Poshta Pickup Points"}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full flex-col bg-surface shadow-2xl lg:h-[90vh] lg:w-[95vw] lg:max-w-[1400px] lg:border lg:border-parchment-line">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-parchment-line px-4 py-3.5 lg:px-6">
          <div className="min-w-0">
            <h3 className="font-display text-(length:--sb-font-lead) font-bold text-ink lg:text-(length:--sb-font-card-title)">
              {deliveryType === "locker"
                ? lang === "uk"
                  ? "Поштомати Нової Пошти"
                  : "Nova Poshta Lockers"
                : lang === "uk"
                  ? "Відділення Нової Пошти"
                  : "Nova Poshta Branches"}
            </h3>
            <p className="sb-label text-muted">
              {cityName} · {items.length}{" "}
              {lang === "uk" ? "знайдено" : "found"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center border border-parchment-line text-ink transition-colors hover:border-ink"
            aria-label={lang === "uk" ? "Закрити карту" : "Close map"}
          >
            <X className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </div>

        {/* Mobile Search + List/Map Switcher */}
        <div className="space-y-2.5 border-b border-parchment-line p-3 lg:hidden">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              strokeWidth={1.7}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                lang === "uk"
                  ? "Введіть вулицю або номер…"
                  : "Search street or number…"
              }
              className="w-full rounded-none border border-parchment-line bg-parchment py-2.5 pl-9 pr-8 sb-body text-ink placeholder:text-muted focus:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sb-focus-ring)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-muted hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 divide-x divide-parchment-line border border-parchment-line">
            <button
              type="button"
              onClick={() => setMobileTab("map")}
              className={`flex items-center justify-center gap-1.5 py-2 sb-label font-semibold tracking-[0.08em] uppercase ${
                mobileTab === "map"
                  ? "bg-ink text-pearl"
                  : "bg-surface text-muted"
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              <span>{lang === "uk" ? "На мапі" : "Map"}</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileTab("list")}
              className={`flex items-center justify-center gap-1.5 py-2 sb-label font-semibold tracking-[0.08em] uppercase ${
                mobileTab === "list"
                  ? "bg-ink text-pearl"
                  : "bg-surface text-muted"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>{lang === "uk" ? "Список" : "List"}</span>
            </button>
          </div>
        </div>

        {/* Main Body: Split on Desktop, Tabbed on Mobile */}
        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          {/* Left List Panel */}
          <div
            className={`flex min-h-0 flex-col border-r border-parchment-line bg-surface lg:flex lg:w-[310px] lg:shrink-0 ${
              mobileTab === "list" ? "flex w-full" : "hidden"
            }`}
          >
            {/* Desktop Search */}
            <div className="hidden border-b border-parchment-line p-3 lg:block">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  strokeWidth={1.7}
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    lang === "uk"
                      ? "Введіть вулицю або номер…"
                      : "Search street or number…"
                  }
                  className="w-full rounded-none border border-parchment-line bg-parchment py-2.5 pl-9 pr-8 sb-body text-ink placeholder:text-muted focus:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sb-focus-ring)]"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-muted hover:text-ink"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="min-h-0 flex-1 divide-y divide-parchment-line/70 overflow-y-auto">
              {loading && items.length === 0 ? (
                <p className="p-4 sb-body text-muted">
                  {lang === "uk" ? "Завантаження точок…" : "Loading locations…"}
                </p>
              ) : items.length === 0 ? (
                <p className="p-4 sb-body text-muted">
                  {lang === "uk"
                    ? "Нічого не знайдено. Спробуйте інший запит."
                    : "No locations found. Try another search."}
                </p>
              ) : (
                sortedItems.map(({ item: wh, distanceMeters }) => {
                  const isActive = activeItem?.ref === wh.ref;
                  const whSched = formatWarehouseSchedule(wh.schedule, lang);
                  return (
                    <div
                      key={wh.ref}
                      className={`p-3.5 transition-colors ${
                        isActive ? "bg-accent-soft/60" : "hover:bg-parchment/70"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActiveItem(wh);
                        }}
                        className="block w-full text-left"
                      >
                        <div className="flex items-start gap-2.5">
                          <MapPin
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              isActive ? "text-accent" : "text-muted"
                            }`}
                            strokeWidth={1.8}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-(length:--sb-font-body) leading-snug font-medium text-ink">
                                {wh.description}
                              </p>
                              {distanceMeters !== null && (
                                <span className="shrink-0 bg-accent-soft px-1.5 py-0.5 text-(length:--sb-font-micro) font-semibold text-accent tabular-nums">
                                  {formatDistance(distanceMeters, lang)}
                                </span>
                              )}
                            </div>
                            {whSched.length > 0 && (
                              <p className="mt-1 sb-label text-muted">
                                {whSched.map((r) => `${r.label}: ${r.hours}`).join(" · ")}
                              </p>
                            )}
                          </div>
                        </div>
                      </button>

                      {/* Direct confirm button on mobile list or active desktop item */}
                      {isActive && (
                        <div className="mt-2.5 pl-6">
                          <button
                            type="button"
                            onClick={() => {
                              onConfirm(wh);
                              onClose();
                            }}
                            className="btn-tactile w-full bg-ink px-4 py-2 sb-label font-semibold tracking-[0.1em] text-pearl uppercase hover:bg-ink-soft"
                          >
                            {lang === "uk" ? "Доставити сюди" : "Deliver here"}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Map Panel */}
          <div
            className={`relative min-h-[360px] flex-1 bg-parchment lg:block ${
              mobileTab === "map" ? "block" : "hidden"
            }`}
          >
            <div ref={mapContainerRef} className="absolute inset-0 h-full w-full" />

            {/* Floating "Поруч зі мною" Geolocation Button */}
            <div className="absolute left-4 top-4 z-[20] flex flex-col items-start gap-2">
              <button
                type="button"
                onClick={handleLocateMe}
                disabled={locating}
                className="inline-flex items-center gap-2 border border-parchment-line bg-surface px-3.5 py-2 sb-label font-semibold tracking-[0.06em] text-ink shadow-md transition-colors hover:border-accent hover:text-accent disabled:opacity-60"
              >
                <LocateFixed
                  className={`h-4 w-4 text-accent ${locating ? "animate-pulse" : ""}`}
                  strokeWidth={1.9}
                />
                <span>
                  {locating
                    ? lang === "uk"
                      ? "Визначаємо…"
                      : "Locating…"
                    : lang === "uk"
                      ? "Поруч зі мною"
                      : "Near me"}
                </span>
              </button>
              {geoError && (
                <p className="max-w-xs border border-red-200 bg-surface px-3 py-2 sb-label font-medium text-red-700 shadow-md">
                  {geoError}
                </p>
              )}
            </div>

            {/* Floating selected warehouse card over the map */}
            {activeItem && (
              <div className="absolute bottom-4 left-4 right-4 z-[20] border border-parchment-line bg-surface p-4 shadow-xl lg:bottom-6 lg:left-6 lg:right-auto lg:w-[320px]">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2">
                    <MapPin
                      className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                      strokeWidth={2}
                    />
                    <p className="text-(length:--sb-font-body) leading-snug font-semibold text-ink">
                      {activeItem.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveItem(null)}
                    className="shrink-0 p-0.5 text-muted hover:text-ink"
                    aria-label={lang === "uk" ? "Закрити картку" : "Close card"}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {scheduleRows.length > 0 && (
                  <div className="mt-3 flex items-start gap-2 border-t border-parchment-line/70 pt-2.5 sb-label text-ink-soft">
                    <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" />
                    <div className="space-y-0.5">
                      {scheduleRows.map((row) => (
                        <p key={row.label} className="tabular-nums">
                          <span className="font-medium text-muted">{row.label}:</span>{" "}
                          {row.hours}
                        </p>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onConfirm(activeItem);
                    onClose();
                  }}
                  className="btn-tactile mt-3.5 w-full bg-ink px-4 py-2.5 sb-label font-semibold tracking-[0.12em] text-pearl uppercase hover:bg-ink-soft"
                >
                  {lang === "uk" ? "Доставити сюди" : "Deliver here"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
