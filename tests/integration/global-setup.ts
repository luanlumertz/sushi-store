import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import type { TestProject } from "vitest/node";

export default function setup(project: TestProject) {
    const require = createRequire(import.meta.url);
    const prismaCli = join(dirname(require.resolve("prisma/package.json")), "build", "index.js");
    const options = {
        env: { ...process.env, DATABASE_URL: project.config.env.DATABASE_URL },
        stdio: "inherit" as const,
    };

    execFileSync(process.execPath, [prismaCli, "migrate", "deploy"], options);
    execFileSync(process.execPath, [prismaCli, "db", "seed"], options);
}
