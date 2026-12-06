"use client";
import NextLink from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  createContext,
  Suspense,
  useContext,
  useEffect,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { i18n } from "@/lib/i18n";
import {
  defaultLocale,
  languageCookie,
  localPath,
  type Locale,
} from "@/lib/i18n/routing";
const LanguageContext = createContext<Locale>(defaultLocale);
const languages = { kk: i18n("kk"), ru: i18n("ru") };
export function LanguageProvider({
  lang,
  children,
}: {
  lang: Locale;
  children: ReactNode;
}) {
  return (
    <LanguageContext.Provider value={lang}>{children}</LanguageContext.Provider>
  );
}
export function useLanguage() {
  return languages[useContext(LanguageContext)];
}
export function SiteLink({
  href,
  ...props
}: Omit<ComponentProps<typeof NextLink>, "href"> & { href: string }) {
  const { url } = useLanguage();
  return <NextLink href={url(href)} {...props} />;
}
function LanguageLinks({
  doc,
  search = "",
}: {
  doc: boolean;
  search?: string;
}) {
  const { lang } = useLanguage(),
    pathname = usePathname() || "/";
  const [hash, setHash] = useState("");
  useEffect(() => {
    const read = () => setHash(location.hash);
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [pathname]);
  return (
    <nav
      className={doc ? "reg-languages" : "language-switch"}
      aria-label={lang === "kk" ? "Тілді таңдау" : "Выбор языка"}
    >
      {(["kk", "ru"] as const).map((option) => (
        <a
          key={option}
          href={localPath(option, pathname) + search + hash}
          hrefLang={option}
          lang={option}
          aria-label={option === "kk" ? "Қазақша" : "Русский"}
          aria-current={lang === option ? "page" : undefined}
          onClick={(e) => {
            e.currentTarget.href =
              localPath(option, location.pathname) +
              location.search +
              location.hash;
            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey)
              document.cookie =
                languageCookie +
                "=" +
                option +
                "; Path=/; Max-Age=31536000; SameSite=Lax" +
                (location.protocol === "https:" ? "; Secure" : "");
          }}
        >
          {doc ? (
            <>
              {option === "kk" ? "Қазақша" : "Русский"}{" "}
              <small lang={lang}>
                {option === "kk"
                  ? lang === "kk"
                    ? "түпнұсқа"
                    : "оригинал"
                  : lang === "kk"
                    ? "аударма"
                    : "перевод"}
              </small>
            </>
          ) : option === "kk" ? (
            "ҚАЗ"
          ) : (
            "РУС"
          )}
        </a>
      ))}
    </nav>
  );
}
function CurrentLanguageLinks({ doc }: { doc: boolean }) {
  const params = useSearchParams();
  return <LanguageLinks doc={doc} search={params.size ? "?" + params : ""} />;
}
export function LanguageSwitcher({ doc = false }: { doc?: boolean }) {
  return (
    <Suspense fallback={<LanguageLinks doc={doc} />}>
      <CurrentLanguageLinks doc={doc} />
    </Suspense>
  );
}
