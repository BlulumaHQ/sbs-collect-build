import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { CATEGORY_ORDER, categorySlug } from "@/commerce/adapter";
import { fetchCatalogPage } from "@/commerce/api";
import { validateShopSearch, type ShopSearch } from "@/commerce/search-schema";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SBSBuildRail } from "@/components/SBSBuildRail";
import { CatalogueBrowser } from "@/components/commerce/CatalogueBrowser";
import { CATEGORY_COPY } from "@/content/categories";

export const Route = createFileRoute("/shop/$category")({
  validateSearch: validateShopSearch,
  loaderDeps: ({ search }) => ({ search }),
  loader: async ({ params, deps }) => {
    const name = CATEGORY_ORDER.find((n) => categorySlug(n) === params.category);
    if (!name) throw notFound();
    const page = await fetchCatalogPage({
      data: { scope: { kind: "category", slug: params.category }, search: deps.search },
    });
    return { category: { name, slug: params.category }, page };
  },
  head: ({ loaderData, params }) => {
    const name = loaderData?.category.name;
    if (!name) {
      return { meta: [{ title: "Shop | Secret Builders Society" }] };
    }
    const title = `${name} | Secret Builders Society`;
    const description =
      CATEGORY_COPY[params.category]?.description ??
      `${name} at Secret Builders Society, Vancouver. Prices in CAD, ships across Canada.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        { property: "og:url", content: `/shop/${params.category}` },
      ],
      links: [{ rel: "canonical", href: `https://secretbuilderssociety.ca/shop/${params.category}` }],
    };
  },
  component: CategoryPage,
});

function CategoryPage() {
  const { category, page } = Route.useLoaderData();
  const count = page.facets.categories[0]?.count ?? page.total;
  const search = Route.useSearch();
  const params = Route.useParams();
  const navigate = useNavigate({ from: "/shop/$category" });

  const onChange = (next: ShopSearch) => {
    navigate({ to: ".", params, search: next });
  };

  return (
    <div>
      <div className="container-sbs py-6 sm:py-10 lg:py-14">
        <Breadcrumbs items={[{ label: "Shop", to: "/shop" }, { label: category.name }]} />
        <div className="mt-6 hidden sm:block">
          <SBSBuildRail index="01" label={`${category.name} Index`} />
        </div>
        <h1 className="mt-4 font-display text-3xl sm:mt-5 sm:text-4xl md:text-6xl">
          {category.name}
        </h1>
        {CATEGORY_COPY[category.slug] ? (
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted-foreground max-sm:clamp-2 sm:mt-4 sm:text-[17px]">
            {CATEGORY_COPY[category.slug]!.intro}
          </p>
        ) : null}
        <p className="micro mt-4 text-muted-foreground">
          {count} {count === 1 ? "product" : "products"} listed
        </p>
        {category.slug === "model-kits" ? (
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              to="/gundam"
              search={{ sort: "featured" }}
              className="micro text-sbs-red hover:underline"
            >
              Shop Gundam by grade →
            </Link>
            <Link to="/guides" className="micro text-sbs-red hover:underline">
              Beginner guides →
            </Link>
          </div>
        ) : null}

        <div className="mt-6 sm:mt-10">
          <CatalogueBrowser data={page} search={search} onChange={onChange} />
        </div>
      </div>
    </div>
  );
}
