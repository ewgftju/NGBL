import Link from "next/link";
import { dateLabel } from "@/lib/league";
import {
  eight,
  sunday,
  archiveId,
  teamNumber,
  type Fixture,
  type SundayDay,
  numberStandings,
} from "@/lib/tournaments";
import { Icon } from "./Icons";

export function FixtureRow({ game }: { game: Fixture }) {
  return (
    <Link className="fixture-row" href={"/games/" + game.id}>
      <time dateTime={game.date + "T" + game.time + ":00+05:00"}>
        {game.time}
      </time>
      <span className="fixture-teams">
        <span>{game.home}</span>
        <i>—</i>
        <span>{game.away}</span>
      </span>
      <span className="fixture-stage">{game.round}</span>
      <span className="fixture-end">
        {game.score?.join(" : ")}
        <Icon name="arrow" size={17} />
      </span>
    </Link>
  );
}
export function SundayRow({ day }: { day: SundayDay }) {
  const content = (
    <>
      <time dateTime={day.date}>{dateLabel(day.date)}</time>
      <span className="sunday-stage">{day.title}</span>
      <span className="sunday-detail">
        {day.kind === "rest"
          ? day.note
          : day.kind === "regular"
            ? "6 игр · Верх и Низ"
            : "Верх и Низ"}
      </span>
      {day.kind !== "rest" && <Icon name="arrow" size={17} />}
    </>
  );
  return day.kind === "rest" ? (
    <div className="sunday-row rest">{content}</div>
  ) : (
    <Link href={"/games/" + day.id} className="sunday-row">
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
      {[eight, sunday].map((t) => (
        <Link className="season-card" href={"/results/" + t.id} key={t.id}>
          <span className="season-meta">{t.dates}</span>
          <h3>{t.title}</h3>
          <p>{t.format}</p>
          <span className="season-open">
            {t === eight ? "Таблица и плей-офф" : "Календарь турнира"}{" "}
            <Icon name="arrow" size={17} />
          </span>
        </Link>
      ))}
    </div>
  );
}
export function NumberTable() {
  const rows = numberStandings();
  return (
    <div className="table-scroll">
      <table className="result-table">
        <caption className="visually-hidden">
          Показатели восьми команд регулярного этапа
        </caption>
        <thead>
          <tr>
            <th scope="col">Участник</th>
            <th scope="col">Игры</th>
            <th scope="col">Победы</th>
            <th scope="col">Поражения</th>
            <th scope="col">
              <abbr title="Разница набранных и пропущенных очков">+/−</abbr>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.number}>
              <td>{teamNumber(r.number)}</td>
              <td>{r.played}</td>
              <td>{r.won}</td>
              <td>{r.lost}</td>
              <td>{r.scored - r.against}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
