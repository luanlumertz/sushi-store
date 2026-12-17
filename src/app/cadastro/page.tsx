import {
    CustomerRegistrationPage,
    type CustomerRegistrationPageProps,
} from "@/components/account/customer-account-entry-pages";

export default function Page({ searchParams }: CustomerRegistrationPageProps) {
    return <CustomerRegistrationPage type="STORE" searchParams={searchParams} />;
}
