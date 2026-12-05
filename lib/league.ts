export type Division = "junior" | "senior";
export type Hall = "Верх" | "Низ";
export type Team = {
  id: string;
  name: string;
  division: Division;
  kit: number;
  players: [string, string][];
};
export type Game = {
  id: string;
  date: string;
  time: string;
  hall: "А" | "Б";
  home: string;
  away: string;
  completed?: true;
  score?: [number, number];
  note?: string;
};
export const divisions = { junior: "3–4 классы", senior: "5–6 классы" };
export const kitColors = [
  "#b6db20",
  "#59318f",
  "#0daec7",
  "#ff9225",
  "#efca17",
  "#d92c83",
];
const people: [string, string][][] = [
  [
    ["07", "Айлин"],
    ["10", "Данияр"],
    ["12", "Тимур"],
    ["15", "Аяна"],
  ],
  [
    ["04", "Али"],
    ["08", "Амира"],
    ["11", "Мирас"],
    ["23", "Малика"],
  ],
  [
    ["05", "Алан"],
    ["13", "Дария"],
    ["17", "Арман"],
    ["21", "Нурай"],
  ],
];
const teamData: [string, string, number][] = [
  ["strizhi", "Стрижи", 0],
  ["impuls", "Импульс", 1],
  ["orbita", "Орбита", 2],
  ["fakel", "Факел", 3],
  ["iskra", "Искра", 4],
  ["temp", "Темп", 5],
  ["kaspiy", "Каспий", 2],
  ["manul", "Манул", 3],
  ["berkut", "Беркут", 4],
  ["sokol", "Сокол", 1],
  ["volna", "Волна", 5],
  ["ryvok", "Рывок", 0],
];
export const teams: Team[] = teamData.map(([id, name, kit], i) => ({
  id,
  name,
  kit,
  division: i < 6 ? "junior" : "senior",
  players: people[i % people.length],
}));
export function team(id: string) {
  return teams.find((t) => t.id === id)!;
}
export const games: Game[] = [
  {
    id: "kaspiy-berkut",
    date: "2026-11-28",
    time: "10:00",
    hall: "Б",
    home: "kaspiy",
    away: "berkut",
    completed: true,
    score: [28, 24],
  },
  {
    id: "manul-sokol",
    date: "2026-11-28",
    time: "11:30",
    hall: "Б",
    home: "manul",
    away: "sokol",
    completed: true,
    score: [30, 23],
  },
  {
    id: "strizhi-impuls-05",
    date: "2026-12-05",
    time: "10:00",
    hall: "А",
    home: "strizhi",
    away: "impuls",
    completed: true,
    note: "После передачи ребята открывались под ответный пас.",
  },
  {
    id: "kaspiy-manul-05",
    date: "2026-12-05",
    time: "11:30",
    hall: "Б",
    home: "kaspiy",
    away: "manul",
    completed: true,
    score: [32, 26],
  },
];
export function dateLabel(
  date: string,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long" },
) {
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: "Asia/Atyrau",
    ...options,
  }).format(new Date(date + "T12:00:00+05:00"));
}
export function divisionOf(game: Game) {
  return team(game.home).division;
}
export function standings(until?: string) {
  const rows = teams
    .filter((t) => t.division === "senior")
    .map((t) => ({
      team: t,
      played: 0,
      won: 0,
      lost: 0,
      scored: 0,
      against: 0,
    }));
  for (const g of games) {
    if (!g.completed || !g.score || (until && g.date > until)) continue;
    for (const side of [0, 1] as const) {
      const row = rows.find(
        (r) => r.team.id === (side === 0 ? g.home : g.away),
      )!;
      const own = g.score[side],
        other = g.score[1 - side];
      row.played++;
      row.won += Number(own > other);
      row.lost += Number(own < other);
      row.scored += own;
      row.against += other;
    }
  }
  return rows.sort(
    (a, b) =>
      b.won - a.won ||
      b.scored - b.against - (a.scored - a.against) ||
      b.scored - a.scored ||
      a.team.name.localeCompare(b.team.name, "ru"),
  );
}
