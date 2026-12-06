import { NextRequest, NextResponse } from "next/server";
import {
  defaultLocale,
  isLocale,
  languageCookie,
  localPath,
} from "./lib/i18n/routing";
export function proxy(request: NextRequest) {
  const target = request.nextUrl.clone(),
    path = target.pathname;
  const prefix = path.split("/")[1],
    pref = request.cookies.get(languageCookie)?.value;
  const explicit = isLocale(prefix);
  const lang = explicit ? prefix : isLocale(pref) ? pref : defaultLocale;
  const rest = explicit ? path.slice(prefix.length + 1) || "/" : path;
  if (!explicit || rest === "/academy" || rest === "/regulations/kk") {
    target.pathname =
      rest === "/regulations/kk"
        ? localPath("kk", "/regulations")
        : localPath(lang, rest === "/academy" ? "/combinations" : rest);
    const response = NextResponse.redirect(target, 307);
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("Vary", "Cookie");
    return response;
  }
  const response = NextResponse.next();
  // Prefetching another language must never overwrite the visitor's preference.
  const documentVisit =
    request.method === "GET" &&
    !request.headers.has("rsc") &&
    !request.headers.has("next-router-prefetch") &&
    request.headers.get("purpose") !== "prefetch" &&
    (request.headers.get("sec-fetch-dest") === "document" ||
      request.headers.get("accept")?.includes("text/html"));
  if (documentVisit && pref !== lang)
    response.cookies.set(languageCookie, lang, {
      path: "/",
      maxAge: 31536000,
      sameSite: "lax",
      secure: target.protocol === "https:",
    });
  return response;
}
export const config = {
  matcher: ["/((?!api(?:/|$)|_next(?:/|$)|.*\\.[^/]+$).*)"],
};
