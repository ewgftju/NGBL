import { i18n, languageAlternates } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/routing";
import { notFound } from "next/navigation";
import { SiteLink as Link } from "@/components/Language";
import { teams, team, games, divisions } from "@/lib/league";
import { Crumb, GameRows } from "@/components/LeagueUI";
import { TeamCrest } from "@/components/TeamCrest";
import { Jersey } from "@/components/Stages";
import { Icon } from "@/components/Icons";
type Props = { params: Promise<{ id: string; lang: Locale }> };
export function generateStaticParams() {
  return teams.map((t) => ({ id: t.id }));
}
export async function generateMetadata({ params }: Props) {
  const { id, lang } = await params;
  const { tr } = i18n(lang);
  return {
    title: team(id)?.name ?? tr("Команда"),
    alternates: languageAlternates(lang, "/teams/" + id),
  };
}
export default async function TeamPage({ params }: Props) {
  const { lang } = await params;
  const { tr, dateLabel } = i18n(lang);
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
              <p className="eyeline">{tr(divisions[t.division])}</p>
              <h1>{t.name}</h1>
            </div>
          </div>
          <div className="next-game">
            <h2>{tr("Ближайшие игры")}</h2>
            <p className="section-note">
              {tr(
                "Название и эмблема предложены для каталога. Участие команды в школьном сезоне пока не подтверждено.",
              )}
            </p>
            <Link className="text-link" href="/games">
              {tr("Календарь лиги")} <Icon name="arrow" size={17} />
            </Link>
          </div>
        </div>
        <Jersey team={t} />
      </div>
      <section className="section">
        <div className="section-bar">
          <h2>{tr("Пример состава")}</h2>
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
            <h2>{tr("Игры из демопротокола")}</h2>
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
