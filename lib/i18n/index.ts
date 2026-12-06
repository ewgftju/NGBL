import { leagueDate, type DateStyle } from "./dates";
import messages from "./messages.kk.json";
import { localPath, type Locale } from "./routing";
const kazakh: Readonly<Record<string, string>> = messages;
export function i18n(lang: Locale) {
  function tr(source: string, values?: Record<string, string | number>) {
    let text = source;
    if (lang === "kk") {
      const round = /^Тур (\d+)$/.exec(source);
      text = Object.hasOwn(kazakh, source)
        ? kazakh[source]
        : round
          ? round[1] + "-тур"
          : source;
    }
    return values
      ? text.replace(/\{(\w+)\}/g, (match, key) =>
          Object.hasOwn(values, key) ? String(values[key]) : match,
        )
      : text;
  }
  function dateLabel(date: string, style?: DateStyle) {
    return leagueDate(lang, date, style);
  }
  return { lang, tr, dateLabel, url: (path: string) => localPath(lang, path) };
}
export type PageLanguage = { params: Promise<{ lang: Locale }> };
export function languageAlternates(lang: Locale, path: string) {
  return {
    canonical: localPath(lang, path),
    languages: {
      kk: localPath("kk", path),
      ru: localPath("ru", path),
      "x-default": localPath("kk", path),
    },
  };
}
export function translatedMetadata(
  path: string,
  title: string,
  description?: string,
) {
  return async ({ params }: PageLanguage) => {
    const { lang } = await params,
      { tr } = i18n(lang);
    return {
      title: tr(title),
      ...(description ? { description: tr(description) } : {}),
      alternates: languageAlternates(lang, path),
    };
  };
}
