import "server-only";

import type { EmailChallengePurpose } from "@/generated/prisma/client";

const confirmEmail = {
    subject: "Confirme seu e-mail no Sushi Store",
    title: "Confirme seu e-mail",
    description: "Digite o código abaixo na tela de confirmação para liberar o acesso à sua conta.",
    footer: "Se você não solicitou essa confirmação, pode ignorar este e-mail.",
};

const messages = {
    CUSTOMER_REGISTRATION: confirmEmail,
    EMAIL_VERIFICATION: confirmEmail,
    ADMIN_REGISTRATION: {
        subject: "Confirme seu acesso à gestão do Sushi Store",
        title: "Confirme o e-mail da gestão",
        description:
            "Digite o código abaixo no terminal onde você iniciou o cadastro de administrador.",
        footer: "Se você não iniciou esse cadastro, pode ignorar este e-mail.",
    },
    ADMIN_DELETION: {
        subject: "Confirme a exclusão da conta de administrador do Sushi Store",
        title: "Confirme a exclusão da conta",
        description:
            "Digite o código abaixo no terminal onde você solicitou a exclusão da conta de administrador.",
        footer: "Se você não solicitou a exclusão, ignore este e-mail.",
    },
    PASSWORD_RESET: {
        subject: "Código para redefinir sua senha do Sushi Store",
        title: "Redefina sua senha",
        description: "Digite o código abaixo na tela de recuperação para escolher uma nova senha.",
        footer: "Se você não pediu a redefinição, pode ignorar este e-mail.",
    },
    LOGIN_VERIFICATION: {
        subject: "Código para entrar no Sushi Store",
        title: "Confirme seu login",
        description: "Digite o código abaixo na tela de login para acessar sua conta.",
        footer: "Se você não tentou entrar, não compartilhe o código e altere sua senha.",
    },
} satisfies Record<EmailChallengePurpose, typeof confirmEmail>;

export function renderChallengeEmail(purpose: EmailChallengePurpose, code: string) {
    return renderAccountEmail(messages[purpose], code);
}

export function renderAccountEmail(
    { subject, title, description, footer }: typeof confirmEmail,
    code?: string,
) {
    const validity = "Válido por até 10 minutos.";
    const codeHint = "Use o código somente na tela onde você iniciou a solicitação.";
    const displayCode = code?.replace(/[^0-9]/g, "");
    const text = [
        "Sushi Store",
        title,
        description,
        ...(displayCode ? [`Código de verificação ${displayCode}`, validity, codeHint] : []),
        footer,
    ].join("\n\n");

    const html = `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="dark" />
    <title>${subject}</title>
    <style>
      @media only screen and (max-width: 480px) {
        .email-shell { padding: 28px 14px !important; }
        .email-card { padding: 26px 20px !important; }
        .email-title { font-size: 27px !important; }
        .email-code { font-size: 32px !important; letter-spacing: 5px !important; }
      }
    </style>
  </head>
  <body style="margin:0;padding:0;background-color:#0a0a0a;color:#fafafa;font-family:Arial,Helvetica,sans-serif;">
    <div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all;">${description}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#0a0a0a">
      <tr>
        <td class="email-shell" align="center" style="padding:48px 24px;">
          <table role="presentation" width="540" cellspacing="0" cellpadding="0" style="width:100%;max-width:540px;">
            <tr>
              <td style="padding:0 0 20px;font-size:24px;line-height:32px;font-weight:700;letter-spacing:-0.6px;color:#fafafa;">
                Sushi Store
              </td>
            </tr>
            <tr>
              <td class="email-card" bgcolor="#141414" style="padding:32px;border:1px solid #323232;border-top:3px solid #f2a68c;border-radius:16px;">
                <h1 class="email-title" style="margin:0 0 12px;font-size:32px;line-height:1.2;letter-spacing:-0.7px;color:#fafafa;">${title}</h1>
                <p style="margin:0 0 24px;font-size:15px;line-height:24px;color:#c2c2c2;">${description}</p>
                ${
                    displayCode
                        ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td align="center" bgcolor="#241a17" style="padding:20px 12px;border:1px solid #604138;border-radius:12px;">
                      <p style="margin:0 0 8px;font-size:12px;line-height:18px;font-weight:700;color:#f2a68c;">Código de verificação</p>
                      <p class="email-code" style="margin:0;font-family:Consolas,'Courier New',monospace;font-size:40px;line-height:1.2;font-weight:700;letter-spacing:8px;text-indent:8px;color:#fff0e9;">${displayCode}</p>
                      <p style="margin:10px 0 0;font-size:13px;line-height:20px;color:#d3bab0;">${validity}</p>
                    </td>
                  </tr>
                </table>
                <p style="margin:18px 0 0;font-size:13px;line-height:21px;color:#b6b6b6;">${codeHint}</p>`
                        : ""
                }
                <p style="margin:22px 0 0;padding-top:18px;border-top:1px solid #323232;font-size:13px;line-height:21px;color:#b6b6b6;">${footer}</p>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:18px 12px 0;font-size:12px;line-height:18px;color:#949494;">Mensagem automática do Sushi Store</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

    return { subject, text, html };
}
