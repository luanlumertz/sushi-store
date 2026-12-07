import { redirect } from "next/navigation";
import { AdminOrdersList } from "@/components/admin/orders/orders-list";
import { STORE_CONTEXT_ID } from "@/data/store-context";
import { requireStoreAdmin } from "@/lib/store-admin-session";
import { getStoreAdminOrders } from "@/services/admin-order";

export default async function Page() {
    await requireStoreAdmin();
    const orders = await getStoreAdminOrders();
    if (!orders) redirect("/admin/login");
    return <AdminOrdersList mode="STORE" contextId={STORE_CONTEXT_ID} orders={orders} />;
}
