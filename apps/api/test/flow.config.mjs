import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/audit-flow.mjs"],
    testTimeout: 60000,
    hookTimeout: 30000,
  },
});
