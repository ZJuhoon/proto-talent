import { beforeAll, describe, expect, it } from "vitest";
import { redactContacts } from "@/lib/privacy/redact";
import { encrypt, decrypt } from "@/lib/privacy/crypto";

beforeAll(() => { process.env.APP_SECRET = "test-secret-test-secret-test-secret-1234"; });

describe("redactContacts", () => {
  it("removes emails, phone numbers and profile links", () => {
    const out = redactContacts("Alex | alex.tan@example.com | +65 9123 4567 | 8234 5678 | linkedin.com/in/alex");
    expect(out).not.toMatch(/example\.com|9123|8234|linkedin/);
  });
  it("keeps years and short numbers", () => {
    expect(redactContacts("Graduated 2025, solved 150 problems")).toBe("Graduated 2025, solved 150 problems");
  });
});

describe("resume encryption", () => {
  it("round-trips and does not store plaintext", () => {
    const c = encrypt("Built a REST API");
    expect(c).not.toContain("REST");
    expect(decrypt(c)).toBe("Built a REST API");
  });
});
