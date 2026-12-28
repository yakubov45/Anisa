import { defineConfig } from "vitest/config";
import path from "node:path";

/** `npm run audio`: ovoz yoziladigan jumlalar ro‘yxatini yig‘adi. */
export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: { include: ["scripts/*.ts"] },
});
