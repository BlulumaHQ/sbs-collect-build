import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import gsap from "gsap";

import type { HeroData, HeroEvent, HeroPreorder } from "@/commerce/hero.server";
import { formatPrice } from "@/commerce/format";
import { SbsCube } from "@/components/home/SbsCube";
import { COLLAGE, GUNDAM_TRIO, type StageItem } from "@/components/home/hero-static";
import { useCubeWall } from "@/components/home/useCubeWall";

/**
 * Home hero. Three fixed slides (Gundam, collage, the shop's shelves) plus slides that change by
 * themselves: three pre-orders and one seasonal slide (src/commerce/hero.server.ts).
 *
 * THE SBS SIGNATURE, the same on every slide and every visit: a wall of isometric cubes closes,
 * the three faces of the logo snap together like kit parts, the wall opens and the toy clicks onto
 * its stand. Don't give single slides other transitions.
 *
 * Products are whole cut-outs sized with object-contain. Never object-cover a figure: it cuts heads off.
 */
const HERO_H =
  "h-[max(520px,min(600px,calc(100svh_-_var(--sbs-hdr,184px)_-_96px)))] md:h-[min(70svh,640px)] lg:h-[max(460px,min(80svh,750px,calc(100svh_-_var(--sbs-hdr,196px)_-_64px)))]";
const INTERVAL = 7500;

const BTN =
  "micro inline-flex min-h-[48px] items-center gap-3 px-5 transition-colors duration-200 sm:px-6 lg:min-h-[52px] lg:px-7";
const RED = `${BTN} bg-sbs-red text-white hover:bg-white hover:text-charcoal`;
const GHOST = `${BTN} border border-white/60 text-white hover:bg-white hover:text-charcoal`;
const Arrow = () => <span aria-hidden="true">→</span>;

/* ---------- pieces ---------- */
function Copy({
  eyebrow,
  title,
  size = "lg",
  body,
  main = false,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  size?: "lg" | "md" | "sm";
  body?: string | undefined;
  main?: boolean;
  children: ReactNode;
}) {
  const H = main ? "h1" : "h2";
  const scale = {
    lg: "text-[38px] sm:text-6xl lg:text-[clamp(46px,min(5.4vw,9.4svh),84px)]",
    md: "text-[31px] sm:text-5xl lg:text-[clamp(38px,min(4.2vw,7.4svh),64px)]",
    sm: "text-[26px] sm:text-4xl lg:text-[clamp(32px,min(3.3vw,6svh),50px)]",
  }[size];
  return (
    <div className="relative z-20 flex max-w-full flex-col gap-3 lg:max-w-[46%] lg:gap-5">
      <p data-in className="micro !text-[12px] text-white lg:!text-[13px]">
        {eyebrow}
      </p>
      <H
        data-title
        className={`text-balance font-display font-bold uppercase leading-[0.96] tracking-[-0.02em] text-white ${scale}`}
      >
        {title}
      </H>
      {body ? (
        <p
          data-in
          className="hidden max-w-[480px] text-base leading-relaxed text-white/85 md:block lg:text-lg lg:[@media(max-height:720px)]:hidden"
        >
          {body}
        </p>
      ) : null}
      {children}
    </div>
  );
}

/** Copy left, stage right; on phones the stage sits on top. */
function Layout({ copy, stage }: { copy: ReactNode; stage: ReactNode }) {
  return (
    <div className="container-sbs relative flex h-full flex-col justify-end pb-[68px] lg:justify-center lg:pb-14 lg:pt-4">
      <div className="relative mb-4 mt-4 min-h-0 flex-1 lg:absolute lg:bottom-14 lg:left-[46%] lg:right-[min(20px,calc((1360px-100vw)*0.36))] lg:top-6 lg:m-0">
        {stage}
      </div>
      {copy}
    </div>
  );
}

/** The stand: the top two faces of a cube in the logo's red. */
function Stand({ className = "" }: { className?: string }) {
  return (
    <svg
      data-stand
      viewBox="0 0 400 130"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`absolute bottom-0 h-[17%] ${className}`}
    >
      <polygon points="200,0 400,48 200,96 0,48" fill="#c02540" />
      <polygon points="0,48 200,96 200,130 0,82" fill="#8c1329" />
      <polygon points="400,48 200,96 200,130 400,82" fill="#640c1c" />
    </svg>
  );
}

function Figure({
  img,
  w,
  h,
  alt,
  eager = false,
}: {
  img: string;
  w: number;
  h: number;
  alt: string;
  eager?: boolean;
}) {
  return (
    <img
      data-toy
      src={img}
      width={w}
      height={h}
      alt={alt}
      decoding="async"
      loading={eager ? "eager" : "lazy"}
      className="absolute inset-x-0 bottom-[7%] mx-auto h-[91%] w-full object-contain object-bottom drop-shadow-[0_18px_22px_rgba(0,0,0,0.45)]"
    />
  );
}

/** Group photo: whole figures standing side by side on one floor. */
function Group({ items }: { items: StageItem[] }) {
  return (
    <div className="absolute inset-0 [container-type:size]">
      <Stand className="inset-x-0 w-full" />
      <div className="absolute bottom-0 left-1/2 h-[min(100cqh,62cqw)] w-[min(100cqw,161cqh)] -translate-x-1/2">
        {items.map((i) => (
          <img
            key={i.img}
            data-toy
            src={i.img}
            alt={i.alt}
            decoding="async"
            loading="lazy"
            className="absolute w-auto max-w-none drop-shadow-[0_14px_16px_rgba(0,0,0,0.45)]"
            style={{
              height: `${i.h}%`,
              left: `${i.x}%`,
              bottom: `${i.y}%`,
              zIndex: i.z,
              translate: "-50% 0",
            }}
          />
        ))}
      </div>
    </div>
  );
}

/* ---------- slides ---------- */
interface Slide {
  key: string;
  bg: string;
  label: string;
  node: ReactNode;
}

const sizeFor = (t: string) => (t.length > 40 ? "sm" : t.length > 20 ? "md" : "lg");

function preorderSlide(p: HeroPreorder, index: number): Slide {
  const last =
    p.daysLeft === 0 ? "Last day" : p.daysLeft === 1 ? "Closes tomorrow" : `Closes ${p.closes}`;
  return {
    key: p.handle,
    bg: p.bg,
    label: `Pre-order: ${p.title}`,
    node: (
      <Layout
        copy={
          <Copy
            eyebrow={["Pre-order", p.closes ? last : null].filter(Boolean).join(" · ")}
            title={p.title}
            size={sizeFor(p.title)}
            body={p.series}
          >
            <p data-in className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-white">
              <span className="font-display text-2xl font-bold lg:text-[34px]">
                {formatPrice(p.price)}
              </span>
              {p.ships ? (
                <span className="text-sm text-white/85 lg:text-base">Expected {p.ships}</span>
              ) : null}
            </p>
            <div data-in className="flex flex-wrap gap-3">
              <Link to="/product/$handle" params={{ handle: p.handle }} className={RED}>
                Pre-order now <Arrow />
              </Link>
              <Link
                to="/preorders"
                search={{ sort: "featured" } as never}
                className={`${GHOST} max-sm:hidden`}
              >
                All pre-orders
              </Link>
            </div>
          </Copy>
        }
        stage={
          <Link
            to="/product/$handle"
            params={{ handle: p.handle }}
            aria-hidden="true"
            tabIndex={-1}
            className="absolute inset-0 block"
          >
            <Stand className="left-1/2 w-[min(74%,460px)] -translate-x-1/2" />
            <Figure img={p.img} w={p.w} h={p.h} alt={p.title} eager={index === 0} />
          </Link>
        }
      />
    ),
  };
}

function eventSlide(e: HeroEvent): Slide {
  const to = e.query.q ? "/search" : "/shop";
  const search = e.query.q ? { q: e.query.q } : { sort: "featured", ...e.query };
  return {
    key: e.id,
    bg: "#8f1730",
    label: e.eyebrow,
    node: (
      <Layout
        copy={
          <Copy eyebrow={e.eyebrow} title={e.title} size={sizeFor(e.title)} body={e.body}>
            <div data-in className="flex flex-wrap gap-3">
              <Link
                to={to}
                search={search as never}
                className={`${BTN} bg-white text-charcoal hover:bg-charcoal hover:text-white`}
              >
                {e.cta} <Arrow />
              </Link>
            </div>
          </Copy>
        }
        stage={
          <div className="flex h-full items-stretch justify-center gap-2 lg:gap-5">
            {e.items.map((i) => (
              <Link
                key={i.handle}
                to="/product/$handle"
                params={{ handle: i.handle }}
                className="group relative flex min-w-0 max-w-[300px] flex-1 flex-col"
              >
                <span className="relative block min-h-0 flex-1">
                  <svg
                    data-stand
                    viewBox="0 0 400 130"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[15%] w-full"
                  >
                    <polygon points="200,0 400,48 200,96 0,48" fill="#2b2b2e" />
                    <polygon points="0,48 200,96 200,130 0,82" fill="#1b1b1d" />
                    <polygon points="400,48 200,96 200,130 400,82" fill="#111112" />
                  </svg>
                  <Figure img={i.img} w={i.w} h={i.h} alt={i.title} />
                </span>
                <span data-in className="mt-2 block text-center text-white">
                  <span className="block font-display text-lg font-bold leading-none lg:text-2xl">
                    {formatPrice(i.price)}
                    {i.was ? (
                      <s className="mt-1 block text-sm font-normal text-white/85 lg:ml-2 lg:mt-0 lg:inline lg:text-base">
                        {formatPrice(i.was)}
                      </s>
                    ) : null}
                  </span>
                  <span className="mt-1.5 hidden truncate text-sm text-white/90 group-hover:underline lg:block">
                    {i.title}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        }
      />
    ),
  };
}

const GUNDAM: Slide = {
  key: "gundam",
  bg: "#1d2f63",
  label: "Gunpla",
  node: (
    <Layout
      copy={
        <Copy
          main
          eyebrow="Official Bandai retailer"
          title="Your Gunpla shop in Vancouver"
          size="md"
          body="High Grade to Perfect Grade, plus the nippers, markers and paint to finish the build."
        >
          <div data-in className="flex flex-wrap gap-3">
            <Link to="/gundam" search={{ sort: "featured" } as never} className={RED}>
              Shop Gunpla <Arrow />
            </Link>
            <Link to="/guides/gunpla-grades-explained" className={`${GHOST} max-sm:hidden`}>
              Grades explained
            </Link>
          </div>
        </Copy>
      }
      stage={<Group items={GUNDAM_TRIO} />}
    />
  ),
};

const COLLAGE_SLIDE: Slide = {
  key: "collage",
  bg: "#23242a",
  label: "Figures and collectibles",
  node: (
    <Layout
      copy={
        <Copy
          eyebrow="Figures, kits and collectibles"
          title="Every fandom, one shop"
          size="md"
          body="Hand-picked by a 21-year toy-trade veteran. Shipped across Canada."
        >
          <div data-in className="flex flex-wrap gap-3">
            <Link to="/shop" search={{ sort: "featured" } as never} className={RED}>
              Shop all <Arrow />
            </Link>
            <Link to="/collections" className={`${GHOST} max-sm:hidden`}>
              Browse by series
            </Link>
          </div>
        </Copy>
      }
      stage={<Group items={COLLAGE} />}
    />
  ),
};

const SHELF: Slide = {
  key: "shelf",
  bg: "#2a211b",
  label: "Visit the shop",
  node: (
    <div className="relative flex h-full flex-col">
      {/* the real shop photo at its own proportions, cut on the cube's angle */}
      <div
        data-toy
        className="relative mb-4 min-h-0 flex-1 overflow-hidden lg:absolute lg:inset-y-0 lg:left-auto lg:right-0 lg:m-0 lg:w-[min(64%,calc(var(--hero-h,560px)*1.78))] lg:[clip-path:polygon(17%_0,100%_0,100%_100%,0_100%)]"
      >
        <img
          src="/images/store/sbs-shop-interior-wide.webp"
          alt="Shelves of Gunpla and figures inside Secret Builders Society on Commercial Drive, Vancouver"
          width={1600}
          height={901}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover object-[62%_40%]"
        />
      </div>
      <div className="container-sbs relative flex w-full flex-col pb-[68px] lg:h-full lg:justify-center lg:pb-14">
        <Copy
          eyebrow="1395 Commercial Drive"
          title="Come see the shelves"
          size="md"
          body="We share the space with Unity Tattoo. Drop in and browse, or pick up your online order."
        >
          <div data-in className="flex flex-wrap gap-3">
            <Link to="/contact" className={RED}>
              Hours and map <Arrow />
            </Link>
            <Link to="/pickup-information" className={`${GHOST} max-sm:hidden`}>
              Pickup info
            </Link>
          </div>
        </Copy>
      </div>
    </div>
  ),
};

/** What changes goes first; the three fixed slides sit in between. */
function buildSlides({ preorders, event }: HeroData): Slide[] {
  const pre = preorders.map(preorderSlide);
  return [
    pre[0],
    event ? eventSlide(event) : null,
    GUNDAM,
    pre[1],
    COLLAGE_SLIDE,
    pre[2],
    SHELF,
  ].filter((s): s is Slide => Boolean(s));
}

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

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function HomeHero({ hero }: { hero: HeroData }) {
  useHeaderHeightVar();
  const slides = useMemo(() => buildSlides(hero), [hero]);
  const [cur, setCur] = useState(0);
  const [ready, setReady] = useState(false); // other slides' photos load after the first paint
  const [paused, setPaused] = useState(false);
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cube = useRef<HTMLDivElement>(null);
  const layers = useRef<(HTMLDivElement | null)[]>([]);
  const ring = useRef<SVGPolygonElement | null>(null);
  const busy = useRef(false);
  const curRef = useRef(0);
  const wall = useCubeWall(canvas);

  /** Toy clicks onto the stand, copy follows. Same for every slide. */
  const enter = useCallback((i: number, delay = 0) => {
    const el = layers.current[i];
    if (!el) return;
    const q = gsap.utils.selector(el);
    gsap
      .timeline({ delay })
      .fromTo(
        q("[data-stand]"),
        { y: 40, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.35, ease: "power3.out" },
        0,
      )
      .fromTo(
        q("[data-toy]"),
        { y: -46 },
        { y: 0, duration: 0.55, ease: "back.out(2.2)", stagger: 0.05 },
        0,
      )
      .fromTo(
        q("[data-title]"),
        { x: -36, autoAlpha: 0 },
        { x: 0, autoAlpha: 1, duration: 0.45, ease: "back.out(1.6)" },
        0.08,
      )
      .fromTo(
        q("[data-in]"),
        { x: -24, autoAlpha: 0 },
        { x: 0, autoAlpha: 1, duration: 0.4, ease: "power3.out", stagger: 0.06 },
        0.16,
      );
  }, []);

  /** Three logo faces snap into the cube. Resolves when it has clicked. */
  const snapCube = useCallback(() => {
    const el = cube.current;
    if (!el) return gsap.timeline();
    const f = (n: string) => el.querySelector(`[data-face="${n}"]`);
    return gsap
      .timeline()
      .set(el, { autoAlpha: 1, scale: 1 })
      .fromTo(
        el.querySelector("[data-plate]"),
        { scale: 0 },
        { scale: 1, duration: 0.3, ease: "back.out(1.5)" },
        0,
      )
      .fromTo(
        f("top"),
        { y: -420, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.3, ease: "power3.in" },
        0,
      )
      .fromTo(
        f("left"),
        { x: -520, y: 240, autoAlpha: 0 },
        { x: 0, y: 0, autoAlpha: 1, duration: 0.3, ease: "power3.in" },
        0.05,
      )
      .fromTo(
        f("right"),
        { x: 520, y: 240, autoAlpha: 0 },
        { x: 0, y: 0, autoAlpha: 1, duration: 0.3, ease: "power3.in" },
        0.1,
      )
      .fromTo(el, { scale: 1.14 }, { scale: 1, duration: 0.22, ease: "back.out(4)" }, 0.4);
  }, []);

  const go = useCallback(
    (to: number) => {
      const n = ((to % slides.length) + slides.length) % slides.length;
      if (busy.current || n === curRef.current) return;
      if (reduced()) {
        curRef.current = n;
        setCur(n);
        return;
      }
      busy.current = true;
      snapCube();
      void wall.close(0.46).then(() => {
        curRef.current = n;
        setCur(n);
        gsap.set(layers.current[n]?.querySelectorAll("[data-in],[data-title]") ?? [], {
          autoAlpha: 0,
        });
        gsap.to(cube.current, { autoAlpha: 0, scale: 0.8, duration: 0.2, delay: 0.24 });
        enter(n, 0.34);
        void wall.open(0.5, 0.2).then(() => {
          busy.current = false;
        });
      });
    },
    [slides.length, snapCube, wall, enter],
  );

  // Arrival: the server already sends the closed cube wall, so the first thing seen is the SBS cube.
  useEffect(() => {
    const host = root.current;
    if (!host) return;
    setReady(true);
    if (reduced()) {
      host.dataset["open"] = "1";
      return;
    }
    busy.current = true;
    wall.fill();
    host.dataset["open"] = "1"; // the CSS wall hands over to the canvas
    const tl = snapCube();
    void tl.then(() => {
      gsap.to(cube.current, { autoAlpha: 0, scale: 0.8, duration: 0.2, delay: 0.12 });
      enter(0, 0.24);
      void wall.open(0.6, 0.1).then(() => {
        busy.current = false;
      });
    });
    return () => {
      tl.kill();
    };
  }, [wall, snapCube, enter]);

  // Autoplay, shown on the active cube's outline. Stops while hovered, focused or off screen.
  useEffect(() => {
    if (paused || reduced()) return;
    const t = gsap.fromTo(
      ring.current,
      { strokeDashoffset: 100 },
      {
        strokeDashoffset: 0,
        duration: INTERVAL / 1000,
        ease: "none",
        onComplete: () => go(curRef.current + 1),
      },
    );
    return () => {
      t.kill();
    };
  }, [cur, paused, go]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const size = () => el.style.setProperty("--hero-h", `${el.offsetHeight}px`);
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => setPaused(!e?.isIntersecting), {
      threshold: 0.25,
    });
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  // The cubes in the backdrop light up around the cursor and the toys lean towards it.
  useEffect(() => {
    const el = root.current;
    if (!el || reduced() || !window.matchMedia("(hover: hover) and (min-width: 1024px)").matches)
      return;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
      const toys = layers.current[curRef.current]?.querySelectorAll("[data-toy]");
      const nx = (e.clientX - r.left) / r.width - 0.5;
      toys?.forEach((t, i) =>
        gsap.to(t, {
          x: nx * (10 + (i % 3) * 8),
          duration: 0.8,
          ease: "power3",
          overwrite: "auto",
        }),
      );
    };
    el.addEventListener("pointermove", move);
    return () => el.removeEventListener("pointermove", move);
  }, []);

  // Swipe on phones
  const touch = useRef<{ x: number; y: number } | null>(null);

  return (
    <section
      ref={root}
      aria-roledescription="carousel"
      aria-label="Featured"
      className={`sbs-hero relative overflow-hidden ${HERO_H}`}
      style={{ background: slides[cur]?.bg }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={(e) => e.target.matches(":focus-visible") && setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={(e) => {
        const t = e.touches[0];
        touch.current = t ? { x: t.clientX, y: t.clientY } : null;
      }}
      onTouchEnd={(e) => {
        const a = touch.current;
        const b = e.changedTouches[0];
        if (!a || !b) return;
        const dx = b.clientX - a.x;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(b.clientY - a.y) * 1.5)
          go(curRef.current + (dx < 0 ? 1 : -1));
      }}
    >
      {slides.map((s, i) => (
        <div
          key={s.key}
          ref={(n) => {
            layers.current[i] = n;
          }}
          role="group"
          aria-roledescription="slide"
          aria-label={`${i + 1} of ${slides.length}: ${s.label}`}
          inert={i !== cur}
          className="absolute inset-0"
          style={{ background: s.bg, visibility: i === cur ? "visible" : "hidden" }}
        >
          <div aria-hidden className="sbs-hero-lines absolute inset-0" />
          <div aria-hidden className="sbs-hero-lit absolute inset-0" />
          <div
            aria-hidden
            className="absolute inset-0 bg-[radial-gradient(60%_80%_at_72%_45%,rgba(255,255,255,0.2),transparent_70%),linear-gradient(90deg,rgba(0,0,0,0.42),rgba(0,0,0,0.12)_55%,transparent)]"
          />
          {/* text is always in the HTML for search engines; hidden slides' photos wait */}
          <div className={`h-full ${i === 0 || ready ? "" : "[&_img]:hidden"}`}>{s.node}</div>
        </div>
      ))}

      <div className="absolute inset-x-0 bottom-2 z-30 lg:bottom-3">
        <div className="container-sbs flex items-center">
          {slides.map((s, i) => (
            <button
              key={s.key}
              type="button"
              aria-label={`Slide ${i + 1}: ${s.label}`}
              aria-current={i === cur}
              onClick={() => go(i)}
              className="group flex h-11 w-11 items-center justify-center first:-ml-3"
            >
              <svg viewBox="0 0 34 38" className="h-[26px] w-[24px]" aria-hidden="true">
                {i === cur ? (
                  <>
                    <polygon points="17,3 31,11 17,19 3,11" fill="#fff" />
                    <polygon points="3,11 17,19 17,35 3,27" fill="#fff" opacity="0.75" />
                    <polygon points="31,11 17,19 17,35 31,27" fill="#d3223f" />
                  </>
                ) : (
                  <g
                    fill="none"
                    stroke="#fff"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                    className="opacity-70 transition-opacity group-hover:opacity-100"
                  >
                    <polygon points="17,3 31,11 31,27 17,35 3,27 3,11" />
                    <path d="M3 11l14 8 14-8M17 19v16" />
                  </g>
                )}
                {i === cur ? (
                  <polygon
                    ref={ring}
                    points="17,1 32.6,10 32.6,28 17,37 1.4,28 1.4,10"
                    pathLength={100}
                    strokeDasharray="100"
                    strokeDashoffset="100"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="1.8"
                  />
                ) : null}
              </svg>
            </button>
          ))}
        </div>
      </div>

      {/* the signature: cube wall + logo cube */}
      <div aria-hidden className="sbs-hero-wall pointer-events-none absolute inset-0 z-40" />
      <canvas
        ref={canvas}
        aria-hidden
        className="pointer-events-none absolute inset-0 z-40 h-full w-full"
      />
      <div
        ref={cube}
        aria-hidden
        className="sbs-hero-cube pointer-events-none absolute inset-0 z-50 grid place-items-center"
      >
        <span
          data-plate
          className="sbs-hero-plate h-[250px] w-[218px] bg-[#101011] [grid-area:1/1] lg:h-[330px] lg:w-[286px]"
        />
        <SbsCube className="relative h-[150px] w-auto [grid-area:1/1] lg:h-[200px]" />
      </div>
    </section>
  );
}
