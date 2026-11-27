import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getSession } from "@/lib/auth/session";
import { getSettings } from "@/lib/content/queries";
import { tl } from "@/lib/i18n-utils";
import { getLocale } from "next-intl/server";
import type { Locale } from "@/lib/constants";
import { LoginForm } from "@/components/admin/LoginForm";
import { BrandEmblem } from "@/components/site/Logo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.login");
  return { title: t("title"), robots: { index: false, follow: false } };
}

export default async function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  if (await getSession()) redirect("/admin");
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : "";
  const [t, settings, locale] = await Promise.all([getTranslations("admin.login"), getSettings(), getLocale()]);
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#081321] p-4">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />
      <div className="relative w-full max-w-sm rounded-2xl border border-white/10 bg-background p-8 shadow-2xl">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <BrandEmblem className="size-12 text-foreground" />
          <div>
            <h1 className="font-heading text-xl font-bold">{t("title")}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{tl(settings.companyName, locale as Locale)}</p>
          </div>
        </div>
        <LoginForm next={next} />
      </div>
    </main>
  );
}
