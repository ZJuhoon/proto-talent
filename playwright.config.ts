import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  timeout: 120_000,
  // PW_CHANNEL=chrome uses the installed Google Chrome (needed where Playwright's bundled browsers are unsupported, e.g. macOS 13).
  use: { baseURL: "http://localhost:3000", channel: process.env.PW_CHANNEL || undefined },
  webServer: { command: "npm run dev", url: "http://localhost:3000", reuseExistingServer: true, timeout: 120_000 },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
});
