import { redactContacts } from "./redact";
import crypto from "node:crypto";

/** Stable pseudonymous id for exports — no emails or raw ids leave the system. */
export function pseudonym(userId: string): string {
  const secret = process.env.APP_SECRET ?? "";
  return "u_" + crypto.createHmac("sha256", secret).update(userId).digest("hex").slice(0, 10);
}

export function anonymiseText(text: string): string {
  return redactContacts(text);
}
