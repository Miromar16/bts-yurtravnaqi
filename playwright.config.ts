import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  timeout: 90_000,
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:3297",
    trace: "retain-on-failure",
    ...devices["Desktop Chrome"],
    ...(process.env.PLAYWRIGHT_EXECUTABLE_PATH
      ? {launchOptions:{executablePath:process.env.PLAYWRIGHT_EXECUTABLE_PATH}}
      : {channel:process.env.PLAYWRIGHT_CHANNEL || "chrome"}),
  },
  webServer: {
    command: "node scripts/start-e2e.mjs",
    url: "http://127.0.0.1:3297/api/ready",
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
