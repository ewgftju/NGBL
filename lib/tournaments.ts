import type { Division } from "./league";

export const eightId = "turnir-vosmi-komand";
export const sundayId = "voskresnyy-turnir";
export const archiveId = "startovye-vstrechi";

export interface Tournament {
  id: string;
  title: string;
  dates: string;
  format: string;
  division?: Division;
}
export const eight: Tournament = {
  id: eightId,
  title: "Турнир восьми команд",
  dates: "18 декабря 2026 — 7 марта 2027",
  format: "7 туров и плей-офф",
};
export const sunday: Tournament = {
  id: sundayId,
  title: "Воскресный турнир",
  dates: "10 января — 2 мая 2027",
  format: "Два игровых воскресенья, одно выходное",
};
export type Phase = "regular" | "quarter" | "semi" | "third" | "final";
export interface Fixture {
  id: string;
  number: number;
  date: string;
  time: string;
  round: string;
  stage: Phase;
  home: string;
  away: string;
  homeNo?: number;
  awayNo?: number;
  score?: [number, number];
}
export const teamNumber = (n: number) => "Команда " + n;
type Round = readonly [
  string,
  string,
  readonly [number, number, number, number, number, number, number, number],
];
// Each pair is in home/away order from the published draw.
const rounds: readonly Round[] = [
  ["2026-12-18", "2026-12-20", [1, 8, 2, 7, 3, 6, 4, 5]],
  ["2026-12-25", "2026-12-27", [8, 5, 1, 2, 6, 4, 7, 3]],
  ["2027-01-15", "2027-01-17", [2, 8, 3, 1, 5, 6, 4, 7]],
  ["2027-01-22", "2027-01-24", [7, 5, 1, 4, 8, 6, 2, 3]],
  ["2027-01-29", "2027-01-31", [3, 8, 5, 1, 6, 7, 4, 2]],
  ["2027-02-05", "2027-02-07", [2, 5, 3, 4, 1, 6, 8, 7]],
  ["2027-02-12", "2027-02-14", [4, 8, 5, 3, 6, 2, 7, 1]],
];
const slots = ["20:00", "21:30", "18:00", "19:30"];
const regular: Fixture[] = rounds.flatMap(([friday, sundayDate, pairs], r) =>
  slots.map((time, i) => {
    const number = 4 * r + i + 1;
    const homeNo = pairs[2 * i],
      awayNo = pairs[2 * i + 1];
    return {
      id: "match-" + number,
      number,
      date: i < 2 ? friday : sundayDate,
      time,
      round: r + 1 + "-й тур",
      stage: "regular",
      home: teamNumber(homeNo),
      away: teamNumber(awayNo),
      homeNo,
      awayNo,
    };
  }),
);
type Playoff = [Phase, string, string, string, string, string];
const playoffs: Playoff[] = [
  [
    "quarter",
    "Четвертьфинал 1",
    "2027-02-19",
    "20:00",
    "1-е место регулярного этапа",
    "8-е место регулярного этапа",
  ],
  [
    "quarter",
    "Четвертьфинал 2",
    "2027-02-19",
    "21:30",
    "2-е место регулярного этапа",
    "7-е место регулярного этапа",
  ],
  [
    "quarter",
    "Четвертьфинал 3",
    "2027-02-21",
    "18:00",
    "3-е место регулярного этапа",
    "6-е место регулярного этапа",
  ],
  [
    "quarter",
    "Четвертьфинал 4",
    "2027-02-21",
    "19:30",
    "4-е место регулярного этапа",
    "5-е место регулярного этапа",
  ],
  [
    "semi",
    "Полуфинал 1",
    "2027-02-28",
    "18:00",
    "Победитель четвертьфинала 1",
    "Победитель четвертьфинала 4",
  ],
  [
    "semi",
    "Полуфинал 2",
    "2027-02-28",
    "19:30",
    "Победитель четвертьфинала 2",
    "Победитель четвертьфинала 3",
  ],
  [
    "third",
    "Матч за 3-е место",
    "2027-03-07",
    "17:30",
    "Проигравший полуфинала 1",
    "Проигравший полуфинала 2",
  ],
  [
    "final",
    "Финал",
    "2027-03-07",
    "19:30",
    "Победитель полуфинала 1",
    "Победитель полуфинала 2",
  ],
];
export const fixtures: Fixture[] = [
  ...regular,
  ...playoffs.map(([stage, round, date, time, home, away], i) => ({
    id: "match-" + (29 + i),
    number: 29 + i,
    date,
    time,
    round,
    stage,
    home,
    away,
  })),
];
export const winterBreak = { from: "2027-01-01", to: "2027-01-10" };

export type SundayKind = "regular" | "rest" | "playoff" | "final";
export interface SundayDay {
  id: string;
  date: string;
  kind: SundayKind;
  title: string;
  note: string;
  count?: number;
}
const dates: [string, SundayKind][] = [
  ["2027-01-10", "regular"],
  ["2027-01-17", "regular"],
  ["2027-01-24", "rest"],
  ["2027-01-31", "regular"],
  ["2027-02-07", "regular"],
  ["2027-02-14", "rest"],
  ["2027-02-21", "regular"],
  ["2027-02-28", "regular"],
  ["2027-03-07", "rest"],
  ["2027-03-14", "regular"],
  ["2027-03-21", "regular"],
  ["2027-03-28", "rest"],
  ["2027-04-04", "regular"],
  ["2027-04-11", "regular"],
  ["2027-04-18", "rest"],
  ["2027-04-25", "playoff"],
  ["2027-05-02", "final"],
];
let roundNumber = 0;
export const sundayDays: SundayDay[] = dates.map(([date, kind]) => {
  const id = "voskresenye-" + date;
  if (kind === "regular")
    return {
      id,
      date,
      kind,
      title: "Тур " + ++roundNumber,
      count: 6,
      note: "Шесть игр на площадках «Верх» и «Низ». Время и пары пока не опубликованы.",
    };
  if (kind === "rest")
    return {
      id,
      date,
      kind,
      title: "Отдых",
      count: 0,
      note:
        date === "2027-04-18"
          ? "Отдых и подготовка к финалу."
          : "Выходное воскресенье по графику 2/1.",
    };
  if (kind === "playoff")
    return {
      id,
      date,
      kind,
      title: "Плей-офф",
      note: "В календаре организаторов указано «ПО турнира согласно 5 турам». Пары и время пока не опубликованы.",
    };
  return {
    id,
    date,
    kind,
    title: "Финал и награждение",
    note: "Финал турнира и награждение на площадках «Верх» и «Низ». Время начала уточняется.",
  };
});
export function atyrauStamp(now = new Date()) {
  return new Date(now.getTime() + 5 * 3600000).toISOString().slice(0, 16);
}
export function nextFixtures(stamp: string) {
  return fixtures.filter((g) => !g.score && g.date + "T" + g.time >= stamp);
}
export function nextSunday(stamp: string) {
  return sundayDays.find(
    (d) => d.kind !== "rest" && d.date >= stamp.slice(0, 10),
  );
}
export function numberStandings() {
  const rows = Array.from({ length: 8 }, (_, i) => ({
    number: i + 1,
    played: 0,
    won: 0,
    lost: 0,
    scored: 0,
    against: 0,
  }));
  for (const g of fixtures) {
    if (g.stage !== "regular" || !g.homeNo || !g.awayNo || !g.score) continue;
    const [a, b] = g.score;
    for (const [n, own, their] of [
      [g.homeNo, a, b],
      [g.awayNo, b, a],
    ]) {
      const row = rows[n - 1];
      row.played++;
      row.won += Number(own > their);
      row.lost += Number(own < their);
      row.scored += own;
      row.against += their;
    }
  }
  return rows.sort((a, b) => b.won - a.won || a.number - b.number);
}
