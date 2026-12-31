import "server-only";

import { signIn } from "@/auth";
import { loginFlows } from "@/lib/auth/login-flow";
import { createLoginGrant, type LoginGrant } from "@/lib/auth/login-grant";
import type { LoginFlow } from "@/schemas/auth";
import { adminSignIn } from "@/store-auth";
import { storeCustomerSignIn } from "@/store-customer-auth";

export async function openLoginSession(
    flow: LoginFlow,
    identity: Omit<LoginGrant, "method">,
    method: LoginGrant["method"],
) {
    const { id, contextId, credentialsVersion } = identity;
    const grant = await createLoginGrant(flow, { id, contextId, credentialsVersion, method });
    const options = { grant, redirect: false as const, redirectTo: loginFlows[flow].home };

    if (flow === "STORE_ADMIN") await adminSignIn("store-admin", options);
    else if (flow === "STORE_CUSTOMER") await storeCustomerSignIn("store-customer", options);
    else await signIn("demo-customer", options);
}
