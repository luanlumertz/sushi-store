import { StoreSettingsManagement } from "@/components/admin/settings/store-settings-management";
import { getDemoStoreSettings } from "@/services/store/store-settings";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { redirect } from "next/navigation";

export default async function Page() {
    const session = await getCurrentDemoSession();
    if (!session) redirect("/");

    const settings = await getDemoStoreSettings();
    return <StoreSettingsManagement mode="DEMO" settings={settings} />;
}
