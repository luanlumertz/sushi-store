import "server-only";

import { renderAccountEmail } from "@/lib/email/account-email";
import { sendTransactionalEmail } from "@/lib/email/transactional-email";

const changedPassword = {
    subject: "Sua senha do Sushi Store foi alterada",
    title: "Sua senha foi alterada",
    footer: "Se você não fez essa alteração, recupere sua senha e verifique a segurança do seu e-mail.",
};

const notifications = {
    PASSWORD_CHANGED: {
        ...changedPassword,
        description:
            "A senha da sua conta foi alterada. As outras sessões foram encerradas e você continua conectado no navegador em que fez a alteração.",
    },
    PASSWORD_RESET: {
        ...changedPassword,
        description:
            "A senha da sua conta foi redefinida e as sessões anteriores foram encerradas. Use a nova senha para entrar novamente.",
    },
    PASSWORD_CHANGED_SIGNED_OUT: {
        ...changedPassword,
        description: "A senha da sua conta foi alterada. Entre novamente com a nova senha.",
    },
    CUSTOMER_DELETED: {
        subject: "Sua conta do Sushi Store foi excluída",
        title: "Sua conta foi excluída",
        description: "A exclusão da sua conta de cliente foi concluída.",
        footer: "Se você não reconhece essa ação, avise a equipe do Sushi Store.",
    },
    ADMIN_DELETED: {
        subject: "Sua conta de administrador do Sushi Store foi excluída",
        title: "Sua conta de administrador foi excluída",
        description:
            "A exclusão da sua conta foi concluída. Seu acesso à gestão da Loja foi encerrado.",
        footer: "Se você não reconhece essa ação, avise a equipe do Sushi Store.",
    },
};

export async function sendAccountNotification(
    recipient: string,
    event: keyof typeof notifications,
    useBrevo?: boolean,
) {
    try {
        await sendTransactionalEmail(recipient, renderAccountEmail(notifications[event]), useBrevo);
    } catch (error) {
        // A operação já foi confirmada no banco. Registra a falha sem dados do destinatário.
        console.error("Falha no envio do aviso de conta.", {
            event,
            type: error instanceof Error ? error.name : "unknown",
        });
    }
}
