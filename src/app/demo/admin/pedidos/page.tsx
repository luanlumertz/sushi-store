import { redirect } from "next/navigation";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { getDemoAdminOrders } from "@/services/orders/admin-order";
import { AdminOrdersList, InvalidOrderFilters } from "@/components/admin/orders/orders-list";
import { parseOrderSearchParams } from "@/utils/search-params/parse-order-search-params";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Page({ searchParams }: Props) {
    const session = await getCurrentDemoSession();
    if (!session) redirect("/");
    const filters = parseOrderSearchParams(await searchParams);
    if (!filters.success) {
        return <InvalidOrderFilters mode="DEMO" message={filters.error.issues[0].message} />;
    }
    const orders = await getDemoAdminOrders(filters.data);
    return (
        <AdminOrdersList
            mode="DEMO"
            contextId={session.contextId}
            orders={orders}
            filters={filters.data}
        />
    );
}
