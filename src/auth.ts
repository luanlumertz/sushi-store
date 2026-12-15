import "server-only";

import NextAuth from "next-auth";
import { getCustomerAuthConfig } from "@/lib/auth/customer-auth-config";

export const { handlers, auth, signIn, signOut } = NextAuth(getCustomerAuthConfig("DEMO"));
