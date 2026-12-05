"use client";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icons";
import { Crumb } from "./LeagueUI";
import {
  sampleCounts,
  sources,
  sourceNames,
  type Counts,
  type Metric,
} from "@/lib/metrics";
export default function Organizer({
  storedReports,
}: {
  storedReports: boolean;
}) {
  const [period, setPeriod] = useState(7),
    [mode, setMode] = useState<"demo" | "live">("demo"),
    [data, setData] = useState<Counts | null>(null),
    [secret, setSecret] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const version = useRef(0);
  const [interactive, setInteractive] = useState(false);
  useEffect(() => {
    setInteractive(true);
  }, []);
  async function refresh(days: number) {
    const id = ++version.current;
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ days, key: secret }),
      });
      if (id !== version.current) return;
      if (r.ok) {
        setData(await r.json());
      } else {
        setData(null);
        setError(
          r.status === 401
            ? "Проверьте ключ доступа."
            : "Сейчас не удалось получить данные сайта. Попробуйте ещё раз.",
        );
      }
    } catch {
      if (id === version.current) {
        setError("Нет связи с сервером.");
        setData(null);
      }
    } finally {
      if (id === version.current) setBusy(false);
    }
  }
  function selectMode(m: "demo" | "live") {
    version.current++;
    setMode(m);
    setBusy(false);
    setError("");
    setSecret("");
    setData(null);
  }
  const c = mode === "demo" ? sampleCounts(period) : data;
  const total = (m: Metric) =>
    sources.reduce((n, s) => n + (c?.[s][m] ?? 0), 0);
  return (
    <div className="wrap inner">
      <Crumb items={[["Главная", "/"], ["Кабинет организатора"]]} />
      <h1>Аналитика сайта</h1>
      <div className="filters">
        <div className="pills">
          <button
            aria-pressed={mode === "demo"}
            onClick={() => selectMode("demo")}
          >
            Демонстрационные данные
          </button>
          <button
            aria-pressed={mode === "live"}
            onClick={() => selectMode("live")}
          >
            <Icon name="lock" size={13} />
            Данные сайта
          </button>
        </div>
        {(mode === "demo" || storedReports) && (
          <label>
            Период{" "}
            <select
              disabled={!interactive || busy}
              value={period}
              onChange={(e) => {
                const n = Number(e.target.value);
                setPeriod(n);
                if (mode === "live" && data) void refresh(n);
              }}
            >
              <option value={1}>За день</option>
              <option value={7}>За 7 дней</option>
              <option value={30}>За 30 дней</option>
            </select>
          </label>
        )}
      </div>
      {mode === "live" && !storedReports && (
        <section className="login-box">
          <h2>Журнал событий</h2>
          <p className="log-explanation">
            Открытия матчей, выбор зала и переходы к маршруту записываются в
            журнал проекта с меткой <code>ngbl.analytics</code>. Журнал доступен
            команде NGBL в Vercel.
          </p>
          <a
            className="btn secondary"
            href="https://vercel.com/airom-cup/ngbl-atyrau/logs"
            target="_blank"
            rel="noopener noreferrer"
          >
            Открыть журнал <Icon name="up" size={15} />
          </a>
          <p className="footnote">
            Для отчётов за день, неделю и месяц требуется подключение хранилища.
          </p>
        </section>
      )}
      {mode === "live" && storedReports && !data && (
        <form
          className="login-box"
          onSubmit={(e) => {
            e.preventDefault();
            void refresh(period);
          }}
        >
          <h2>Вход для организатора</h2>
          <label>
            Ключ доступа
            <input
              type="password"
              required
              value={secret}
              maxLength={200}
              onChange={(e) => setSecret(e.target.value)}
              autoComplete="current-password"
            />
          </label>
          <button className="btn primary" disabled={busy}>
            {busy ? "Загрузка…" : "Открыть аналитику"}
            <Icon name="arrow" size={17} />
          </button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
      {c && (
        <>
          <div className="kpi-grid">
            {(
              [
                ["schedule", "Просмотры расписания"],
                ["match", "Просмотры матчей"],
                ["route", "Нажатия «Маршрут»"],
              ] as [Metric, string][]
            ).map(([m, t]) => (
              <div key={m}>
                <span>{t}</span>
                <b>{total(m)}</b>
              </div>
            ))}
          </div>
          <div className="section-bar">
            <h2>Откуда приходят родители</h2>
          </div>
          <div className="table-scroll">
            <table className="analytics-table">
              <thead>
                <tr>
                  <th>Источник</th>
                  <th>Расписание</th>
                  <th>Матч</th>
                  <th>Маршрут</th>
                  <th>В календарь</th>
                </tr>
              </thead>
              <tbody>
                {sources
                  .filter(
                    (s) =>
                      s !== "other" || Object.values(c.other).some(Boolean),
                  )
                  .map((s) => (
                    <tr key={s}>
                      <td>{sourceNames[s]}</td>
                      {(
                        ["schedule", "match", "route", "calendar"] as const
                      ).map((m) => (
                        <td key={m}>{c[s][m]}</td>
                      ))}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          <div className="method-strip">
            <h3>Выбор зала</h3>
            <div>
              На 3D-макете <b>{total("hall_model")}</b>
            </div>
            <div>
              В списке <b>{total("hall_list")}</b>
            </div>
          </div>
          <p className="footnote">
            {mode === "demo"
              ? "Показатели на этом экране иллюстрируют отчёт организатора."
              : "Суммарные действия посетителей. Источник определяется по метке ссылки или сайту перехода."}
          </p>
          {mode === "live" && (
            <button
              className="text-link"
              disabled={busy}
              onClick={() => void refresh(period)}
            >
              {busy ? "Обновление…" : "Обновить показатели"}
              <Icon name="rotate" size={16} />
            </button>
          )}
        </>
      )}
    </div>
  );
}
