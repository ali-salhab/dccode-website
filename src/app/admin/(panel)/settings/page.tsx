import { PageHeader } from "@/components/admin/common";
import { ContactSettingsForm, GeneralSettingsForm } from "@/components/admin/forms/SingletonForms";
import { ClearCacheButton, SettingsTabs } from "@/components/admin/SettingsTabs";
import { smtpConfigured } from "@/lib/env";
import { loadSettingsForm } from "@/server/admin-queries";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("settings");

export default async function SettingsPage() {
  const { t } = await adminPage("settings:manage");
  const data = await loadSettingsForm();
  return (
    <>
      <PageHeader title={t("nav.settings")} description={t("settings.description")} actions={<ClearCacheButton />} />
      <SettingsTabs
        labels={{ general: t("settings.tabGeneral"), contact: t("settings.tabContact") }}
        general={<GeneralSettingsForm values={data.values} previews={data.previews} />}
        contact={<ContactSettingsForm values={data.values?.contact ?? null} smtpConfigured={smtpConfigured()} />}
      />
    </>
  );
}
