import { test, expect } from "@playwright/test";

// Full student flow with a sample resume (mock LLM unless ANTHROPIC_API_KEY is set).
test("student completes diagnosis, plan, interview and report", async ({ page }, info) => {
  const email = `e2e-${info.project.name}-${Date.now()}@example.com`;
  await page.goto("/login");
  await page.getByPlaceholder("you@example.com").fill(email);
  await page.getByPlaceholder("PILOT2026").fill("PILOT2026");
  await page.getByRole("button", { name: "Send magic link" }).click();
  await page.getByTestId("magic-link").click();
  await expect(page).toHaveURL(/\/home/);

  await page.getByRole("link", { name: /get started|start/i }).first().click();
  await page.getByTestId("consent-checkbox").check();
  await page.getByRole("button", { name: /I agree/ }).click();

  await page.getByTestId("fixture-select").selectOption("02-priya-backend.txt");
  await page.locator("#role").selectOption("backend_engineer");
  await page.getByRole("button", { name: "Fill sample JD" }).click();
  await expect(page.locator("#jd")).not.toHaveValue("");
  await page.getByRole("button", { name: "Run my diagnosis" }).click();
  await expect(page).toHaveURL(/\/diagnosis\//, { timeout: 90_000 });
  await expect(page.getByText("Priority gaps")).toBeVisible();

  await page.getByRole("button", { name: "4 of 5" }).click();
  await page.getByRole("link", { name: /Next: my plan/ }).click();
  await page.getByRole("button", { name: "Generate my plan" }).click();
  await expect(page.getByText("Portfolio project").first()).toBeVisible({ timeout: 60_000 });

  await page.getByRole("link", { name: /Next: mock interview/ }).click();
  await page.getByRole("button", { name: "Start interview" }).click();
  const answer =
    "In my internship I first clarified the requirements with my mentor, then I designed the API endpoints and the database schema, because we needed to prevent double bookings. I wrote unit tests and integration tests, and the result was that the feature shipped on time with no bugs reported in the first month.";
  for (let q = 0; q < 6; q++) {
    await page.getByTestId("answer-box").fill(answer);
    await page.getByRole("button", { name: "Send answer" }).click();
    await expect(page.getByTestId("answer-box")).toHaveValue("", { timeout: 60_000 }).catch(() => {});
  }
  await expect(page.getByText("Interview score")).toBeVisible({ timeout: 60_000 });

  await page.getByRole("link", { name: /Next: full report/ }).click();
  await expect(page.getByText("Skill gaps")).toBeVisible();
  await expect(page.getByRole("button", { name: "Export PDF" })).toBeVisible();
});
