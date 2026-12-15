/**
 * Store profile used across the header, footer, contact and info pages.
 * Confirmed Secret Builders Society details — shared space with Unity Tattoo.
 */
export const STORE = {
  name: "Secret Builders Society",
  legalName: "Secret Builders Society",
  addressLine: "1395 Commercial Drive",
  city: "Vancouver",
  region: "BC",
  country: "Canada",
  phone: "778-928-6412",
  phoneHref: "tel:7789286412",
  email: "info@secretbuilderssociety.ca",
  /** Public site address — used for absolute share-image and og:url links. */
  siteUrl: "https://secretbuilderssociety.ca",
  currency: "CAD",
  /** Shopify store used for checkout permalinks. */
  shopifyDomain: "2zzz0q-zy.myshopify.com",
  /** Free standard shipping threshold (CAD). Shopify shipping rates must match. */
  freeShippingThreshold: 300,
  currencyLabel: "Canada (CAD $)",
  mapsQuery: "1395 Commercial Drive, Vancouver, BC",
  /** Store hours switch automatically on NEW_HOURS_FROM (Vancouver time) — see storeHoursFor(). */
  get hours() {
    return storeHoursFor().hours;
  },
  /** One wording for pickup timing everywhere (FAQ, pickup page, product page, cart). */
  get pickupLeadTime() {
    return storeHoursFor().pickupLeadTime;
  },
  /** One wording for the ship/ready rule in short spots (product page, cart). */
  orderCutoff:
    "In-stock orders ship in 1–3 business days (Mon – Fri). Pickup orders are usually ready in 1–3 business days — we'll email you when it's ready.",
  /** Holidays or supplier delays: push every estimated ship/pickup date back this many weeks. */
  fulfilmentDelayWeeks: 0,
  /** One wording for walk-in visits everywhere. */
  get walkIn() {
    return storeHoursFor().walkIn;
  },
  /** Short closed-days line (FAQ). */
  get closedNote() {
    return storeHoursFor().closedNote;
  },
  /** The shop's social accounts (no TikTok or X yet). */
  social: [
    {
      label: "Instagram",
      handle: "@secretbuilderssociety",
      href: "https://www.instagram.com/secretbuilderssociety/",
    },
    {
      label: "Facebook",
      handle: "Secret Builders Society",
      href: "https://www.facebook.com/profile.php?id=61591124742042",
    },
  ] as const,
};

/**
 * Hours change on Jan 1 2027 (Yu-Wei, Dec 15 2026): Mon–Thu 10–6 is the store's opening time;
 * Fri–Sat 12–5 is online-order pickup only (the tattoo artists are in) — not store hours.
 * The site switches by itself at midnight Vancouver time; no redeploy needed.
 */
export const NEW_HOURS_FROM = "2027-01-01";

const HOURS_DEC_2026 = {
  hours: [
    { day: "Mon – Tue", time: "10 AM – 6 PM" },
    { day: "Fri – Sun", time: "12 – 5 PM" },
    { day: "Wed – Thu", time: "Closed" },
  ],
  pickupLeadTime:
    "In-stock pickup orders are usually ready in 1–3 business days. Pickup hours: Mon – Tue 10 AM – 6 PM and Fri – Sun 12 – 5 PM (closed Wed and Thu). Please wait for our email saying your order is ready before coming in — no same-day pickup.",
  walkIn:
    "Walk-ins are welcome during store hours — Monday and Tuesday 10 AM – 6 PM, Friday to Sunday 12 – 5 PM — to browse our in-store shelves or pick up your order. We keep a small curated selection in store — most of the online catalogue is ordered in for you.",
  closedNote: "Closed Wednesday and Thursday.",
  /** 0 = Sun … 6 = Sat */
  pickupWeekdays: [0, 1, 2, 5, 6],
};

const HOURS_2027 = {
  hours: [
    { day: "Mon – Thu", time: "10 AM – 6 PM" },
    { day: "Fri – Sat (order pickup only)", time: "12 – 5 PM" },
    { day: "Sun", time: "Closed" },
  ],
  pickupLeadTime:
    "In-stock pickup orders are usually ready in 1–3 business days. Pickup hours: Mon – Thu 10 AM – 6 PM and Fri – Sat 12 – 5 PM (closed Sunday). Please wait for our email saying your order is ready before coming in — no same-day pickup.",
  walkIn:
    "Walk-ins are welcome during store hours — Monday to Thursday 10 AM – 6 PM — to browse our in-store shelves or pick up your order. On Friday and Saturday, 12 – 5 PM, we're open for online-order pickup only. We keep a small curated selection in store — most of the online catalogue is ordered in for you.",
  closedNote: "Closed Sunday.",
  pickupWeekdays: [1, 2, 3, 4, 5, 6],
};

function vancouverIsoDay(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Vancouver",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Hours in force on a given Vancouver day ("YYYY-MM-DD") or moment. */
export function storeHoursFor(when: Date | string = new Date()) {
  const day = typeof when === "string" ? when : vancouverIsoDay(when);
  return day >= NEW_HOURS_FROM ? HOURS_2027 : HOURS_DEC_2026;
}

export const UNITY_TATTOO_URL = "https://unity-tattoo.com/";

/** Real Unity Tattoo assets supplied by the store owner. */
export const UNITY_TATTOO_LOGO = "/images/store/unity-tattoo-logo.png";
export const UNITY_TATTOO_INTERIOR_PHOTO = "/images/store/unity-tattoo-interior.webp";
export const UNITY_TATTOO_STOREFRONT_PHOTO = "/images/store/unity-tattoo-storefront.jpg";

/** Real in-store photos of Secret Builders Society (Nov 2026). */
export type StorePhoto = {
  /** Full-size image (≈1600px long edge) — used in the lightbox. */
  src: string;
  /** Small image (≈800px long edge) — used in grids. */
  srcSm: string;
  alt: string;
  caption: string;
  orientation: "landscape" | "portrait";
};

const photo = (
  file: string,
  alt: string,
  caption: string,
  orientation: StorePhoto["orientation"],
): StorePhoto => ({
  src: `/images/store/${file}.webp`,
  srcSm: `/images/store/${file}-sm.webp`,
  alt,
  caption,
  orientation,
});

export const STORE_PHOTOS = {
  interiorWide: photo(
    "sbs-shop-interior-wide",
    "Secret Builders Society shop corner with Gundam model kits, One Piece blind boxes and a Gundam cartoon on the TV",
    "The SBS corner inside 1395 Commercial Drive",
    "landscape",
  ),
  gunplaShelf: photo(
    "sbs-gunpla-anime-collectibles-shelf",
    "Wooden shelves of Gundam model kits, One Piece blind boxes, Evangelion figures and Naruto collectibles under a Gundam cartoon",
    "Gunpla, One Piece and Evangelion on the shelves",
    "portrait",
  ),
  pokemonKits: photo(
    "sbs-pokemon-star-wars-model-kits",
    "Bandai Pokémon model kits including Lugia and Rayquaza, with Star Wars Death Star and Star Destroyer kits below",
    "Pokémon and Star Wars model kits",
    "portrait",
  ),
  storefrontSign: photo(
    "sbs-hobby-shop-sign-storefront",
    "Secret Builders Society Hobby Shop sandwich board in front of the Unity Tattoo storefront",
    "Hobby Shop sign outside 1395 Commercial Drive",
    "landscape",
  ),
  frontEntrance: photo(
    "sbs-hobby-shop-front-entrance",
    "Front entrance at 1395 Commercial Drive with the Secret Builders Society Hobby Shop sign by the door",
    "Front door at 1395 Commercial Drive",
    "landscape",
  ),
  sidewalkSign: photo(
    "sbs-hobby-shop-sidewalk-sign",
    "Secret Builders Society Hobby Shop sidewalk sign on Commercial Drive",
    "Look for this sign on the sidewalk",
    "portrait",
  ),
} satisfies Record<string, StorePhoto>;

/** Curated inside-the-shop set — one overview + two detail shots, no near-duplicates. */
export const STORE_GALLERY: StorePhoto[] = [
  STORE_PHOTOS.interiorWide,
  STORE_PHOTOS.gunplaShelf,
  STORE_PHOTOS.pokemonKits,
];

export const MAPS_EMBED_SRC =
  "https://www.google.com/maps?q=1395+Commercial+Drive,+Vancouver,+BC&output=embed";
export const MAPS_DIRECTIONS_URL =
  "https://www.google.com/maps/dir/?api=1&destination=1395+Commercial+Drive,+Vancouver,+BC";
