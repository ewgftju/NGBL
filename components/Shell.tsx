"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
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
  return (
    <Link className="brand" href="/" aria-label="NGBL — главная">
      <img src="/brand/ngbl.webp" width="76" height="49" alt="NGBL" />
      <span>
        Школьная лига<small>Атырау</small>
      </span>
    </Link>
  );
}
export function SiteHeader() {
  const path = usePathname();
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
          aria-label="Главная навигация"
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
              {title}
            </Link>
          ))}
        </nav>
        <div className="head-tools">
          <div className="theme-switch" role="group" aria-label="Оформление">
            <button
              className="sun"
              aria-label="Светлая тема"
              aria-pressed={selectedTheme === "light"}
              title="Светлая тема"
              onClick={() => theme("light")}
            >
              <Icon name="sun" size={16} />
            </button>
            <button
              className="moon"
              aria-label="Тёмная тема"
              aria-pressed={selectedTheme === "dark"}
              title="Тёмная тема"
              onClick={() => theme("dark")}
            >
              <Icon name="moon" size={16} />
            </button>
          </div>
          <button
            className="menu-button"
            aria-label={menu ? "Закрыть меню" : "Открыть меню"}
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
  return (
    <footer className="site-footer">
      <div className="wrap footer-top">
        <Mark />
        <nav className="footer-links" aria-label="О лиге">
          <Link href="/regulations">Положение лиги</Link>
          <Link href="/partners">Партнёры</Link>
          <Link href="/results#archive">Архив турниров</Link>
        </nav>
        <Link href="/organizer">
          <Icon name="lock" size={14} /> Организатору
        </Link>
      </div>
      <div className="wrap footer-meta">
        <span>Сезон 2026/27</span>
        <span>Школьная баскетбольная лига Атырау</span>
      </div>
    </footer>
  );
}
