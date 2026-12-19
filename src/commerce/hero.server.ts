/**
 * SERVER ONLY. Home hero slides = the daily picks in src/data/hero-slides.json (written by
 * scripts/hero/build_hero.py) joined with the live catalogue. Prices always come from the
 * catalogue, and anything closed, sold out or out of season is dropped on every request.
 */
import heroData from "@/data/hero-slides.json";
import { getAllProducts } from "./catalog.server";
import { formatDeadline } from "./format";
import type { CommerceProduct } from "@/types/commerce";

interface Photo {
  img: string;
  w: number;
  h: number;
  bg: string;
}
interface PreorderPick extends Photo {
  sku: string;
  title: string;
  closes: string | null;
}
interface EventPick {
  id: string;
  start: string;
  end: string;
  mode: string;
  eyebrow: string;
  title: string;
  body: string;
  cta: string;
  query: { sale?: boolean; maxPrice?: number; q?: string };
  items: (Photo & { sku: string; title: string })[];
}

export interface HeroPreorder extends Photo {
  handle: string;
  title: string;
  series?: string | undefined;
  price: number;
  /** "Dec 23" */
  closes?: string | undefined;
  daysLeft?: number | undefined;
  ships?: string | undefined;
}
export interface HeroEvent {
  id: string;
  eyebrow: string;
  title: string;
  body: string;
  cta: string;
  query: { sale?: boolean; maxPrice?: number; q?: string };
  items: (Photo & { handle: string; title: string; price: number; was?: number | undefined })[];
}
export interface HeroData {
  preorders: HeroPreorder[];
  event: HeroEvent | null;
}

const data = heroData as unknown as { preorders: PreorderPick[]; events: EventPick[] };

const vancouverDay = (now: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Vancouver" }).format(now);

const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5);

export function getHero(now = new Date()): HeroData {
  const today = vancouverDay(now);
  const bySku = new Map<string, CommerceProduct>();
  for (const p of getAllProducts()) if (p.sku) bySku.set(p.sku, p);

  const preorders: HeroPreorder[] = [];
  for (const pick of data.preorders) {
    const p = bySku.get(pick.sku);
    if (!p || p.status !== "preorder" || (pick.closes && pick.closes < today)) continue;
    preorders.push({
      handle: p.handle,
      title: pick.title,
      series: p.series,
      price: p.price,
      closes: pick.closes ? formatDeadline(pick.closes).replace(/, \d{4}$/, "") : undefined,
      daysLeft: pick.closes ? days(today, pick.closes) : undefined,
      ships: p.estimatedRelease,
      img: pick.img,
      w: pick.w,
      h: pick.h,
      bg: pick.bg,
    });
    if (preorders.length === 3) break;
  }

  let event: HeroEvent | null = null;
  for (const e of data.events) {
    if (today < e.start || today > e.end) continue;
    const items: HeroEvent["items"] = [];
    for (const i of e.items) {
      const p = bySku.get(i.sku);
      if (!p || (p.status !== "available" && p.status !== "last-one")) continue;
      const was = p.compareAtPrice && p.compareAtPrice > p.price ? p.compareAtPrice : undefined;
      // A sale slide only ever shows products that are really marked down in Shopify.
      if (e.mode === "sale" && !was) continue;
      items.push({
        handle: p.handle,
        title: i.title,
        price: p.price,
        was,
        img: i.img,
        w: i.w,
        h: i.h,
        bg: i.bg,
      });
      if (items.length === 3) break;
    }
    if (items.length === 0) continue;
    const { id, eyebrow, title, body, cta, query } = e;
    event = { id, eyebrow, title, body, cta, query, items };
    break;
  }
  return { preorders, event };
}
