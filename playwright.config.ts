import { defineConfig, devices } from "@playwright/test";
import { REVIEW_SECRET } from "./tests/constants";

export default defineConfig({
  testDir: ".",
  testMatch: "**/*.spec.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "html",
  use: {
    baseURL: "http://localhost:4321",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: process.env.CI ? "pnpm build:only && pnpm preview" : "pnpm dev",
    env: {
      GUESTBOOK_NOTIFY_TO: "test@example.com",
      GUESTBOOK_REVIEW_SECRET: REVIEW_SECRET,
    },
    url: "http://localhost:4321",
    reuseExistingServer: !process.env.CI,
    timeout: process.env.CI ? 120_000 : undefined,
  },
});
