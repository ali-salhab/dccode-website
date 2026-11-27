import { draftMode } from "next/headers";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  (await draftMode()).disable();
  const referer = request.headers.get("referer");
  let target = "/";
  if (referer) {
    try {
      const ref = new URL(referer);
      if (ref.host === new URL(request.url).host) target = ref.pathname;
    } catch {
      /* ignore malformed referer */
    }
  }
  redirect(target);
}
