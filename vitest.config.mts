import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: {
    include: ["tests/**/*.test.ts"],
    globalSetup: "tests/global-setup.ts",
    // I test usano lo stesso database: un file alla volta.
    fileParallelism: false,
    env: {
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? "mysql://root@127.0.0.1:3306/fidelity_test",
      AUTH_SECRET: "solo-per-i-test",
      APP_URL: "https://fidelity.test",
      RESEND_API_KEY: "",
      STRIPE_SECRET_KEY: "",
      APPLE_PASS_TYPE_ID: "",
    },
  },
});
