import "server-only";

import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import z from "zod";
import { STORE_CONTEXT_ID } from "@/data/store-context";
import { authenticateStoreAdmin, getStoreAdminById } from "@/services/auth/store-admin";

const adminTokenSchema = z.object({
    sub: z.uuid(),
    contextId: z.literal(STORE_CONTEXT_ID),
    role: z.literal("ADMIN"),
});

const secure = process.env.NODE_ENV === "production";
const cookiePrefix = secure ? "__Secure-" : "";
const cookieOptions = { httpOnly: true, sameSite: "lax" as const, path: "/", secure };

export const {
    handlers: adminHandlers,
    auth: adminAuth,
    signIn: adminSignIn,
    signOut: adminSignOut,
} = NextAuth({
    basePath: "/api/admin-auth",
    pages: { signIn: "/admin/login" },
    session: { strategy: "jwt", maxAge: 8 * 60 * 60 },

    // Nomes próprios impedem que o login ou logout da Demo substitua a sessão da Loja.
    cookies: {
        sessionToken: {
            name: `${cookiePrefix}sushi-store-admin.session-token`,
            options: cookieOptions,
        },
        csrfToken: {
            name: `${secure ? "__Host-" : ""}sushi-store-admin.csrf-token`,
            options: cookieOptions,
        },
        callbackUrl: {
            name: `${cookiePrefix}sushi-store-admin.callback-url`,
            options: cookieOptions,
        },
    },

    providers: [
        Credentials({
            id: "store-admin",
            name: "Administrador da Loja",
            credentials: {
                email: { label: "E-mail", type: "email" },
                password: { label: "Senha", type: "password" },
            },
            authorize: authenticateStoreAdmin,
        }),
    ],

    callbacks: {
        async jwt({ token, user }) {
            if (user) {
                token.sub = user.id;
                token.contextId = user.contextId;
                token.role = user.role;
            }

            const identity = adminTokenSchema.safeParse(token);
            if (!identity.success) return null;

            const currentAdmin = await getStoreAdminById(identity.data.sub);
            if (!currentAdmin) return null;

            token.name = currentAdmin.name;
            token.email = currentAdmin.email;
            return token;
        },

        session({ session, token }) {
            const identity = adminTokenSchema.parse(token);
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
