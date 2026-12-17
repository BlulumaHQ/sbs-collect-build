import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { fetchCatalogPage } from "@/commerce/api";
import { validateShopSearch, type ShopSearch } from "@/commerce/search-schema";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SBSBuildRail } from "@/components/SBSBuildRail";
import { CatalogueBrowser } from "@/components/commerce/CatalogueBrowser";
import { JsonLd } from "@/components/JsonLd";
import { STORE } from "@/config/store";

const DESCRIPTION =
  "Pre-order Bandai Gunpla in Canada from Secret Builders Society, an official Bandai retailer in Vancouver. Ships Canada-wide or pick up on Commercial Dr.";

const TITLE = "Gunpla Pre-orders Canada | Secret Builders Society";

/** Visible on the page below — FAQPage schema uses the same text. */
const PREORDER_FAQS = [
  {
    q: "Where can I pre-order Bandai Gunpla model kits in Canada?",
    a: `Secret Builders Society takes Gunpla pre-orders online at secretbuilderssociety.ca. We are an official Bandai retailer with a shop at ${STORE.addressLine}, ${STORE.city}, and we ship pre-orders across Canada.`,
  },
  {
    q: "When do I pay for a pre-order?",
    a: "You pay when you place the pre-order. Checkout is handled by Shopify and all prices are in Canadian dollars, so there are no duties for Canadian orders.",
  },
  {
    q: "What happens if a release date changes or is cancelled?",
    a: "Release dates are estimates set by the manufacturer and may change. If a release is cancelled, you get a full refund.",
  },
  {
    q: "Can I pick up my pre-order in Vancouver?",
    a: `Yes. Choose "Pickup" at checkout and collect your order at ${STORE.addressLine}, ${STORE.city} once we email you that it is ready. Orders of CA$300 or more ship free across Canada.`,
  },
];

const preorderFaqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: PREORDER_FAQS.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
};

export const Route = createFileRoute("/preorders")({
  // Search params are optional here so plain links to /preorders work.
  validateSearch: (s: Record<string, unknown>): Partial<ShopSearch> => validateShopSearch(s),
  loaderDeps: ({ search }) => ({ search }),
  loader: ({ deps }) =>
    fetchCatalogPage({
      data: {
        scope: { kind: "preorder" },
        search: { ...deps.search, sort: deps.search.sort ?? "featured" },
      },
    }),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: "/preorders" },
    ],
    links: [{ rel: "canonical", href: "https://secretbuilderssociety.ca/preorders" }],
  }),
  component: PreordersPage,
});

function PreordersPage() {
  const page = Route.useLoaderData();
  const raw = Route.useSearch();
  const search: ShopSearch = { ...raw, sort: raw.sort ?? "featured" };
  const navigate = useNavigate({ from: "/preorders" });
  const onChange = (next: ShopSearch) => navigate({ to: ".", search: next });

  return (
    <div>
      <div className="container-sbs py-10 lg:py-14">
        <Breadcrumbs items={[{ label: "Preorders" }]} />
        <div className="mt-6">
          <SBSBuildRail index="04" label="Preorders" />
        </div>
        <h1 className="mt-5 font-display text-4xl md:text-6xl">On the Horizon</h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Pre-order Bandai Gunpla and upcoming collectibles in Canada from Secret Builders Society,
          an official Bandai retailer at {STORE.addressLine}, {STORE.city}. We ship pre-orders
          across Canada, or you can pick yours up at the shop on Commercial Drive.
        </p>

        <div className="mt-10">
          <CatalogueBrowser data={page} search={search} onChange={onChange} showCategoryFilter />
        </div>

        <section className="mt-16" aria-labelledby="preorder-faq">
          <h2 id="preorder-faq" className="font-display text-2xl md:text-3xl">
            Pre-order questions
          </h2>
          <dl className="mt-6 border-t border-border">
            {PREORDER_FAQS.map((item) => (
              <div key={item.q} className="border-b border-border py-6">
                <dt className="font-display text-lg">{item.q}</dt>
                <dd className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                  {item.a}
                </dd>
              </div>
            ))}
          </dl>
        </section>
        <JsonLd data={preorderFaqSchema} />

        <div className="mt-16 border-t border-border pt-8">
          <Link
            to="/shop"
            search={{ sort: "featured" }}
            className="micro border border-charcoal px-6 py-3 transition-colors duration-200 hover:bg-charcoal hover:text-white"
          >
            Back to shop
          </Link>
        </div>
      </div>
    </div>
  );
}
