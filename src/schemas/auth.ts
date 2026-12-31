import z from "zod";

export const emailSchema = z
    .string({ error: "Informe seu e-mail." })
    .trim()
    .toLowerCase()
    .max(254, { error: "O e-mail deve ter no máximo 254 caracteres." })
    .pipe(z.email({ error: "Informe um e-mail válido." }));

export const loginInputSchema = z.object({
    email: emailSchema,

    password: z
        .string({ error: "Informe sua senha." })
        .min(1, { error: "Informe sua senha." })
        .max(128, { error: "A senha deve ter no máximo 128 caracteres." }),
});

export const registerInputSchema = z.object({
    name: z
        .string({ error: "Informe seu nome." })
        .trim()
        .min(2, { error: "O nome deve ter pelo menos 2 caracteres." })
        .max(100, { error: "O nome deve ter no máximo 100 caracteres." }),

    email: emailSchema,

    password: z
        .string({ error: "Informe sua senha." })
        .min(8, { error: "A senha deve ter pelo menos 8 caracteres." })
        .max(128, { error: "A senha deve ter no máximo 128 caracteres." })
        .regex(/\p{L}/u, { error: "A senha deve conter pelo menos uma letra." })
        .regex(/\p{Nd}/u, { error: "A senha deve conter pelo menos um número." }),
});

export const newPasswordInputSchema = registerInputSchema
    .pick({ password: true })
    .extend({
        confirmPassword: z
            .string({ error: "Confirme sua senha." })
            .min(1, { error: "Confirme sua senha." }),
    })
    .refine(({ password, confirmPassword }) => password === confirmPassword, {
        path: ["confirmPassword"],
        message: "As senhas não coincidem.",
    });

export const registerCustomerInputSchema = z.intersection(
    registerInputSchema.pick({ name: true, email: true }),
    newPasswordInputSchema,
);

export const changeCustomerPasswordInputSchema = newPasswordInputSchema.and(
    z.object({ currentPassword: loginInputSchema.shape.password }),
);

export const emailCodeSchema = z.string().regex(/^[0-9]{6}$/, "Digite os seis números do código.");

export const loginFlowSchema = z.enum(["STORE_ADMIN", "STORE_CUSTOMER", "DEMO_CUSTOMER"]);
export type LoginFlow = z.infer<typeof loginFlowSchema>;

export const updateCustomerProfileInputSchema = registerInputSchema.pick({
    name: true,
});

export type UpdateCustomerProfileInput = z.infer<typeof updateCustomerProfileInputSchema>;
export type ChangeCustomerPasswordInput = z.infer<typeof changeCustomerPasswordInputSchema>;
export type LoginInput = z.infer<typeof loginInputSchema>;
export type RegisterCustomerInput = z.infer<typeof registerCustomerInputSchema>;
