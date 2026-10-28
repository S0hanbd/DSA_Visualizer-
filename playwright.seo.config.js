import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e/seo",
  outputDir: "./test-results/seo",
  timeout: 45000,
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:4175",
    channel: "chromium",
    reducedMotion: "reduce",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run build && npm run preview -- --port 4175 --strictPort",
    url: "http://127.0.0.1:4175",
    reuseExistingServer: false,
    timeout: 120000,
    env: {
      VITE_SITE_URL: "https://seo-check.vercel.app",
      VERCEL_ENV: "production",
      VITE_NOINDEX: "false",
    },
  },
});
