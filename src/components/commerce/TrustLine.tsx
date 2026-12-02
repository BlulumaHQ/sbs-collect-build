import { BadgeCheck, Store, Clock3 } from "lucide-react";

/** Why buy from SBS — shown next to Add to cart and in the cart. */
export function TrustLine({ compact = false }: { compact?: boolean }) {
  const items = [
    { icon: BadgeCheck, text: "Official Bandai retailer" },
    { icon: Clock3, text: "21 years in the toy trade" },
    { icon: Store, text: "Real shop on Commercial Drive, Vancouver" },
  ];
  return (
    <ul
      className={
        compact
          ? "flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"
          : "grid gap-2 border-y border-border py-4 text-sm text-charcoal sm:grid-cols-3 sm:gap-3"
      }
    >
      {items.map(({ icon: Icon, text }) => (
        <li key={text} className="flex items-center gap-2">
          <Icon size={compact ? 14 : 16} className="shrink-0 text-sbs-red" aria-hidden="true" />
          <span>{text}</span>
        </li>
      ))}
    </ul>
  );
}
