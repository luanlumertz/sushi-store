import { StoreSettingsManagement } from "@/components/admin/settings/store-settings-management";
import { getStoreAdminSettings } from "@/services/store/store-settings";

export default async function Page() {
    const settings = await getStoreAdminSettings();
    return <StoreSettingsManagement mode="STORE" settings={settings} />;
}
