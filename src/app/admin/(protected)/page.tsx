import { requireStoreAdmin } from "@/lib/auth/store-admin-session";
import { redirect } from "next/navigation";
import { AdminDashboard } from "@/components/admin/dashboard/admin-dashboard";
import { getStoreAdminDashboard } from "@/services/orders/admin-dashboard";
import { getStoreAdminSettings } from "@/services/store/store-settings";

export default async function StoreAdminPage() {
    await requireStoreAdmin();
    const [state, settings] = await Promise.all([
        getStoreAdminDashboard(),
        getStoreAdminSettings(),
    ]);
    if (!state) redirect("/admin/login");
    return <AdminDashboard mode="STORE" initialState={state} settings={settings} />;
}
