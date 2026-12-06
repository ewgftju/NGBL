import { i18n, languageAlternates } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/routing";
import { notFound, redirect } from "next/navigation";
import { SiteLink as Link } from "@/components/Language";
import { games, team, divisions, divisionOf } from "@/lib/league";
import {
  sunday,
  sundayDays,
  archiveId,
  gameHours,
  typicalGameStarts,
  schoolGroups,
  schoolGroup,
} from "@/lib/tournaments";
import { Crumb, Table } from "@/components/LeagueUI";
import { SeasonMatchList } from "@/components/SeasonMatchList";
import { matchesOn } from "@/lib/season-matches";
import { TeamCrest } from "@/components/TeamCrest";
import { ActionLink, Seen } from "@/components/Track";
import { Icon } from "@/components/Icons";
type Props = {
  params: Promise<{ id: string; lang: Locale }>;
  searchParams: Promise<{ division?: string }>;
};
const oldPreviews = [
  "strizhi-impuls",
  "kaspiy-manul",
  "orbita-fakel",
  "iskra-temp",
  "berkut-sokol",
  "volna-ryvok",
];
export const generateStaticParams = () =>
  [...sundayDays, ...games].map(({ id }) => ({ id }));
export async function generateMetadata({ params }: Props) {
  const { id, lang } = await params;
  const { tr, dateLabel } = i18n(lang);
  const d = sundayDays.find((g) => g.id === id),
    g = games.find((g) => g.id === id);
  return {
    alternates: languageAlternates(lang, "/games/" + id),
    title: d
      ? tr(d.title) + " · " + dateLabel(d.date)
      : g
        ? team(g.home).name + " — " + team(g.away).name
        : tr("Игровой день"),
  };
}
function AddDate({
  id,
  division,
  lang,
}: {
  id: string;
  division?: string;
  lang: Locale;
}) {
  const { tr } = i18n(lang);
  return (
    <ActionLink
      href={
        "/api/calendar/" +
        id +
        "?" +
        new URLSearchParams(division ? { lang, division } : { lang })
      }
      metric="calendar"
    >
      <Icon name="calendar" size={17} />
      {tr("В календарь")}
    </ActionLink>
  );
}
export default async function GamePage({ params, searchParams }: Props) {
  const { id, lang } = await params;
  const { tr, dateLabel, url } = i18n(lang);
  const d = sundayDays.find((day) => day.id === id);
  const group = schoolGroup((await searchParams).division);
  const query = group ? "?division=" + group.division : "";
  if (d) {
    const matches = matchesOn(d.date, group?.division);
    return (
      <div className="wrap inner">
        <Seen metric="match" />
        <Crumb
          items={[
            ["Игры", "/games"],
            [sunday.title, "/games" + query],
            [d.title],
          ]}
        />
        <p className="eyeline">
          <i />
          {tr(sunday.title)}
        </p>
        <h1>{tr(d.title)}</h1>
        <p className="big-info">
          {dateLabel(d.date, "full")} {tr("· воскресенье")}
        </p>
        <p className="lead">{tr(d.note)}</p>
        {d.kind !== "rest" && (
          <div className="day-facts">
            <span>
              <small>{tr("Игровое время в Атырау")}</small>
              {gameHours}
            </span>
            {(group ? [group] : schoolGroups).map((g) => (
              <span key={g.division}>
                <small>
                  {tr(divisions[g.division])} {tr("· школа BINOM")}
                </small>
                {tr(g.name)}
              </span>
            ))}
            <span>
              <small>{tr("Всего за игровой день")}</small>
              {d.count} {tr("игр")}
            </span>
          </div>
        )}
        {d.kind !== "rest" && (
          <p className="section-note">
            {tr("Обычное время начала игр в каждом зале —")}{" "}
            {typicalGameStarts.join(", ")}.{" "}
            {!matches.length &&
              tr("Пары команд на этот день пока не опубликованы.")}
          </p>
        )}
        {matches.length > 0 && (
          <section className="section">
            <h2>{tr("Матчи игрового дня")}</h2>
            <SeasonMatchList matches={matches} onDay />
          </section>
        )}
        <div className="actions">
          {d.kind !== "rest" && (
            <AddDate lang={lang} id={id} division={group?.division} />
          )}
          <Link className="text-link" href={"/games" + query}>
            {tr("Все воскресенья")} <Icon name="arrow" size={16} />
          </Link>
        </div>
      </div>
    );
  }
  const g = games.find((m) => m.id === id);
  if (!g) {
    if (oldPreviews.includes(id)) redirect(url("/games"));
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
            {tr("Демонстрационный протокол")}
          </p>
          <h1>{dateLabel(g.date)}</h1>
          <p className="big-info">
            {g.time} · {tr("Зал {hall}", { hall: g.hall })}
          </p>
          <p className="muted">{tr(divisions[division])}</p>
        </div>
        <div className="scorebox">
          <span className="status-tag">
            {senior ? tr("Матч завершён") : tr("Матч состоялся")}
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
            <h2>{tr("Турнирная таблица")}</h2>
            <Table until={g.date} limit={2} />
          </>
        ) : (
          <>
            <h2>{tr("Чему учились в игре")}</h2>
            <p>{g.note && tr(g.note)}</p>
          </>
        )}
        <Link className="text-link" href={archive}>
          {tr("Весь протокол")} <Icon name="arrow" size={16} />
        </Link>
      </section>
    </div>
  );
}
