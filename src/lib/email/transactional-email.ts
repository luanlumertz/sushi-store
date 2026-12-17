import "server-only";

import { createTransport } from "smtp-mailer";

const sender = {
    name: "Sushi Store",
    email: "questlog.notificacoes@outlook.com",
};

export async function sendTransactionalEmail(
    to: string,
    { subject, text, html }: { subject: string; text: string; html: string },
    useBrevo = process.env.NODE_ENV === "production" || process.env.VERCEL === "1",
) {
    if (useBrevo) {
        const key = process.env.BREVO_API_KEY?.trim();
        if (!key) throw new Error("BREVO_API_KEY não configurada.");

        const response = await fetch("https://api.brevo.com/v3/smtp/email", {
            method: "POST",
            headers: { "api-key": key, "Content-Type": "application/json" },
            body: JSON.stringify({
                sender,
                to: [{ email: to }],
                subject,
                textContent: text,
                htmlContent: html,
            }),
            signal: AbortSignal.timeout(8000),
        });
        if (!response.ok) {
            const error: { code?: unknown; message?: unknown } | null = await response
                .json()
                .catch(() => null);
            const code =
                typeof error?.code === "string" && /^[a-z_-]{1,50}$/i.test(error.code)
                    ? error.code
                    : undefined;
            const message = typeof error?.message === "string" ? error.message : "";
            const reason = /\bip address\b/i.test(message)
                ? "IP de origem"
                : /\bsender\b/i.test(message)
                  ? "remetente"
                  : undefined;
            const details = [`HTTP ${response.status}`, code, reason].filter(Boolean).join(", ");
            // A resposta do provedor pode incluir destinatários e outros dados privados.
            throw new Error(`Falha no envio pela Brevo (${details}).`);
        }
        const result: { messageId?: unknown } | null = await response.json().catch(() => null);
        const messageId =
            typeof result?.messageId === "string" &&
            /^<[\w.+-]{1,128}@[\w.-]{1,128}>$/.test(result.messageId)
                ? result.messageId
                : undefined;
        console.info("Brevo aceitou e-mail transacional.", { status: response.status, messageId });
        return;
    }

    const smtp = createTransport({
        host: "127.0.0.1",
        port: 1025,
        connectionTimeout: 5000,
        greetingTimeout: 5000,
        socketTimeout: 8000,
    });
    await smtp.sendMail({
        from: { name: sender.name, address: sender.email },
        to,
        subject,
        text,
        html,
    });
}
