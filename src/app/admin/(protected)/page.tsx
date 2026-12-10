import { requireStoreAdmin } from "@/lib/auth/store-admin-session";
import { redirect } from "next/navigation";
import { AdminDashboard } from "@/components/admin/dashboard/admin-dashboard";
import { getStoreAdminDashboard } from "@/services/orders/admin-dashboard";

export default async function StoreAdminPage() {
    await requireStoreAdmin();
    const state = await getStoreAdminDashboard();
    if (!state) redirect("/admin/login");
    return <AdminDashboard mode="STORE" initialState={state} />;
}
