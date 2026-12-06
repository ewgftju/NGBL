import { i18n, translatedMetadata, type PageLanguage } from "@/lib/i18n";
import { Crumb } from "@/components/LeagueUI";
import { SeasonCards } from "@/components/TournamentUI";
export const generateMetadata = translatedMetadata(
  "/results",
  "Результаты и таблицы",
);
export default async function Results({ params }: PageLanguage) {
  const { lang } = await params;
  const { tr } = i18n(lang);
  return (
    <section className="wrap inner">
      <Crumb items={[["Главная", "/"], ["Результаты"]]} />
      <h1>{tr("Результаты и таблицы")}</h1>
      <section className="section">
        <div className="section-bar">
          <h2>{tr("Сезон 2026/27")}</h2>
        </div>
        <SeasonCards />
      </section>
      <section className="section" id="archive">
        <div className="section-bar">
          <h2>{tr("Архив турниров")}</h2>
        </div>
        <p className="section-note">
          {tr(
            "Официальные протоколы прошлых турниров пока не опубликованы. Откройте пример, чтобы посмотреть матчи и положение команд.",
          )}
        </p>
        <SeasonCards archive />
      </section>
    </section>
  );
}
