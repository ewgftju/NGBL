import type { Metadata, Viewport } from "next";
import "@fontsource-variable/open-sans/wght.css";
import "./style.css";
import { SiteHeader, SiteFooter } from "@/components/Shell";
export const metadata: Metadata = {
  title: {
    default: "NGBL — Школьная баскетбольная лига Атырау",
    template: "%s · NGBL Атырау",
  },
  description:
    "Расписание школьных игр в Атырау, команды, результаты и баскетбольная академия NGBL.",
  icons: { icon: "/brand/icon.png" },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "dark light",
};
const setTheme =
  "try{var t=localStorage.getItem('ngbl-theme');document.documentElement.dataset.theme=t==='light'?'light':'dark'}catch{}";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: setTheme }} />
        <link
          rel="preload"
          href="/fonts/molot.otf"
          as="font"
          type="font/otf"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        <a href="#content" className="skip">
          К содержанию
        </a>
        <SiteHeader />
        <main id="content">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
