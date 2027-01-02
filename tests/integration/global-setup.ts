import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import type { TestProject } from "vitest/node";

export default function setup(project: TestProject) {
    const database = URL.parse(project.config.env.DATABASE_URL ?? "");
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

    const require = createRequire(import.meta.url);
    const prismaCli = join(dirname(require.resolve("prisma/package.json")), "build", "index.js");
    const options = {
        env: { ...process.env, DATABASE_URL: database.href },
        stdio: "inherit" as const,
    };

    execFileSync(process.execPath, [prismaCli, "migrate", "deploy"], options);
    execFileSync(process.execPath, [prismaCli, "db", "seed"], options);
}
