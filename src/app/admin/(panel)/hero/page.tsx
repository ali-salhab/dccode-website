import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/admin/common";
import { ContentList } from "@/components/admin/ContentList";
import { HeroSettingsForm } from "@/components/admin/forms/SingletonForms";
import { can as canDo } from "@/lib/auth/permissions";
import { listSimple, loadSettingsForm } from "@/server/admin-queries";
import { adminPage } from "@/server/page-helpers";
import { adminTitle } from "@/server/admin-meta";

export const generateMetadata = adminTitle("hero");

export default async function HeroAdminPage() {
  const { t, can, user } = await adminPage();
  const [slides, settings] = await Promise.all([listSimple("heroSlide"), loadSettingsForm()]);
  const newButton = (
    <Button asChild>
      <Link href="/admin/hero/new">
        <Plus /> {t("hero.new")}
      </Link>
    </Button>
  );
  return (
    <div className="space-y-10">
      <section>
        <PageHeader title={t("nav.hero")} description={t("hero.description")} actions={newButton} />
        <ContentList
          entity="heroSlide"
          basePath="/admin/hero"
          rows={slides}
          canPublish={can.publish}
          canDelete={can.delete}
          emptyTitle={t("hero.empty")}
          emptyAction={newButton}
        />
      </section>
      {canDo(user.role, "settings:manage") && (
        <section>
          <PageHeader title={t("hero.settingsTitle")} description={t("hero.settingsDescription")} />
          <HeroSettingsForm values={settings.values?.hero ?? null} />
        </section>
      )}
    </div>
  );
}
