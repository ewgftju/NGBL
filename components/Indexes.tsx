"use client";
import { useState } from "react";
import { teams, divisions, type Division } from "@/lib/league";
import { TeamCard, Crumb } from "./LeagueUI";
import { GradeFilter } from "./GradeFilter";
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
      <p className="lead">
        Предлагаемые названия, эмблемы и цвета школьных команд. Состав
        участников школьного сезона публикуется отдельно.
      </p>
      <div className="filters">
        <GradeFilter
          label="Возрастная категория"
          value={division}
          onChange={setDivision}
        />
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
