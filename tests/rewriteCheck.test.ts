import { describe, expect, it } from "vitest";
import { rewriteViolations } from "@/lib/diagnosis/rewriteCheck";

const resume = "Built a REST API in Node.js with Express and PostgreSQL at Fictional Fintech. Solved 150 problems.";

describe("rewriteViolations", () => {
  it("accepts faithful rewrites and placeholders", () => {
    expect(rewriteViolations(resume, "Built a REST API with Node.js, Express and PostgreSQL, serving [Please add: specific number] users.")).toEqual([]);
    expect(rewriteViolations(resume, "Solved 150 data-structure problems.")).toEqual([]);
  });
  it("flags invented numbers", () => expect(rewriteViolations(resume, "Built an API used by 2000 students.").join()).toMatch(/2000/));
  it("flags invented skills", () => expect(rewriteViolations(resume, "Built a REST API and deployed it on Kubernetes.").join()).toMatch(/kubernetes/));
  it("flags invented company names", () => expect(rewriteViolations(resume, "Built a REST API for Google Cloud.").join()).toMatch(/Google/));
});
