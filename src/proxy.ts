import createMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";
import { sessionCookieName } from "./lib/auth/cookie";

const handleI18nRouting = createMiddleware(routing);

function buildCsp(nonce: string): string {
  const isDev = process.env.NODE_ENV === "development";
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    // Inline style attributes are used for admin-controlled CSS variables (colours, overlay opacity).
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
    "media-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "frame-src 'none'",
    "manifest-src 'self'",
  ];
  if (!isDev && process.env.COOKIE_SECURE !== "false") directives.push("upgrade-insecure-requests");
  return directives.join("; ");
}

export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildCsp(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  requestHeaders.set("x-pathname", pathname);

  let response: NextResponse;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    // Optimistic check only; every admin page, action and route verifies the session itself.
    const isLogin = pathname === "/admin/login";
    if (!isLogin && !request.cookies.has(sessionCookieName())) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = pathname !== "/admin" ? `?next=${encodeURIComponent(pathname)}` : "";
      return NextResponse.redirect(url);
    }
    response = NextResponse.next({ request: { headers: requestHeaders } });
  } else if (pathname === "/") {
    // Handled by app/route.ts, which redirects to the default locale configured in the CMS.
    response = NextResponse.next({ request: { headers: requestHeaders } });
  } else {
    const forwarded = new NextRequest(request.url, { headers: requestHeaders, method: request.method });
    response = handleI18nRouting(forwarded);
  }

  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!api|_next/static|_next/image|uploads|favicon.ico|robots.txt|sitemap.xml|manifest.webmanifest|.*\\..*).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
