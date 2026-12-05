"use client";

import { useEffect, useState } from "react";
import { Icon } from "./Icons";

export type RegulationLanguage = "ru" | "kk";

export function RegulationLanguages({ lang }: { lang: RegulationLanguage }) {
  const [fragment, setFragment] = useState("");
  useEffect(() => {
    const read = () => setFragment(window.location.hash);
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  return (
    <nav
      className="reg-languages"
      aria-label={lang === "kk" ? "Құжаттың тілі" : "Язык документа"}
    >
      <a
        href={"/regulations" + fragment}
        hrefLang="ru"
        lang="ru"
        aria-current={lang === "ru" ? "page" : undefined}
      >
        Русский <small>перевод</small>
      </a>
      <a
        href={"/regulations/kk" + fragment}
        hrefLang="kk"
        lang="kk"
        aria-current={lang === "kk" ? "page" : undefined}
      >
        Қазақша <small>түпнұсқа</small>
      </a>
    </nav>
  );
}

export function PrintRegulation({ lang }: { lang: RegulationLanguage }) {
  return (
    <button type="button" className="reg-print" onClick={() => window.print()}>
      <Icon name="print" size={17} />
      {lang === "kk" ? "Басып шығару" : "Распечатать"}
    </button>
  );
}
