"use client";
import { useLanguage } from "@/components/Language";
import type { Locale } from "@/lib/i18n/routing";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Crumb } from "./LeagueUI";
import { Seen } from "./Track";
import { Icon } from "./Icons";
import { GradeFilter } from "./GradeFilter";
import { Tactics } from "./Stages";
import { divisions, type Division } from "@/lib/league";
import {
  matchesPlay,
  playsFor,
  situations,
  type Play,
  type Situation,
} from "@/lib/playbook";
import { diagramsFor } from "@/lib/play-diagram";

const section = "/combinations";
function address(
  division: Division | "",
  situation: Situation | "",
  play?: string,
) {
  const params = new URLSearchParams();
  if (division) params.set("division", division);
  if (situation) params.set("situation", situation);
  if (play) params.set("play", play);
  return section + (params.size ? "?" + params : "");
}
function selectUrl(url: string) {
  if (location.pathname + location.search !== url)
    window.history.pushState(null, "", url);
}
const plural = new Intl.PluralRules("ru");
function showCount(n: number, lang: Locale) {
  if (lang === "kk") return n + " комбинация";
  const form = plural.select(n);
  if (form === "one") return n + " комбинация";
  if (form === "few") return n + " комбинации";
  return n + " комбинаций";
}
function SharePlay({ id }: { id: string }) {
  const { tr, url } = useLanguage();
  const [result, setResult] = useState<"idle" | "copied" | "manual">("idle");
  const field = useRef<HTMLInputElement>(null);
  const [shareUrl, setShareUrl] = useState("");
  useEffect(() => {
    if (result === "manual") {
      field.current?.focus();
      field.current?.select();
    }
  }, [result]);
  return (
    <div className="play-share">
      <button
        className="text-link"
        onClick={async () => {
          const link = new URL(url(address("", "", id)), location.origin).href;
          setShareUrl(link);
          try {
            await navigator.clipboard.writeText(link);
            setResult("copied");
          } catch {
            setResult("manual");
          }
        }}
      >
        <Icon name={result === "copied" ? "check" : "link"} size={15} />
        <span aria-live="polite">
          {result === "copied"
            ? tr("Ссылка скопирована")
            : tr("Ссылка на комбинацию")}
        </span>
      </button>
      {result === "manual" && (
        <input
          ref={field}
          readOnly
          aria-label={tr("Ссылка для копирования")}
          value={shareUrl}
        />
      )}
    </div>
  );
}

type Cursor = { id: string; step: number; playing: boolean; replay: number };
const firstStep = (id: string): Cursor => ({
  id,
  step: 0,
  playing: false,
  replay: 0,
});
function Reader({ play }: { play: Play }) {
  const { tr } = useLanguage();
  const [stored, setStored] = useState(() => firstStep(play.id));
  const cur = stored.id === play.id ? stored : firstStep(play.id);
  if (stored.id !== play.id) setStored(cur);
  const frames = useMemo(() => diagramsFor(play), [play]);
  const item = play.steps[cur.step],
    last = play.steps.length - 1;
  useEffect(() => {
    if (!cur.playing) return;
    const t = window.setTimeout(
      () =>
        setStored((previous) => {
          if (previous.id !== play.id || !previous.playing) return previous;
          return previous.step === last
            ? { ...previous, playing: false }
            : { ...previous, step: previous.step + 1 };
        }),
      3000,
    );
    return () => clearTimeout(t);
  }, [cur.playing, cur.step, cur.replay, play.id, last]);
  function choose(n: number) {
    setStored({ ...cur, step: n, playing: false, replay: cur.replay + 1 });
  }
  return (
    <article className="play-reader" aria-labelledby="play-title">
      <div className="play-heading">
        <div className="play-meta">
          <span>{tr(situations[play.situation])}</span>
          <i />
          {play.grades.length === 2
            ? tr("3–4 и 5–6 классы")
            : tr(divisions[play.grades[0]])}
        </div>
        <h2 id="play-title">{play.title}</h2>
        <p>{play.goal}</p>
      </div>
      <div className="play-work">
        <Tactics
          diagram={frames[cur.step]}
          replay={cur.replay}
          title={play.title + ". " + item.title + ". " + item.text}
        />
        <div className="play-instructions">
          <div
            className="play-step-copy"
            aria-live={cur.playing ? "off" : "polite"}
          >
            <small>
              {tr("Шаг {step} из {total}", {
                step: cur.step + 1,
                total: play.steps.length,
              })}
            </small>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
          </div>
          <div className="play-arrows">
            <button
              className="btn secondary"
              disabled={!cur.step}
              onClick={() => choose(cur.step - 1)}
              aria-label={tr("Предыдущий шаг")}
            >
              <Icon name="back" size={17} />
            </button>
            <button
              className="btn primary"
              onClick={() => choose(cur.step === last ? 0 : cur.step + 1)}
            >
              {cur.step === last ? tr("Сначала") : tr("Дальше")}
              <Icon name={cur.step === last ? "rotate" : "arrow"} size={16} />
            </button>
          </div>
          <ol className="play-step-list" aria-label={tr("Шаги комбинации")}>
            {play.steps.map((s, i) => (
              <li key={s.title}>
                <button
                  aria-current={cur.step === i ? "step" : undefined}
                  onClick={() => choose(i)}
                >
                  <b>{i + 1}</b>
                  {s.title}
                </button>
              </li>
            ))}
          </ol>
          <button
            className="text-link play-all"
            aria-pressed={cur.playing}
            onClick={() =>
              setStored(
                cur.playing
                  ? { ...cur, playing: false }
                  : { ...cur, step: 0, playing: true, replay: cur.replay + 1 },
              )
            }
          >
            <Icon name={cur.playing ? "pause" : "play"} size={15} />
            {cur.playing ? tr("Остановить показ") : tr("Показать все шаги")}
          </button>
        </div>
      </div>
      <section
        className="play-practice"
        aria-label={tr("Проверка на тренировке")}
      >
        <div>
          <h3>{tr("На тренировке")}</h3>
          <p>{play.practice}</p>
        </div>
        <div>
          <h3>{tr("Что проверить тренеру")}</h3>
          <ul>
            {play.checks.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
      </section>
      <SharePlay key={play.id} id={play.id} />
    </article>
  );
}
export default function Playbook() {
  const { lang, tr, url } = useLanguage();
  const params = useSearchParams();
  const grade = params.get("division");
  const division: Division | "" =
    grade === "junior" || grade === "senior" ? grade : "";
  const group = params.get("situation");
  const situation =
    group && Object.hasOwn(situations, group) ? (group as Situation) : "";
  const available = playsFor(lang).filter((p) =>
    matchesPlay(p, division, situation),
  );
  const selected =
    available.find((p) => p.id === params.get("play")) ?? available[0];
  const index = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = index.current;
    const current = nav?.querySelector("[aria-current]");
    if (!nav?.clientHeight || !current) return;
    const list = nav.getBoundingClientRect(),
      row = current.getBoundingClientRect();
    if (row.top < list.top) nav.scrollTop += row.top - list.top;
    else if (row.bottom > list.bottom)
      nav.scrollTop += row.bottom - list.bottom;
  }, [selected?.id, division, situation]);
  function filter(d: Division | "", s: Situation | "") {
    selectUrl(
      url(
        address(
          d,
          s,
          selected && matchesPlay(selected, d, s) ? selected.id : undefined,
        ),
      ),
    );
  }
  return (
    <div className="wrap inner playbook-page">
      <Seen metric="academy" />
      <Crumb items={[["Главная", "/"], ["Комбинации"]]} />
      <header className="playbook-title">
        <h1>{tr("Комбинации")}</h1>
        <p>
          {tr(
            "Выберите розыгрыш, разберите его по шагам и попробуйте на площадке.",
          )}
        </p>
      </header>
      <div className="playbook-layout">
        <aside className="play-filters" aria-label={tr("Каталог комбинаций")}>
          <GradeFilter
            value={division}
            onChange={(d) => filter(d, situation)}
            label={tr("Комбинации по классам")}
          />
          <label className="play-field">
            <span id="play-situation-label">{tr("Игровая ситуация")}</span>
            <select
              aria-labelledby="play-situation-label"
              value={situation}
              onChange={(e) =>
                filter(division, e.target.value as Situation | "")
              }
            >
              <option value="">{tr("Все ситуации")}</option>
              {Object.entries(situations).map(([k, t]) => (
                <option key={k} value={k}>
                  {tr(t)}
                </option>
              ))}
            </select>
          </label>
          <p className="play-count" aria-live="polite">
            {showCount(available.length, lang)}
          </p>
          <nav
            ref={index}
            className="play-index"
            aria-label={tr("Выбор комбинации")}
          >
            {available.map((p) => {
              const href = url(address(division, situation, p.id));
              return (
                <a
                  key={p.id}
                  href={href}
                  aria-current={p.id === selected?.id ? "true" : undefined}
                  onClick={(e) => {
                    if (
                      e.metaKey ||
                      e.ctrlKey ||
                      e.shiftKey ||
                      e.altKey ||
                      e.button !== 0
                    )
                      return;
                    e.preventDefault();
                    selectUrl(href);
                  }}
                >
                  <span>{p.title}</span>
                  <Icon name="arrow" size={15} />
                </a>
              );
            })}
          </nav>
          {selected && (
            <label className="play-mobile-pick play-field">
              <span id="play-choice-label">{tr("Комбинация")}</span>
              <select
                aria-labelledby="play-choice-label"
                value={selected.id}
                onChange={(e) =>
                  selectUrl(url(address(division, situation, e.target.value)))
                }
              >
                {available.map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </label>
          )}
        </aside>
        {selected ? (
          <Reader play={selected} />
        ) : (
          <div className="play-empty">
            <h2>{tr("Комбинаций по этим фильтрам пока нет")}</h2>
            <button
              className="btn secondary"
              onClick={() => selectUrl(url(section))}
            >
              {tr("Сбросить фильтры")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
