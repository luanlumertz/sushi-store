import { redirect } from "next/navigation";
import {
    CancellationList,
    InvalidCancellationFilters,
} from "@/components/admin/cancellations/cancellation-list";
import { STORE_CONTEXT_ID } from "@/data/store-context";
import { requireStoreAdmin } from "@/lib/auth/store-admin-session";
import { parseCancellationSearchParams } from "@/utils/search-params/parse-cancellation-search-params";
import { getStoreAdminCancellationRequests } from "@/services/orders/cancellations/admin-cancellation";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Page({ searchParams }: Props) {
    await requireStoreAdmin();
    const filters = parseCancellationSearchParams(await searchParams);
    if (!filters.success)
        return (
            <InvalidCancellationFilters mode="STORE" message={filters.error.issues[0].message} />
        );
    const requests = await getStoreAdminCancellationRequests(filters.data);
    if (!requests) redirect("/admin/login");
    return (
        <CancellationList
            mode="STORE"
            contextId={STORE_CONTEXT_ID}
            requests={requests}
            filters={filters.data}
        />
    );
}
