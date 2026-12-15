import "server-only";

import NextAuth from "next-auth";
import { getCustomerAuthConfig } from "@/lib/auth/customer-auth-config";

export const {
    handlers: storeCustomerHandlers,
    auth: storeCustomerAuth,
    signIn: storeCustomerSignIn,
    signOut: storeCustomerSignOut,
} = NextAuth(getCustomerAuthConfig("STORE"));
