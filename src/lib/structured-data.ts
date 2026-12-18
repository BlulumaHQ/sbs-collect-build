/**
 * schema.org builders for product pages (Product + Offer + BreadcrumbList), kept pure so
 * scripts/check-structured-data.ts can run every product through the same code the page uses.
 *
 * Only real data goes in. No aggregateRating / review (the shop has no reviews),
 * no hasMerchantReturnPolicy (the policy pages state no return window, only damaged/lost-item
 * claims), and shippingDetails only where the shipping page gives a firm number (see below).
 */
import type { CommerceProduct } from "@/types/commerce";
import { preorderClosed } from "@/commerce/format";
import { gradeName } from "@/commerce/attributes";
import { STORE } from "@/config/store";

export const SITE_URL = STORE.siteUrl;

/** Site-relative path or absolute URL → absolute URL (schema.org URL fields must be absolute). */
export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${SITE_URL}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

export interface BreadcrumbEntry {
  name: string;
  /** Site-relative path. Every entry gets an absolute `item` URL, the last one included. */
  path: string;
}

export function breadcrumbList(entries: BreadcrumbEntry[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: entries.map((e, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: e.name,
      item: absoluteUrl(e.path),
    })),
  };
}

export function productBreadcrumbs(p: CommerceProduct) {
  return breadcrumbList([
    { name: "Home", path: "/" },
    { name: "Shop", path: "/shop" },
    { name: p.category, path: `/shop/${p.categorySlug}` },
    { name: p.title, path: `/product/${p.handle}` },
  ]);
}

/** Factual one-line summary built only from verified catalogue attributes. */
export function productSummary(p: CommerceProduct): string {
  const parts = [
    p.grade && p.grade !== "OTHER" ? `${gradeName(p.grade)} (${p.grade})` : null,
    p.scale ? `${p.scale} scale` : null,
  ]
    .filter(Boolean)
    .join(", ");
  const kind = p.subcategory ?? p.category;
  const from = p.series ? ` from ${p.series}` : "";
  return `${p.title}${p.vendor && !/^others?$/i.test(p.vendor) ? ` by ${p.vendor}` : ""}${parts ? ` — ${parts}` : ""}. ${kind}${from}. Official licensed product. Prices in ${p.currency} — ships across Canada or pick up in ${STORE.city}.`;
}

/** Meta description: the Shopify description when there is one, else the attribute summary. */
export function metaDescription(p: CommerceProduct): string {
  const text = p.description?.replace(/\s+/g, " ").trim();
  if (!text) return productSummary(p);
  return text.length > 155 ? `${text.slice(0, 152).replace(/\s+\S*$/, "")}…` : text;
}

/** GS1 check digit test. Accepts GTIN-8/12/13/14 only; returns the property name to use. */
export function gtinProperty(
  raw: string | undefined,
): "gtin8" | "gtin12" | "gtin13" | "gtin14" | null {
  const v = raw?.trim();
  if (!v || !/^(\d{8}|\d{12}|\d{13}|\d{14})$/.test(v)) return null;
  const digits = [...v].map(Number);
  const check = digits.pop()!;
  let sum = 0;
  digits.reverse().forEach((d, i) => (sum += d * (i % 2 === 0 ? 3 : 1)));
  if ((10 - (sum % 10)) % 10 !== check) return null;
  return `gtin${v.length}` as "gtin8" | "gtin12" | "gtin13" | "gtin14";
}

const AVAILABILITY: Record<CommerceProduct["status"], string> = {
  available: "https://schema.org/InStock",
  "last-one": "https://schema.org/LimitedAvailability",
  preorder: "https://schema.org/PreOrder",
  "sold-out": "https://schema.org/OutOfStock",
};

/** A pre-order past its deadline can't be bought, so it is not a pre-order offer any more. */
export function availabilityFor(p: CommerceProduct, now = new Date()): string {
  return preorderClosed(p, now) ? "https://schema.org/OutOfStock" : AVAILABILITY[p.status];
}

/**
 * Shipping is live Canada Post rates at checkout, so a per-product rate can't be stated.
 * The one firm number on /shipping-information is "orders of CA$300 or more ship free
 * (standard shipping, 3–9 business days)". Items priced at or above that get a free-shipping
 * declaration; cheaper items get none (a made-up rate would be worse than the warning).
 */
export function shippingDetailsFor(p: CommerceProduct) {
  if (p.price < STORE.freeShippingThreshold) return undefined;
  return {
    "@type": "OfferShippingDetails",
    shippingRate: { "@type": "MonetaryAmount", value: "0.00", currency: p.currency },
    shippingDestination: { "@type": "DefinedRegion", addressCountry: "CA" },
    deliveryTime: {
      "@type": "ShippingDeliveryTime",
      // In-stock orders ship in 1–3 business days; pre-orders ship once the item arrives (no firm time).
      ...(p.status === "preorder"
        ? {}
        : {
            handlingTime: {
              "@type": "QuantitativeValue",
              minValue: 1,
              maxValue: 3,
              unitCode: "DAY",
            },
          }),
      transitTime: { "@type": "QuantitativeValue", minValue: 3, maxValue: 9, unitCode: "DAY" },
    },
  };
}

export function productSchema(p: CommerceProduct, now = new Date()) {
  const gtin = gtinProperty(p.upc);
  const shipping = shippingDetailsFor(p);
  const images = (p.images.length ? p.images : [p.image]).map(absoluteUrl);
  const url = absoluteUrl(`/product/${p.handle}`);
  const hasBrand = p.vendor && !/^others?$/i.test(p.vendor);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.title,
    url,
    image: images,
    description: metaDescription(p),
    ...(p.sku ? { sku: p.sku } : {}),
    ...(gtin && p.upc ? { [gtin]: p.upc.trim() } : {}),
    ...(hasBrand ? { brand: { "@type": "Brand", name: p.vendor } } : {}),
    category: p.subcategory ?? p.category,
    offers: {
      "@type": "Offer",
      url,
      price: p.price.toFixed(2),
      priceCurrency: p.currency,
      availability: availabilityFor(p, now),
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: STORE.name },
      ...(shipping ? { shippingDetails: shipping } : {}),
    },
  };
}
