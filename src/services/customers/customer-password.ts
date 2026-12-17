import "server-only";

import type { ContextType, Prisma } from "@/generated/prisma/client";
import { buildCustomerContextWhere } from "@/lib/auth/customer-context";
import { hashPassword } from "@/lib/auth/password";
import { runSerializableTransaction } from "@/lib/prisma-transaction";
import { authenticateCustomer } from "@/services/customers/user";
import { getCurrentCustomer } from "@/lib/auth/customer-session";
import type { ChangeCustomerPasswordInput } from "@/schemas/auth";

export async function saveCustomerPassword(
    tx: Prisma.TransactionClient,
    where: Prisma.UserWhereInput & { id: string; contextId: string },
    password: string,
) {
    const updated = await tx.user.updateMany({
        where,
        data: {
            passwordHash: await hashPassword(password),
            credentialsVersion: { increment: 1 },
            failedLoginAttempts: 0,
            loginLockedUntil: null,
        },
    });
    if (!updated.count) return false;

    await tx.emailChallenge.deleteMany({
        where: {
            contextId: where.contextId,
            userId: where.id,
            purpose: { in: ["PASSWORD_RESET", "EMAIL_VERIFICATION", "LOGIN_VERIFICATION"] },
        },
    });
    return true;
}

type ChangePasswordResult =
    | {
          ok: true;
          email: string;
          identity: { id: string; contextId: string; credentialsVersion: number };
      }
    | { ok: false; message: string; field?: "currentPassword" | "password" };

export async function changeCustomerPassword(
    type: ContextType,
    expected: { contextId: string; userId: string },
    input: ChangeCustomerPasswordInput,
): Promise<ChangePasswordResult> {
    const account = await getCurrentCustomer(type, expected);
    const changed = { ok: false, message: "Sua sessão mudou. Atualize a página." } as const;
    if (!account?.user.email) return changed;

    const { user, context } = account;
    const authenticated = await authenticateCustomer(
        type,
        { email: user.email, password: input.currentPassword },
        context.contextId,
    );
    if (!authenticated)
        return {
            ok: false,
            field: "currentPassword",
            message: "Não foi possível confirmar sua senha atual.",
        };

    if (
        authenticated.id !== user.id ||
        authenticated.credentialsVersion !== user.credentialsVersion
    )
        return changed;

    if (input.password === input.currentPassword)
        return { ok: false, field: "password", message: "Escolha uma senha diferente da atual." };

    const updated = await runSerializableTransaction((tx) =>
        saveCustomerPassword(
            tx,
            {
                id: authenticated.id,
                contextId: context.contextId,
                role: "CUSTOMER",
                credentialsVersion: authenticated.credentialsVersion,
                context: buildCustomerContextWhere(context),
            },
            input.password,
        ),
    );
    if (!updated) return changed;
    return {
        ok: true,
        email: authenticated.email,
        identity: {
            id: authenticated.id,
            contextId: context.contextId,
            credentialsVersion: authenticated.credentialsVersion + 1,
        },
    };
}
