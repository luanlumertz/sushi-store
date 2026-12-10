import { redirect } from "next/navigation";
import {
    CancellationList,
    InvalidCancellationFilters,
} from "@/components/admin/cancellations/cancellation-list";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { parseCancellationSearchParams } from "@/utils/search-params/parse-cancellation-search-params";
import { getDemoAdminCancellationRequests } from "@/services/orders/cancellations/admin-cancellation";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Page({ searchParams }: Props) {
    const session = await getCurrentDemoSession();
    if (!session) redirect("/");
    const filters = parseCancellationSearchParams(await searchParams);
    if (!filters.success)
        return <InvalidCancellationFilters mode="DEMO" message={filters.error.issues[0].message} />;
    const requests = await getDemoAdminCancellationRequests(filters.data);
    if (!requests) redirect("/");
    return (
        <CancellationList
            mode="DEMO"
            contextId={session.contextId}
            requests={requests}
            filters={filters.data}
        />
    );
}
