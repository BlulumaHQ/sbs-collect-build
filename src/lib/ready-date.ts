import { useEffect, useState } from "react";
import { STORE } from "@/config/store";
import { SUPPLIER_CLOSURES, type SupplierClosure } from "@/config/supplier-closures";

/**
 * Supplier order cycle (from Dec 2026): order cut-off is Sunday 23:59 Vancouver time; the shop
 * orders from the supplier on Monday and collects that week (Wed–Sun at AniToy). The store is
 * open Mon–Tue only, so the order ships / is ready for pickup the following Monday or Tuesday.
 * Early arrivals are a bonus the shop tells customers about itself — the site only ever
 * promises this date.
 */
const TZ = "America/Vancouver";

function vancouverToday(now: Date): { y: number; m: number; d: number; weekday: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { y: Number(get("year")), m: Number(get("month")), d: Number(get("day")), weekday };
}

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

/** True when the supplier is closed on this calendar day (a UTC-noon Date). */
function supplierClosed(date: Date, closures: SupplierClosure[]): boolean {
  const day = isoDay(date);
  return closures.some((c) => day >= c.from && day <= c.to);
}

/**
 * The estimated ready/ship Monday for an in-stock order placed at `now`, as a UTC-noon Date.
 * The supplier week is the Monday (order day) to Friday (last collection day) before it; if the
 * supplier is closed on either, the date moves a week later until both are open.
 */
export function estimatedReadyDate(
  now: Date = new Date(),
  closures: SupplierClosure[] = SUPPLIER_CLOSURES,
): Date {
  const { y, m, d, weekday } = vancouverToday(now);
  const daysToSunday = (7 - weekday) % 7; // Sunday itself → 0 (still before the 23:59 cut-off)
  const date = new Date(Date.UTC(y, m - 1, d, 12));
  date.setUTCDate(date.getUTCDate() + daysToSunday + 5 + 7 * STORE.fulfilmentDelayWeeks);
  for (let guard = 0; guard < 8; guard++) {
    const monday = new Date(date);
    monday.setUTCDate(monday.getUTCDate() - 4);
    if (!supplierClosed(date, closures) && !supplierClosed(monday, closures)) break;
    date.setUTCDate(date.getUTCDate() + 7);
  }
  // `date` is the supplier-week Friday; the store hands orders over on the next Monday.
  date.setUTCDate(date.getUTCDate() + 3);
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

/** Client-only (the date depends on "now"), so the server never renders a stale date. */
export function useEstimatedReadyDate(): string | null {
  const [label, setLabel] = useState<string | null>(null);
  useEffect(() => setLabel(formatReadyDate(estimatedReadyDate())), []);
  return label;
}
