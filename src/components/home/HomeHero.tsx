import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import gsap from "gsap";

import { HeroStage, type HeroSlide } from "@/components/hero-stage";

/**
 * Home hero — Hero工廠 H07 Collage Stack.
 * Slide 1 is designed (fanned stack of real shop photos that tilts in 3D with the cursor);
 * slides 2–5 are real photos, each with its own copy, reveal and text entrance.
 * Header sits above the hero. Its height changes (196px desktop / 184px phone, +36px while a holiday
 * deadline bar shows), so HomeHero writes the real height to --sbs-hdr and the sizes use it.
 * Sizes (Hero工廠 round 2): phone max(440, min(560, 100svh − header − 120)), tablet portrait
 * min(70svh, 640), laptop/desktop min(80svh, 750, 100svh − header − 64) but never below 460.
 */
const HERO_H =
  "h-[max(440px,min(560px,calc(100svh_-_var(--sbs-hdr,184px)_-_120px)))] md:h-[min(70svh,640px)] lg:h-[max(460px,min(80svh,750px,calc(100svh_-_var(--sbs-hdr,196px)_-_64px)))]";

type To =
  | "/gundam"
  | "/shop"
  | "/preorders"
  | "/contact"
  | "/pickup-information"
  | "/shipping-information"
  | "/guides/gunpla-grades-explained";

function Cta({
  to,
  label,
  variant,
}: {
  to: To;
  label: string;
  variant: "red" | "white" | "ghost";
}) {
  const style =
    variant === "red"
      ? "bg-sbs-red text-white hover:bg-sbs-red-deep"
      : variant === "white"
        ? "bg-white text-charcoal hover:bg-sbs-red hover:text-white"
        : "border border-white/60 text-white hover:bg-white hover:text-charcoal";
  const search =
    to === "/shop" || to === "/gundam" || to === "/preorders" ? { sort: "featured" } : undefined;
  return (
    <Link
      to={to}
      search={search as never}
      className={`micro inline-flex min-h-[48px] items-center gap-3 px-6 transition-colors duration-200 lg:min-h-[52px] lg:px-7 ${style}`}
    >
      {label} <span aria-hidden="true">→</span>
    </Link>
  );
}

function Copy({
  eyebrow,
  title,
  body,
  ctas,
  main = false,
  aside,
}: {
  eyebrow: string;
  title: ReactNode;
  body: string;
  ctas: ReactNode;
  main?: boolean;
  aside?: ReactNode;
}) {
  const H = main ? "h1" : "h2";
  return (
    <div className="relative h-full">
      {/* extra tint on small screens where the copy sits over the whole photo */}
      {!main && (
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-black/35 lg:hidden" />
      )}
      <div className="container-sbs relative flex h-full items-center pb-16 lg:pb-10">
        <div className="flex h-full w-full items-center justify-between gap-10">
          <div className="flex max-w-[620px] flex-col gap-4 lg:gap-6">
            <p
              data-hero-in
              className="micro self-start border border-white/45 px-3.5 py-2 text-white"
            >
              {eyebrow}
            </p>
            <H
              data-hero-title
              className="font-display text-[40px] font-bold uppercase leading-[0.94] tracking-[-0.02em] text-white max-md:[@media(max-height:700px)]:text-[34px] sm:text-6xl lg:text-[clamp(44px,min(5.6vw,8.5svh),80px)]"
            >
              {title}
            </H>
            <p
              data-hero-in
              className={`max-w-[520px] text-base leading-relaxed text-white/85 lg:text-xl ${
                main
                  ? "max-md:[@media(max-height:700px)]:hidden lg:[@media(max-height:940px)]:hidden"
                  : "lg:[@media(max-height:760px)]:hidden"
              }`}
            >
              {body}
            </p>
            <div data-hero-in className="flex flex-wrap gap-3 pt-1">
              {ctas}
            </div>
          </div>
          {aside}
        </div>
      </div>
    </div>
  );
}

/* ---------- H07 collage: real photos fanned in a stack, tilting with the cursor ---------- */
const STACK = [
  {
    src: "/images/hero/hero-zoids.webp",
    alt: "Zoids model kit sold at Secret Builders Society, Vancouver",
    cls: "left-[2%] top-[14%] w-[52%] aspect-[16/10] -rotate-[9deg]",
    z: 10,
  },
  {
    src: "/images/store/sbs-shop-interior-wide.webp",
    alt: "Inside Secret Builders Society Gundam store on Commercial Drive, Vancouver",
    cls: "right-[0%] top-[4%] w-[54%] aspect-[16/10] rotate-[7deg]",
    z: 20,
  },
  {
    src: "/images/hero/levi.webp",
    alt: "Levi anime figure from Secret Builders Society",
    cls: "left-[8%] bottom-[6%] w-[38%] aspect-[4/5] -rotate-[4deg] bg-[#ece7e6]",
    z: 30,
  },
  {
    src: "/images/hero/hero-gundam.webp",
    alt: "Gunpla Gundam model kit from Secret Builders Society, Vancouver",
    cls: "left-[30%] top-[24%] w-[48%] aspect-[4/3] rotate-[2deg]",
    z: 40,
  },
  {
    src: "/images/hero/godzilla.webp",
    alt: "Godzilla figure from Secret Builders Society",
    cls: "right-[3%] bottom-[4%] w-[30%] aspect-square rotate-[10deg] bg-white",
    z: 50,
  },
];

function CollageStack() {
  const wrap = useRef<HTMLDivElement>(null);
  const plane = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const w = wrap.current,
      p = plane.current;
    if (!w || !p) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || window.innerWidth < 1024)
      return;
    const cards = p.querySelectorAll<HTMLElement>("[data-card]");
    const rx = gsap.quickTo(p, "rotationX", { duration: 0.9, ease: "power3" });
    const ry = gsap.quickTo(p, "rotationY", { duration: 0.9, ease: "power3" });
    const host = w.closest("section") ?? w;
    const move = (e: Event) => {
      const ev = e as PointerEvent;
      const r = w.getBoundingClientRect();
      const nx = (ev.clientX - (r.left + r.width / 2)) / r.width;
      const ny = (ev.clientY - (r.top + r.height / 2)) / r.height;
      ry(Math.max(-1, Math.min(1, nx)) * 16);
      rx(Math.max(-1, Math.min(1, ny)) * -12);
      cards.forEach((c, i) =>
        gsap.to(c, { z: 18 + i * 22, x: nx * i * 6, y: ny * i * 4, duration: 0.9, ease: "power3" }),
      );
    };
    const leave = () => {
      rx(0);
      ry(0);
      cards.forEach((c) => gsap.to(c, { z: 0, x: 0, y: 0, duration: 1, ease: "power3" }));
    };
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", leave);
    return () => {
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
    };
  }, []);
  return (
    <div
      ref={wrap}
      aria-hidden
      className="relative hidden aspect-[6/5] h-[min(500px,calc(100%_-_120px))] w-auto max-w-[44%] shrink-0 [perspective:1200px] lg:block"
    >
      <div ref={plane} className="absolute inset-0 [transform-style:preserve-3d]">
        {STACK.map((c) => (
          <div
            key={c.src}
            data-card
            data-hero-in
            className={`absolute overflow-hidden border-[6px] border-white shadow-[0_30px_60px_-20px_rgba(0,0,0,0.75)] ${c.cls}`}
            style={{ zIndex: c.z }}
          >
            <img src={c.src} alt={c.alt} className="h-full w-full object-cover" loading="eager" />
          </div>
        ))}
        <p className="micro absolute -bottom-2 left-[38%] z-[60] -rotate-[3deg] whitespace-nowrap bg-sbs-red px-3 py-1.5 text-white">
          Hand-picked in Vancouver
        </p>
      </div>
    </div>
  );
}

/* small static stack for phones / tablets */
function MiniStack() {
  return (
    <div
      aria-hidden
      className="flex basis-full gap-2 pt-2 max-md:[@media(max-height:900px)]:hidden lg:hidden"
    >
      {[
        { src: "/images/hero/hero-gundam.webp", alt: "Gunpla Gundam model kit" },
        { src: "/images/hero/levi.webp", alt: "Levi anime figure" },
        { src: "/images/hero/godzilla.webp", alt: "Godzilla figure" },
      ].map(({ src, alt }, i) => (
        <div
          key={src}
          className={`h-[72px] w-[92px] overflow-hidden border-[3px] border-white bg-white shadow-lg sm:h-[96px] sm:w-[124px] ${
            i === 0 ? "-rotate-[5deg]" : i === 1 ? "rotate-[3deg]" : "-rotate-[2deg]"
          }`}
        >
          <img src={src} alt={alt} className="h-full w-full object-cover" />
        </div>
      ))}
    </div>
  );
}

const SLIDES: HeroSlide[] = [
  {
    kind: "designed",
    canvas: "none",
    reveal: "fade",
    textFx: "chars",
    content: (
      <>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:linear-gradient(90deg,transparent_0%,black_70%)]"
        />
        <Copy
          main
          eyebrow="Gunpla & Collectibles · Commercial Drive"
          title={
            <>
              Gunpla, figures <span className="text-[#FF6B78]">&amp; collectibles</span> in
              Vancouver
            </>
          }
          body="Hand-picked by a 21-year toy-trade veteran. Shop online and we ship across Canada, or pick up at the shop."
          ctas={
            <>
              <Cta to="/gundam" label="Shop Gunpla" variant="red" />
              <Cta to="/shop" label="Shop all" variant="ghost" />
              <MiniStack />
            </>
          }
          aside={<CollageStack />}
        />
      </>
    ),
  },
  {
    kind: "photo",
    src: "/images/hero/hero-gundam.webp",
    alt: "Gundam model kit posed against a dark starfield",
    reveal: "shutters",
    textFx: "blur",
    content: (
      <Copy
        eyebrow="Gunpla · HG to PG"
        title={
          <>
            Every grade.
            <br />
            <span className="text-[#FF6B78]">On the shelf.</span>
          </>
        }
        body="High Grade to Perfect Grade, plus the nippers, paints and tools to finish the build."
        ctas={
          <>
            <Cta to="/gundam" label="Shop Gunpla" variant="red" />
            <Cta to="/guides/gunpla-grades-explained" label="Grades explained" variant="ghost" />
          </>
        }
      />
    ),
  },
  {
    kind: "photo",
    src: "/images/store/sbs-shop-interior-wide.webp",
    alt: "Inside Secret Builders Society on Commercial Drive, Vancouver",
    reveal: "circle",
    textFx: "lines",
    content: (
      <Copy
        eyebrow="Visit us · Commercial Drive"
        title={
          <>
            Inside a working
            <br />
            tattoo shop.
          </>
        }
        body="We share the space with Unity Tattoo. Drop in, browse the shelves, or pick up your online order."
        ctas={
          <>
            <Cta to="/pickup-information" label="Pickup info" variant="white" />
            <Cta to="/contact" label="Find the shop" variant="ghost" />
          </>
        }
      />
    ),
  },
  {
    kind: "photo",
    src: "/images/hero/hero-zoids.webp",
    alt: "Zoids model kit on a dark studio background",
    reveal: "diagonal",
    textFx: "words",
    content: (
      <Copy
        eyebrow="Pre-orders"
        title={
          <>
            Reserve it before
            <br />
            it sells out.
          </>
        }
        body="Upcoming kits and figures, reserved in your name and shipped or held for pickup when they land."
        ctas={
          <>
            <Cta to="/preorders" label="Shop pre-orders" variant="red" />
            <Cta to="/shop" label="Shop in-stock" variant="ghost" />
          </>
        }
      />
    ),
  },
  {
    kind: "photo",
    src: "/images/store/sbs-hobby-shop-sign-storefront.webp",
    alt: "Secret Builders Society hobby shop sign outside the store on Commercial Drive",
    reveal: "zoom",
    textFx: "blur",
    content: (
      <Copy
        eyebrow="Ships across Canada"
        title={
          <>
            Order tonight.
            <br />
            Build this weekend.
          </>
        }
        body="Prices in CAD. In-stock orders ship in 1–3 business days, or pick up in store."
        ctas={
          <>
            <Cta to="/shop" label="Shop now" variant="white" />
            <Cta to="/shipping-information" label="Shipping info" variant="ghost" />
          </>
        }
      />
    ),
  },
];

/* the header's real height (it grows while a holiday deadline bar shows) feeds the hero sizes */
function useHeaderHeightVar() {
  useEffect(() => {
    const header = document.querySelector("header");
    if (!header) return;
    const root = document.documentElement;
    const set = () => root.style.setProperty("--sbs-hdr", `${header.offsetHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(header);
    return () => {
      ro.disconnect();
      root.style.removeProperty("--sbs-hdr");
    };
  }, []);
}

export function HomeHero() {
  useHeaderHeightVar();
  return (
    <HeroStage
      slides={SLIDES}
      className={`bg-[#141414] ${HERO_H}`}
      overlay="linear-gradient(90deg, rgba(14,14,14,0.88) 0%, rgba(14,14,14,0.62) 45%, rgba(14,14,14,0.28) 100%)"
      designedBg="radial-gradient(110% 90% at 78% 45%, #3a1418 0%, #1a1a1a 52%, #0e0e0e 100%)"
      canvasColor="#ffffff"
      accent="#C8323F"
      intervalMs={7000}
    />
  );
}
