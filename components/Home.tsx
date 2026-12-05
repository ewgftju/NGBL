"use client";
import { useState } from "react";
import Link from "next/link";
import { Arena } from "./Stages";
import { TeamCard } from "./LeagueUI";
import { FixtureRow, SeasonCards } from "./TournamentUI";
import { NewsGrid } from "./News";
import { Icon } from "./Icons";
import { Seen } from "./Track";
import { dateLabel, teams, type Division, type Hall } from "@/lib/league";
import { eight, sunday, nextFixtures, nextSunday } from "@/lib/tournaments";
import { stories } from "@/lib/news";
import { record } from "@/lib/metrics";
import { GradeFilter } from "./GradeFilter";
export default function Home({ stamp }: { stamp: string }) {
  const [hall, setHall] = useState<Hall | null>(null);
  const [gamesGrade, setGamesGrade] = useState<Division | "">("");
  const [newsGrade, setNewsGrade] = useState<Division | "">("");
  const [teamGrade, setTeamGrade] = useState<Division>("junior");
  const upcoming = nextFixtures(stamp),
    nextGame = upcoming[0],
    nextDay = nextSunday(stamp);
  const date = [nextGame?.date, nextDay?.date]
    .filter((v): v is string => !!v)
    .sort()[0];
  const label = date ? dateLabel(date).split(" ") : [];
  const showEight =
    !!nextGame && !hall && (!gamesGrade || eight.division === gamesGrade);
  const showSunday =
    !!nextDay && (!gamesGrade || sunday.division === gamesGrade);
  function chooseHall(h: Hall | null, origin: "hall_model" | "hall_list") {
    setHall(h);
    setGamesGrade("");
    record(origin);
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
                Атырау
              </p>
            )}
            <Link href="/games" className="btn primary">
              Расписание игр <Icon name="arrow" />
            </Link>
          </div>
          <figure className="arena-figure">
            <Arena hall={hall} onHall={(h) => chooseHall(h, "hall_model")} />
            <figcaption>Схема площадок воскресного турнира</figcaption>
          </figure>
        </div>
      </div>
      <section id="matches" className="wrap section first-section">
        <div className="section-bar">
          <h2>Ближайшие игры</h2>
          <Link className="text-link push" href="/games">
            Весь календарь <Icon name="arrow" size={16} />
          </Link>
        </div>
        <div className="match-filters">
          <GradeFilter
            value={gamesGrade}
            onChange={(d) => {
              setGamesGrade(d);
              setHall(null);
            }}
            label="Ближайшие игры по классам"
          />
          {hall && (
            <button
              className="filter-reset"
              onClick={() => chooseHall(null, "hall_list")}
            >
              Площадка «{hall}» <Icon name="close" size={13} />
            </button>
          )}
        </div>
        <div className="upcoming-grid" aria-live="polite">
          {showEight && (
            <article className="upcoming-card">
              <p className="card-date">
                {dateLabel(nextGame.date)}{" "}
                <span>· {dateLabel(nextGame.date, { weekday: "long" })}</span>
              </p>
              <h3>{eight.title}</h3>
              <div className="upcoming-rows">
                {upcoming
                  .filter((g) => g.date === nextGame.date)
                  .map((g) => (
                    <FixtureRow key={g.id} game={g} />
                  ))}
              </div>
              <Link className="text-link" href={"/games?cup=" + eight.id}>
                Расписание турнира <Icon name="arrow" size={15} />
              </Link>
            </article>
          )}
          {showSunday && (
            <article className="upcoming-card sunday-preview">
              <p className="card-date">
                {dateLabel(nextDay.date)} <span>· воскресенье</span>
              </p>
              <h3>{sunday.title}</h3>
              <Link href={"/games/" + nextDay.id} className="round-preview">
                <b>{nextDay.title}</b>
                <span>
                  {nextDay.count ? "6 игр на двух площадках" : "Верх и Низ"}
                </span>
                <Icon name="arrow" size={17} />
              </Link>
              <Link className="text-link" href={"/games?cup=" + sunday.id}>
                Календарь туров <Icon name="arrow" size={15} />
              </Link>
            </article>
          )}
          {!showEight && !showSunday && (
            <div className="empty">
              <h3>
                {gamesGrade
                  ? "Для этой группы расписание пока не назначено"
                  : "Новых игровых дней пока нет"}
              </h3>
              {gamesGrade && (
                <>
                  <p>Два опубликованных турнира пока не привязаны к классам.</p>
                  <button
                    className="btn secondary"
                    onClick={() => {
                      setGamesGrade("");
                      setHall(null);
                    }}
                  >
                    Показать все турниры
                  </button>
                </>
              )}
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
            .filter((s) => !newsGrade || s.division === newsGrade)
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
          <h2>Команды</h2>
          <Link className="text-link push" href="/teams">
            Все {teams.length} команд <Icon name="arrow" size={16} />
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
      <section className="wrap academy-invite">
        <div>
          <p className="eyeline">
            <i />
            Задание недели
          </p>
          <h2>Пас и открывание</h2>
        </div>
        <Link className="btn secondary" href="/academy">
          В Академию <Icon name="arrow" />
        </Link>
      </section>
    </>
  );
}
