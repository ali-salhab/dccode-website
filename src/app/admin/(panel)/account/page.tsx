import { PageHeader } from "@/components/admin/common";
import { PasswordForm, ProfileForm } from "@/components/admin/forms/UserForms";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("account");

export default async function AccountPage() {
  const { t, user } = await adminPage("dashboard:view");
  return (
    <div className="space-y-10">
      <section>
        <PageHeader title={t("nav.account")} description={`${user.email} · ${t(`roles.${user.role}`)}`} />
        <ProfileForm name={user.name} locale={user.locale} />
      </section>
      <section id="password">
        <PasswordForm />
      </section>
    </div>
  );
}
