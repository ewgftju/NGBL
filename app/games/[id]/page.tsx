import { notFound } from "next/navigation";
import Link from "next/link";
import {
  games,
  team,
  divisions,
  divisionOf,
  dateLabel,
  venue,
  address,
  mapUrl,
  kitColors,
} from "@/lib/league";
import { Crumb, Table } from "@/components/LeagueUI";
import { ActionLink, Seen } from "@/components/Track";
import { Icon } from "@/components/Icons";
type Props = { params: Promise<{ id: string }> };
export function generateStaticParams() {
  return games.map((g) => ({ id: g.id }));
}
export async function generateMetadata({ params }: Props) {
  const id = (await params).id;
  const match = games.find((m) => m.id === id);
  return {
    title: match
      ? team(match.home).name + " — " + team(match.away).name
      : "Матч",
  };
}
export default async function GamePage({ params }: Props) {
  const id = (await params).id,
    g = games.find((m) => m.id === id);
  if (!g) notFound();
  const d = divisionOf(g),
    senior = d === "senior";
  return (
    <div className="wrap inner">
      <Seen metric="match" />
      <Crumb items={[["Игры", "/games"], [divisions[d]]]} />
      <div className="match-layout">
        <div>
          <p className="eyeline">
            <i />
            {dateLabel(g.date, { weekday: "long" })}
          </p>
          <h1>{dateLabel(g.date)}</h1>
          <p className="big-info">
            {g.time} · Зал {g.hall}
          </p>
          <p className="muted">
            {venue}
            <br />
            {address}
          </p>
          <div className="actions">
            <ActionLink href={mapUrl} metric="route" external>
              <Icon name="pin" size={17} />
              Маршрут <Icon name="up" size={14} />
            </ActionLink>
            {!g.completed && (
              <ActionLink href={"/api/calendar/" + g.id} metric="calendar">
                <Icon name="calendar" size={17} />В календарь
              </ActionLink>
            )}
          </div>
        </div>
        <div className="scorebox">
          <span className="status-tag">
            {g.completed
              ? senior
                ? "Матч завершён"
                : "Матч состоялся"
              : "Предстоящая игра"}
          </span>
          {[g.home, g.away].map((id, i) => (
            <div className="scoreline" key={id}>
              <i style={{ background: kitColors[team(id).kit] }} />
              <Link href={"/teams/" + id}>{team(id).name}</Link>
              {senior && g.completed && g.score && (
                <strong>{g.score[i]}</strong>
              )}
            </div>
          ))}
        </div>
      </div>
      <section className="match-support">
        {senior ? (
          <>
            <h2>Турнирная таблица</h2>
            <Table until={g.date} limit={2} />
            <Link href="/standings" className="text-link">
              Вся таблица <Icon name="arrow" size={16} />
            </Link>
          </>
        ) : (
          <>
            <h2>{g.completed ? "Чему учились в игре" : "Как проходит игра"}</h2>
            <p>
              {g.note ??
                "В младшей группе дети пробуют игровые решения. После матча тренер может оставить короткую заметку для команды."}
            </p>
            <Link className="text-link" href="/rules">
              Правила для 3–4 классов <Icon name="arrow" size={16} />
            </Link>
          </>
        )}
      </section>
    </div>
  );
}
