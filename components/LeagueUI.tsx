"use client";
import { useLanguage, SiteLink as Link } from "@/components/Language";
import type { Game, Team } from "@/lib/league";
import {
  team,
  divisionOf,
  divisions,
  kitColors,
  standings,
} from "@/lib/league";
import { Icon } from "./Icons";
import { TeamCrest } from "./TeamCrest";
export function Crumb({ items }: { items: [string, string?][] }) {
  const { tr } = useLanguage();
  return (
    <nav aria-label={tr("Хлебные крошки")} className="crumb">
      {items.map(([t, h], i) => (
        <span key={t}>
          {i > 0 && <i>/</i>}
          {h ? <Link href={h}>{tr(t)}</Link> : tr(t)}
        </span>
      ))}
    </nav>
  );
}
export function GameRows({ list }: { list: Game[] }) {
  const { tr } = useLanguage();
  return (
    <div className="game-rows">
      {list.map((g) => {
        const a = team(g.home),
          b = team(g.away);
        return (
          <Link className="match-row" key={g.id} href={"/games/" + g.id}>
            <time>{g.time}</time>
            <div className="pair">
              <span className="opponent">
                <TeamCrest t={a} size={27} />
                {a.name}
              </span>
              <i>—</i>
              <span className="opponent">
                <TeamCrest t={b} size={27} />
                {b.name}
              </span>
            </div>
            <span className="category">{tr(divisions[divisionOf(g)])}</span>
            <span className="row-hall">
              {tr("Зал {hall}", { hall: g.hall })}
            </span>
            <span className="row-end">
              {g.score ? (
                <b>{g.score.join(" : ")}</b>
              ) : g.completed ? (
                <small>{tr("Состоялся")}</small>
              ) : null}
              <Icon name="arrow" size={19} />
            </span>
          </Link>
        );
      })}
    </div>
  );
}
export function TeamCard({ t }: { t: Team }) {
  const { tr } = useLanguage();
  return (
    <Link
      className="team-tile"
      href={"/teams/" + t.id}
      style={{ "--kit": kitColors[t.kit] } as React.CSSProperties}
    >
      <div className="shirt-tile">
        <TeamCrest t={t} size={35} />
        <img
          src={"/kits/kit-" + t.kit + ".webp"}
          alt={tr("Игровая форма команды {team}", { team: t.name })}
          loading="lazy"
          width="350"
          height="470"
        />
      </div>
      <div className="tile-label">
        <span>{t.name}</span>
        <Icon name="arrow" size={16} />
      </div>
    </Link>
  );
}
export function Table({ until, limit }: { until?: string; limit?: number }) {
  const { tr } = useLanguage();
  const rows = standings(until).slice(0, limit);
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>{tr("Команда")}</th>
            <th>
              <abbr title={tr("Игры")}>{tr("И")}</abbr>
            </th>
            <th>
              <abbr title={tr("Победы")}>{tr("В")}</abbr>
            </th>
            <th>
              <abbr title={tr("Поражения")}>{tr("П")}</abbr>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.team.id}>
              <td>
                <span className="rank">{i + 1}</span>
                <Link className="standing-team" href={"/teams/" + r.team.id}>
                  <TeamCrest t={r.team} size={25} />
                  {r.team.name}
                </Link>
              </td>
              <td>{r.played}</td>
              <td>{r.won}</td>
              <td>{r.lost}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
