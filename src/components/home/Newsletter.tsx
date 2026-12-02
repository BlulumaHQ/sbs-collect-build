import { useRef, useState } from "react";
import { subscribeNewsletter } from "@/lib/newsletter-api";

export function Newsletter() {
  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [trap, setTrap] = useState("");
  const opened = useRef(Date.now());

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim()) {
      setError("Please enter your first name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const res = await subscribeNewsletter({
        data: { firstName, email, website: trap, elapsed: Date.now() - opened.current },
      });
      if (res.ok) setDone(true);
      else setError("Sorry, that didn't go through. Please try again.");
    } catch {
      setError("Sorry, that didn't go through. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="border-b border-white/10 bg-charcoal py-16 text-white lg:py-20">
      <div className="container-sbs grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-16">
        <div>
          <h2 className="font-display text-[32px] text-white lg:text-[40px]">Join the Society.</h2>
          <p className="mt-4 max-w-lg text-[16px] leading-relaxed text-white/70">
            Be first to hear about new arrivals and preorders before they sell out. No spam.
          </p>
        </div>

        {done ? (
          <p className="font-display text-2xl text-white">Thanks for joining the Society.</p>
        ) : (
          <form onSubmit={submit} noValidate className="w-full">
            <div className="grid gap-3 sm:grid-cols-[1fr_1.4fr_auto]">
              <label className="sr-only" htmlFor="nl-first">
                First name
              </label>
              <input
                id="nl-first"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="First name"
                maxLength={60}
                className="h-13 border border-white/20 bg-white/5 px-4 py-3.5 text-[15px] text-white outline-none placeholder:text-white/45 focus:border-sbs-red"
              />
              <label className="sr-only" htmlFor="nl-email">
                Email address
              </label>
              <input
                id="nl-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                maxLength={120}
                className="h-13 border border-white/20 bg-white/5 px-4 py-3.5 text-[15px] text-white outline-none placeholder:text-white/45 focus:border-sbs-red"
              />
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={trap}
                onChange={(e) => setTrap(e.target.value)}
                className="hidden"
              />
              <button
                type="submit"
                disabled={busy}
                className="btn-primary-sbs whitespace-nowrap disabled:opacity-60"
              >
                {busy ? "Signing up…" : "Sign me up"}
              </button>
            </div>
            {error ? <p className="mt-3 text-sm text-white/80">{error}</p> : null}
          </form>
        )}
      </div>
    </section>
  );
}
