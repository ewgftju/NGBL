import { notFound } from "next/navigation";
import Link from "next/link";
import { teams, team, games, divisions, dateLabel } from "@/lib/league";
import { Crumb, GameRows } from "@/components/LeagueUI";
import { Jersey } from "@/components/Stages";
import { Icon } from "@/components/Icons";
import { ActionLink } from "@/components/Track";
export function generateStaticParams() {
  return teams.map((t) => ({ id: t.id }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const t = team((await params).id);
  return { title: t?.name ?? "Команда" };
}
export default async function TeamPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const t = team((await params).id);
  if (!t) notFound();
  const list = games.filter((g) => g.home === t.id || g.away === t.id);
  const next = list.find((g) => !g.completed);
  return (
    <div className="wrap inner">
      <Crumb items={[["Команды", "/teams"], [divisions[t.division]]]} />
      <div className="team-hero">
        <div>
          <h1>{t.name}</h1>
          {next && (
            <div className="next-game">
              <p className="eyeline">
                <i />
                Ближайшая игра
              </p>
              <h2>
                {team(next.home).name} — {team(next.away).name}
              </h2>
              <p className="big-info">
                {dateLabel(next.date)} · {next.time}
              </p>
              <p className="muted">Зал {next.hall} · Атырау</p>
              <div className="actions">
                <ActionLink href={"/api/calendar/" + next.id} metric="calendar">
                  <Icon name="calendar" size={17} />В календарь
                </ActionLink>
                <Link className="text-link" href={"/games/" + next.id}>
                  Карточка матча <Icon name="arrow" size={17} />
                </Link>
              </div>
            </div>
          )}
        </div>
        <Jersey team={t} />
      </div>
      <section className="section">
        <div className="section-bar">
          <h2>Состав</h2>
        </div>
        <div className="roster">
          {t.players.map(([n, name]) => (
            <div key={n}>
              <b>{n}</b>
              <span>{name}</span>
            </div>
          ))}
        </div>
      </section>
      {list.some((g) => g.completed) && (
        <section className="section">
          <div className="section-bar">
            <h2>Состоявшиеся игры</h2>
          </div>
          {list
            .filter((g) => g.completed)
            .reverse()
            .map((g) => (
              <div className="team-history" key={g.id}>
                <p>{dateLabel(g.date)}</p>
                <GameRows list={[g]} />
              </div>
            ))}
        </section>
      )}
    </div>
  );
}
