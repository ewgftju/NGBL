"use client";
import {
  useLanguage,
  SiteLink as Link,
  LanguageSwitcher,
} from "@/components/Language";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { withoutLocale } from "@/lib/i18n/routing";
import { Icon } from "./Icons";
import { trafficSource } from "@/lib/metrics";
const nav = [
  ["/news", "Новости"],
  ["/games", "Игры"],
  ["/results", "Результаты"],
  ["/teams", "Команды"],
  ["/combinations", "Комбинации"],
  ["/regulations", "Положение"],
  ["/about", "О лиге"],
];
function Mark() {
  const { tr } = useLanguage();
  return (
    <Link className="brand" href="/" aria-label={tr("NGBL — главная")}>
      <img src="/brand/ngbl.webp" width="76" height="49" alt="NGBL" />
      <span>
        {tr("Школьная лига")}
        <small>{tr("Атырау")}</small>
      </span>
    </Link>
  );
}
export function SiteHeader() {
  const { tr } = useLanguage();
  const path = withoutLocale(usePathname());
  const [menu, setMenu] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState("dark");
  useEffect(() => {
    setSelectedTheme(document.documentElement.dataset.theme || "dark");
  }, []);
  useEffect(() => {
    setMenu(false);
    trafficSource();
  }, [path]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [menu]);
  function theme(value: string) {
    document.documentElement.dataset.theme = value;
    setSelectedTheme(value);
    try {
      localStorage.setItem("ngbl-theme", value);
    } catch {}
    window.dispatchEvent(new Event("ngbl-theme"));
  }
  return (
    <header className="mast">
      <div className="wrap head-row">
        <Mark />
        <nav
          id="site-nav"
          aria-label={tr("Главная навигация")}
          className={menu ? "nav open" : "nav"}
        >
          {nav.map(([href, title]) => (
            <Link
              href={href}
              key={href}
              aria-current={
                path === href || path.startsWith(href + "/")
                  ? "page"
                  : undefined
              }
            >
              {tr(title)}
            </Link>
          ))}
        </nav>
        <div className="head-tools">
          <LanguageSwitcher />
          <div
            className="theme-switch"
            role="group"
            aria-label={tr("Оформление")}
          >
            <button
              className="sun"
              aria-label={tr("Светлая тема")}
              aria-pressed={selectedTheme === "light"}
              title={tr("Светлая тема")}
              onClick={() => theme("light")}
            >
              <Icon name="sun" size={16} />
            </button>
            <button
              className="moon"
              aria-label={tr("Тёмная тема")}
              aria-pressed={selectedTheme === "dark"}
              title={tr("Тёмная тема")}
              onClick={() => theme("dark")}
            >
              <Icon name="moon" size={16} />
            </button>
          </div>
          <button
            className="menu-button"
            aria-label={menu ? tr("Закрыть меню") : tr("Открыть меню")}
            aria-expanded={menu}
            aria-controls="site-nav"
            onClick={() => setMenu(!menu)}
          >
            <Icon name={menu ? "close" : "menu"} />
          </button>
        </div>
      </div>
    </header>
  );
}
export function SiteFooter() {
  const { tr } = useLanguage();
  return (
    <footer className="site-footer">
      <div className="wrap footer-top">
        <Mark />
        <nav className="footer-links" aria-label={tr("О лиге")}>
          <Link href="/regulations">{tr("Положение лиги")}</Link>
          <Link href="/partners">{tr("Партнёры")}</Link>
          <Link href="/results#archive">{tr("Архив турниров")}</Link>
        </nav>
        <Link href="/organizer">
          <Icon name="lock" size={14} /> {tr("Организатору")}
        </Link>
      </div>
      <div className="wrap footer-meta">
        <span>{tr("Сезон 2026/27")}</span>
        <span>{tr("Школьная баскетбольная лига Атырау")}</span>
      </div>
    </footer>
  );
}
