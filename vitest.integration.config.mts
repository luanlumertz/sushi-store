import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const localTestDatabaseUrl =
    "postgresql://sushi_store_test:sushi_store_test@127.0.0.1:5433/sushi_store_test";
const database = URL.parse(process.env.TEST_DATABASE_URL ?? localTestDatabaseUrl);
if (
    !database ||
    !["postgresql:", "postgres:"].includes(database.protocol) ||
    !["127.0.0.1", "localhost", "[::1]"].includes(database.hostname) ||
    database.pathname !== "/sushi_store_test" ||
    database.search
) {
    throw new Error(
        "TEST_DATABASE_URL deve apontar para o PostgreSQL local sushi_store_test, sem parâmetros na URL.",
    );
}

export default defineConfig({
    resolve: {
        alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    test: {
        environment: "node",
        include: ["tests/integration/**/*.test.ts"],
        env: { DATABASE_URL: database.href },
        globalSetup: ["./tests/integration/global-setup.ts"],
        setupFiles: ["./tests/integration/setup.ts"],
    },
});
