import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "@fontsource-variable/open-sans/wght.css";
import "@fontsource-variable/roboto-condensed/wght.css";
import "../style.css";
import "../court-background.css";
import { SiteHeader, SiteFooter } from "@/components/Shell";
import { LanguageProvider } from "@/components/Language";
import { isLocale, locales } from "@/lib/i18n/routing";
import { i18n, languageAlternates } from "@/lib/i18n";
export const generateStaticParams = () => locales.map((lang) => ({ lang }));
export async function generateMetadata({
  params,
}: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const { tr } = i18n(lang);
  return {
    metadataBase: new URL("https://ngbl-atyrau.vercel.app"),
    title: {
      default: tr("NGBL — Школьная баскетбольная лига Атырау"),
      template: "%s · NGBL Атырау",
    },
    description: tr(
      "Расписание школьных игр в Атырау, команды, результаты и игровые комбинации NGBL.",
    ),
    icons: { icon: "/brand/icon.png" },
    alternates: languageAlternates(lang, "/"),
  };
}
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "dark light",
};
const setTheme =
  "try{var t=localStorage.getItem('ngbl-theme');document.documentElement.dataset.theme=t==='light'?'light':'dark'}catch{}";
export default async function Layout({
  children,
  params,
}: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <html lang={lang} data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: setTheme }} />
      </head>
      <body>
        <LanguageProvider lang={lang}>
          <a href="#content" className="skip">
            {i18n(lang).tr("К содержанию")}
          </a>
          <SiteHeader />
          <main id="content">{children}</main>
          <SiteFooter />
        </LanguageProvider>
      </body>
    </html>
  );
}
