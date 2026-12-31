import "server-only";

import type { NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import z from "zod";
import type { ContextType } from "@/generated/prisma/client";
import { buildCustomerContextWhere, getCustomerContext } from "@/lib/auth/customer-context";
import { getStoreAuthCookies } from "@/lib/auth/store-auth-cookies";
import { customerLoginFlow } from "@/lib/auth/login-flow";
import { authorizeLoginGrant } from "@/lib/auth/login-grant";

const customerTokenSchema = z.object({
    sub: z.uuid(),
    contextId: z.uuid(),
    role: z.literal("CUSTOMER"),
    credentialsVersion: z.number().int().nonnegative().default(0),
});

export function getCustomerAuthConfig(type: ContextType): NextAuthConfig {
    const isDemo = type === "DEMO";

    return {
        pages: { signIn: isDemo ? "/demo/login" : "/login" },
        ...(!isDemo && {
            basePath: "/api/customer-auth",
            cookies: getStoreAuthCookies("customer"),
        }),
        session: { strategy: "jwt", maxAge: 24 * 60 * 60 },
        providers: [
            Credentials({
                id: isDemo ? "demo-customer" : "store-customer",
                name: isDemo ? "Cliente Demo" : "Cliente da Loja",
                credentials: { grant: { type: "hidden" } },
                authorize: ({ grant }) => authorizeLoginGrant(customerLoginFlow(type), grant),
            }),
        ],
        callbacks: {
            async jwt({ token, user }) {
                if (user) {
                    token.sub = user.id;
                    token.contextId = user.contextId;
                    token.role = user.role;
                    token.credentialsVersion = user.credentialsVersion;
                }

                const identity = customerTokenSchema.safeParse(token);
                if (!identity.success) return null;

                const { contextId, sub: id } = identity.data;
                const context = await getCustomerContext(type, contextId);
                if (!context) return null;

                const { prisma } = await import("@/lib/prisma");
                const currentUser = await prisma.user.findUnique({
                    where: {
                        id_contextId: { id, contextId },
                        role: "CUSTOMER",
                        emailVerifiedAt: { not: null },
                        credentialsVersion: identity.data.credentialsVersion,
                        context: buildCustomerContextWhere(context),
                    },
                    select: { name: true, email: true, loginVerificationEnabled: true },
                });

                if (!currentUser) return null;
                token.name = currentUser.name;
                token.email = currentUser.email;
                token.loginVerificationEnabled = currentUser.loginVerificationEnabled;
                return token;
            },
            session({ session, token }) {
                const identity = customerTokenSchema.parse(token);
                session.user = {
                    ...session.user,
                    id: identity.sub,
                    contextId: identity.contextId,
                    role: identity.role,
                    credentialsVersion: identity.credentialsVersion,
                    loginVerificationEnabled: token.loginVerificationEnabled,
                };
                return session;
            },
        },
    };
}
