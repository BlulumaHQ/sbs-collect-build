import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";

import type { CommerceProduct } from "@/types/commerce";
import { formatPrice } from "@/commerce/format";
import { FramedImage } from "@/components/commerce/FramedImage";

/**
 * Home hero — three coded slides (design picks 1A / 2B / 3B). Photos are only
 * backgrounds; every word and button is code.
 *   brand    — shop interior + Unity Tattoo split, "The Secret's Out."
 *   hot      — shelf photo, live in-stock cards (Shopify tag `hot`, else the shop's own stock)
 *   preorder — Levi + Godzilla cards on navy
 */
type SlideKind = "sale" | "assemble" | "brand" | "hot" | "preorder";

/** Black Friday: 15% off everything (Shopify automatic discount) until Nov 30, 11:59 PM Vancouver. */
const SALE_ENDS = Date.parse("2026-12-01T08:00:00Z");
const SALE_ON = Date.now() < SALE_ENDS;

/** Gundam Assemble takes the lead slot once the Black Friday slide comes down. */
const ALL_SLIDES: { kind: SlideKind; background: string }[] = [
  ...(SALE_ON
    ? [{ kind: "sale" as const, background: "#7A1620" }]
    : [{ kind: "assemble" as const, background: "#0E1622" }]),
  { kind: "brand", background: "#141414" },
  { kind: "hot", background: "#111111" },
  { kind: "preorder", background: "#172026" },
];

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="micro self-start border border-white/45 px-3.5 py-2 text-white">{children}</p>
  );
}

function Cta({
  to,
  label,
  variant,
  active,
  search,
}: {
  to: "/gundam" | "/guides" | "/shop" | "/preorders" | "/search";
  label: string;
  variant: "red" | "white" | "ghost";
  active: boolean;
  search?: { q: string };
}) {
  const style =
    variant === "red"
      ? "bg-sbs-red text-white hover:bg-sbs-red-deep"
      : variant === "white"
        ? "bg-white text-charcoal hover:bg-sbs-red hover:text-white"
        : "border border-white/60 text-white hover:bg-white hover:text-charcoal";
  return (
    <Link
      to={to}
      search={search as never}
      tabIndex={active ? 0 : -1}
      className={`micro inline-flex min-h-[48px] items-center gap-3 px-6 transition-colors duration-200 lg:min-h-[52px] lg:px-7 ${style}`}
    >
      {label} <span aria-hidden="true">→</span>
    </Link>
  );
}

function SaleSlide({ active, first }: { active: boolean; first: boolean }) {
  const Title = first ? "h2" : "p";
  return (
    <>
      <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_85%_40%,#A51D2A_0%,#7A1620_45%,#3D0B10_100%)]" />
      <p
        aria-hidden="true"
        className="pointer-events-none absolute -right-6 top-1/2 hidden -translate-y-1/2 select-none font-display text-[360px] font-bold leading-none tracking-[-0.06em] text-transparent [-webkit-text-stroke:2px_rgba(255,255,255,0.22)] lg:block xl:text-[440px]"
      >
        15%
      </p>
      <div className="container-sbs relative flex h-full items-center pb-10">
        <div className="flex max-w-[680px] flex-col gap-5 lg:gap-6">
          <Eyebrow>Black Friday · Ends Nov 30</Eyebrow>
          <Title className="font-display text-[44px] font-bold uppercase leading-[0.92] tracking-[-0.02em] text-white sm:text-6xl lg:text-[88px]">
            Black Friday Sale
          </Title>
          <p className="font-display text-[40px] font-bold uppercase leading-none tracking-[-0.02em] text-white sm:text-5xl lg:text-[64px]">
            15% off <span className="text-[#FFD7DB]">everything</span>
          </p>
          <p className="max-w-[520px] text-base leading-relaxed text-white/85 lg:text-xl">
            Gunpla, figures, tools and pre-orders. No code needed — 15% comes off automatically at
            checkout.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Cta to="/shop" label="Shop the sale" variant="white" active={active} />
            <Cta to="/gundam" label="Shop Gunpla" variant="ghost" active={active} />
          </div>
        </div>
      </div>
    </>
  );
}

function ProductCards({ products, active }: { products: CommerceProduct[]; active: boolean }) {
  return (
    <ul className="flex gap-3 lg:gap-4">
      {products.map((p, i) => (
        <li key={p.id} className={i === 2 ? "hidden sm:block" : undefined}>
          <Link
            to="/product/$handle"
            params={{ handle: p.handle }}
            tabIndex={active ? 0 : -1}
            className="group flex w-[150px] flex-col bg-white sm:w-[200px] lg:w-[248px]"
          >
            <div className="relative aspect-square w-full overflow-hidden bg-white">
              <FramedImage
                src={p.image}
                frame={p.frame}
                alt={p.title}
                className="transition-transform duration-500 group-hover:scale-[1.04]"
              />
            </div>
            <div className="flex flex-col gap-1.5 border-t border-border px-3 pb-3 pt-2.5 lg:px-4 lg:pb-4">
              <p className="micro-sm clamp-1 text-muted-foreground">{p.vendor}</p>
              <p className="clamp-3 h-[3.4rem] overflow-hidden text-[13px] font-medium leading-snug text-charcoal sm:clamp-2 sm:h-[2.25rem] lg:h-[2.6rem] lg:text-[15px]">
                {p.title}
              </p>
              <div className="flex items-center justify-between">
                <span className="font-display text-base font-semibold text-charcoal lg:text-lg">
                  {formatPrice(p.price, p.currency)}
                </span>
                <span className="micro-sm hidden border border-emerald-700 px-1.5 py-0.5 text-emerald-700 sm:inline">
                  In stock
                </span>
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function AssembleSlide({
  active,
  first,
  products,
}: {
  active: boolean;
  first: boolean;
  products: CommerceProduct[];
}) {
  const Title = first ? "h2" : "p";
  return (
    <>
      <div className="absolute inset-0 bg-[radial-gradient(110%_90%_at_80%_45%,#1E3350_0%,#0E1622_55%,#080C12_100%)]" />
      {/* tactical-board grid, faded towards the copy */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.06)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:linear-gradient(90deg,transparent_0%,black_55%)]" />
      <p
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-10 right-[-2%] hidden select-none font-display text-[220px] font-bold uppercase leading-none tracking-[-0.05em] text-transparent [-webkit-text-stroke:2px_rgba(255,255,255,0.14)] lg:block xl:text-[260px]"
      >
        Assemble
      </p>
      <div className="container-sbs relative flex h-full flex-col justify-center gap-5 pb-20 sm:gap-6 sm:pb-14 lg:flex-row lg:items-center lg:justify-between lg:gap-12 lg:pb-0">
        <div className="flex max-w-[520px] flex-col gap-4 lg:gap-5">
          <div className="hidden sm:block">
            <Eyebrow>New from Bandai · In stock</Eyebrow>
          </div>
          <Title className="font-display text-[40px] font-bold uppercase leading-[0.92] tracking-[-0.02em] text-white sm:text-6xl lg:text-[76px]">
            Gundam
            <br />
            <span className="text-sbs-red">Assemble</span>
          </Title>
          <p className="hidden max-w-[460px] text-base leading-relaxed text-white/85 sm:block lg:text-lg">
            The Gundam tabletop battle game. Build your squad, paint your miniatures, take the fight
            to the table. Starter set, expansions and paint pack in stock.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Cta
              to="/search"
              search={{ q: "gundam assemble" }}
              label="Shop Gundam Assemble"
              variant="red"
              active={active}
            />
          </div>
        </div>
        <ProductCards products={products} active={active} />
      </div>
    </>
  );
}

function BrandSlide({ active, first }: { active: boolean; first: boolean }) {
  const Title = first ? "h2" : "p";
  return (
    <>
      <img
        src="/images/hero/shop-interior.webp"
        alt="Inside Secret Builders Society toy shop on Commercial Drive, Vancouver"
        loading={first ? "eager" : "lazy"}
        className="absolute inset-0 h-full w-full object-cover object-[60%_40%] lg:right-auto lg:w-[57.3%]"
      />
      <img
        src="/images/hero/tattoo-interior.webp"
        alt="Unity Tattoo studio sharing the space with Secret Builders Society, Vancouver"
        loading="lazy"
        className="absolute inset-y-0 right-0 hidden h-full w-[42.5%] object-cover lg:block"
      />
      <div className="absolute inset-y-0 left-[57.3%] hidden w-1 bg-sbs-red lg:block" />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(16,16,16,0.92)_0%,rgba(16,16,16,0.78)_36%,rgba(16,16,16,0.3)_62%,rgba(16,16,16,0.12)_100%)] max-lg:bg-[linear-gradient(180deg,rgba(16,16,16,0.55)_0%,rgba(16,16,16,0.85)_100%)]" />
      <p className="micro absolute bottom-24 left-[calc(57.3%+20px)] hidden bg-black/70 px-2.5 py-1.5 text-white lg:block">
        × Unity Tattoo
      </p>
      <div className="container-sbs relative flex h-full items-center pb-10">
        <div className="flex max-w-[640px] flex-col gap-5 lg:gap-6">
          <Eyebrow>
            Gunpla &amp; Collectibles
            <span className="hidden sm:inline"> · Commercial Drive, Vancouver</span>
          </Eyebrow>
          <Title className="font-display text-[44px] font-bold uppercase leading-[0.95] tracking-[-0.02em] text-white sm:text-6xl lg:text-[84px]">
            The Secret&apos;s Out.
          </Title>
          <p className="max-w-[560px] text-base leading-relaxed text-white/85 lg:text-xl">
            Vancouver&apos;s builders&apos; society — Gunpla, figures and tools, hand-picked by a
            21-year toy-trade veteran. Inside a working tattoo shop.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Cta to="/gundam" label="Shop Gunpla" variant="red" active={active} />
            <Cta to="/guides" label="Beginner's Guide" variant="ghost" active={active} />
          </div>
        </div>
      </div>
    </>
  );
}

function HotSlide({ active, hot }: { active: boolean; hot: CommerceProduct[] }) {
  return (
    <>
      <img
        src="/images/hero/gunpla-shelf.webp"
        alt="Shelves of Gundam model kits (Gunpla) at Secret Builders Society Vancouver"
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover object-[50%_30%]"
      />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(14,14,14,0.9)_0%,rgba(14,14,14,0.75)_45%,rgba(14,14,14,0.45)_100%)]" />
      <div className="container-sbs relative flex h-full flex-col justify-center gap-6 pb-14 lg:flex-row lg:items-center lg:justify-between lg:gap-12 lg:pb-0">
        <div className="flex max-w-[520px] flex-col gap-4 lg:gap-5">
          <Eyebrow>In stock now</Eyebrow>
          <p className="font-display text-[40px] font-bold uppercase leading-[0.95] tracking-[-0.02em] text-white sm:text-6xl lg:text-[72px]">
            On Our Shelf
          </p>
          <p className="hidden text-lg leading-relaxed text-white/85 sm:block">
            Picked by the shop — ships within 3 business days, or pick up in store.
          </p>
          <div className="pt-1">
            <Cta to="/shop" label="Shop in-stock" variant="red" active={active} />
          </div>
        </div>
        <ProductCards products={hot} active={active} />
      </div>
    </>
  );
}

function PreorderSlide({ active }: { active: boolean }) {
  return (
    <div className="container-sbs relative flex h-full flex-col justify-center gap-6 pb-14 lg:flex-row-reverse lg:items-center lg:justify-between lg:gap-12 lg:pb-0">
      <div className="flex gap-3 lg:gap-5">
        <figure className="relative h-[150px] w-[130px] bg-[#ece7e6] sm:h-[220px] sm:w-[190px] lg:h-[500px] lg:w-[340px]">
          <img
            src="/images/hero/levi.webp"
            alt="Hiya Toys Exquisite Basic Levi Ackerman 1/12 figure"
            loading="lazy"
            className="h-full w-full object-cover object-center"
          />
          <figcaption className="micro-sm absolute bottom-3.5 left-4 hidden bg-white/80 px-1.5 py-0.5 text-charcoal sm:block">
            Levi Ackerman · 1/12
          </figcaption>
        </figure>
        <figure className="relative h-[150px] w-[150px] bg-white sm:h-[220px] sm:w-[220px] lg:h-[500px] lg:w-[380px]">
          <img
            src="/images/hero/godzilla.webp"
            alt="MegaHouse Petitrama DX Godzilla Minus One repaint version diorama"
            loading="lazy"
            className="h-full w-full object-contain p-3 sm:pb-8 lg:p-6 lg:pb-12"
          />
          <figcaption className="micro-sm absolute bottom-3.5 left-4 hidden bg-white/80 px-1.5 py-0.5 text-charcoal sm:block">
            Godzilla -1.0 · Petitrama DX
          </figcaption>
        </figure>
      </div>
      <div className="flex max-w-[520px] flex-col gap-4 lg:gap-5">
        <Eyebrow>Pre-order · Closing Dec 10</Eyebrow>
        <p className="font-display text-[36px] font-bold uppercase leading-[0.95] tracking-[-0.02em] text-white sm:text-5xl lg:text-[68px]">
          Two Legends.
          <br />
          One Deadline.
        </p>
        <div className="hidden flex-col gap-1.5 text-base leading-relaxed text-white/80 sm:flex">
          <p>
            <strong className="font-semibold text-white">Levi Ackerman</strong> — Hiya Toys
            Exquisite Basic, 1/12 scale
          </p>
          <p>
            <strong className="font-semibold text-white">Godzilla -1.0</strong> — MegaHouse
            Petitrama DX, repaint
          </p>
        </div>
        <div className="pt-1">
          <Cta to="/preorders" label="Shop pre-orders" variant="white" active={active} />
        </div>
      </div>
    </div>
  );
}

const INTERVAL = 6000;

export function HeroCarousel({
  hot,
  assemble,
}: {
  hot: CommerceProduct[];
  assemble: CommerceProduct[];
}) {
  // Drop the Assemble slide if the products ever sell out.
  const SLIDES = ALL_SLIDES.filter((s) => s.kind !== "assemble" || assemble.length > 0);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);

  const count = SLIDES.length;
  const go = useCallback(
    (next: number) => {
      setIndex(((next % count) + count) % count);
    },
    [count],
  );

  useEffect(() => {
    if (paused) return undefined;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return undefined;
    }
    const onVisibility = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), INTERVAL);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [paused, count]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured campaigns"
      className="relative isolate w-full overflow-hidden"
      style={{ backgroundColor: SLIDES[index]!.background }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(index + 1);
        if (e.key === "ArrowLeft") go(index - 1);
      }}
      tabIndex={0}
      onTouchStart={(e) => {
        touchX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const start = touchX.current;
        const end = e.changedTouches[0]?.clientX ?? null;
        if (start === null || end === null) return;
        if (Math.abs(end - start) > 48) go(index + (end < start ? 1 : -1));
        touchX.current = null;
      }}
    >
      <h1 className="sr-only">Gundam model kits, figures and collectibles in Vancouver</h1>
      <div className="relative h-[560px] w-full sm:h-[600px] lg:h-[680px]">
        {SLIDES.map((slide, i) => {
          const active = i === index;
          return (
            <div
              key={slide.kind}
              aria-hidden={!active}
              className={`absolute inset-0 transition-opacity duration-700 ease-out ${
                active ? "opacity-100" : "pointer-events-none opacity-0"
              }`}
              style={{ backgroundColor: slide.background }}
            >
              {slide.kind === "sale" ? (
                <SaleSlide active={active} first={i === 0} />
              ) : slide.kind === "assemble" ? (
                <AssembleSlide active={active} first={i === 0} products={assemble} />
              ) : slide.kind === "brand" ? (
                <BrandSlide active={active} first={i === 0} />
              ) : slide.kind === "hot" ? (
                <HotSlide active={active} hot={hot} />
              ) : (
                <PreorderSlide active={active} />
              )}
            </div>
          );
        })}

        {/* controls */}
        <div className="container-sbs pointer-events-none absolute inset-x-0 bottom-7 flex items-center justify-between">
          <div className="pointer-events-auto flex gap-2.5">
            {SLIDES.map((slide, i) => (
              <button
                key={slide.kind}
                type="button"
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === index}
                onClick={() => go(i)}
                className={`h-1.5 w-10 transition-colors duration-200 ${
                  i === index ? "bg-sbs-red" : "bg-white/30 hover:bg-white/60"
                }`}
              />
            ))}
          </div>
          <div className="pointer-events-auto flex gap-2">
            {(["prev", "next"] as const).map((dir) => (
              <button
                key={dir}
                type="button"
                aria-label={dir === "prev" ? "Previous slide" : "Next slide"}
                onClick={() => go(index + (dir === "prev" ? -1 : 1))}
                className={`flex h-11 w-11 items-center justify-center border text-lg transition-colors duration-200 ${"border-white/35 text-white hover:bg-white hover:text-charcoal"}`}
              >
                {dir === "prev" ? "‹" : "›"}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
