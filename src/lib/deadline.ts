import { useEffect, useState } from "react";
import { ORDER_DEADLINES, type OrderDeadline } from "@/config/deadlines";

const TZ = "America/Vancouver";

/** Convert "YYYY-MM-DD HH:mm" Vancouver time to epoch ms (uses real tz rules, no fixed offset). */
export function vancouverToEpoch(local: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})$/.exec(local.trim());
  if (!m) throw new Error(`Deadline time must be "YYYY-MM-DD HH:mm", got "${local}"`);
  const [y, mo, d, h, mi] = m.slice(1).map(Number) as [number, number, number, number, number];
  const wanted = Date.UTC(y, mo - 1, d, h, mi);
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const offsetAt = (t: number) => {
    const p = Object.fromEntries(fmt.formatToParts(new Date(t)).map((x) => [x.type, x.value]));
    return (
      Date.UTC(
        +p["year"]!,
        +p["month"]! - 1,
        +p["day"]!,
        +p["hour"]!,
        +p["minute"]!,
        +p["second"]!,
      ) - t
    );
  };
  let t = wanted - offsetAt(wanted);
  t = wanted - offsetAt(t);
  return t;
}

export type DeadlineWindow = OrderDeadline & { startMs: number; endMs: number };

export const windows = (list: OrderDeadline[] = ORDER_DEADLINES): DeadlineWindow[] =>
  list.map((d) => ({
    ...d,
    startMs: d.start ? vancouverToEpoch(d.start) : 0,
    endMs: vancouverToEpoch(d.end) + 59_999,
  }));

export function activeDeadline(now: number, list: DeadlineWindow[] = windows()) {
  return list.find((w) => now >= w.startMs && now <= w.endMs) ?? null;
}

/** The current deadline, re-checked on load, when the tab comes back, and exactly at start/end. */
export function useOrderDeadline(): DeadlineWindow | null {
  const [active, setActive] = useState<DeadlineWindow | null>(null);
  useEffect(() => {
    const list = windows();
    if (list.length === 0) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = () => {
      const now = Date.now();
      setActive(activeDeadline(now, list));
      const next = list
        .flatMap((w) => [w.startMs, w.endMs + 1])
        .filter((t) => t > now)
        .sort((a, b) => a - b)[0];
      if (next !== undefined) timer = setTimeout(tick, Math.min(next - now, 86_400_000));
    };
    tick();
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        clearTimeout(timer);
        tick();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  return active;
}
