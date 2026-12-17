import "server-only";

import type { ContextType } from "@/generated/prisma/client";
import { buildCustomerContextWhere } from "@/lib/auth/customer-context";
import { getCurrentCustomer } from "@/lib/auth/customer-session";
import { runSerializableTransaction } from "@/lib/prisma-transaction";
import { authenticateCustomer } from "@/services/customers/user";

export async function setCustomerLoginVerification(
    type: ContextType,
    expected: { contextId: string; userId: string },
    enabled: boolean,
    password: string,
) {
    const changed = { ok: false, message: "Sua sessão mudou. Atualize a página." } as const;
    const account = await getCurrentCustomer(type, expected);
    if (!account?.user.email) return changed;

    const { user, context } = account;
    const verified = await authenticateCustomer(
        type,
        { email: user.email, password },
        context.contextId,
    );
    if (!verified)
        return { ok: false, message: "Não foi possível confirmar sua senha atual." } as const;
    if (verified.id !== user.id || verified.credentialsVersion !== user.credentialsVersion)
        return changed;

    return runSerializableTransaction(async (tx) => {
        const where = {
            id: user.id,
            contextId: context.contextId,
            role: "CUSTOMER" as const,
            credentialsVersion: verified.credentialsVersion,
            loginVerificationEnabled: verified.loginVerificationEnabled,
            context: buildCustomerContextWhere(context),
        };
        if (enabled === verified.loginVerificationEnabled) {
            const current = await tx.user.findUnique({ where, select: { id: true } });
            return current ? ({ ok: true, enabled } as const) : changed;
        }

        const result = await tx.user.updateMany({
            where,
            data: { loginVerificationEnabled: enabled },
        });
        if (!result.count) return changed;

        await tx.emailChallenge.deleteMany({
            where: { contextId: context.contextId, userId: user.id, purpose: "LOGIN_VERIFICATION" },
        });
        return { ok: true, enabled } as const;
    });
}
