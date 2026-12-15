import {
    CustomerOrdersPage,
    type CustomerOrdersPageProps,
} from "@/components/orders/customer-orders-page";

export default function Page(props: CustomerOrdersPageProps) {
    return <CustomerOrdersPage type="STORE" {...props} />;
}
