import { getTranslations } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("public.notFound");
  return (
    <section className="surface-dark flex min-h-[80vh] items-center pt-[var(--header-h)]">
      <div className="container-site py-24 text-center">
        <p className="font-display text-[clamp(5rem,16vw,10rem)] font-bold leading-none text-gold/20" dir="ltr">
          404
        </p>
        <h1 className="mt-4 font-display text-3xl font-bold text-white">{t("title")}</h1>
        <p className="mx-auto mt-4 max-w-md text-white/65">{t("text")}</p>
        <Link href="/" className="btn btn-gold mt-10">
          {t("back")}
          <ArrowRight className="btn-arrow size-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
