import type { DefaultSession } from "next-auth";
import type { UserRole } from "@/generated/prisma/enums";
import "next-auth/jwt";

declare module "next-auth" {
    interface User {
        contextId: string;
        role: UserRole;
        credentialsVersion?: number;
    }

    interface Session {
        user: {
            id: string;
            contextId: string;
            role: UserRole;
            credentialsVersion?: number;
            loginVerificationEnabled?: boolean;
        } & DefaultSession["user"];
    }
}

declare module "next-auth/jwt" {
    interface JWT {
        contextId?: string;
        role?: UserRole;
        credentialsVersion?: number;
        loginVerificationEnabled?: boolean;
    }
}
