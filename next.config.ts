import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    experimental: {
        // Reutiliza páginas na navegação; as Server Actions invalidam após alterações.
        staleTimes: { dynamic: 60, static: 60 },
        serverActions: { bodySizeLimit: "4mb" },
    },
};

export default nextConfig;
