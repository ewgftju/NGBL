import type { Division, Hall } from "./league";

export const sundayId = "voskresnyy-turnir";
export const archiveId = "startovye-vstrechi";
export const sunday = {
  id: sundayId,
  title: "Школьная лига NGBL",
  dates: "10 января — 2 мая 2027",
  format: "Два игровых воскресенья, затем одно выходное",
  venue: "Школа BINOM, Атырау",
  start: "10:00",
  end: "14:00",
};
export const gameHours = sunday.start + "–" + sunday.end;
export const typicalGameStarts = ["10:00", "11:15", "12:30"];
export const schoolGroups: { division: Division; hall: Hall; name: string }[] =
  [
    { division: "junior", hall: "Верх", name: "Малый зал (верхний этаж)" },
    { division: "senior", hall: "Низ", name: "Основной зал" },
  ];
export function schoolGroup(value?: string) {
  return schoolGroups.find((group) => group.division === value);
}

export type SundayKind = "regular" | "rest" | "playoff" | "final";
export interface SundayDay {
  id: string;
  date: string;
  kind: SundayKind;
  title: string;
  note: string;
  count: number;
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
const roundNotes: Record<number, string> = {
  1: "Открытие школьной лиги и первый тур.",
  5: "Завершение первого круга.",
  6: "Начало второго круга.",
  10: "Заключительный тур регулярного чемпионата.",
};
let roundNumber = 0;
export const sundayDays: SundayDay[] = dates.map(([date, kind]) => {
  const id = "voskresenye-" + date;
  if (kind === "regular") {
    const round = ++roundNumber;
    return {
      id,
      date,
      kind,
      title: "Тур " + round,
      count: 6,
      note:
        roundNotes[round] ??
        "Регулярный тур школьной лиги в двух залах школы BINOM.",
    };
  }
  if (kind === "rest")
    return {
      id,
      date,
      kind,
      title: "Отдых",
      count: 0,
      note:
        date === "2027-04-18"
          ? "Отдых и подготовка к плей-офф."
          : "Выходное воскресенье по графику 2/1.",
    };
  if (kind === "playoff")
    return {
      id,
      date,
      kind,
      title: "Плей-офф",
      count: 6,
      note: "Пары плей-офф и порядок матчей будут указаны после объявления организаторов.",
    };
  return {
    id,
    date,
    kind,
    title: "Финал и награждение",
    count: 6,
    note: "Финальные игры школьной лиги и награждение участников.",
  };
});
export function atyrauStamp(now = new Date()) {
  return new Date(now.getTime() + 5 * 3600000).toISOString().slice(0, 16);
}
export type ArenaMode = "demo" | "schedule";

// Both halls share the playing window on the published school calendar.
export function hallsInSession(stamp: string) {
  const date = stamp.slice(0, 10),
    time = stamp.slice(11, 16);
  return (
    time >= sunday.start &&
    time < sunday.end &&
    sundayDays.some((day) => day.date === date && day.kind !== "rest")
  );
}

export function nextSunday(stamp: string) {
  return sundayDays.find(
    (d) => d.kind !== "rest" && stamp < d.date + "T" + sunday.end,
  );
}
