import { useEffect, useState } from "react";
import { fetchCartAddOns } from "@/commerce/api";
import { useCart } from "@/commerce/cart";
import { formatPrice } from "@/commerce/format";
import { STORE } from "@/config/store";
import type { CommerceProduct } from "@/types/commerce";

/** "Add a little more for free shipping" — cheap tools and markers, one tap to add. */
export function CartAddOns() {
  const { items, subtotal, currency, addItem } = useCart();
  const [picks, setPicks] = useState<CommerceProduct[]>([]);
  const key = items.map((i) => i.id).join(",");
  const short = STORE.freeShippingThreshold - subtotal;

  useEffect(() => {
    if (!key || short <= 0) return;
    let alive = true;
    fetchCartAddOns({ data: key.split(",") })
      .then((list) => alive && setPicks(list))
      .catch(() => alive && setPicks([]));
    return () => {
      alive = false;
    };
  }, [key, short > 0]);

  if (!key || short <= 0 || picks.length === 0) return null;

  return (
    <section className="border-t border-border py-4" aria-label="Add-ons">
      <h3 className="micro text-foreground">Builders also grab</h3>
      <p className="mt-1 text-xs text-muted-foreground">
        Tools and markers for your next build — closer to free shipping too.
      </p>
      <ul className="mt-3 grid grid-cols-2 gap-3">
        {picks.map((p) => (
          <li key={p.id} className="flex flex-col border border-border bg-white">
            <img
              src={p.image}
              alt={p.title}
              loading="lazy"
              className="aspect-square w-full object-contain p-2"
            />
            <div className="flex flex-1 flex-col gap-1 border-t border-border p-2">
              <p className="clamp-2 text-xs leading-snug text-charcoal">{p.title}</p>
              <div className="mt-auto flex items-center justify-between gap-2 pt-1">
                <span className="text-sm font-medium">
                  {formatPrice(p.price, p.currency ?? currency)}
                </span>
                <button
                  type="button"
                  onClick={() => addItem(p)}
                  aria-label={`Add ${p.title} to cart`}
                  className="micro inline-flex min-h-9 items-center border border-charcoal px-2.5 text-charcoal hover:bg-charcoal hover:text-white"
                >
                  Add
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
