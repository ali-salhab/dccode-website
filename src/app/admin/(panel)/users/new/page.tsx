import { PageHeader } from "@/components/admin/common";
import { UserForm } from "@/components/admin/forms/UserForms";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("users");

export default async function NewUserPage() {
  const { t } = await adminPage("users:manage");
  return (
    <>
      <PageHeader title={t("users.new")} />
      <UserForm user={null} />
    </>
  );
}
