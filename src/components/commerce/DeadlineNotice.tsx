import { useOrderDeadline } from "@/lib/deadline";

/** Holiday / sale order deadline. Renders nothing when no deadline is active. */
export function DeadlineNotice({ variant }: { variant: "bar" | "box" }) {
  const deadline = useOrderDeadline();
  if (!deadline) return null;
  if (variant === "bar") {
    return (
      <div className="bg-sbs-red text-white">
        <p className="container-sbs py-2 text-center text-[13px] font-medium">{deadline.title}</p>
      </div>
    );
  }
  return (
    <div className="border border-sbs-red/40 bg-sbs-red/5 px-4 py-3 text-sm leading-relaxed">
      <p className="font-medium text-sbs-red">{deadline.title}</p>
      <p className="mt-1 text-charcoal/80">{deadline.detail}</p>
    </div>
  );
}
