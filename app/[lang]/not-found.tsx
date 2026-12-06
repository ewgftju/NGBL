"use client";
import { useLanguage, SiteLink as Link } from "@/components/Language";
export default function Missing() {
  const { tr } = useLanguage();
  return (
    <section className="wrap inner">
      <h1>{tr("Страница не найдена")}</h1>
      <Link className="btn primary" href="/">
        {tr("На главную →")}
      </Link>
    </section>
  );
}
