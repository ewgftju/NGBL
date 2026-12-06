export const locales = ["kk", "ru"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "kk";
export const languageCookie = "ngbl-lang";
export const isLocale = (value: unknown): value is Locale =>
  value === "kk" || value === "ru";
export function withoutLocale(path: string) {
  return path.replace(/^\/(?:kk|ru)(?=\/|\?|#|$)/, "") || "/";
}
export function localPath(lang: Locale, path: string) {
  if (
    !path.startsWith("/") ||
    path.startsWith("//") ||
    path.startsWith("/api/")
  )
    return path;
  const rest = withoutLocale(path);
  return "/" + lang + (rest === "/" ? "" : rest);
}
