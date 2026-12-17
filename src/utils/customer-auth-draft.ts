type AuthDraft = { email: string; name?: string };
type Form = "login" | "cadastro";

function storageKey(form: Form, contextId: string) {
    return `sushi-store:auth-draft:${contextId}:${form}`;
}

export function readCustomerAuthDraft(form: Form, contextId: string): AuthDraft | null {
    try {
        const saved = sessionStorage.getItem(storageKey(form, contextId));
        if (!saved) return null;

        const value: { email?: unknown; name?: unknown } | null = JSON.parse(saved);
        if (typeof value?.email !== "string") return null;
        return {
            email: value.email,
            name: typeof value.name === "string" ? value.name : undefined,
        };
    } catch {
        return null;
    }
}

export function saveCustomerAuthDraft(form: Form, contextId: string, { email, name }: AuthDraft) {
    try {
        sessionStorage.setItem(storageKey(form, contextId), JSON.stringify({ email, name }));
    } catch {
        // O formulário continua funcionando se o navegador bloquear o armazenamento.
    }
}

export function clearCustomerAuthDraft(form: Form, contextId: string) {
    try {
        sessionStorage.removeItem(storageKey(form, contextId));
    } catch {
        // O navegador pode bloquear o armazenamento.
    }
}
