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
      // Compare with the public host Nginx forwards; request.url holds the container address.
      const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
      if (host && ref.host === host) target = ref.pathname;
    } catch {
      /* ignore malformed referer */
    }
  }
  redirect(target);
}
