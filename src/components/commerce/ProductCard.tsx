import { Link } from "@tanstack/react-router";
import type { CommerceProduct } from "@/types/commerce";
import { formatPrice, getBadge, canBuy, ctaLabel } from "@/commerce/format";
import { ProductStatusBadge } from "./ProductStatusBadge";
import { useCart } from "@/commerce/cart";
import { FramedImage } from "./FramedImage";

/**
 * Retail product card.
 * Fixed image box (1:1, photo framed per image — see FramedImage) + fixed-height text block so every
 * card in a row lines up regardless of title length.
 */
export function ProductCard({
  product,
  eager = false,
  hideNewBadge = false,
}: {
  product: CommerceProduct;
  eager?: boolean;
  /** New Arrivals views: every card is new, so the NEW badge would just be noise. */
  hideNewBadge?: boolean;
}) {
  const { addItem } = useCart();
  const purchasable = canBuy(product);
  const rawBadge = getBadge(product);
  const badge = hideNewBadge && rawBadge === "new" ? null : rawBadge;
  const hover = product.images[1];
  const onSale = Boolean(product.compareAtPrice && product.compareAtPrice > product.price);

  return (
    <article className="card-retail group relative flex h-full flex-col">
      <Link
        to="/product/$handle"
        params={{ handle: product.handle }}
        className="block"
        aria-label={product.title}
      >
        <div className="relative aspect-square w-full overflow-hidden bg-white">
          <FramedImage
            src={product.image}
            frame={product.frame}
            alt={product.title}
            loading={eager ? "eager" : "lazy"}
            className={`transition-[transform,opacity] duration-500 ease-out ${
              hover ? "group-hover:opacity-0" : "group-hover:scale-[1.06]"
            }`}
          />
          {hover ? (
            <FramedImage
              src={hover}
              frame={product.hoverFrame}
              alt={`${product.title} — photo 2`}
              ariaHidden
              className="opacity-0 transition-opacity duration-500 ease-out group-hover:opacity-100"
            />
          ) : null}

          {product.staffPick ? (
            <span className="micro-sm absolute right-3 top-3 bg-charcoal px-2 py-1 text-white">
              Staff Pick
            </span>
          ) : null}
          {badge ? (
            <span className="absolute left-0 top-3">
              <ProductStatusBadge badge={badge} />
            </span>
          ) : null}
        </div>
      </Link>

      <div className="flex flex-1 flex-col px-4 pb-4 pt-3.5">
        <p className="micro clamp-1 text-muted-foreground">{product.vendor}</p>
        <Link
          to="/product/$handle"
          params={{ handle: product.handle }}
          className="clamp-2 mt-2 h-[2.6rem] text-sm font-medium leading-snug text-foreground transition-colors duration-200 hover:text-sbs-red"
        >
          {product.title}
        </Link>

        <div className="mt-3 flex min-h-[46px] flex-col gap-1">
          <div className="flex items-baseline gap-2">
            <span
              className={`font-display text-base tracking-tight ${onSale ? "text-sbs-red" : "text-foreground"}`}
            >
              {formatPrice(product.price, product.currency)}
            </span>
            {onSale ? (
              <span className="text-xs text-muted-foreground line-through">
                {formatPrice(product.compareAtPrice!, product.currency)}
              </span>
            ) : null}
          </div>
          {product.status === "preorder" ? (
            <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-amber-700">
              {product.estimatedRelease ? `Ships ${product.estimatedRelease}` : "Restock pre-order"}
            </span>
          ) : null}
        </div>

        <button
          type="button"
          disabled={!purchasable}
          onClick={() => purchasable && addItem(product)}
          className="micro mt-4 w-full border border-charcoal/25 px-3 py-2.5 text-charcoal transition-colors duration-200 hover:border-sbs-red hover:bg-sbs-red hover:text-white disabled:cursor-not-allowed disabled:border-border disabled:text-muted-foreground disabled:hover:bg-transparent disabled:hover:text-muted-foreground"
        >
          {ctaLabel(product)}
        </button>
      </div>
    </article>
  );
}
