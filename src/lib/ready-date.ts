import { useEffect, useState } from "react";
import { STORE, storeHoursFor } from "@/config/store";
import { SUPPLIER_CLOSURES, type SupplierClosure } from "@/config/supplier-closures";

/**
 * Fulfilment rhythm (from Dec 14 2026): the shop collects from the supplier (Plamod) every
 * business day, so stock is usually in hand the next business day.
 * - Shipping: packed and sent Mon–Fri (the supplier's warehouse days) — the site promises
 *   "ships within SHIP_BUSINESS_DAYS business days".
 * - Pickup: ready PICKUP_BUSINESS_DAYS business days later, on the next pickup day
 *   (Dec 2026: Mon–Tue + Fri–Sun; from Jan 1 2027: Mon–Sat, closed Sunday — see storeHoursFor).
 * Business days skip weekends and supplier closures. These are conservative promises — anything
 * earlier is a bonus the shop tells customers about itself.
 */
const TZ = "America/Vancouver";
export const SHIP_BUSINESS_DAYS = 3;
export const PICKUP_BUSINESS_DAYS = 3;

function vancouverToday(now: Date): { y: number; m: number; d: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return { y: Number(get("year")), m: Number(get("month")), d: Number(get("day")) };
}

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

function closed(date: Date, closures: SupplierClosure[]): boolean {
  const day = isoDay(date);
  return closures.some((c) => day >= c.from && day <= c.to);
}

const isBusinessDay = (date: Date, closures: SupplierClosure[]) => {
  const wd = date.getUTCDay();
  return wd >= 1 && wd <= 5 && !closed(date, closures);
};

function addBusinessDays(start: Date, n: number, closures: SupplierClosure[]): Date {
  const date = new Date(start);
  let left = n;
  while (left > 0) {
    date.setUTCDate(date.getUTCDate() + 1);
    if (isBusinessDay(date, closures)) left--;
  }
  return date;
}

const orderDay = (now: Date) => {
  const { y, m, d } = vancouverToday(now);
  return new Date(Date.UTC(y, m - 1, d, 12));
};

/** Latest ship date for an in-stock order placed at `now` (UTC-noon Date). */
export function estimatedShipDate(
  now: Date = new Date(),
  closures: SupplierClosure[] = SUPPLIER_CLOSURES,
): Date {
  return addBusinessDays(
    orderDay(now),
    SHIP_BUSINESS_DAYS + 5 * STORE.fulfilmentDelayWeeks,
    closures,
  );
}

/** First day an in-stock pickup order placed at `now` is expected ready (UTC-noon Date). */
export function estimatedPickupDate(
  now: Date = new Date(),
  closures: SupplierClosure[] = SUPPLIER_CLOSURES,
): Date {
  const date = addBusinessDays(
    orderDay(now),
    PICKUP_BUSINESS_DAYS + 5 * STORE.fulfilmentDelayWeeks,
    closures,
  );
  const isPickupDay = (d: Date) =>
    storeHoursFor(isoDay(d)).pickupWeekdays.includes(d.getUTCDay()) && !closed(d, closures);
  while (!isPickupDay(date)) {
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return date;
}

export function formatReadyDate(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(date);
}

/** Client-only (the dates depend on "now"), so the server never renders a stale date. */
export function useEstimatedDates(): { ship: string; pickup: string } | null {
  const [label, setLabel] = useState<{ ship: string; pickup: string } | null>(null);
  useEffect(
    () =>
      setLabel({
        ship: formatReadyDate(estimatedShipDate()),
        pickup: formatReadyDate(estimatedPickupDate()),
      }),
    [],
  );
  return label;
}
