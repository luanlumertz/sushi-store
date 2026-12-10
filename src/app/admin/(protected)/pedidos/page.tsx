import { redirect } from "next/navigation";
import { AdminOrdersList, InvalidOrderFilters } from "@/components/admin/orders/orders-list";
import { STORE_CONTEXT_ID } from "@/data/store-context";
import { requireStoreAdmin } from "@/lib/auth/store-admin-session";
import { getStoreAdminOrders } from "@/services/orders/admin-order";
import { parseOrderSearchParams } from "@/utils/search-params/parse-order-search-params";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Page({ searchParams }: Props) {
    await requireStoreAdmin();
    const filters = parseOrderSearchParams(await searchParams);
    if (!filters.success) {
        return <InvalidOrderFilters mode="STORE" message={filters.error.issues[0].message} />;
    }
    const orders = await getStoreAdminOrders(filters.data);
    if (!orders) redirect("/admin/login");
    return (
        <AdminOrdersList
            mode="STORE"
            contextId={STORE_CONTEXT_ID}
            orders={orders}
            filters={filters.data}
        />
    );
}
