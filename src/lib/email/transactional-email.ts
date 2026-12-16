import "server-only";

import { createTransport } from "smtp-mailer";

const sender = {
    name: "Sushi Store",
    email: "lumertz.notificacoes@outlook.com",
};

export async function sendTransactionalEmail(
    to: string,
    { subject, text, html }: { subject: string; text: string; html: string },
    useBrevo = process.env.NODE_ENV === "production" || process.env.VERCEL === "1",
) {
    if (useBrevo) {
        const key = process.env.BREVO_API_KEY;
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
        if (!response.ok) throw new Error(`Falha no envio pela Brevo (${response.status}).`);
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
