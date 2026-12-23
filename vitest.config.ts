// Include resolution/compiler inputs in the transform-cache fingerprint.
import "./package.json" with { type: "json" };
import "./tsconfig.json" with { type: "json" };
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    forceRerunTriggers: [
      ...configDefaults.forceRerunTriggers,
      "**/pnpm-lock.yaml",
      "**/pnpm-workspace.yaml",
      "**/tsconfig*.json",
      "**/drizzle.config.ts",
      "**/.nvmrc",
      "**/drizzle/**",
      "**/src/modules/**/infrastructure/database/drizzle.schema.ts",
      "**/specs/**",
      "**/src/main.ts",
      "**/src/api/bootstrap.ts",
      "**/src/api/application.module.ts",
      "**/src/**/environment.ts",
      "**/.github/workflows/**",
    ],
    env: {
      BETTER_AUTH_SECRET: "a-test-only-secret-with-at-least-32-characters",
    },
    coverage: {
      exclude: ["src/**/*.spec.ts", "src/**/*.integration.spec.ts"],
      include: ["src/**/*.ts"],
      provider: "v8",
    },
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          exclude: ["build", "node_modules", "src/**/*.integration.spec.ts"],
          include: ["src/**/*.spec.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "integration:http",
          exclude: ["build", "node_modules"],
          include: ["src/api/infrastructure/http/**/*.integration.spec.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "integration",
          exclude: [
            "build",
            "node_modules",
            "src/api/infrastructure/http/**/*.integration.spec.ts",
          ],
          fileParallelism: false,
          globalSetup: "specs/integration.setup.ts",
          include: ["src/**/*.integration.spec.ts"],
        },
      },
    ],
  },
});
