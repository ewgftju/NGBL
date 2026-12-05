import { Crumb } from "@/components/LeagueUI";
import { SeasonCards } from "@/components/TournamentUI";
export const metadata = { title: "Результаты и таблицы" };
export default function Results() {
  return (
    <section className="wrap inner">
      <Crumb items={[["Главная", "/"], ["Результаты"]]} />
      <h1>Результаты и таблицы</h1>
      <section className="section">
        <div className="section-bar">
          <h2>Сезон 2026/27</h2>
        </div>
        <SeasonCards />
      </section>
      <section className="section" id="archive">
        <div className="section-bar">
          <h2>Архив турниров</h2>
        </div>
        <p className="section-note">
          Официальные протоколы прошлых турниров пока не опубликованы. Откройте
          пример, чтобы посмотреть матчи и положение команд.
        </p>
        <SeasonCards archive />
      </section>
    </section>
  );
}
