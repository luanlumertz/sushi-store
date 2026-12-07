import { redirect } from "next/navigation";
import { getCurrentDemoSession } from "@/lib/demo-session-cookie";
import { getDemoAdminOrders } from "@/services/admin-order";
import { AdminOrdersList } from "@/components/admin/orders/orders-list";

export default async function Page() {
    const session = await getCurrentDemoSession();
    if (!session) redirect("/");
    const orders = await getDemoAdminOrders();
    return <AdminOrdersList mode="DEMO" contextId={session.contextId} orders={orders} />;
}
