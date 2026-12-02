import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Menu, MapPin, Phone, Search, ShoppingBag, X } from "lucide-react";
import { MegaMenu } from "./MegaMenu";
import { GundamMegaMenu } from "./GundamMegaMenu";
import { MobileNavigation } from "./MobileNavigation";
import { useCart } from "@/commerce/cart";
import { formatMoneyCAD } from "@/commerce/format";
import { usePrimaryCategories } from "./taxonomy";
import { STORE } from "@/config/store";
import { DeadlineNotice } from "@/components/commerce/DeadlineNotice";

const NAV_SLUGS = ["figures", "model-kits", "hobby-supplies"];

const NAV = [
  { label: "Preorders", to: "/preorders" as const },
  { label: "Brands", to: "/brands" as const },
  { label: "Guides", to: "/guides" as const },
  { label: "About", to: "/about" as const },
  { label: "Contact", to: "/contact" as const },
];

type MegaKey = "shop" | "gundam" | null;

export function SiteHeader() {
  const CATEGORY_NAV = usePrimaryCategories().filter((c) => NAV_SLUGS.includes(c.slug));
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const [mega, setMega] = useState<MegaKey>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  // Mobile: once scrolled, the header shrinks to one compact sticky bar (menu · logo · search · cart).
  const [compact, setCompact] = useState(false);
  const [mobileSearch, setMobileSearch] = useState(false);
  const mobileSearchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (mobileSearch) mobileSearchRef.current?.focus();
  }, [mobileSearch]);
  useEffect(() => {
    // Hysteresis: shrinking the header moves the page up ~90px, so a single threshold
    // made it flip back and forth (flicker). Enter compact late, leave it only near the top.
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = window.scrollY;
        setCompact((prev) => (prev ? y > 40 : y > 220));
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);
  const [query, setQuery] = useState("");
  const { count, subtotal, openDrawer } = useCart();

  useEffect(() => {
    setMega(null);
    setMobileOpen(false);
    setMobileSearch(false);
  }, [pathname]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    navigate({ to: "/search", search: { q } });
  };

  return (
    <>
      <header
        className="sticky top-[-36px] z-[60] bg-card shadow-[0_1px_0_rgba(0,0,0,0.04)] lg:top-0"
        onMouseLeave={() => setMega(null)}
      >
        {/* TIER 1 — utility bar */}
        <div className="bg-charcoal text-white">
          <div className="container-sbs flex h-9 items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(STORE.mapsQuery)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden items-center gap-1.5 text-[13px] text-white/75 hover:text-white sm:flex"
              >
                <MapPin size={14} aria-hidden="true" />
                <span className="truncate">
                  <span className="hidden sm:inline">
                    {STORE.addressLine}, {STORE.city}, {STORE.region}
                  </span>
                  <span className="sm:hidden">Vancouver, BC</span>
                </span>
              </a>
              <Link
                to="/shipping-information"
                className="truncate text-[13px] text-white/75 hover:text-white sm:hidden"
              >
                Free shipping on CA$300+
              </Link>
              <span className="hidden h-3 w-px bg-white/20 sm:block" aria-hidden="true" />
              <a
                href={STORE.phoneHref}
                className="hidden items-center gap-1.5 text-[13px] text-white/75 hover:text-white sm:flex"
              >
                <Phone size={14} aria-hidden="true" />
                {STORE.phone}
              </a>
            </div>

            <div className="flex shrink-0 items-center gap-5">
              <Link
                to="/shipping-information"
                className="hidden text-[13px] text-white/75 hover:text-white md:inline"
              >
                Free Shipping CA$300+
              </Link>
              <span className="hidden text-[13px] text-white/50 lg:inline">
                {STORE.currencyLabel}
              </span>
              <Link to="/account" className="text-[13px] text-white/75 hover:text-white">
                My Account
              </Link>
            </div>
          </div>
        </div>

        <DeadlineNotice variant="bar" />

        {/* TIER 2 — brand + search + cart */}
        <div className="border-b border-border bg-card">
          <div
            className={`container-sbs flex items-center gap-3 transition-[padding] duration-200 sm:gap-6 lg:h-[108px] lg:py-0 ${
              compact ? "py-1.5" : "py-3"
            }`}
          >
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="-ml-2 inline-flex h-11 min-w-11 items-center justify-center gap-1.5 px-2 lg:hidden"
            >
              <Menu size={22} aria-hidden="true" />
              <span className="micro-sm hidden sm:inline">Menu</span>
            </button>

            <Link to="/" aria-label="Secret Builders Society — home" className="shrink-0">
              <img
                src="/images/brand/sbs-horizontal-light-bg.svg"
                alt="Secret Builders Society"
                width={310}
                height={87}
                className={`object-contain object-left transition-[height,width] duration-200 md:h-[68px] md:w-[240px] lg:h-[86px] lg:w-[310px] ${
                  compact ? "h-9 w-[128px]" : "h-12 w-[168px]"
                }`}
              />
            </Link>

            <form
              onSubmit={submit}
              role="search"
              className="mx-auto hidden w-full max-w-[680px] items-stretch md:flex"
              aria-label="Search the catalogue"
            >
              <div className="relative flex-1">
                <Search
                  size={18}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search products, brands, series, SKU or UPC"
                  aria-label="Search products, brands, series, SKU or UPC"
                  maxLength={120}
                  className="h-13 w-full border border-border border-r-0 bg-white py-3.5 pl-11 pr-4 text-base outline-none placeholder:text-muted-foreground focus:border-charcoal"
                />
              </div>
              <button
                type="submit"
                className="micro bg-sbs-red px-8 text-white hover:bg-sbs-red-deep"
              >
                Search
              </button>
            </form>

            <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-3">
              {compact ? (
                <button
                  type="button"
                  onClick={() => setMobileSearch((v) => !v)}
                  aria-label={mobileSearch ? "Close search" : "Search"}
                  aria-expanded={mobileSearch}
                  className="inline-flex h-11 w-11 items-center justify-center md:hidden"
                >
                  {mobileSearch ? (
                    <X size={22} aria-hidden="true" />
                  ) : (
                    <Search size={22} aria-hidden="true" />
                  )}
                </button>
              ) : null}
              <button
                type="button"
                onClick={openDrawer}
                aria-label={`Cart, ${count} items, ${formatMoneyCAD(subtotal)}`}
                className="relative inline-flex min-h-11 items-center gap-3 border border-charcoal bg-charcoal px-3 py-2.5 text-white transition-colors duration-200 hover:border-sbs-red hover:bg-sbs-red sm:px-4 sm:py-3 lg:px-5"
              >
                <ShoppingBag size={20} aria-hidden="true" />
                <span className="hidden text-left leading-tight sm:block">
                  <span className="micro-sm block">Cart ({count})</span>
                  <span className="block text-[13px] text-white/75">
                    {formatMoneyCAD(subtotal)}
                  </span>
                </span>
                {count > 0 ? (
                  <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-sbs-red px-1 text-[11px] font-semibold leading-none text-white ring-2 ring-card sm:hidden">
                    {count}
                  </span>
                ) : null}
              </button>
            </div>
          </div>

          {/* mobile search */}
          <form
            onSubmit={submit}
            role="search"
            className={`container-sbs pb-3 md:hidden ${!compact || mobileSearch ? "flex" : "hidden"}`}
          >
            <input
              ref={mobileSearchRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products, brands, series, SKU…"
              aria-label="Search the catalogue"
              maxLength={120}
              className="h-11 w-full border border-border border-r-0 bg-white px-3 text-base outline-none focus:border-charcoal"
            />
            <button type="submit" className="micro bg-sbs-red px-5 text-white">
              Go
            </button>
          </form>
        </div>

        {/* TIER 3 — primary navigation */}
        <div className="hidden border-b border-border bg-card lg:block">
          <div className="container-sbs flex h-[50px] items-center gap-6 xl:gap-7">
            <button
              type="button"
              aria-expanded={mega === "shop"}
              onClick={() => setMega((v) => (v === "shop" ? null : "shop"))}
              onMouseEnter={() => setMega("shop")}
              className={`text-[14px] font-medium uppercase tracking-wide transition-colors duration-200 ${
                mega === "shop" ? "text-sbs-red" : "hover:text-sbs-red"
              }`}
            >
              Shop All
            </button>
            <button
              type="button"
              aria-expanded={mega === "gundam"}
              onClick={() => setMega((v) => (v === "gundam" ? null : "gundam"))}
              onMouseEnter={() => setMega("gundam")}
              className={`text-[14px] font-semibold uppercase tracking-wide transition-colors duration-200 ${
                mega === "gundam" || pathname === "/gundam"
                  ? "text-sbs-red"
                  : "text-sbs-red/90 hover:text-sbs-red"
              }`}
            >
              Gundam
            </button>
            {CATEGORY_NAV.map((c) => (
              <Link
                key={c.slug}
                to="/shop/$category"
                params={{ category: c.slug }}
                search={{ sort: "featured" }}
                onMouseEnter={() => setMega(null)}
                className="whitespace-nowrap text-[14px] font-medium uppercase tracking-wide transition-colors duration-200 hover:text-sbs-red"
                activeProps={{ className: "text-sbs-red" }}
              >
                {c.name}
              </Link>
            ))}
            <span className="h-4 w-px bg-border" aria-hidden="true" />
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onMouseEnter={() => setMega(null)}
                className="whitespace-nowrap text-[14px] font-medium uppercase tracking-wide transition-colors duration-200 hover:text-sbs-red"
                activeProps={{ className: "text-sbs-red" }}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>

        {mega === "shop" ? (
          <div className="hidden lg:block">
            <MegaMenu onNavigate={() => setMega(null)} />
          </div>
        ) : null}
        {mega === "gundam" ? (
          <div className="hidden lg:block">
            <GundamMegaMenu onNavigate={() => setMega(null)} />
          </div>
        ) : null}
      </header>

      <MobileNavigation open={mobileOpen} onClose={() => setMobileOpen(false)} />
    </>
  );
}
