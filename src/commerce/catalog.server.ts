/**
 * SERVER ONLY. The full Shopify catalogue snapshot and every query over it.
 * Never import this from a component or route module — go through
 * src/commerce/api.ts (server functions) so the catalogue stays out of the
 * browser bundle.
 */
import shopifyCatalog from "@/data/shopify-products.json";
import type {
  ImageFrame,
  CommerceCategory,
  CommerceProduct,
  CommerceSeries,
  CommerceVendor,
  ProductStatus,
} from "@/types/commerce";
import { formatRelease } from "./format";
import { CATEGORY_ORDER, categorySlug } from "./adapter";
import { deriveGrade, deriveGundamSeries, deriveScale, isGundamTitle } from "./attributes";

/**
 * Commerce adapter
 *
 * Normalizes the catalogue into CommerceProduct objects. The catalogue is the
 * Shopify snapshot in src/data/shopify-products.json, written by
 * scripts/sync-shopify-catalog.mjs from the Shopify Storefront API.
 */

interface RawProduct {
  id: string;
  handle: string;
  title: string;
  vendor: string;
  category: string;
  subcategory?: string | null;
  series?: string | null;
  character?: string | null;
  status: string;
  price: number;
  currency: string;
  packPrice?: number | null;
  packSize?: number | null;
  sku?: string | null;
  upc?: string | null;
  estimatedRelease?: string | null;
  preorderDeadline?: string | null;
  staffPick?: string | null;
  hot?: boolean | null;
  confirmStock?: boolean | null;
  compareAtPrice?: number | null;
  image: string;
  images?: string[] | null;
  /** Shopify variant id — present for the live catalogue, drives checkout. */
  variantId?: string | null;
  /** Optional explicit attributes — a Shopify adapter maps metafields here. */
  franchise?: string | null;
  grade?: string | null;
  scale?: string | null;
  gundamSeries?: string | null;
  newArrival?: boolean | null;
  createdAt?: string | null;
  description?: string | null;
  /** Shopify tag `featured` — shown in the home page "Featured Picks". */
  featured?: boolean | null;
  frame?: ImageFrame | null;
  hoverFrame?: ImageFrame | null;
}

function clean(value: string | null | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function normalize(p: RawProduct): CommerceProduct {
  const subcategory = clean(p.subcategory);
  const isGundam =
    clean(p.franchise)?.toLowerCase() === "gundam" || isGundamTitle(p.title, subcategory);
  return {
    id: p.id,
    handle: p.handle,
    title: p.title,
    vendor: p.vendor,
    category: p.category,
    categorySlug: categorySlug(p.category),
    subcategory,
    franchise: clean(p.franchise) ?? (isGundam ? "Gundam" : undefined),
    grade: deriveGrade({ grade: p.grade, title: p.title, category: p.category, subcategory }),
    scale: deriveScale({ scale: p.scale, title: p.title }),
    gundamSeries: deriveGundamSeries({ gundamSeries: p.gundamSeries, title: p.title, isGundam }),
    // Only the Shopify tag `new-arrival` counts: the Plamod sync adds it to newly listed / just
    // arrived items and removes it after 30 days. (Creation date can't be used — the whole
    // catalogue was imported on the same day.) Pre-orders are never new arrivals.
    newArrival: p.status !== "preorder" && p.newArrival === true ? true : undefined,
    createdAt: clean(p.createdAt),
    description: stripPastRelease(clean(p.description)),
    featured: p.featured === true ? true : undefined,
    // Supplier placeholders like "No Series" are not real series.
    series: /^(no series|none|n\/a|others?)$/i.test(clean(p.series) ?? "")
      ? undefined
      : clean(p.series),
    character: clean(p.character),
    status: p.status as ProductStatus,
    price: p.price,
    currency: p.currency,
    packPrice: p.packPrice ?? undefined,
    packSize: p.packSize ?? undefined,
    sku: clean(p.sku),
    upc: clean(p.upc),
    estimatedRelease: formatRelease(upcomingMonth(clean(p.estimatedRelease))),
    preorderDeadline: clean(p.preorderDeadline),
    staffPick: clean(p.staffPick),
    hot: p.hot === true ? true : undefined,
    confirmStock: p.confirmStock === true ? true : undefined,
    compareAtPrice: p.compareAtPrice ?? undefined,
    image: p.image,
    images: p.images?.length ? p.images : [p.image],
    variantId: clean(p.variantId),
    frame: p.frame ?? undefined,
    hoverFrame: p.hoverFrame ?? undefined,
  };
}

interface ShopifyCatalog {
  shopDomain: string;
  generatedAt: string | null;
  products: RawProduct[];
}

const catalog = shopifyCatalog as unknown as ShopifyCatalog;

/** Supplier-coded Shopify handles ("plamod-52t01081", "untitled-nov-15…") get a readable URL from the title. */
const CODED_HANDLE = /^(plamod-|untitled-)/;

function readableSlug(title: string): string {
  const slug = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (slug.length <= 80) return slug;
  const cut = slug.slice(0, 80);
  return cut.slice(0, cut.lastIndexOf("-") > 40 ? cut.lastIndexOf("-") : 80);
}

function withReadableHandles(list: CommerceProduct[]): CommerceProduct[] {
  const taken = new Set(list.filter((p) => !CODED_HANDLE.test(p.handle)).map((p) => p.handle));
  return list.map((p) => {
    if (!CODED_HANDLE.test(p.handle)) return p;
    const supplierFeed = p.handle.startsWith("plamod-") ? true : undefined;
    let slug = readableSlug(p.title);
    // Same title twice (or a title with no Latin letters): add the SKU, which never changes.
    if (!slug || taken.has(slug)) {
      const code = readableSlug(p.sku ?? "") || p.handle.replace(CODED_HANDLE, "");
      slug = slug ? `${slug}-${code}` : code;
    }
    if (taken.has(slug)) slug = p.handle;
    taken.add(slug);
    return { ...p, handle: slug, shopifyHandle: p.handle, supplierFeed };
  });
}

/** Feature photos chosen by the shop, keyed by readable handle. Shown first; the Shopify gallery follows. */
const FEATURE_IMAGE_OVERRIDES: Record<string, string> = {
  "godhand-brushwork-pro-point-brush-s":
    "/images/product-photos/godhand-brushwork-pro-point-brush-s.webp",
  "lulu-the-piggy-lululand-tender-elephant-lu-plush":
    "/images/product-photos/lulu-tender-elephant-plush-feature.jpg",
};

function withFeatureOverrides(list: CommerceProduct[]): CommerceProduct[] {
  return list.map((p) => {
    const src = FEATURE_IMAGE_OVERRIDES[p.handle];
    if (!src) return p;
    return {
      ...p,
      image: src,
      images: [src, ...p.images.filter((i) => i !== src)],
      framing: undefined,
    } as CommerceProduct;
  });
}

/**
 * Plamod sells blind boxes only as full packs (e.g. 6 per pack), so single boxes from the
 * supplier feed can't be ordered. Hide those; the sync's full-set listings ("— Sealed Case
 * of N") and Yu-Wei's own blind-box listings stay (Nov 23 2026).
 */
function isSupplierBlindBox(p: CommerceProduct): boolean {
  const h = p.shopifyHandle ?? p.handle;
  if (p.category !== "Blind Boxes" || !h.startsWith("plamod-")) return false;
  return !/—\s*(Sealed Case|Pack) of \d+/i.test(p.title);
}

const products: CommerceProduct[] = withFeatureOverrides(
  withReadableHandles(catalog.products.map(normalize)),
).filter((p) => !isSupplierBlindBox(p));
/**
 * Supplier (Plamod) items that are sold out stay reachable by URL but are left out of
 * category pages, search, home sections and the sitemap (Nov 21 2026).
 */
const listed: CommerceProduct[] = products.filter(
  (p) => !(p.supplierFeed && p.status === "sold-out"),
);
const byHandle = new Map<string, CommerceProduct>();
for (const p of products) {
  byHandle.set(p.handle, p);
  if (p.shopifyHandle) byHandle.set(p.shopifyHandle, p);
}

/** Old product URLs renamed in Shopify: old handle → current handle (the product page 301s to it). */
const RENAMED_HANDLES: Record<string, string> = {
  "gundam-assemble-paint-pack-01-pa01-not-released-yet": "gundam-assemble-paint-pack-01-pa01",
};
for (const [oldHandle, current] of Object.entries(RENAMED_HANDLES)) {
  const p = byHandle.get(current);
  if (p && !byHandle.has(oldHandle)) byHandle.set(oldHandle, p);
}

/** Current month in Vancouver, "YYYY-MM". */
function thisMonth(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Vancouver" })
    .format(new Date())
    .slice(0, 7);
}

/**
 * Restock pre-orders carry the kit's ORIGINAL release month from Plamod (e.g. 2020-01).
 * A ship month already in the past is not a ship date — drop it.
 */
function upcomingMonth(value: string | undefined): string | undefined {
  const m = value?.match(/^(\d{4}-\d{2})/);
  if (m?.[1] && m[1] < thisMonth()) return undefined;
  return value;
}

/** Same rule for the "Expected release: 2020-01" line inside old Plamod descriptions. */
function stripPastRelease(text: string | undefined): string | undefined {
  if (!text) return text;
  const now = thisMonth();
  return text
    .replace(/\n*- Expected release: (\d{4}-\d{2})[^\n]*/g, (line, month: string) =>
      month < now ? "\n\n- Expected release: Restock - date to be confirmed" : line,
    )
    .trim();
}

export function getSaleProducts(): CommerceProduct[] {
  return listed.filter((p) => p.compareAtPrice && p.compareAtPrice > p.price);
}

/**
 * Home page "Featured Picks": always `limit` products (default 8).
 * Products tagged `featured` in Shopify come first (in stock before sold out);
 * remaining slots are filled with the newest in-stock products.
 */
export function getFeaturedProducts(limit = 8): CommerceProduct[] {
  const soldOutLast = (a: CommerceProduct, b: CommerceProduct) =>
    Number(a.status === "sold-out") - Number(b.status === "sold-out");
  const tagged = listed.filter((p) => p.featured).sort(soldOutLast);
  const fill = listed.filter((p) => !p.featured && p.status !== "sold-out");
  return [...tagged, ...fill].slice(0, limit);
}

/** Home "New Arrivals": in-stock products tagged `new-arrival` (random pick). */
export function getNewArrivals(limit = 8): CommerceProduct[] {
  const byNewest = (a: CommerceProduct, b: CommerceProduct) =>
    (b.createdAt ?? "").localeCompare(a.createdAt ?? "");
  const inStock = (p: CommerceProduct) => p.status === "available" || p.status === "last-one";
  const fresh = listed.filter((p) => p.newArrival && inStock(p)).sort(byNewest);
  // Nothing new yet (or no createdAt in an older snapshot): newest in-stock instead.
  const pool = fresh.length ? fresh : listed.filter(inStock).sort(byNewest);
  // A different random set on every visit (Fisher–Yates on a copy).
  const picks = [...pool];
  for (let i = picks.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [picks[i], picks[j]] = [picks[j]!, picks[i]!];
  }
  return picks.slice(0, limit);
}

/**
 * Cart "add to reach free shipping": cheap in-stock hobby supplies (tools and markers first),
 * excluding what's already in the cart. Same picks for everyone so the drawer doesn't jump.
 */
export function getCartAddOns(cartIds: string[], limit = 4): CommerceProduct[] {
  const inCart = new Set(cartIds);
  const rank: Record<string, number> = {
    Tools: 0,
    "Brushes & Markers": 1,
    Paints: 2,
    Finishing: 3,
  };
  return listed
    .filter(
      (p) =>
        p.category === "Hobby Supplies" &&
        (p.status === "available" || p.status === "last-one") &&
        p.price >= 6 &&
        p.price <= 30 &&
        !inCart.has(p.id) &&
        !p.confirmStock,
    )
    .sort(
      (a, b) =>
        Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
        (rank[a.subcategory ?? ""] ?? 9) - (rank[b.subcategory ?? ""] ?? 9) ||
        a.price - b.price,
    )
    .slice(0, limit);
}

export function getAllProducts(): CommerceProduct[] {
  return listed;
}

/** Finds a product by its readable handle or its original Shopify handle. */
export function getProductByHandle(handle: string): CommerceProduct | undefined {
  return byHandle.get(handle);
}

export function getProductsByIds(ids: string[]): CommerceProduct[] {
  return ids
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is CommerceProduct => Boolean(p));
}

/**
 * Hero "On Our Shelf": products tagged `hot` first, then the shop's own
 * in-stock listings (not the Plamod supplier feed), Gundam first.
 */
export function getHotProducts(limit = 3): CommerceProduct[] {
  const inStock = listed.filter((p) => p.status === "available" || p.status === "last-one");
  const tagged = inStock.filter((p) => p.hot);
  const own = inStock
    .filter((p) => !p.hot && !p.supplierFeed)
    .sort(
      (a, b) =>
        Number(b.franchise === "Gundam") - Number(a.franchise === "Gundam") || b.price - a.price,
    );
  return [...tagged, ...own].slice(0, limit);
}

/** Gundam Assemble (Bandai tabletop game) — starter set first, then expansions, then the rest. */
export function getGundamAssembleProducts(limit = 3): CommerceProduct[] {
  const rank = (t: string) => (/starter/i.test(t) ? 0 : /expansion/i.test(t) ? 1 : 2);
  return listed
    .filter(
      (p) =>
        /gundam assemble/i.test(p.title) && (p.status === "available" || p.status === "last-one"),
    )
    .sort((a, b) => rank(a.title) - rank(b.title) || a.title.localeCompare(b.title))
    .slice(0, limit);
}

export function getCategories(): CommerceCategory[] {
  return CATEGORY_ORDER.map((name) => {
    const items = listed.filter((p) => p.category === name);
    return {
      name,
      slug: categorySlug(name),
      count: items.length,
      image: items[0]?.image ?? "",
    };
  });
}

/** Categories that currently have products — empty ones stay out of menus and the home page. */
export function getVisibleCategories(): CommerceCategory[] {
  return getCategories().filter((c) => c.count > 0);
}

export function getCategoryBySlug(slug: string): CommerceCategory | undefined {
  return getCategories().find((c) => c.slug === slug);
}

export function getProductsByCategorySlug(slug: string): CommerceProduct[] {
  return listed.filter((p) => p.categorySlug === slug);
}

export function getSeries(): CommerceSeries[] {
  const map = new Map<string, CommerceProduct[]>();
  for (const p of listed) {
    if (!p.series) continue;
    const list = map.get(p.series) ?? [];
    list.push(p);
    map.set(p.series, list);
  }
  return [...map.entries()]
    .map(([name, items]) => ({ name, count: items.length, image: items[0]?.image ?? "" }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function getVendors(): CommerceVendor[] {
  const map = new Map<string, CommerceProduct[]>();
  for (const p of listed) {
    if (!p.vendor) continue;
    const list = map.get(p.vendor) ?? [];
    list.push(p);
    map.set(p.vendor, list);
  }
  return [...map.entries()]
    .map(([name, items]) => ({ name, count: items.length, image: items[0]?.image ?? "" }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function getSubcategories(scope: CommerceProduct[] = listed): string[] {
  return [
    ...new Set(scope.map((p) => p.subcategory).filter((v): v is string => Boolean(v))),
  ].sort();
}

export function getGundamProducts(): CommerceProduct[] {
  return listed.filter((p) => p.franchise === "Gundam");
}

export function getPreorderProducts(): CommerceProduct[] {
  return listed.filter((p) => p.status === "preorder");
}

/** Lower-case and drop punctuation/spaces so "RX-78", "rx 78" and "rx78" all match. */
const squash = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\u3040-\u9fff]+/g, "");

/** Shopper words → words that actually appear in product data. */
const SEARCH_ALIASES: Record<string, string[]> = {
  "mr hobby": ["gsi creos", "mr."],
  mrhobby: ["gsi creos", "mr."],
  "mr color": ["gsi creos", "mr.color"],
  gunpla: ["gundam"],
  sanding: ["sand", "file", "ff board", "sponge", "polish"],
  sandpaper: ["sand", "file", "ff board"],
  nipper: ["nipper", "cutter"],
  nippers: ["nipper", "cutter"],
  glue: ["cement", "glue"],
  paint: ["paint", "color", "colour", "lacquer", "acrylic"],
  topcoat: ["top coat", "clear"],
  nendo: ["nendoroid"],
};

/** Every word must match some field (AND), comparing squashed text so hyphens and spaces don't matter. */
export function searchProducts(query: string): CommerceProduct[] {
  const raw = query.trim().toLowerCase();
  if (!raw) return [];
  const aliasHit = SEARCH_ALIASES[raw];
  const terms = raw.split(/\s+/).filter(Boolean);
  const scored: { p: CommerceProduct; score: number }[] = [];
  for (const p of listed) {
    const fields = [
      p.title,
      p.vendor,
      p.category,
      p.subcategory,
      p.series,
      p.character,
      p.franchise,
      p.grade,
      p.scale,
      p.sku,
      p.upc,
    ]
      .filter(Boolean)
      .map((f) => String(f));
    const hay = squash(fields.join(" "));
    const hayLower = fields.join(" ").toLowerCase();
    let ok = terms.every((t) => {
      const alias = SEARCH_ALIASES[t];
      if (alias)
        return (
          alias.some((a) => hayLower.includes(a) || hay.includes(squash(a))) ||
          hay.includes(squash(t))
        );
      return hay.includes(squash(t));
    });
    if (!ok && aliasHit) ok = aliasHit.some((a) => hayLower.includes(a));
    if (!ok) continue;
    const title = squash(p.title);
    const whole = squash(raw);
    let score = 0;
    if (p.sku && squash(p.sku) === whole) score += 100;
    if (p.upc && squash(p.upc) === whole) score += 100;
    if (title.startsWith(whole)) score += 20;
    if (title.includes(whole)) score += 10;
    if (p.status === "available") score += 2;
    scored.push({ p, score });
  }
  return scored.sort((a, b) => b.score - a.score).map((x) => x.p);
}

export function getRelatedProducts(product: CommerceProduct, limit = 4): CommerceProduct[] {
  const pool = listed.filter((p) => p.id !== product.id);
  const score = (p: CommerceProduct) => {
    if (product.series && p.series === product.series) return 3;
    if (p.category === product.category) return 2;
    if (p.vendor === product.vendor) return 1;
    return 0;
  };
  return pool
    .map((p) => ({ p, s: score(p) }))
    .filter((entry) => entry.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((entry) => entry.p);
}
