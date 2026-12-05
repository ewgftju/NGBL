import { notFound } from "next/navigation";
import Link from "next/link";
import { teams, team, games, divisions, dateLabel } from "@/lib/league";
import { Crumb, GameRows } from "@/components/LeagueUI";
import { TeamCrest } from "@/components/TeamCrest";
import { Jersey } from "@/components/Stages";
import { Icon } from "@/components/Icons";
type Props = { params: Promise<{ id: string }> };
export function generateStaticParams() {
  return teams.map((t) => ({ id: t.id }));
}
export async function generateMetadata({ params }: Props) {
  return { title: team((await params).id)?.name ?? "Команда" };
}
export default async function TeamPage({ params }: Props) {
  const t = team((await params).id);
  if (!t) notFound();
  const list = games
    .filter((g) => g.home === t.id || g.away === t.id)
    .toReversed();
  return (
    <div className="wrap inner">
      <Crumb items={[["Команды", "/teams"], [t.name]]} />
      <div className="team-hero">
        <div>
          <div className="team-heading">
            <TeamCrest t={t} size={83} />
            <div>
              <p className="eyeline">{divisions[t.division]}</p>
              <h1>{t.name}</h1>
            </div>
          </div>
          <div className="next-game">
            <h2>Ближайшие игры</h2>
            <p className="section-note">
              Название и эмблема предложены для каталога. Участие команды в
              опубликованных турнирах пока не подтверждено.
            </p>
            <Link className="text-link" href="/games">
              Календарь лиги <Icon name="arrow" size={17} />
            </Link>
          </div>
        </div>
        <Jersey team={t} />
      </div>
      <section className="section">
        <div className="section-bar">
          <h2>Пример состава</h2>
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
      {!!list.length && (
        <section className="section">
          <div className="section-bar">
            <h2>Игры из демопротокола</h2>
          </div>
          {list.map((g) => (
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
