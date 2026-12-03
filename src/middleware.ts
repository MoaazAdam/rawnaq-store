import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_LOCALE_BYPASS_PREFIXES = [
  "/_next",
  "/api",
  "/admin",
  "/images",
  "/opengraph-image",
  "/twitter-image",
  "/icon",
  "/apple-icon",
];

const PUBLIC_LOCALE_BYPASS_EXACT = new Set([
  "/robots.txt",
  "/sitemap.xml",
  "/llms.txt",
  "/manifest.webmanifest",
  "/favicon.ico",
]);

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    PUBLIC_LOCALE_BYPASS_EXACT.has(pathname) ||
    PUBLIC_LOCALE_BYPASS_PREFIXES.some((prefix) => pathname.startsWith(prefix))
  ) {
    return NextResponse.next();
  }

  // Redirect /ar or /ar/... to canonical unprefixed paths
  if (pathname === "/ar" || pathname.startsWith("/ar/")) {
    const targetUrl = request.nextUrl.clone();
    targetUrl.pathname = pathname === "/ar" ? "/" : pathname.slice(3);
    return NextResponse.redirect(targetUrl, 308);
  }

  // Rewrite /en and /en/... to internal routes with explicit English locale header
  if (pathname === "/en" || pathname.startsWith("/en/")) {
    const strippedPath = pathname === "/en" ? "/" : pathname.slice(3);

    // Never expose /en/admin or /en/api as separate routes
    if (strippedPath.startsWith("/admin") || strippedPath.startsWith("/api")) {
      const targetUrl = request.nextUrl.clone();
      targetUrl.pathname = strippedPath;
      return NextResponse.redirect(targetUrl, 308);
    }

    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = strippedPath;

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-rawnaq-locale", "en");

    return NextResponse.rewrite(rewriteUrl, {
      request: { headers: requestHeaders },
    });
  }

  // Unprefixed public storefront routes default deterministically to Arabic ("ar")
  // so crawlers and users share canonical URL consistency.
  const isUtilityRoute =
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/orders") ||
    pathname.startsWith("/track");

  if (!isUtilityRoute) {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-rawnaq-locale", "ar");
    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
