import { i18n, languageAlternates } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/routing";
import { SiteLink as Link } from "@/components/Language";
import { notFound } from "next/navigation";
import { Crumb, GameRows, Table } from "@/components/LeagueUI";
import { ClassLinks } from "@/components/News";
import { SeasonMatchList } from "@/components/SeasonMatchList";
import { publishedResults, regularTable } from "@/lib/season-matches";
import { SundayRow } from "@/components/TournamentUI";
import {
  sunday,
  atyrauStamp,
  sundayDays,
  archiveId,
  schoolGroup,
  schoolGroups,
} from "@/lib/tournaments";
import { divisions, games, divisionOf } from "@/lib/league";
import { Icon } from "@/components/Icons";
type Props = {
  params: Promise<{ id: string; lang: Locale }>;
  searchParams: Promise<{ division?: string }>;
};
export async function generateMetadata({ params }: Props) {
  const { id, lang } = await params;
  const { tr } = i18n(lang);
  return {
    alternates: languageAlternates(lang, "/results/" + id),
    title:
      id === archiveId
        ? tr("Стартовые встречи · пример протокола")
        : id === sunday.id
          ? tr(sunday.title)
          : tr("Турнир"),
  };
}
export default async function TournamentResult({
  params,
  searchParams,
}: Props) {
  const { id, lang } = await params;
  const { tr, dateLabel } = i18n(lang);
  const { division } = await searchParams;
  if (id === archiveId) {
    const d = division === "junior" || division === "senior" ? division : "";
    const groups = d ? ([d] as const) : (["senior", "junior"] as const);
    return (
      <section className="wrap inner">
        <Crumb
          items={[
            ["Результаты", "/results"],
            ["Архив", "/results#archive"],
            ["Стартовые встречи"],
          ]}
        />
        <p className="eyeline">
          <i />
          {tr("Демонстрационный протокол")}
        </p>
        <h1>{tr("Стартовые встречи")}</h1>
        <p className="lead">
          {tr(
            "28 ноября — 5 декабря 2026 · Пример с условными командами и результатами.",
          )}
        </p>
        <ClassLinks base={"/results/" + archiveId} value={d} />
        {groups.map((group) => {
          const played = games
            .filter((g) => divisionOf(g) === group)
            .toReversed();
          return (
            <section className="section" key={group}>
              <div className="section-bar">
                <h2>{tr(divisions[group])}</h2>
              </div>
              {group === "senior" ? (
                <div className="full-table">
                  <h3>{tr("Турнирная таблица")}</h3>
                  <Table />
                  <p className="footnote">
                    {tr(
                      "И — игры, В — победы, П — поражения. В этом примере после числа побед учитываются разница очков и набранные очки.",
                    )}
                  </p>
                </div>
              ) : (
                <p className="section-note">
                  {tr(
                    "В младшей группе фиксируются проведённые игры и заметки тренера.",
                  )}
                </p>
              )}
              {[...new Set(played.map((g) => g.date))].map((date) => (
                <section className="schedule-day" key={date}>
                  <h3>{dateLabel(date)}</h3>
                  <GameRows list={played.filter((g) => g.date === date)} />
                </section>
              ))}
            </section>
          );
        })}
      </section>
    );
  }
  if (id !== sunday.id) notFound();
  const selected = schoolGroup(division);
  const results = publishedResults(atyrauStamp(), selected?.division);
  const rows = regularTable(results);
  return (
    <section className="wrap inner">
      <Crumb items={[["Результаты", "/results"], [sunday.title]]} />
      <p className="eyeline">
        <i />
        {tr("Сезон 2026/27")}
      </p>
      <h1>{tr(sunday.title)}</h1>
      <p className="lead">
        {tr(sunday.dates)} {tr("· школа BINOM")}
      </p>
      <ClassLinks
        base={"/results/" + sunday.id}
        value={selected?.division ?? ""}
      />
      {(selected ? [selected] : schoolGroups).map((g) => (
        <section
          className="section"
          key={g.division}
          id={g.division === "senior" ? "table" : "junior"}
        >
          <h2>
            {g.division === "senior"
              ? tr("Турнирная таблица")
              : tr("Игровые дни")}{" "}
            · {tr(divisions[g.division])}
          </h2>
          <p className="section-note">
            {g.division === "senior"
              ? tr("Игры 5–6 классов проходят в основном зале школы BINOM.")
              : tr(
                  "Младшая группа играет в малом зале на верхнем этаже. В протоколах отмечаются проведённые встречи и заметки тренера.",
                )}
          </p>
          {g.division === "senior" && (
            <div className="table-scroll school-table">
              <table className="result-table">
                <caption className="visually-hidden">
                  {tr("Положение команд 5–6 классов в школьной лиге")}
                </caption>
                <thead>
                  <tr>
                    <th scope="col">{tr("Команда")}</th>
                    <th scope="col">{tr("Игры")}</th>
                    <th scope="col">{tr("Победы")}</th>
                    <th scope="col">{tr("Поражения")}</th>
                    <th scope="col">
                      <abbr title={tr("Разница набранных и пропущенных очков")}>
                        +/−
                      </abbr>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length ? (
                    rows.map((row) => (
                      <tr key={row.name}>
                        <th scope="row">{tr(row.name)}</th>
                        <td>{row.played}</td>
                        <td>{row.won}</td>
                        <td>{row.lost}</td>
                        <td>
                          {row.difference > 0 ? "+" : ""}
                          {row.difference}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5}>
                        {tr(
                          "Положение команд появится после публикации первого протокола.",
                        )}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
          {!!rows.length && g.division === "senior" && (
            <p className="footnote">
              {tr(
                "Учитываются регулярные туры. При равенстве побед команды перечислены по названию школы.",
              )}
            </p>
          )}
          <h3 className="protocol-heading">{tr("Прошедшие игры")}</h3>
          {results.some((m) => m.division === g.division) ? (
            <SeasonMatchList
              matches={results.filter((m) => m.division === g.division)}
            />
          ) : (
            <p className="section-note">
              {tr("Протоколы матчей этой группы пока не опубликованы.")}
            </p>
          )}
          <Link className="text-link" href={"/games?division=" + g.division}>
            {tr("Расписание группы")} <Icon name="arrow" size={16} />
          </Link>
        </section>
      ))}
      <section className="section">
        <div className="section-bar">
          <h2>{tr("Решающие дни")}</h2>
        </div>
        {sundayDays
          .filter((d) => d.kind === "playoff" || d.kind === "final")
          .map((d) => (
            <SundayRow key={d.id} day={d} division={selected?.division} />
          ))}
      </section>
    </section>
  );
}
