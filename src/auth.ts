import "server-only";

import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import z from "zod";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { authenticateDemoCustomer } from "@/services/customers/user";

const demoTokenSchema = z.object({
    sub: z.uuid(),
    contextId: z.uuid(),
    role: z.literal("CUSTOMER"),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
    session: {
        strategy: "jwt",
        maxAge: 24 * 60 * 60,
    },

    providers: [
        Credentials({
            id: "demo-customer",
            name: "Cliente Demo",
            credentials: {
                contextId: { type: "hidden" },
                email: { label: "E-mail", type: "email" },
                password: { label: "Senha", type: "password" },
            },

            async authorize(credentials) {
                if (typeof credentials.contextId !== "string") {
                    return null;
                }

                return authenticateDemoCustomer(credentials.contextId, credentials);
            },
        }),
    ],

    callbacks: {
        async jwt({ token, user }) {
            if (user) {
                token.sub = user.id;
                token.contextId = user.contextId;
                token.role = user.role;
            }

            const identity = demoTokenSchema.safeParse(token);

            if (!identity.success) {
                return null;
            }

            const demoSession = await getCurrentDemoSession();

            if (!demoSession || demoSession.contextId !== identity.data.contextId) {
                return null;
            }

            const { prisma } = await import("@/lib/prisma");

            const currentUser = await prisma.user.findUnique({
                where: {
                    id_contextId: {
                        id: identity.data.sub,
                        contextId: identity.data.contextId,
                    },
                    role: "CUSTOMER",
                    context: {
                        type: "DEMO",
                        demoSession: {
                            is: {
                                id: demoSession.id,
                                expiresAt: { gt: new Date() },
                            },
                        },
                    },
                },
                select: {
                    name: true,
                    email: true,
                },
            });

            if (!currentUser) {
                return null;
            }

            token.name = currentUser.name;
            token.email = currentUser.email;

            return token;
        },

        session({ session, token }) {
            const identity = demoTokenSchema.parse(token);

            session.user = {
                ...session.user,
                id: identity.sub,
                contextId: identity.contextId,
                role: identity.role,
            };

            return session;
        },
    },
});
