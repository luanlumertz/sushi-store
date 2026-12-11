import type { ReactNode } from "react";
import { AdminLayout } from "@/components/admin/admin-layout";
import { requireStoreAdmin } from "@/lib/auth/store-admin-session";

export default async function StoreAdminLayout({ children }: { children: ReactNode }) {
    await requireStoreAdmin();

    return <AdminLayout mode="STORE">{children}</AdminLayout>;
}
