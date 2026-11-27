import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";

export default async function AdminNotFound() {
  const t = await getTranslations("admin.common");
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-8 text-center">
      <p className="font-heading text-6xl font-bold text-muted-foreground/40">404</p>
      <p className="text-lg font-semibold">{t("notFound")}</p>
      <Button asChild>
        <Link href="/admin">{t("backToDashboard")}</Link>
      </Button>
    </div>
  );
}
