import "server-only";

import { CredentialsSignin, type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import z from "zod";
import type { ContextType } from "@/generated/prisma/client";
import { buildCustomerContextWhere, getCustomerContext } from "@/lib/auth/customer-context";
import { getStoreAuthCookies } from "@/lib/auth/store-auth-cookies";
import { authenticateCustomer } from "@/services/customers/user";

const customerTokenSchema = z.object({
    sub: z.uuid(),
    contextId: z.uuid(),
    role: z.literal("CUSTOMER"),
    credentialsVersion: z.number().int().nonnegative().default(0),
});

class CustomerEmailUnverified extends CredentialsSignin {
    code = "email_unverified";
}

export function getCustomerAuthConfig(type: ContextType): NextAuthConfig {
    const isDemo = type === "DEMO";

    return {
        ...(!isDemo && {
            basePath: "/api/customer-auth",
            pages: { signIn: "/login" },
            cookies: getStoreAuthCookies("customer"),
        }),
        session: { strategy: "jwt", maxAge: 24 * 60 * 60 },
        providers: [
            Credentials({
                id: isDemo ? "demo-customer" : "store-customer",
                name: isDemo ? "Cliente Demo" : "Cliente da Loja",
                credentials: {
                    ...(isDemo && { contextId: { type: "hidden" } }),
                    email: { label: "E-mail", type: "email" },
                    password: { label: "Senha", type: "password" },
                },
                async authorize(credentials) {
                    if (isDemo && typeof credentials.contextId !== "string") return null;

                    const customer = await authenticateCustomer(
                        type,
                        credentials,
                        isDemo ? String(credentials.contextId) : undefined,
                    );
                    if (customer && !customer.emailVerifiedAt) throw new CustomerEmailUnverified();
                    return customer;
                },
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
                    select: { name: true, email: true },
                });

                if (!currentUser) return null;
                token.name = currentUser.name;
                token.email = currentUser.email;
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
                };
                return session;
            },
        },
    };
}
