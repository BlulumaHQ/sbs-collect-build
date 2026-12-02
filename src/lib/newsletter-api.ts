/**
 * "New arrival & preorder alerts" sign-up → an email to the shop inbox with the subscriber's
 * name and email (subject starts with [Newsletter] so it's easy to filter). Same Cloudflare
 * Email Routing binding as the contact form. Later this can move to Shopify customers.
 */
import { createServerFn } from "@tanstack/react-start";
import { sendToShop, shopEmail } from "@/lib/contact-api";

export interface SignupInput {
  firstName: string;
  email: string;
  /** Honeypot — real people never fill it. */
  website?: string;
  elapsed?: number;
}

export const subscribeNewsletter = createServerFn({ method: "POST" })
  .validator((d: SignupInput) => d)
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    const name = String(data.firstName ?? "")
      .replace(/[\r\n]+/g, " ")
      .trim()
      .slice(0, 60);
    const email = String(data.email ?? "")
      .replace(/[\r\n]+/g, "")
      .trim()
      .slice(0, 120);
    if (data.website || (data.elapsed !== undefined && data.elapsed < 1500)) return { ok: true };
    if (!name || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) return { ok: false };
    const body = [
      "New sign-up for new arrival & preorder alerts.",
      "",
      `Name: ${name}`,
      `Email: ${email}`,
      `Date: ${new Date().toISOString()}`,
      "",
      "Sent from the sign-up form on secretbuilderssociety.ca.",
    ].join("\r\n");
    const ok = await sendToShop(
      shopEmail(`[Newsletter] New subscriber: ${name}`, body, { name, email }),
    );
    return { ok };
  });
