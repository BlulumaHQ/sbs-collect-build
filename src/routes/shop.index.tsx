import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { fetchCatalogPage } from "@/commerce/api";
import { validateShopSearch, type ShopSearch } from "@/commerce/search-schema";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SBSBuildRail } from "@/components/SBSBuildRail";
import { CatalogueBrowser } from "@/components/commerce/CatalogueBrowser";

export const Route = createFileRoute("/shop/")({
  validateSearch: validateShopSearch,
  loaderDeps: ({ search }) => ({ search }),
  loader: ({ deps }) => fetchCatalogPage({ data: { scope: { kind: "all" }, search: deps.search } }),
  head: () => ({
    meta: [
      { title: "Shop | Secret Builders Society" },
      {
        name: "description",
        content:
          "Shop figures, model kits, Gunpla, plush, blind boxes, hobby supplies, character goods and apparel at Secret Builders Society in Vancouver. Prices in CAD, ships across Canada.",
      },
      { property: "og:title", content: "Shop | Secret Builders Society" },
      {
        property: "og:description",
        content:
          "Figures, model kits, Gunpla and collector goods from Secret Builders Society, Vancouver.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: "/shop" },
    ],
    links: [{ rel: "canonical", href: "https://secretbuilderssociety.ca/shop" }],
  }),
  component: ShopPage,
});

function ShopPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/shop/" });

  const onChange = (next: ShopSearch) => {
    navigate({ to: ".", search: next });
  };

  return (
    <div>
      <div className="container-sbs py-10 lg:py-14">
        <Breadcrumbs items={[{ label: "Shop" }]} />
        <div className="mt-6">
          <SBSBuildRail index="01" label="Catalogue" />
        </div>
        <h1 className="mt-5 font-display text-4xl md:text-6xl">
          {search.new ? "New Arrivals" : "All Products"}
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          {search.new
            ? "Fresh on the shelf: kits and figures added in the last 30 days, newest first."
            : "Browse the complete Secret Builders Society catalogue across figures, model kits, plush, blind boxes, hobby supplies, character goods, and apparel."}
        </p>

        <div className="mt-10">
          <CatalogueBrowser
            data={Route.useLoaderData()}
            search={search}
            onChange={onChange}
            showCategoryFilter
          />
        </div>
      </div>
    </div>
  );
}
