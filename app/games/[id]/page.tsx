import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { games, team, divisions, divisionOf, dateLabel } from "@/lib/league";
import {
  eight,
  sunday,
  fixtures,
  sundayDays,
  archiveId,
} from "@/lib/tournaments";
import { Crumb, Table } from "@/components/LeagueUI";
import { TeamCrest } from "@/components/TeamCrest";
import { ActionLink, Seen } from "@/components/Track";
import { Icon } from "@/components/Icons";
type Props = { params: Promise<{ id: string }> };
const oldPreviews = [
  "strizhi-impuls",
  "kaspiy-manul",
  "orbita-fakel",
  "iskra-temp",
  "berkut-sokol",
  "volna-ryvok",
];
export const generateStaticParams = () =>
  [...fixtures, ...sundayDays, ...games].map(({ id }) => ({ id }));
export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const f = fixtures.find((g) => g.id === id),
    d = sundayDays.find((g) => g.id === id),
    g = games.find((g) => g.id === id);
  return {
    title: f
      ? f.home + " — " + f.away
      : d
        ? d.title + " · " + dateLabel(d.date)
        : g
          ? team(g.home).name + " — " + team(g.away).name
          : "Игровой день",
  };
}
function AddDate({ id }: { id: string }) {
  return (
    <ActionLink href={"/api/calendar/" + id} metric="calendar">
      <Icon name="calendar" size={17} />В календарь
    </ActionLink>
  );
}
export default async function GamePage({ params }: Props) {
  const { id } = await params,
    f = fixtures.find((g) => g.id === id),
    d = sundayDays.find((g) => g.id === id);
  if (f)
    return (
      <div className="wrap inner">
        <Seen metric="match" />
        <Crumb
          items={[
            ["Игры", "/games"],
            [eight.title, "/games?cup=" + eight.id],
            ["Матч №" + f.number],
          ]}
        />
        <div className="match-layout">
          <div>
            <p className="eyeline">
              <i />
              {f.round} · Матч №{f.number}
            </p>
            <h1>{dateLabel(f.date)}</h1>
            <p className="big-info">
              {f.time}{" "}
              <span className="muted">
                · {dateLabel(f.date, { weekday: "long" })}
              </span>
            </p>
            <p className="muted">
              {f.date.slice(0, 4)} · Время по Атырау · Слот 90 минут
            </p>
            <div className="actions">
              <AddDate id={id} />
            </div>
          </div>
          <div className="scorebox">
            <span className="status-tag">
              {f.score ? "Матч завершён" : "По расписанию"}
            </span>
            {[f.home, f.away].map((name, i) => (
              <div className="scheduled-side" key={name}>
                <small>{i === 0 ? "Хозяева" : "Гости"}</small>
                <span>{name}</span>
                {f.score && <b>{f.score[i]}</b>}
              </div>
            ))}
          </div>
        </div>
        <section className="match-support">
          <h2>{f.stage === "regular" ? "Регулярный этап" : "Плей-офф"}</h2>
          <p>
            {f.stage === "regular"
              ? "Команды обозначены номерами из турнирной сетки. Результат появится после подтверждения организаторами."
              : "Участников этой встречи определят результаты предыдущего этапа."}
          </p>
          <Link
            className="text-link"
            href={
              "/results/" +
              eight.id +
              (f.stage === "regular" ? "#table" : "#playoff")
            }
          >
            {f.stage === "regular" ? "Турнирная таблица" : "Сетка плей-офф"}
            <Icon name="arrow" size={16} />
          </Link>
        </section>
      </div>
    );
  if (d)
    return (
      <div className="wrap inner">
        <Seen metric="match" />
        <Crumb
          items={[
            ["Игры", "/games"],
            [sunday.title, "/games?cup=" + sunday.id],
            [d.title],
          ]}
        />
        <p className="eyeline">
          <i />
          {sunday.title}
        </p>
        <h1>{d.title}</h1>
        <p className="big-info">
          {dateLabel(d.date, {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}{" "}
          · воскресенье
        </p>
        <p className="lead">{d.note}</p>
        {d.kind !== "rest" && (
          <div className="day-facts">
            <span>
              <small>Площадки</small>Верх и Низ
            </span>
            <span>
              <small>Количество игр</small>
              {d.count ?? "Уточняется"}
            </span>
          </div>
        )}
        <div className="actions">
          {d.kind !== "rest" && <AddDate id={id} />}
          <Link className="text-link" href={"/games?cup=" + sunday.id}>
            Все воскресенья <Icon name="arrow" size={16} />
          </Link>
        </div>
      </div>
    );
  const g = games.find((m) => m.id === id);
  if (!g) {
    if (oldPreviews.includes(id)) redirect("/games");
    notFound();
  }
  const division = divisionOf(g),
    senior = division === "senior";
  const archive = "/results/" + archiveId + "?division=" + division;
  return (
    <div className="wrap inner">
      <Seen metric="match" />
      <Crumb
        items={[
          ["Результаты", "/results"],
          ["Стартовые встречи", archive],
          [divisions[division]],
        ]}
      />
      <div className="match-layout">
        <div>
          <p className="eyeline">
            <i />
            Демонстрационный протокол
          </p>
          <h1>{dateLabel(g.date)}</h1>
          <p className="big-info">
            {g.time} · Зал {g.hall}
          </p>
          <p className="muted">{divisions[division]}</p>
        </div>
        <div className="scorebox">
          <span className="status-tag">
            {senior ? "Матч завершён" : "Матч состоялся"}
          </span>
          {[g.home, g.away].map((id, i) => (
            <div className="scoreline" key={id}>
              <TeamCrest t={team(id)} size={38} />
              <Link href={"/teams/" + id}>{team(id).name}</Link>
              {senior && g.score && <strong>{g.score[i]}</strong>}
            </div>
          ))}
        </div>
      </div>
      <section className="match-support">
        {senior ? (
          <>
            <h2>Турнирная таблица</h2>
            <Table until={g.date} limit={2} />
          </>
        ) : (
          <>
            <h2>Чему учились в игре</h2>
            <p>{g.note}</p>
          </>
        )}
        <Link className="text-link" href={archive}>
          Весь протокол <Icon name="arrow" size={16} />
        </Link>
      </section>
    </div>
  );
}
