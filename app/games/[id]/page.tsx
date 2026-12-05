import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { games, team, divisions, divisionOf, dateLabel } from "@/lib/league";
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
  params: Promise<{ id: string }>;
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
  const { id } = await params;
  const d = sundayDays.find((g) => g.id === id),
    g = games.find((g) => g.id === id);
  return {
    title: d
      ? d.title + " · " + dateLabel(d.date)
      : g
        ? team(g.home).name + " — " + team(g.away).name
        : "Игровой день",
  };
}
function AddDate({ id, division }: { id: string; division?: string }) {
  return (
    <ActionLink
      href={"/api/calendar/" + id + (division ? "?division=" + division : "")}
      metric="calendar"
    >
      <Icon name="calendar" size={17} />В календарь
    </ActionLink>
  );
}
export default async function GamePage({ params, searchParams }: Props) {
  const { id } = await params;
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
              <small>Игровое время в Атырау</small>
              {gameHours}
            </span>
            {(group ? [group] : schoolGroups).map((g) => (
              <span key={g.division}>
                <small>{divisions[g.division]} · школа BINOM</small>
                {g.name}
              </span>
            ))}
            <span>
              <small>Всего за игровой день</small>
              {d.count} игр
            </span>
          </div>
        )}
        {d.kind !== "rest" && (
          <p className="section-note">
            Обычное время начала игр в каждом зале —{" "}
            {typicalGameStarts.join(", ")}.{" "}
            {!matches.length &&
              "Пары команд на этот день пока не опубликованы."}
          </p>
        )}
        {matches.length > 0 && (
          <section className="section">
            <h2>Матчи игрового дня</h2>
            <SeasonMatchList matches={matches} onDay />
          </section>
        )}
        <div className="actions">
          {d.kind !== "rest" && <AddDate id={id} division={group?.division} />}
          <Link className="text-link" href={"/games" + query}>
            Все воскресенья <Icon name="arrow" size={16} />
          </Link>
        </div>
      </div>
    );
  }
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
