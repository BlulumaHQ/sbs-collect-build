/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Re-runnable structured-data check. Runs EVERY product in the catalogue snapshot (and the
 * guide pages) through the same builders the pages render, then validates required fields,
 * types, URLs and the breadcrumb trail.
 *
 *   bun scripts/check-structured-data.ts              # exit 1 if any error
 *   bun scripts/check-structured-data.ts --json       # machine-readable summary
 *   bun scripts/check-structured-data.ts --module ./path/to/legacy.ts   # compare another builder
 *
 * ERROR = would be an invalid / misleading field. WARN = optional field we deliberately leave
 * out because the shop has no real data for it (reviews, return window, per-item shipping rate).
 */
import { getAllProducts } from "../src/commerce/catalog.server";
import { GUIDES, guideJsonLd } from "../src/content/guides";
import { STORE } from "../src/config/store";
import type { CommerceProduct } from "../src/types/commerce";

const args = process.argv.slice(2);
const asJson = args.includes("--json");
const modArg = args.indexOf("--module");
const modPath = modArg >= 0 ? args[modArg + 1] : "../src/lib/structured-data";
const mod = await import(
  modPath!.startsWith(".") && modArg >= 0
    ? new URL(modPath!, `file://${process.cwd()}/`).href
    : modPath!
);

const SITE = STORE.siteUrl;
const AVAIL = new Set(
  [
    "InStock",
    "OutOfStock",
    "PreOrder",
    "BackOrder",
    "LimitedAvailability",
    "SoldOut",
    "Discontinued",
  ].map((a) => `https://schema.org/${a}`),
);
const EXPECTED_AVAIL: Record<string, string[]> = {
  available: ["InStock"],
  "last-one": ["LimitedAvailability"],
  preorder: ["PreOrder", "OutOfStock"], // closed pre-orders are OutOfStock
  "sold-out": ["OutOfStock"],
};

type Issue = { level: "ERROR" | "WARN"; code: string; where: string; msg: string };
const issues: Issue[] = [];
const add = (level: Issue["level"], code: string, where: string, msg: string) =>
  issues.push({ level, code, where, msg });

const isAbs = (u: unknown): u is string => {
  if (typeof u !== "string") return false;
  try {
    const x = new URL(u);
    return x.protocol === "https:" || x.protocol === "http:";
  } catch {
    return false;
  }
};
const nonEmpty = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;

function gtinValid(v: string): boolean {
  if (!/^(\d{8}|\d{12}|\d{13}|\d{14})$/.test(v)) return false;
  const d = [...v].map(Number);
  const c = d.pop()!;
  let s = 0;
  d.reverse().forEach((n, i) => (s += n * (i % 2 === 0 ? 3 : 1)));
  return (10 - (s % 10)) % 10 === c;
}

function checkBreadcrumb(where: string, bc: any, expectLastUrl?: string) {
  if (!bc || bc["@type"] !== "BreadcrumbList")
    return add("ERROR", "bc-type", where, "not a BreadcrumbList");
  const list = bc.itemListElement;
  if (!Array.isArray(list) || list.length < 2)
    return add("ERROR", "bc-list", where, "itemListElement missing/too short");
  list.forEach((li: any, i: number) => {
    if (li["@type"] !== "ListItem")
      add("ERROR", "bc-listitem", where, `item ${i + 1} not a ListItem`);
    if (li.position !== i + 1)
      add("ERROR", "bc-position", where, `item ${i + 1} has position ${li.position}`);
    if (!nonEmpty(li.name)) add("ERROR", "bc-name", where, `item ${i + 1} has no name`);
    if (li.item === undefined)
      add("ERROR", "bc-item-missing", where, `item ${i + 1} has no item URL`);
    else if (!isAbs(li.item))
      add(
        "ERROR",
        "bc-item-url",
        where,
        `item ${i + 1} item is not an absolute URL: ${JSON.stringify(li.item)}`,
      );
    else if (new URL(li.item).origin !== SITE)
      add("ERROR", "bc-item-origin", where, `item ${i + 1} off-site: ${li.item}`);
  });
  const urls = list.map((l: any) => l.item);
  if (new Set(urls).size !== urls.length) add("ERROR", "bc-dup", where, "duplicate item URLs");
  if (expectLastUrl && list[list.length - 1]?.item !== expectLastUrl)
    add("ERROR", "bc-last", where, `last item should be ${expectLastUrl}`);
}

function checkProduct(p: CommerceProduct) {
  const where = `product/${p.handle}`;
  let data: any;
  let bc: any;
  try {
    data = JSON.parse(JSON.stringify(mod.productSchema(p)));
    bc = JSON.parse(JSON.stringify(mod.productBreadcrumbs(p)));
  } catch (e) {
    return add("ERROR", "throw", where, String(e));
  }
  if (data["@context"] !== "https://schema.org") add("ERROR", "context", where, "bad @context");
  if (data["@type"] !== "Product") add("ERROR", "type", where, "bad @type");
  if (!nonEmpty(data.name)) add("ERROR", "name", where, "name missing");
  if (!Array.isArray(data.image) || data.image.length === 0)
    add("ERROR", "image", where, "image missing");
  else
    data.image.forEach(
      (u: unknown) =>
        !isAbs(u) && add("ERROR", "image-url", where, `image not absolute: ${JSON.stringify(u)}`),
    );
  if (!nonEmpty(data.description)) add("ERROR", "description", where, "description missing");
  if (data.sku !== undefined && !nonEmpty(data.sku)) add("ERROR", "sku", where, "empty sku");
  if (!p.sku) add("WARN", "no-sku", where, "source product has no SKU (field omitted)");
  if (
    data.brand !== undefined &&
    (!nonEmpty(data.brand?.name) || /^others?$/i.test(data.brand.name))
  )
    add("ERROR", "brand", where, `placeholder/empty brand ${JSON.stringify(data.brand)}`);

  // GTIN: only checksum-valid values, in the property that matches their length
  const gtinKeys = Object.keys(data).filter((k) => k.startsWith("gtin"));
  for (const k of gtinKeys) {
    const v = data[k];
    const len = Number(k.replace("gtin", "")) || 0;
    if (typeof v !== "string" || !gtinValid(v))
      add("ERROR", "gtin-checksum", where, `${k}=${JSON.stringify(v)} fails GS1 check digit`);
    else if (len && v.length !== len)
      add("ERROR", "gtin-length", where, `${k} has ${v.length} digits`);
  }
  if (gtinKeys.length === 0 && p.upc)
    add("WARN", "gtin-dropped", where, `upc ${JSON.stringify(p.upc)} not a valid GTIN, omitted`);

  // never fabricate reviews / ratings / return policy
  for (const k of ["aggregateRating", "review"])
    if (k in data) add("ERROR", "fabricated", where, `${k} present but the shop has no reviews`);
  if ("hasMerchantReturnPolicy" in (data.offers ?? {}))
    add(
      "ERROR",
      "fabricated",
      where,
      "hasMerchantReturnPolicy present but no return window is published",
    );

  const o = data.offers;
  if (!o || o["@type"] !== "Offer")
    return add("ERROR", "offer", where, "offers missing / not an Offer");
  if (typeof o.price !== "string" || !/^\d+\.\d{2}$/.test(o.price) || Number(o.price) <= 0)
    add("ERROR", "price", where, `bad price ${JSON.stringify(o.price)}`);
  else if (Number(o.price) !== p.price)
    add("ERROR", "price-mismatch", where, `${o.price} vs ${p.price}`);
  if (o.priceCurrency !== "CAD" || o.priceCurrency !== p.currency)
    add("ERROR", "currency", where, `bad priceCurrency ${o.priceCurrency}`);
  if (!AVAIL.has(o.availability))
    add("ERROR", "availability", where, `unknown availability ${o.availability}`);
  else if (!EXPECTED_AVAIL[p.status]?.some((a) => o.availability.endsWith(`/${a}`)))
    add("ERROR", "availability-status", where, `status ${p.status} but ${o.availability}`);
  if (!isAbs(o.url)) add("WARN", "offer-url", where, "offers.url missing (recommended)");
  if (o.itemCondition !== "https://schema.org/NewCondition")
    add("ERROR", "condition", where, "bad itemCondition");
  if (!nonEmpty(o.seller?.name)) add("ERROR", "seller", where, "seller missing");

  const sd = o.shippingDetails;
  if (sd) {
    if (sd["@type"] !== "OfferShippingDetails")
      add("ERROR", "ship-type", where, "bad shippingDetails type");
    if (sd.shippingDestination?.addressCountry !== "CA")
      add("ERROR", "ship-dest", where, "destination must be CA");
    const rate = sd.shippingRate;
    if (!rate || typeof rate.value !== "string" || !nonEmpty(rate.currency))
      add("ERROR", "ship-rate", where, "shippingRate incomplete");
    else if (Number(rate.value) === 0 && p.price < STORE.freeShippingThreshold)
      add(
        "ERROR",
        "ship-free-wrong",
        where,
        `free shipping declared under CA$${STORE.freeShippingThreshold}`,
      );
    else if (Number(rate.value) !== 0)
      add("ERROR", "ship-rate-invented", where, "non-zero rate is not published anywhere");
    for (const k of ["handlingTime", "transitTime"]) {
      const q = sd.deliveryTime?.[k];
      if (
        q &&
        !(
          Number.isFinite(q.minValue) &&
          Number.isFinite(q.maxValue) &&
          q.minValue <= q.maxValue &&
          q.unitCode === "DAY"
        )
      )
        add("ERROR", "ship-time", where, `${k} invalid`);
    }
  } else
    add(
      "WARN",
      "no-shippingDetails",
      where,
      "no shippingDetails (rate is live Canada Post; only >=CA$300 has a published number)",
    );
  add("WARN", "no-returnPolicy", where, "no hasMerchantReturnPolicy (no return window published)");
  add("WARN", "no-aggregateRating", where, "no aggregateRating/review (no real reviews)");

  checkBreadcrumb(where, bc, `${SITE}/product/${p.handle}`);
  if (
    bc?.itemListElement?.length === 4 &&
    bc.itemListElement[2]?.item !== `${SITE}/shop/${p.categorySlug}`
  )
    add("ERROR", "bc-category", where, "category crumb URL mismatch");
}

const products = getAllProducts();
const seen = new Set<string>();
for (const p of products) {
  if (seen.has(p.handle)) add("ERROR", "dup-handle", `product/${p.handle}`, "duplicate handle");
  seen.add(p.handle);
  checkProduct(p);
}
for (const g of GUIDES) {
  const ld = guideJsonLd(g.slug) as any[];
  const bc = ld.find((x) => x["@type"] === "BreadcrumbList");
  checkBreadcrumb(`guide${g.path}`, bc, `${SITE}${g.path}`);
}

const count = (level: Issue["level"]) => issues.filter((i) => i.level === level).length;
const byCode = new Map<string, { level: string; n: number; sample: Issue }>();
for (const i of issues) {
  const k = `${i.level} ${i.code}`;
  const cur = byCode.get(k);
  if (cur) cur.n++;
  else byCode.set(k, { level: i.level, n: 1, sample: i });
}
const summary = {
  products: products.length,
  guides: GUIDES.length,
  errors: count("ERROR"),
  productsWithErrors: new Set(issues.filter((i) => i.level === "ERROR").map((i) => i.where)).size,
  warnings: count("WARN"),
  byCode: Object.fromEntries(
    [...byCode].map(([k, v]) => [k, { n: v.n, example: `${v.sample.where}: ${v.sample.msg}` }]),
  ),
};
if (asJson) console.log(JSON.stringify(summary, null, 2));
else {
  console.log(`Checked ${summary.products} products + ${summary.guides} guide breadcrumbs`);
  for (const [k, v] of [...byCode].sort())
    console.log(
      `${k.padEnd(34)} ${String(v.n).padStart(5)}   e.g. ${v.sample.where}: ${v.sample.msg}`,
    );
  console.log(
    `\nERRORS: ${summary.errors} (in ${summary.productsWithErrors} pages)   WARN: ${summary.warnings}`,
  );
}
process.exit(summary.errors ? 1 : 0);
