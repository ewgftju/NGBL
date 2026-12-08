"use client";
import { useLanguage, SiteLink as Link } from "@/components/Language";
import { divisions, type Division } from "@/lib/league";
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
  const { tr, dateLabel } = useLanguage();
  const group = schoolGroup(division);
  const content = (
    <>
      <time dateTime={day.date}>{dateLabel(day.date)}</time>
      <span className="sunday-stage">{tr(day.title)}</span>
      <span className="sunday-detail">
        {day.kind === "rest"
          ? tr(day.note)
          : [
              gameHours,
              group
                ? tr(group.name)
                : tr("{count} игр в двух залах", { count: day.count }),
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
  const { tr } = useLanguage();
  if (archive)
    return (
      <Link href={"/results/" + archiveId} className="season-card archive-card">
        <span className="season-meta">{tr("28 ноября — 5 декабря 2026")}</span>
        <h3>{tr("Стартовые встречи")}</h3>
        <p>{tr("Пример протокола · две возрастные группы")}</p>
        <span className="season-open">
          {tr("Открыть протокол")} <Icon name="arrow" size={17} />
        </span>
      </Link>
    );
  return (
    <div className="season-grid">
      {schoolGroups.map((group) => (
        <Link
          className="season-card"
          data-division={group.division}
          href={"/results/" + sunday.id + "?division=" + group.division}
          key={group.division}
        >
          <span className="season-meta">{tr(sunday.dates)}</span>
          <h3>{tr(divisions[group.division])}</h3>
          <p>
            {tr(group.name)} {tr("· Школа BINOM")}
          </p>
          <span className="season-open">
            {group.division === "senior"
              ? tr("Турнирная таблица")
              : tr("Игровые дни")}{" "}
            <Icon name="arrow" size={17} />
          </span>
        </Link>
      ))}
    </div>
  );
}
