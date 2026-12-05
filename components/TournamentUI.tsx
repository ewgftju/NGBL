import Link from "next/link";
import { dateLabel, divisions, type Division } from "@/lib/league";
import {
  sunday,
  archiveId,
  gameHours,
  schoolGroups,
  schoolGroup,
  type SundayDay,
} from "@/lib/tournaments";
import { Icon } from "./Icons";

export function SundayRow({
  day,
  division,
}: {
  day: SundayDay;
  division?: Division;
}) {
  const group = schoolGroup(division);
  const content = (
    <>
      <time dateTime={day.date}>{dateLabel(day.date)}</time>
      <span className="sunday-stage">{day.title}</span>
      <span className="sunday-detail">
        {day.kind === "rest"
          ? day.note
          : [
              gameHours,
              group?.name ??
                (day.count ? day.count + " игр в двух залах" : "Два зала"),
            ].join(" · ")}
      </span>
      {day.kind !== "rest" && <Icon name="arrow" size={17} />}
    </>
  );
  return day.kind === "rest" ? (
    <div className="sunday-row rest">{content}</div>
  ) : (
    <Link
      href={"/games/" + day.id + (division ? "?division=" + division : "")}
      className="sunday-row"
    >
      {content}
    </Link>
  );
}
export function SeasonCards({ archive = false }: { archive?: boolean }) {
  if (archive)
    return (
      <Link href={"/results/" + archiveId} className="season-card archive-card">
        <span className="season-meta">28 ноября — 5 декабря 2026</span>
        <h3>Стартовые встречи</h3>
        <p>Пример протокола · две возрастные группы</p>
        <span className="season-open">
          Открыть протокол <Icon name="arrow" size={17} />
        </span>
      </Link>
    );
  return (
    <div className="season-grid">
      {schoolGroups.map((group) => (
        <Link
          className="season-card"
          href={"/results/" + sunday.id + "?division=" + group.division}
          key={group.division}
        >
          <span className="season-meta">{sunday.dates}</span>
          <h3>{divisions[group.division]}</h3>
          <p>{group.name} · Школа BINOM</p>
          <span className="season-open">
            {group.division === "senior" ? "Турнирная таблица" : "Игровые дни"}{" "}
            <Icon name="arrow" size={17} />
          </span>
        </Link>
      ))}
    </div>
  );
}
