import "server-only";

export function getStoreAuthCookies(account: "admin" | "customer") {
    const secure = process.env.NODE_ENV === "production";
    const prefix = secure ? "__Secure-" : "";
    const name = `sushi-store-${account}`;
    const options = { httpOnly: true, sameSite: "lax" as const, path: "/", secure };

    return {
        sessionToken: { name: `${prefix}${name}.session-token`, options },
        csrfToken: { name: `${secure ? "__Host-" : ""}${name}.csrf-token`, options },
        callbackUrl: { name: `${prefix}${name}.callback-url`, options },
    };
}
