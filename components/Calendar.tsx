import Link from "next/link";
import { Crumb } from "./LeagueUI";
import { FixtureRow, SundayRow } from "./TournamentUI";
import { ScheduleFilters } from "./ScheduleFilters";
import {
  eight,
  sunday,
  fixtures,
  sundayDays,
  winterBreak,
} from "@/lib/tournaments";
import { dateLabel } from "@/lib/league";
import { Icon } from "./Icons";
import { Seen } from "./Track";

const eightStages: [string, string][] = [
  ["regular", "Регулярный этап"],
  ["quarter", "Четвертьфиналы"],
  ["semi", "Полуфиналы"],
  ["third", "Матч за 3-е место"],
  ["final", "Финал"],
];
const sundayStages: [string, string][] = [
  ["regular", "Регулярные туры"],
  ["rest", "Выходные"],
  ["playoff", "Плей-офф"],
  ["final", "Финал"],
];
export function Calendar({
  cup,
  month,
  stage,
}: {
  cup?: string;
  month?: string;
  stage?: string;
}) {
  const isEight = cup !== sunday.id;
  const selected = isEight ? eight : sunday;
  const stages = isEight ? eightStages : sundayStages;
  const months = [
    ...new Set(
      (isEight ? fixtures : sundayDays).map((d) => d.date.slice(0, 7)),
    ),
  ];
  const m = months.includes(month ?? "") ? month! : "";
  const s = stages.some(([v]) => v === stage) ? stage! : "";
  const playable = fixtures.filter(
    (g) => (!m || g.date.startsWith(m)) && (!s || s === g.stage),
  );
  const days = sundayDays.filter(
    (d) => (!m || d.date.startsWith(m)) && (!s || s === d.kind),
  );
  const pause = (!m || m === "2027-01") && !s;
  const dates = [
    ...new Set(
      playable.map((g) => g.date).concat(pause ? [winterBreak.from] : []),
    ),
  ].sort();
  const empty = isEight ? !dates.length : !days.length;
  return (
    <section className="wrap inner calendar-page">
      <Seen metric="schedule" />
      <Crumb items={[["Главная", "/"], ["Расписание"]]} />
      <div className="page-title-line">
        <h1>Расписание игр</h1>
        <Link className="text-link" href="/results">
          Результаты и таблицы <Icon name="arrow" size={16} />
        </Link>
      </div>
      <nav className="cup-tabs" aria-label="Турнир">
        {[eight, sunday].map((t) => (
          <Link
            key={t.id}
            href={"/games?cup=" + t.id}
            aria-current={t.id === selected.id ? "page" : undefined}
          >
            <span>{t.title}</span>
            <small>{t.dates}</small>
          </Link>
        ))}
      </nav>
      <div className="calendar-summary">
        <strong>
          {isEight
            ? "36 игр · 7 туров и плей-офф"
            : "10 регулярных туров · по 6 игр"}
        </strong>
        <p>
          {isEight
            ? "Пятница и воскресенье. Слот матча — 1 час 30 минут. Время по Атырау."
            : "Два игровых воскресенья, одно выходное. Площадки «Верх» и «Низ»."}
        </p>
      </div>
      <ScheduleFilters
        cup={selected.id}
        month={m}
        stage={s}
        months={months}
        stages={stages}
      />
      {isEight
        ? dates.map((d) =>
            d === winterBreak.from ? (
              <aside className="pause-row" key={d}>
                <strong>1–10 января 2027</strong>
                <span>Новогодняя пауза турнира восьми команд</span>
              </aside>
            ) : (
              <section className="schedule-day" key={d}>
                <h2>
                  {dateLabel(d)}{" "}
                  <small>
                    {dateLabel(d, { weekday: "long" })} · {d.slice(0, 4)}
                  </small>
                </h2>
                {playable
                  .filter((g) => g.date === d)
                  .map((g) => (
                    <FixtureRow key={g.id} game={g} />
                  ))}
              </section>
            ),
          )
        : [...new Set(days.map((d) => d.date.slice(0, 7)))].map((monthKey) => (
            <section className="schedule-day" key={monthKey}>
              <h2 className="capitalize">
                {dateLabel(monthKey + "-01", {
                  month: "long",
                  year: "numeric",
                })}
              </h2>
              {days
                .filter((d) => d.date.startsWith(monthKey))
                .map((d) => (
                  <SundayRow key={d.id} day={d} />
                ))}
            </section>
          ))}
      {empty && (
        <div className="empty">
          <h3>В этом месяце такого этапа нет</h3>
          <Link className="btn secondary" href={"/games?cup=" + selected.id}>
            Сбросить фильтры
          </Link>
        </div>
      )}
    </section>
  );
}
