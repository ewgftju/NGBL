"use client";

import { useState } from "react";
import Link from "next/link";
import { teams, divisions, type Division } from "@/lib/league";
import { schoolGroups } from "@/lib/tournaments";
import { schools } from "@/lib/schools";
import { TeamCard, Crumb } from "./LeagueUI";
import { GradeFilter } from "./GradeFilter";
import { Icon } from "./Icons";

export function TeamsIndex() {
  const [division, setDivision] = useState<Division | "">("");
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const matches = (name: string) => name.toLowerCase().includes(query);
  const groups = schoolGroups.filter(
    (g) => !division || g.division === division,
  );
  const entries = groups
    .map((group) => {
      const roster = schools[group.division];
      return {
        ...group,
        confirmed: roster.confirmed.filter(matches),
        reserves: roster.reserves.filter(matches),
        openPlace:
          roster.openPlace && matches(roster.openPlace)
            ? roster.openPlace
            : undefined,
      };
    })
    .filter((g) => g.confirmed.length || g.reserves.length || g.openPlace);
  const kits = teams.filter(
    (t) => (!division || t.division === division) && matches(t.name),
  );

  return (
    <section className="wrap inner">
      <Crumb items={[["Главная", "/"], ["Команды"]]} />
      <h1>Школы-участницы</h1>
      <p className="lead">
        В первом сезоне NGBL по шесть командных мест для 3–4 и 5–6 классов.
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
            placeholder="Школа или команда"
          />
        </label>
      </div>
      {entries.length > 0 && (
        <div className="school-rosters">
          {entries.map((g) => (
            <section className="school-roster" key={g.division}>
              <header>
                <h2>{divisions[g.division]}</h2>
                <p>
                  {g.name} · {schools[g.division].confirmed.length} из 6 мест
                  подтверждено
                </p>
              </header>
              <ul className="school-names">
                {g.confirmed.map((name) => (
                  <li key={name}>
                    <Icon name="check" size={16} />
                    {name}
                  </li>
                ))}
                {g.openPlace && <li className="school-open">{g.openPlace}</li>}
              </ul>
              {g.reserves.length > 0 && (
                <div className="school-reserve">
                  <h3>Резерв</h3>
                  <ul>
                    {g.reserves.map((name) => (
                      <li key={name}>{name}</li>
                    ))}
                  </ul>
                </div>
              )}
              <Link
                className="text-link"
                href={"/games?division=" + g.division}
              >
                Расписание группы <Icon name="arrow" size={16} />
              </Link>
            </section>
          ))}
        </div>
      )}
      {kits.length > 0 && (
        <section className="section" id="concepts">
          <h2>Форма и эмблемы</h2>
          <p className="section-note">
            Предлагаемые названия и комплекты формы. Соответствие конкретным
            школам пока не утверждено.
          </p>
          {groups.map((g) => {
            const groupKits = kits.filter((t) => t.division === g.division);
            return (
              groupKits.length > 0 && (
                <section className="kit-group" key={g.division}>
                  <h3>{divisions[g.division]}</h3>
                  <div className="team-grid">
                    {groupKits.map((t) => (
                      <TeamCard key={t.id} t={t} />
                    ))}
                  </div>
                </section>
              )
            );
          })}
        </section>
      )}
      {!entries.length && !kits.length && (
        <div className="empty">
          Совпадений нет.{" "}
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
