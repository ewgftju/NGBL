"use client";
import { useState } from "react";
import Link from "next/link";
import {
  teams,
  games,
  divisions,
  divisionOf,
  dateLabel,
  type Division,
  type Hall,
} from "@/lib/league";
import { GameRows, TeamCard, Crumb } from "./LeagueUI";
import { Seen } from "./Track";
import { Icon } from "./Icons";
import { record } from "@/lib/metrics";
function DivisionTabs({
  value,
  change,
}: {
  value: Division | "";
  change: (d: Division | "") => void;
}) {
  return (
    <div className="pills" role="group" aria-label="Возрастная категория">
      {(["", "junior", "senior"] as const).map((d) => (
        <button key={d} aria-pressed={value === d} onClick={() => change(d)}>
          {d ? divisions[d] : "Все классы"}
        </button>
      ))}
    </div>
  );
}
export function GamesIndex() {
  const [division, setDivision] = useState<Division | "">(""),
    [hall, setHall] = useState<Hall | "">(""),
    [status, setStatus] = useState("upcoming"),
    [selected, setSelected] = useState("");
  const ordered = games.filter(
    (g) =>
      (!division || divisionOf(g) === division) &&
      (!hall || g.hall === hall) &&
      (status === "upcoming" ? !g.completed : g.completed),
  );
  const dates = Array.from(new Set(ordered.map((g) => g.date))).sort((a, b) =>
    status === "upcoming" ? a.localeCompare(b) : b.localeCompare(a),
  );
  function reset() {
    setDivision("");
    setHall("");
    setSelected("");
    setStatus("upcoming");
  }
  return (
    <section className="wrap inner">
      <Seen metric="schedule" />
      <Crumb items={[["Главная", "/"], ["Игры"]]} />
      <div className="page-title-line">
        <h1>Игры</h1>
        <Link className="text-link" href="/standings">
          Турнирная таблица <Icon name="arrow" size={17} />
        </Link>
      </div>
      <div className="tab-bar">
        {[
          ["upcoming", "Предстоящие"],
          ["done", "Состоявшиеся"],
        ].map(([k, t]) => (
          <button
            key={k}
            aria-pressed={status === k}
            onClick={() => {
              setStatus(k);
              setSelected("");
            }}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="filters">
        <DivisionTabs
          value={division}
          change={(d) => {
            setDivision(d);
            setSelected("");
          }}
        />
        <label>
          Зал{" "}
          <select
            value={hall}
            onChange={(e) => {
              setHall(e.target.value as Hall | "");
              setSelected("");
              record("hall_list");
            }}
          >
            <option value="">Все залы</option>
            <option>А</option>
            <option>Б</option>
          </select>
        </label>
        <label>
          Дата{" "}
          <select
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
          >
            <option value="">Все даты</option>
            {dates.map((d) => (
              <option key={d} value={d}>
                {dateLabel(d)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {dates
        .filter((d) => !selected || d === selected)
        .map((d) => (
          <div key={d} className="schedule-day">
            <h2>
              {dateLabel(d)} <small>{dateLabel(d, { weekday: "long" })}</small>
            </h2>
            <GameRows list={ordered.filter((g) => g.date === d)} />
          </div>
        ))}
      {!dates.length && (
        <div className="empty">
          <h3>Игр по этому фильтру пока нет</h3>
          <button className="btn secondary" onClick={reset}>
            Сбросить фильтры
          </button>
        </div>
      )}
      <p className="footnote">Время начала игр указано по Атырау.</p>
    </section>
  );
}
export function TeamsIndex() {
  const [division, setDivision] = useState<Division | "">(""),
    [search, setSearch] = useState("");
  const list = teams.filter(
    (t) =>
      (!division || t.division === division) &&
      t.name.toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <section className="wrap inner">
      <Crumb items={[["Главная", "/"], ["Команды"]]} />
      <h1>Команды</h1>
      <div className="filters">
        <DivisionTabs value={division} change={setDivision} />
        <label className="search-label">
          Поиск{" "}
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Название команды"
          />
        </label>
      </div>
      {(["junior", "senior"] as Division[]).map(
        (d) =>
          list.some((t) => t.division === d) && (
            <section className="section" key={d}>
              <div className="section-bar">
                <h2>{divisions[d]}</h2>
              </div>
              <div className="team-grid">
                {list
                  .filter((t) => t.division === d)
                  .map((t) => (
                    <TeamCard key={t.id} t={t} />
                  ))}
              </div>
            </section>
          ),
      )}
      {!list.length && (
        <div className="empty">
          Команда не найдена.{" "}
          <button
            className="inline-button"
            onClick={() => {
              setSearch("");
              setDivision("");
            }}
          >
            Сбросить поиск
          </button>
        </div>
      )}
    </section>
  );
}
