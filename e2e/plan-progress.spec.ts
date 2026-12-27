import { test, expect } from "@playwright/test";
import { openSampleDiagnosis } from "./sample";
test("completion survives reload and is reversible", async ({ page }, info) => {
  await openSampleDiagnosis(page, info.project.name);
  await page.getByRole("link", { name: /Next: my plan/ }).click();
  await page.getByText("Generate my plan").click();
  await page.getByText("Mark done").first().click();
  await expect(page.getByText("✓ Done")).toBeVisible();
  await page.reload();
  await page.getByText("✓ Done").click();
  await expect(page.getByText(/0 of .* tasks complete/)).toBeVisible();
});
