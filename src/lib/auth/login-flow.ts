import type { LoginFlow } from "@/schemas/auth";

export const loginFlows = {
    STORE_ADMIN: { type: "STORE", role: "ADMIN", login: "/admin/login", home: "/admin" },
    STORE_CUSTOMER: { type: "STORE", role: "CUSTOMER", login: "/login", home: "/conta" },
    DEMO_CUSTOMER: { type: "DEMO", role: "CUSTOMER", login: "/demo/login", home: "/demo" },
} as const satisfies Record<
    LoginFlow,
    { type: "STORE" | "DEMO"; role: "ADMIN" | "CUSTOMER"; login: string; home: string }
>;

export function customerLoginFlow(type: "STORE" | "DEMO") {
    return type === "STORE" ? "STORE_CUSTOMER" : "DEMO_CUSTOMER";
}
