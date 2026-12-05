import Link from "next/link";
import { notFound } from "next/navigation";
import { Crumb, GameRows, Table } from "@/components/LeagueUI";
import { ClassLinks } from "@/components/News";
import { NumberTable, SundayRow } from "@/components/TournamentUI";
import {
  eight,
  sunday,
  fixtures,
  sundayDays,
  archiveId,
} from "@/lib/tournaments";
import { dateLabel, divisions, games, divisionOf } from "@/lib/league";
import { Icon } from "@/components/Icons";
type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ division?: string }>;
};
export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  return {
    title:
      id === archiveId
        ? "Стартовые встречи · пример протокола"
        : ([eight, sunday].find((t) => t.id === id)?.title ?? "Турнир"),
  };
}
export default async function TournamentResult({
  params,
  searchParams,
}: Props) {
  const { id } = await params;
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
          Демонстрационный протокол
        </p>
        <h1>Стартовые встречи</h1>
        <p className="lead">
          28 ноября — 5 декабря 2026 · Пример с условными командами и
          результатами.
        </p>
        <ClassLinks base={"/results/" + archiveId} value={d} />
        {groups.map((group) => {
          const played = games
            .filter((g) => divisionOf(g) === group)
            .toReversed();
          return (
            <section className="section" key={group}>
              <div className="section-bar">
                <h2>{divisions[group]}</h2>
              </div>
              {group === "senior" ? (
                <div className="full-table">
                  <h3>Турнирная таблица</h3>
                  <Table />
                  <p className="footnote">
                    И — игры, В — победы, П — поражения. В этом примере после
                    числа побед учитываются разница очков и набранные очки.
                  </p>
                </div>
              ) : (
                <p className="section-note">
                  В младшей группе фиксируются проведённые игры и заметки
                  тренера.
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
  const t = [eight, sunday].find((t) => t.id === id);
  if (!t) notFound();
  const played = fixtures.filter((f) => f.score);
  return (
    <section className="wrap inner">
      <Crumb items={[["Результаты", "/results"], [t.title]]} />
      <p className="eyeline">
        <i />
        Сезон 2026/27
      </p>
      <h1>{t.title}</h1>
      <p className="lead">
        {t.dates} · {t.format}
      </p>
      <Link className="btn secondary" href={"/games?cup=" + id}>
        Полное расписание <Icon name="arrow" size={17} />
      </Link>
      {t.id === eight.id ? (
        <>
          <section className="section full-table" id="table">
            <div className="section-bar">
              <h2>Турнирная таблица</h2>
            </div>
            <p className="section-note">
              {played.length
                ? "Показатели регулярного этапа по опубликованным результатам."
                : "Результатов пока нет. Участники перечислены по номерам из сетки турнира."}
            </p>
            <NumberTable />
          </section>
          <section className="section" id="playoff">
            <div className="section-bar">
              <h2>Сетка плей-офф</h2>
            </div>
            <div className="bracket">
              {[
                ["quarter", "Четвертьфиналы"],
                ["semi", "Полуфиналы"],
                ["medals", "Матчи за места"],
              ].map(([k, n]) => (
                <div key={k}>
                  <h3>{n}</h3>
                  {fixtures
                    .filter((f) =>
                      k === "medals"
                        ? f.stage === "third" || f.stage === "final"
                        : f.stage === k,
                    )
                    .map((f) => (
                      <Link
                        className="bracket-game"
                        key={f.id}
                        href={"/games/" + f.id}
                      >
                        <small>
                          {dateLabel(f.date)} · {f.time}
                        </small>
                        <b>{f.round}</b>
                        <span>{f.home}</span>
                        <span>{f.away}</span>
                      </Link>
                    ))}
                </div>
              ))}
            </div>
          </section>
        </>
      ) : (
        <>
          <section className="section">
            <h2>Результаты турнира</h2>
            <p className="section-note">
              Организаторы опубликовали даты туров. Участники и результаты
              отдельных матчей пока не объявлены.
            </p>
          </section>
          <section className="section">
            <div className="section-bar">
              <h2>Решающие дни</h2>
            </div>
            {sundayDays
              .filter((d) => d.kind === "playoff" || d.kind === "final")
              .map((d) => (
                <SundayRow key={d.id} day={d} />
              ))}
          </section>
        </>
      )}
    </section>
  );
}
