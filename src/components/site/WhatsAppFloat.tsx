import { getTranslations } from "next-intl/server";
import { getSettings } from "@/lib/content/queries";
import type { Locale } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import { SocialIcon, whatsappLink } from "./SocialIcons";

export async function WhatsAppFloat({ locale }: { locale: Locale }) {
  const settings = await getSettings();
  if (!settings.floatingWhatsapp) return null;
  const href = whatsappLink(settings.whatsapp, tl(settings.contact.whatsappMessage, locale));
  if (!href) return null;
  const t = await getTranslations("public.contact");
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t("whatsapp")}
      className="fixed bottom-5 end-5 z-40 inline-flex size-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_12px_30px_-8px_rgba(37,211,102,0.6)] transition-transform hover:scale-105"
    >
      <SocialIcon network="whatsapp" className="size-7" />
    </a>
  );
}
