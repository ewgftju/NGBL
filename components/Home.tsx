"use client";
import { useLanguage, SiteLink as Link } from "@/components/Language";
import { useRef, useState } from "react";
import { Arena } from "./Arena";
import { TeamCard } from "./LeagueUI";
import { SeasonCards } from "./TournamentUI";
import { NewsGrid } from "./News";
import { Icon } from "./Icons";
import { Seen } from "./Track";
import { divisions, teams, type Division, type Hall } from "@/lib/league";
import {
  gameHours,
  schoolGroups,
  sunday,
  nextSunday,
  type ArenaMode,
} from "@/lib/tournaments";
import { stories } from "@/lib/news";
import { record } from "@/lib/metrics";
import { GradeFilter } from "./GradeFilter";
import { SeasonMatchList } from "./SeasonMatchList";
import {
  matchesOn,
  nextGroupDay,
  publishedResults,
} from "@/lib/season-matches";
export default function Home({
  stamp,
  arenaMode,
}: {
  stamp: string;
  arenaMode: ArenaMode;
}) {
  const { tr, dateLabel } = useLanguage();
  const gamesHeading = useRef<HTMLHeadingElement>(null);
  const [gamesGrade, setGamesGrade] = useState<Division | "">("");
  const [matchView, setMatchView] = useState<"upcoming" | "past">("upcoming");
  const [newsGrade, setNewsGrade] = useState<Division | "">("");
  const [teamGrade, setTeamGrade] = useState<Division>("junior");
  const nextDay = nextSunday(stamp);
  const date = nextDay?.date;
  const label = date ? dateLabel(date).split(" ") : [];
  const groups = schoolGroups.filter(
    (g) => !gamesGrade || g.division === gamesGrade,
  );
  const recent = publishedResults(stamp, gamesGrade || undefined).slice(0, 6);
  const gradeQuery = gamesGrade ? "?division=" + gamesGrade : "";
  const resultsUrl = "/results/" + sunday.id + gradeQuery;
  const upcoming = groups.flatMap((group) => {
    const day = nextGroupDay(stamp, group.division);
    return day ? [{ group, day }] : [];
  });
  const hall =
    schoolGroups.find((g) => g.division === gamesGrade)?.hall ?? null;
  function chooseHall(h: Hall) {
    const group = schoolGroups.find((g) => g.hall === h);
    setGamesGrade(group?.division ?? "");
    setMatchView("upcoming");
    const heading = gamesHeading.current;
    heading?.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      heading?.scrollIntoView({ block: "start", inline: "nearest" });
    });
    record("hall_model");
  }
  return (
    <>
      <Seen metric="schedule" />
      <div className="home-hero">
        <div className="hero-court" aria-hidden="true">
          <span className="court-pass" />
        </div>
        <div className="wrap hero-grid">
          <div className="hero-text">
            <p className="eyeline">
              <i />
              {tr("Ближайший игровой день")}
            </p>
            <h1 className="hero-date">
              {date ? (
                <>
                  <span className="hero-day">{label[0]}</span>
                  <span className="hero-month">{label[1]}</span>
                </>
              ) : (
                tr("Календарь лиги")
              )}
            </h1>
            {date && (
              <p className="hero-when">
                <span className="capitalize">{dateLabel(date, "weekday")}</span>
                <i />
                {gameHours} {tr("· Атырау")}
              </p>
            )}
            <Link href="/games" className="btn primary">
              {tr("Расписание игр")} <Icon name="arrow" />
            </Link>
          </div>
          <figure className="arena-figure">
            <Arena
              hall={hall}
              onHall={chooseHall}
              mode={arenaMode}
              stamp={stamp}
            />
            <figcaption>
              {tr("Выберите зал школы BINOM, чтобы перейти к расписанию игр")}
            </figcaption>
          </figure>
        </div>
      </div>
      <section
        id="matches"
        className="wrap section first-section home-block home-fixtures"
      >
        <div className="section-bar">
          <h2 ref={gamesHeading} tabIndex={-1}>
            {tr("Игры лиги")}
          </h2>
          <Link
            className="text-link push"
            href={matchView === "upcoming" ? "/games" + gradeQuery : resultsUrl}
          >
            {matchView === "upcoming"
              ? tr("Весь календарь")
              : tr("Все результаты")}{" "}
            <Icon name="arrow" size={16} />
          </Link>
        </div>
        <div
          className="tab-bar match-views"
          role="group"
          aria-label={tr("Какие игры показать")}
        >
          <button
            aria-pressed={matchView === "upcoming"}
            aria-controls="home-matches"
            onClick={() => setMatchView("upcoming")}
          >
            {tr("Ближайшие игры")}
          </button>
          <button
            aria-pressed={matchView === "past"}
            aria-controls="home-matches"
            onClick={() => setMatchView("past")}
          >
            {tr("Прошедшие игры")}
          </button>
        </div>
        <div className="match-filters">
          <GradeFilter
            value={gamesGrade}
            onChange={(d) => {
              setGamesGrade(d);
              record("hall_list");
            }}
            label={tr("Игры по классам")}
          />
        </div>
        <div
          id="home-matches"
          aria-live="polite"
          className={matchView === "upcoming" ? "upcoming-grid" : ""}
        >
          {matchView === "past" ? (
            recent.length ? (
              <SeasonMatchList matches={recent} />
            ) : (
              <div className="empty season-empty">
                <h3>{tr("Результатов пока нет")}</h3>
                <p>
                  {tr(
                    gamesGrade === "junior"
                      ? "Сыгранные матчи появятся здесь после публикации протоколов группы 3–4 классов."
                      : gamesGrade === "senior"
                        ? "Сыгранные матчи появятся здесь после публикации протоколов группы 5–6 классов."
                        : "Сыгранные матчи появятся здесь после публикации протоколов школьной лиги.",
                  )}
                </p>
              </div>
            )
          ) : upcoming.length ? (
            upcoming.map(({ group, day }) => {
              const fixtures = matchesOn(day.date, group.division).filter(
                (m) =>
                  m.status === "scheduled" && m.date + "T" + m.time >= stamp,
              );
              return (
                <article className="upcoming-card" key={group.division}>
                  <p className="card-date">
                    {dateLabel(day.date)} <span>· {gameHours}</span>
                  </p>
                  <h3>{tr(divisions[group.division])}</h3>
                  {fixtures.length > 0 ? (
                    <SeasonMatchList matches={fixtures} />
                  ) : (
                    <Link
                      href={"/games/" + day.id + "?division=" + group.division}
                      className="round-preview"
                    >
                      <b>{tr(group.name)}</b>
                      <span>
                        {tr(day.title)} {tr("· Школа BINOM")}
                      </span>
                      <Icon name="arrow" size={17} />
                    </Link>
                  )}
                  <Link
                    className="text-link"
                    href={"/games?division=" + group.division}
                  >
                    {tr("Календарь группы")} <Icon name="arrow" size={15} />
                  </Link>
                </article>
              );
            })
          ) : (
            <div className="empty">
              <h3>{tr("Предстоящих игровых дней нет")}</h3>
              <Link className="text-link" href={"/results/" + sunday.id}>
                {tr("Результаты школьной лиги")} <Icon name="arrow" size={15} />
              </Link>
            </div>
          )}
        </div>
      </section>
      <section id="league-news" className="wrap section home-block home-news">
        <div className="section-bar">
          <h2>{tr("Новости лиги")}</h2>
          <Link className="text-link push" href="/news">
            {tr("Все новости")} <Icon name="arrow" size={16} />
          </Link>
        </div>
        <GradeFilter
          label={tr("Новости по классам")}
          value={newsGrade}
          onChange={setNewsGrade}
        />
        <NewsGrid
          list={stories
            .filter(
              (s) => !newsGrade || !s.division || s.division === newsGrade,
            )
            .slice(0, 3)}
        />
      </section>
      <section id="league-results" className="wrap section home-block home-results">
        <div className="section-bar">
          <h2>{tr("Результаты и таблицы")}</h2>
          <Link className="text-link push" href="/results#archive">
            {tr("Архив турниров")} <Icon name="arrow" size={16} />
          </Link>
        </div>
        <SeasonCards />
      </section>
      <section className="wrap section home-block home-kits">
        <div className="section-bar">
          <h2>{tr("Форма школьных команд")}</h2>
          <Link className="text-link push" href="/teams">
            {tr("Школы-участницы")} <Icon name="arrow" size={16} />
          </Link>
        </div>
        <GradeFilter
          label={tr("Каталог команд по классам")}
          value={teamGrade}
          allowAll={false}
          onChange={(d) => {
            if (d) setTeamGrade(d);
          }}
        />
        <div className="team-grid home-teams">
          {teams
            .filter((t) => t.division === teamGrade)
            .map((t) => (
              <TeamCard key={t.id} t={t} />
            ))}
        </div>
      </section>
      <aside className="wrap partner-strip">
        <span>{tr("Генеральный партнёр")}</span>
        <b>SUPROS</b>
        <Link href="/partners">
          {tr("Партнёры лиги")} <Icon name="up" size={15} />
        </Link>
      </aside>
      <section className="wrap playbook-invite home-block">
        <div>
          <p className="eyeline">
            <i />
            {tr("Тактическая доска")}
          </p>
          <h2>{tr("Игровые комбинации")}</h2>
        </div>
        <Link className="btn secondary" href="/combinations">
          {tr("Выбрать комбинацию")} <Icon name="arrow" />
        </Link>
      </section>
    </>
  );
}
