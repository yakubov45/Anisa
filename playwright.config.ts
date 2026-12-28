import { defineConfig } from "@playwright/test";

/** Kompyuterda o‘rnatilgan Chrome ishlatiladi, alohida brauzer yuklanmaydi. */
export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  fullyParallel: true,
  workers: 6,
  use: { baseURL: "http://localhost:3107", channel: "chrome", viewport: { width: 360, height: 740 }, hasTouch: true, locale: "uz-UZ" },
  webServer: { command: "npx next start -p 3107", url: "http://localhost:3107", reuseExistingServer: true },
});
