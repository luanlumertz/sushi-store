import { fileURLToPath } from "node:url";
import { config as loadDotenv } from "dotenv";
import { defineConfig } from "vitest/config";

const localEnv = loadDotenv({ processEnv: {}, quiet: true }).parsed;
const localTestDatabase = new URL("postgresql://127.0.0.1:5432/sushi_store_test");
localTestDatabase.username = encodeURIComponent(
    process.env.POSTGRES_USER ?? localEnv?.POSTGRES_USER ?? "sushi_store",
);
localTestDatabase.password = encodeURIComponent(
    process.env.POSTGRES_PASSWORD ?? localEnv?.POSTGRES_PASSWORD ?? "sushi_store_local",
);
const testDatabaseUrl =
    process.env.TEST_DATABASE_URL ?? localEnv?.TEST_DATABASE_URL ?? localTestDatabase.href;

export default defineConfig({
    resolve: {
        alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    test: {
        environment: "node",
        projects: [
            {
                extends: true,
                test: {
                    name: "unit",
                    include: ["tests/unit/**/*.test.ts"],
                },
            },
            {
                extends: true,
                test: {
                    name: "integration",
                    include: ["tests/integration/**/*.test.ts"],
                    env: { DATABASE_URL: testDatabaseUrl },
                    globalSetup: ["./tests/integration/global-setup.ts"],
                    setupFiles: ["./tests/integration/setup.ts"],
                },
            },
        ],
        coverage: {
            provider: "v8",
            include: ["src"],
            exclude: ["src/generated/**", "src/**/*.d.ts"],
            reportsDirectory: "./coverage",
            reporter: ["text", "lcovonly"],
        },
    },
});
