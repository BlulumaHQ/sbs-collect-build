import { useState } from "react";
import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { fetchProductPage } from "@/commerce/api";
import type { CommerceProduct } from "@/types/commerce";
import {
  formatPrice,
  getBadge,
  canBuy,
  ctaLabel,
  preorderClosed,
  formatDeadline,
  discountPercent,
} from "@/commerce/format";
import { useCart } from "@/commerce/cart";
import { useTrackRecentlyViewed } from "@/commerce/recently-viewed";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SBSBuildRail } from "@/components/SBSBuildRail";
import { ProductStatusBadge } from "@/components/commerce/ProductStatusBadge";
import { ProductCard } from "@/components/commerce/ProductCard";
import { RecentlyViewed } from "@/components/commerce/RecentlyViewed";
import { STORE } from "@/config/store";
import { useEstimatedReadyDate } from "@/lib/ready-date";
import { JsonLd } from "@/components/JsonLd";
import { DeadlineNotice } from "@/components/commerce/DeadlineNotice";
import { TrustLine } from "@/components/commerce/TrustLine";
import { gradeName, gundamSeriesName } from "@/commerce/attributes";

/** Meta description: the Shopify description when there is one, else the attribute summary. */
function metaDescription(p: CommerceProduct): string {
  const text = p.description?.replace(/\s+/g, " ").trim();
  if (!text) return productSummary(p);
  return text.length > 155 ? `${text.slice(0, 152).replace(/\s+\S*$/, "")}…` : text;
}

const AVAILABILITY: Record<CommerceProduct["status"], string> = {
  available: "https://schema.org/InStock",
  "last-one": "https://schema.org/LimitedAvailability",
  preorder: "https://schema.org/PreOrder",
  "sold-out": "https://schema.org/OutOfStock",
};

/** schema.org Product for rich results (price, availability, brand, GTIN). */
function breadcrumbSchema(product: CommerceProduct) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "/" },
      { "@type": "ListItem", position: 2, name: "Shop", item: "/shop" },
      {
        "@type": "ListItem",
        position: 3,
        name: product.category,
        item: `/shop/${product.categorySlug}`,
      },
      { "@type": "ListItem", position: 4, name: product.title },
    ],
  };
}

function productSchema(p: CommerceProduct) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.title,
    image: p.images.length ? p.images : [p.image],
    description: metaDescription(p),
    ...(p.sku ? { sku: p.sku } : {}),
    ...(p.upc && /^\d{12,14}$/.test(p.upc) ? { gtin: p.upc } : {}),
    ...(p.vendor ? { brand: { "@type": "Brand", name: p.vendor } } : {}),
    category: p.subcategory ?? p.category,
    offers: {
      "@type": "Offer",
      price: p.price.toFixed(2),
      priceCurrency: p.currency,
      availability: AVAILABILITY[p.status],
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: STORE.name },
    },
  };
}

/** Factual one-line summary built only from verified catalogue attributes. */
function productSummary(p: CommerceProduct): string {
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

/** Grades we recommend to first-time builders (snap-fit, simple). */
const BEGINNER_GRADES = new Set(["EG", "HG", "SD"]);

export const Route = createFileRoute("/product/$handle")({
  loader: async ({ params }) => {
    const data = await fetchProductPage({ data: params.handle });
    if (!data) throw notFound();
    // Old Shopify-coded URL (e.g. /product/plamod-52t01081) → readable one, permanently.
    if (data.product.handle !== params.handle) {
      throw redirect({
        to: "/product/$handle",
        params: { handle: data.product.handle },
        statusCode: 301,
      });
    }
    return data;
  },
  head: ({ loaderData, params }) => {
    const product = loaderData?.product;
    if (!product) {
      return {
        meta: [
          { title: "Product not found | Secret Builders Society" },
          { name: "robots", content: "noindex, nofollow, noarchive, nosnippet" },
        ],
      };
    }
    const title = `${product.title} | Secret Builders Society`;
    const description = metaDescription(product);
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "product" },
        { property: "og:url", content: `${STORE.siteUrl}/product/${product.handle}` },
        { property: "og:image", content: product.image },
        { name: "twitter:image", content: product.image },
      ],
      links: [{ rel: "canonical", href: `https://secretbuilderssociety.ca/product/${product.handle}` }],
    };
  },
  notFoundComponent: ProductNotFound,
  component: ProductDetailPage,
});

function ProductNotFound() {
  return (
    <div className="container-sbs py-24 text-center">
      <p className="micro text-sbs-red">Not found</p>
      <h1 className="mt-4 font-display text-4xl">This product isn’t in the catalogue.</h1>
      <Link to="/shop" search={{ sort: "featured" }} className="btn-primary-sbs mt-8">
        Back to shop
      </Link>
    </div>
  );
}

function ProductDetailPage() {
  const { product, related } = Route.useLoaderData();
  const { addItem } = useCart();
  const purchasable = canBuy(product);
  const readyDate = useEstimatedReadyDate();
  const badge = getBadge(product);
  const off = discountPercent(product);
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);

  useTrackRecentlyViewed(product.id);

  const gallery = product.images.length > 0 ? product.images : [product.image];

  const metadata: { label: string; value: string }[] = [
    ...(product.vendor ? [{ label: "Brand", value: product.vendor }] : []),
    { label: "Category", value: product.category },
    ...(product.franchise ? [{ label: "Franchise", value: product.franchise }] : []),
    ...(product.grade
      ? [
          {
            label: "Grade",
            value:
              product.grade === "OTHER"
                ? gradeName(product.grade)
                : `${product.grade} · ${gradeName(product.grade)}`,
          },
        ]
      : []),
    ...(product.scale ? [{ label: "Scale", value: product.scale }] : []),
    ...(product.gundamSeries
      ? [{ label: "Gundam Series", value: gundamSeriesName(product.gundamSeries) }]
      : []),
    ...(product.subcategory ? [{ label: "Subcategory", value: product.subcategory }] : []),
    ...(product.series ? [{ label: "Series", value: product.series }] : []),
    ...(product.character ? [{ label: "Character", value: product.character }] : []),
    ...(product.sku ? [{ label: "SKU", value: product.sku }] : []),
    ...(product.upc ? [{ label: "UPC", value: product.upc }] : []),
    ...(product.estimatedRelease
      ? [{ label: "Estimated Release", value: product.estimatedRelease }]
      : []),
    ...(product.packSize ? [{ label: "Pack Size", value: String(product.packSize) }] : []),
    ...(product.packPrice
      ? [{ label: "Pack Price", value: formatPrice(product.packPrice, product.currency) }]
      : []),
  ];

  return (
    <>
      <JsonLd data={[productSchema(product), breadcrumbSchema(product)]} />
      <div className="container-sbs py-8 lg:py-12">
        <Breadcrumbs
          items={[
            { label: "Shop", to: "/shop" },
            { label: product.category, to: `/shop/${product.categorySlug}` },
            { label: product.title },
          ]}
        />

        <div className="mt-8 grid gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
          {/* GALLERY */}
          <div>
            <div
              className="relative aspect-square w-full overflow-hidden border border-border bg-white"
              onMouseEnter={() => setZoom(true)}
              onMouseLeave={() => setZoom(false)}
            >
              <img
                src={gallery[active] ?? product.image}
                alt={product.title}
                width={1200}
                height={1200}
                className={`h-full w-full object-contain p-[4%] transition-transform duration-500 ease-out ${
                  zoom ? "scale-[1.12]" : "scale-100"
                }`}
              />
              {badge ? (
                <span className="absolute left-0 top-4">
                  <ProductStatusBadge badge={badge} />
                </span>
              ) : null}
            </div>

            {gallery.length > 1 ? (
              <div className="mt-4 grid grid-cols-5 gap-3">
                {gallery.map((src, i) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setActive(i)}
                    aria-label={`View image ${i + 1}`}
                    aria-current={i === active}
                    className={`aspect-square overflow-hidden border bg-white ${
                      i === active ? "border-sbs-red" : "border-border hover:border-charcoal/40"
                    }`}
                  >
                    <img
                      src={src}
                      alt={`${product.title} — photo ${i + 1}`}
                      aria-hidden="true"
                      loading="lazy"
                      className="h-full w-full object-contain p-1"
                    />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* BUY BOX */}
          <div>
            <SBSBuildRail index="01" label="Product Detail" />
            <p className="micro mt-6 text-muted-foreground">{product.vendor}</p>
            <h1 className="mt-3 font-display text-3xl leading-tight md:text-4xl">
              {product.title}
            </h1>
            {product.series ? (
              <p className="mt-3 text-sm text-muted-foreground">{product.series}</p>
            ) : null}

            <div className="mt-6 flex flex-wrap items-baseline gap-3">
              <span className={`font-display text-3xl ${off ? "text-sbs-red" : "text-foreground"}`}>
                {formatPrice(product.price, product.currency)}
              </span>
              {off ? (
                <>
                  <span className="text-base text-muted-foreground line-through">
                    {formatPrice(product.compareAtPrice!, product.currency)}
                  </span>
                  <span className="micro bg-sbs-red px-2 py-1 text-white">Save {off}%</span>
                </>
              ) : null}
            </div>
            <p className="micro mt-2 text-muted-foreground">Priced in {STORE.currency}.</p>

            {product.staffPick ? (
              <figure className="mt-6 border-l-2 border-sbs-red bg-bone px-4 py-3.5">
                <figcaption className="flex items-center gap-2.5">
                  <span className="micro text-sbs-red">Staff Pick</span>
                </figcaption>
                <blockquote className="mt-1.5 whitespace-pre-line text-[15px] leading-relaxed text-charcoal">
                  {product.staffPick}
                </blockquote>
              </figure>
            ) : null}

            {product.status === "preorder" ? (
              <div className="mt-6 border border-amber-300 bg-amber-50 px-4 py-3.5 text-sm leading-relaxed text-amber-900">
                <p className="micro text-amber-800">Pre-order</p>
                <p className="mt-1.5">
                  {product.estimatedRelease
                    ? `Expected to ship ${product.estimatedRelease}.`
                    : "Ships as soon as it arrives from the manufacturer."}{" "}
                  {product.preorderDeadline
                    ? preorderClosed(product)
                      ? "Pre-orders for this item are now closed."
                      : `Pre-orders close ${formatDeadline(product.preorderDeadline)}.`
                    : null}
                </p>
                <p className="mt-1.5 text-amber-800/80">
                  Release dates are set by the manufacturer and can change.
                </p>
              </div>
            ) : null}

            <button
              type="button"
              disabled={!purchasable}
              onClick={() => purchasable && addItem(product)}
              className="micro mt-7 w-full border border-sbs-red bg-sbs-red px-6 py-4 text-white transition-colors duration-200 hover:border-sbs-red-deep hover:bg-sbs-red-deep disabled:cursor-not-allowed disabled:border-border disabled:bg-muted disabled:text-muted-foreground"
            >
              {ctaLabel(product)}
            </button>

            {product.status === "available" || product.status === "last-one" ? (
              <p className="mt-3 flex items-center gap-2 text-sm font-medium text-emerald-700">
                <span
                  className="inline-block h-2 w-2 rounded-full bg-emerald-600"
                  aria-hidden="true"
                />
                {product.status === "last-one" ? "Only 1 left" : "In stock"}
              </p>
            ) : null}

            <div className="mt-5">
              <TrustLine />
            </div>

            {product.status !== "preorder" ? (
              <div className="mt-5 empty:hidden">
                <DeadlineNotice variant="box" />
              </div>
            ) : null}

            <ul className="mt-6 space-y-2 text-sm text-muted-foreground">
              {product.confirmStock && product.status !== "preorder" ? (
                <li className="text-[13px] font-medium uppercase tracking-[0.06em] text-amber-700">
                  Limited supplier stock — we&apos;ll confirm your order within 1 business day.
                </li>
              ) : null}
              {product.status !== "preorder" && readyDate ? (
                <li className="text-[15px] text-foreground">
                  <strong>Estimated ready: {readyDate}</strong> — ships Mon/Tue or ready for
                  pickup.
                  <span className="block text-sm text-muted-foreground">{STORE.orderCutoff}</span>
                </li>
              ) : null}
              <li>
                {product.status === "preorder"
                  ? "Ships across Canada once it arrives."
                  : "Ships across Canada; delivery takes 1–5 business days after it ships."}{" "}
                Free shipping on orders CA$300+.
              </li>
              <li>
                Store pickup at {STORE.addressLine}, {STORE.city} — please wait for our email saying
                your order is ready before coming in.
              </li>
              {product.status === "preorder" ? (
                <li>
                  Release dates are estimates. Please order preorders separately from in-stock
                  items.
                </li>
              ) : null}
              <li>
                <Link to="/shipping-information" className="text-sbs-red hover:underline">
                  Shipping &amp; pickup
                </Link>
              </li>
            </ul>

            {product.grade && BEGINNER_GRADES.has(product.grade) ? (
              <div className="mt-8 border-l-2 border-sbs-red bg-sbs-red/5 p-4 text-[15px] leading-relaxed">
                <p className="font-medium">Great first kit</p>
                <p className="mt-1 text-muted-foreground">
                  Snap-fit — no glue or paint needed. A pair of plastic nippers makes it easier.
                  Suitable for ages 8+ with a little help.
                </p>
                <Link
                  to="/guides/gunpla-grades-explained"
                  className="micro mt-2 inline-block text-sbs-red hover:underline"
                >
                  Gunpla grades explained →
                </Link>
              </div>
            ) : null}

            {product.description ? (
              <div className="mt-8 whitespace-pre-line text-[15px] leading-relaxed text-muted-foreground">
                {product.description}
              </div>
            ) : (
              <p className="mt-8 text-[15px] leading-relaxed text-muted-foreground">
                {productSummary(product)}
              </p>
            )}

            <dl className="mt-6 border-t border-border">
              {metadata.map((row) => (
                <div
                  key={row.label}
                  className="flex items-baseline justify-between gap-6 border-b border-border py-3"
                >
                  <dt className="micro text-muted-foreground">{row.label}</dt>
                  <dd className="text-right text-sm">{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {related.length > 0 ? (
          <section className="mt-20 border-t border-border pt-12">
            <SBSBuildRail index="02" label="Related" />
            <h2 className="mt-5 font-display text-2xl md:text-3xl">You May Also Like</h2>
            <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-5">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        ) : null}
      </div>

      <RecentlyViewed excludeId={product.id} index="03" />

      {/* STICKY MOBILE CTA */}
      <div className="h-[78px] lg:hidden" aria-hidden="true" />
      <div className="fixed inset-x-0 bottom-0 z-[55] border-t border-border bg-card/95 backdrop-blur lg:hidden">
        <div className="container-sbs flex items-center gap-3 py-3">
          <div className="min-w-0 flex-1">
            <p className="clamp-1 text-xs text-muted-foreground">{product.title}</p>
            <p className={`font-display text-lg ${off ? "text-sbs-red" : ""}`}>
              {formatPrice(product.price, product.currency)}
            </p>
          </div>
          <button
            type="button"
            disabled={!purchasable}
            onClick={() => purchasable && addItem(product)}
            className="micro shrink-0 border border-sbs-red bg-sbs-red px-6 py-3.5 text-white disabled:border-border disabled:bg-muted disabled:text-muted-foreground"
          >
            {ctaLabel(product)}
          </button>
        </div>
      </div>
    </>
  );
}
