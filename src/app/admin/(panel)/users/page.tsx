import Link from "next/link";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/admin/common";
import { UsersTable } from "@/components/admin/UsersTable";
import { listUsers } from "@/server/admin-queries";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("users");

export default async function UsersPage() {
  const { t, user } = await adminPage("users:manage");
  const users = await listUsers();
  return (
    <>
      <PageHeader
        title={t("nav.users")}
        description={t("users.description")}
        actions={
          <Button asChild>
            <Link href="/admin/users/new">
              <UserPlus /> {t("users.new")}
            </Link>
          </Button>
        }
      />
      <UsersTable users={users} currentId={user.id} />
    </>
  );
}
