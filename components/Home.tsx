"use client";
import { useState } from "react";
import Link from "next/link";
import { Arena } from "./Stages";
import { GameRows, TeamCard } from "./LeagueUI";
import { Icon } from "./Icons";
import { Seen } from "./Track";
import {
  dateLabel,
  divisions,
  games,
  nextDay,
  teams,
  type Division,
  type Hall,
} from "@/lib/league";
import { record } from "@/lib/metrics";
export default function Home() {
  const [hall, setHall] = useState<Hall | null>(null),
    [division, setDivision] = useState<Division>("junior");
  const date = dateLabel(nextDay).split(" "),
    day = dateLabel(nextDay, { weekday: "long" });
  const choose = (h: Hall | null, origin: "hall_model" | "hall_list") => {
    setHall(h);
    record(origin);
  };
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
              <span>{date[0]}</span>
              {date[1]}
            </h1>
            <p className="hero-when">
              {day[0].toUpperCase() + day.slice(1)} <i /> Атырау
            </p>
            <Link href="/games" className="btn primary">
              Расписание игр <Icon name="arrow" />
            </Link>
          </div>
          <Arena hall={hall} onHall={(h) => choose(h, "hall_model")} />
        </div>
      </div>
      <section id="matches" className="wrap section first-section">
        <div className="section-bar">
          <h2>Матчи дня</h2>
          <div className="pills" role="group" aria-label="Выбор зала">
            {([null, "А", "Б"] as (Hall | null)[]).map((h) => (
              <button
                aria-pressed={hall === h}
                key={h ?? "all"}
                onClick={() => choose(h, "hall_list")}
              >
                {h ? "Зал " + h : "Все залы"}
              </button>
            ))}
          </div>
          <Link className="text-link push" href="/games">
            Все игры <Icon name="arrow" size={16} />
          </Link>
        </div>
        <div aria-live="polite">
          <GameRows
            list={games.filter(
              (g) => g.date === nextDay && (!hall || g.hall === hall),
            )}
          />
        </div>
      </section>
      <aside className="wrap partner-strip">
        <span>Генеральный партнёр</span>
        <b>SUPROS</b>
        <Link href="/partners">
          Партнёры лиги <Icon name="up" size={15} />
        </Link>
      </aside>
      <section className="wrap section">
        <div className="section-bar">
          <h2>Команды</h2>
          <div className="pills">
            {(["junior", "senior"] as Division[]).map((d) => (
              <button
                key={d}
                aria-pressed={division === d}
                onClick={() => setDivision(d)}
              >
                {divisions[d]}
              </button>
            ))}
          </div>
          <Link className="text-link push" href="/teams">
            Все 12 команд <Icon name="arrow" size={16} />
          </Link>
        </div>
        <div className="team-grid">
          {teams
            .filter((t) => t.division === division)
            .map((t) => (
              <TeamCard key={t.id} t={t} />
            ))}
        </div>
      </section>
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
