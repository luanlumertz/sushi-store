import { notFound } from "next/navigation";
import { AdminOrderDetails } from "@/components/admin/orders/order-details";
import { requireStoreAdmin } from "@/lib/store-admin-session";
import { getStoreAdminOrderById } from "@/services/admin-order";

type Props = { params: Promise<{ orderId: string }> };

export default async function Page({ params }: Props) {
    await requireStoreAdmin();
    const { orderId } = await params;
    const order = await getStoreAdminOrderById(orderId);
    if (!order) notFound();
    return <AdminOrderDetails mode="STORE" order={order} />;
}
