/**
 * Order deadlines (holidays, sales). Shown only while active and removed by themselves
 * when `end` passes — nobody has to remember to take them down.
 *
 * Times are local Vancouver time, "YYYY-MM-DD HH:mm"; `end` counts to the end of that minute.
 * Add a deadline here once the shop confirms the date. Delete old entries on the next change.
 *
 * Example:
 *   { id: "xmas-2026", start: "2026-12-03 00:00", end: "2026-12-13 23:59",
 *     title: "Order by Thu, Dec 17 for Christmas",
 *     detail: "In-stock orders placed by then ship or are ready for pickup before Christmas." },
 */
export interface OrderDeadline {
  id: string;
  /** When the notice starts showing (optional — defaults to now). */
  start?: string;
  /** Last minute the notice shows. */
  end: string;
  /** Short headline, e.g. "Order by Sun, Dec 13 for Christmas". */
  title: string;
  /** One sentence of detail for the product page and cart. */
  detail: string;
}

export const ORDER_DEADLINES: OrderDeadline[] = [
  {
    id: "holiday-cutoff-2026",
    end: "2026-12-17 23:59",
    title: "Holiday schedule: order by Thu, Dec 17 to ship or pick up by Tue, Dec 22",
    detail:
      "Our supplier is closed Dec 23–27 and Jan 1–3. In-stock orders placed by Thu, Dec 17 ship or are ready for pickup by Tue, Dec 22; orders placed after that ship from Mon, Dec 28. Canada Post can take longer over the holidays.",
  },
  {
    id: "holiday-closure-2026",
    start: "2026-12-18 00:00",
    end: "2027-01-03 23:59",
    title: "Holiday schedule: our supplier is closed Dec 23–27 and Jan 1–3",
    detail:
      "In-stock orders ship or are ready for pickup a few days later than usual — the date shown on each product already includes the closures. We'll email you when your order is ready — please wait for that email before coming in. Pre-order arrival dates may also move back, and Canada Post can take longer over the holidays.",
  },
];
