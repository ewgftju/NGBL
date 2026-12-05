import Link from "next/link";
import { Crumb } from "./LeagueUI";
import { SundayRow } from "./TournamentUI";
import { ScheduleFilters } from "./ScheduleFilters";
import {
  sunday,
  sundayDays,
  gameHours,
  typicalGameStarts,
  schoolGroups,
  schoolGroup,
} from "@/lib/tournaments";
import { dateLabel, divisions } from "@/lib/league";
import { Icon } from "./Icons";
import { Seen } from "./Track";

const sundayStages: [string, string][] = [
  ["regular", "Регулярные туры"],
  ["rest", "Выходные"],
  ["playoff", "Плей-офф"],
  ["final", "Финал"],
];
export function Calendar({
  division,
  month,
  stage,
}: {
  division?: string;
  month?: string;
  stage?: string;
}) {
  const group = schoolGroup(division);
  const months = [...new Set(sundayDays.map((d) => d.date.slice(0, 7)))];
  const m = months.includes(month ?? "") ? month! : "";
  const s = sundayStages.some(([v]) => v === stage) ? stage! : "";
  const days = sundayDays.filter(
    (d) => (!m || d.date.startsWith(m)) && (!s || s === d.kind),
  );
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
      <div className="calendar-summary">
        <strong>
          {sunday.title} · {sunday.dates}
        </strong>
        <p>Игровые воскресенья · {gameHours} по Атырау · школа BINOM</p>
        <p>
          {sunday.format}. В календаре 10 регулярных туров, плей-офф и финал.
          Всего 72 матча за 12 игровых дней.
        </p>
      </div>
      <div className="school-venues">
        {schoolGroups.map((g) => (
          <div key={g.division}>
            <b>{divisions[g.division]}</b>
            <span>{g.name}</span>
          </div>
        ))}
      </div>
      <p className="section-note">
        В каждом зале по три игры. Обычное время начала —{" "}
        {typicalGameStarts.join(", ")}.
      </p>
      <ScheduleFilters
        division={group?.division ?? ""}
        month={m}
        stage={s}
        months={months}
        stages={sundayStages}
      />
      {[...new Set(days.map((d) => d.date.slice(0, 7)))].map((monthKey) => (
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
              <SundayRow key={d.id} day={d} division={group?.division} />
            ))}
        </section>
      ))}
      {!days.length && (
        <div className="empty">
          <h3>В этом месяце такого этапа нет</h3>
          <Link className="btn secondary" href="/games">
            Сбросить фильтры
          </Link>
        </div>
      )}
    </section>
  );
}
