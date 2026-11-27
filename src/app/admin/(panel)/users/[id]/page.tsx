import { notFound } from "next/navigation";
import { PageHeader } from "@/components/admin/common";
import { UserForm } from "@/components/admin/forms/UserForms";
import { loadUser } from "@/server/admin-queries";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("users");

export default async function EditUserPage({ params }: PageProps<"/admin/users/[id]">) {
  const { id } = await params;
  const { user: me } = await adminPage("users:manage");
  const user = await loadUser(id);
  if (!user) notFound();
  return (
    <>
      <PageHeader title={user.name} description={user.email} />
      <UserForm user={user} isSelf={me.id === user.id} />
    </>
  );
}
