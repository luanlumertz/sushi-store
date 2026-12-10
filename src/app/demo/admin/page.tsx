import { redirect } from "next/navigation";
import { AdminDashboard } from "@/components/admin/dashboard/admin-dashboard";
import { getDemoAdminDashboard } from "@/services/orders/admin-dashboard";

export default async function DemoAdminPage() {
    const state = await getDemoAdminDashboard();
    if (!state) redirect("/");
    return <AdminDashboard mode="DEMO" initialState={state} />;
}
