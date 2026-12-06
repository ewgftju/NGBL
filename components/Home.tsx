"use client";
import { useState } from "react";
import Link from "next/link";
import { Arena } from "./Arena";
import { TeamCard } from "./LeagueUI";
import { SeasonCards } from "./TournamentUI";
import { NewsGrid } from "./News";
import { Icon } from "./Icons";
import { Seen } from "./Track";
import {
  dateLabel,
  divisions,
  teams,
  type Division,
  type Hall,
} from "@/lib/league";
import { gameHours, schoolGroups, sunday, nextSunday } from "@/lib/tournaments";
import { stories } from "@/lib/news";
import { record } from "@/lib/metrics";
import { GradeFilter } from "./GradeFilter";
import { SeasonMatchList } from "./SeasonMatchList";
import {
  matchesOn,
  nextGroupDay,
  publishedResults,
} from "@/lib/season-matches";
export default function Home({ stamp }: { stamp: string }) {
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
    record("hall_model");
  }
  return (
    <>
      <Seen metric="schedule" />
      <div className="home-hero">
        <div className="wrap hero-grid">
          <div className="hero-text">
            <p className="eyeline">
              <i />
              Ближайший игровой день
            </p>
            <h1 className="hero-date">
              {date ? (
                <>
                  <span className="hero-day">{label[0]}</span>
                  <span className="hero-month">{label[1]}</span>
                </>
              ) : (
                "Календарь лиги"
              )}
            </h1>
            {date && (
              <p className="hero-when">
                <span className="capitalize">
                  {dateLabel(date, { weekday: "long" })}
                </span>
                <i />
                {gameHours} · Атырау
              </p>
            )}
            <Link href="/games" className="btn primary">
              Расписание игр <Icon name="arrow" />
            </Link>
          </div>
          <figure className="arena-figure">
            <Arena hall={hall} onHall={chooseHall} />
            <figcaption>
              Залы школы BINOM · выберите площадку для просмотра игр
            </figcaption>
          </figure>
        </div>
      </div>
      <section id="matches" className="wrap section first-section">
        <div className="section-bar">
          <h2>Игры лиги</h2>
          <Link
            className="text-link push"
            href={matchView === "upcoming" ? "/games" + gradeQuery : resultsUrl}
          >
            {matchView === "upcoming" ? "Весь календарь" : "Все результаты"}{" "}
            <Icon name="arrow" size={16} />
          </Link>
        </div>
        <div
          className="tab-bar match-views"
          role="group"
          aria-label="Какие игры показать"
        >
          <button
            aria-pressed={matchView === "upcoming"}
            aria-controls="home-matches"
            onClick={() => setMatchView("upcoming")}
          >
            Ближайшие игры
          </button>
          <button
            aria-pressed={matchView === "past"}
            aria-controls="home-matches"
            onClick={() => setMatchView("past")}
          >
            Прошедшие игры
          </button>
        </div>
        <div className="match-filters">
          <GradeFilter
            value={gamesGrade}
            onChange={(d) => {
              setGamesGrade(d);
              record("hall_list");
            }}
            label="Игры по классам"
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
                <h3>Результатов пока нет</h3>
                <p>
                  Сыгранные матчи появятся здесь после публикации протоколов
                  {gamesGrade
                    ? " группы " +
                      divisions[gamesGrade].replace(" классы", " классов")
                    : " школьной лиги"}
                  .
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
                  <h3>{divisions[group.division]}</h3>
                  {fixtures.length > 0 ? (
                    <SeasonMatchList matches={fixtures} />
                  ) : (
                    <Link
                      href={"/games/" + day.id + "?division=" + group.division}
                      className="round-preview"
                    >
                      <b>{group.name}</b>
                      <span>{day.title} · Школа BINOM</span>
                      <Icon name="arrow" size={17} />
                    </Link>
                  )}
                  <Link
                    className="text-link"
                    href={"/games?division=" + group.division}
                  >
                    Календарь группы <Icon name="arrow" size={15} />
                  </Link>
                </article>
              );
            })
          ) : (
            <div className="empty">
              <h3>Предстоящих игровых дней нет</h3>
              <Link className="text-link" href={"/results/" + sunday.id}>
                Результаты школьной лиги <Icon name="arrow" size={15} />
              </Link>
            </div>
          )}
        </div>
      </section>
      <section className="wrap section home-news">
        <div className="section-bar">
          <h2>Новости лиги</h2>
          <Link className="text-link push" href="/news">
            Все новости <Icon name="arrow" size={16} />
          </Link>
        </div>
        <GradeFilter
          label="Новости по классам"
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
      <section className="wrap section">
        <div className="section-bar">
          <h2>Результаты и таблицы</h2>
          <Link className="text-link push" href="/results#archive">
            Архив турниров <Icon name="arrow" size={16} />
          </Link>
        </div>
        <SeasonCards />
      </section>
      <section className="wrap section">
        <div className="section-bar">
          <h2>Форма школьных команд</h2>
          <Link className="text-link push" href="/teams">
            Школы-участницы <Icon name="arrow" size={16} />
          </Link>
        </div>
        <GradeFilter
          label="Каталог команд по классам"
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
        <span>Генеральный партнёр</span>
        <b>SUPROS</b>
        <Link href="/partners">
          Партнёры лиги <Icon name="up" size={15} />
        </Link>
      </aside>
      <section className="wrap playbook-invite">
        <div>
          <p className="eyeline">
            <i />
            Тактическая доска
          </p>
          <h2>Игровые комбинации</h2>
        </div>
        <Link className="btn secondary" href="/combinations">
          Выбрать комбинацию <Icon name="arrow" />
        </Link>
      </section>
    </>
  );
}
