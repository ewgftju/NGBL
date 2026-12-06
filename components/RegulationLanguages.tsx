"use client";
import { Icon } from "./Icons";
import { LanguageSwitcher } from "./Language";
import type { Locale } from "@/lib/i18n/routing";
export type RegulationLanguage = Locale;
export function RegulationLanguages() {
  return <LanguageSwitcher doc />;
}
export function PrintRegulation({ lang }: { lang: Locale }) {
  return (
    <button type="button" className="reg-print" onClick={() => window.print()}>
      <Icon name="print" size={17} />
      {lang === "kk" ? "Басып шығару" : "Распечатать"}
    </button>
  );
}
