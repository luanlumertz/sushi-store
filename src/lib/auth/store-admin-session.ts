import "server-only";

import { redirect } from "next/navigation";
import { adminAuth } from "@/store-auth";
import { STORE_CONTEXT_ID } from "@/data/store-context";

export async function getCurrentStoreAdmin() {
    const session = await adminAuth();
    if (!session || session.user.role !== "ADMIN" || session.user.contextId !== STORE_CONTEXT_ID) {
        return null;
    }
    return session.user;
}

// Reutilize também nas páginas e operações protegidas; layouts não executam a cada navegação.
export async function requireStoreAdmin() {
    const admin = await getCurrentStoreAdmin();
    if (!admin) redirect("/admin/login");
    return admin;
}
