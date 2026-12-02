/**
 * Order deadlines (holidays, sales). Shown only while active and removed by themselves
 * when `end` passes — nobody has to remember to take them down.
 *
 * Times are local Vancouver time, "YYYY-MM-DD HH:mm"; `end` counts to the end of that minute.
 * Add a deadline here once the shop confirms the date. Delete old entries on the next change.
 *
 * Example:
 *   { id: "xmas-2026", start: "2026-12-03 00:00", end: "2026-12-13 23:59",
 *     title: "Order by Sun, Dec 13 for Christmas",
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

export const ORDER_DEADLINES: OrderDeadline[] = [];
