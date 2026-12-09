import { defineConfig, devices } from "@playwright/test";

/**
 * Browser smoke tests. They use the Chrome installed on this machine
 * (PW_CHANNEL=msedge for Edge), so no browser download is needed.
 *
 *   FE_URL   site under test   (default http://localhost:3000; started with `npm run start` if not running)
 *   API_URL  its API           (default http://localhost:8000), used to sign in the demo accounts
 *   DEMO_PASSWORD              password of the demo accounts (role tests are skipped without it)
 *
 * Point FE_URL/API_URL at the Vercel URLs to smoke-test a deployment.
 */
const FE_URL = process.env.FE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: FE_URL,
    channel: process.env.PW_CHANNEL ?? "chrome",
    locale: "vi-VN",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: process.env.PW_CHANNEL ?? "chrome" } },
  ],
  webServer: process.env.FE_URL
    ? undefined
    : {
        command: "npm run start",
        url: FE_URL,
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
