import type { Division } from "./league";
import { sunday, sundayDays } from "./tournaments";
import { schools } from "./schools";

interface MatchDetails {
  id: string;
  date: string;
  time: string;
  home: string;
  away: string;
}

export type SeasonMatch = MatchDetails &
  (
    | { division: Division; status: "scheduled"; score?: never }
    | { division: "junior"; status: "played"; score?: never }
    | { division: "senior"; status: "played"; score: [number, number] }
  );

// Add official pairings here, then update the same record when its protocol is published.
export const seasonMatches: SeasonMatch[] = [];

function compareStart(a: SeasonMatch, b: SeasonMatch) {
  return (
    a.date.localeCompare(b.date) ||
    a.time.localeCompare(b.time) ||
    a.id.localeCompare(b.id)
  );
}

export function matchesOn(date: string, division?: Division) {
  return seasonMatches
    .filter((m) => m.date === date && (!division || m.division === division))
    .sort(compareStart);
}

export function nextGroupDay(stamp: string, division: Division) {
  return sundayDays.find((day) => {
    if (day.kind === "rest" || day.date + "T" + sunday.end <= stamp)
      return false;
    const started = matchesOn(day.date, division).filter(
      (m) => m.date + "T" + m.time < stamp,
    );
    return started.length < day.count / 2;
  });
}

export function publishedResults(stamp: string, division?: Division) {
  return seasonMatches
    .filter(
      (m) =>
        m.status === "played" &&
        m.date + "T" + m.time <= stamp &&
        (!division || m.division === division),
    )
    .sort((a, b) => compareStart(b, a));
}

export function regularTable(results: SeasonMatch[]) {
  const rows = new Map<
    string,
    {
      name: string;
      played: number;
      won: number;
      lost: number;
      difference: number;
    }
  >();
  function row(name: string) {
    const existing = rows.get(name);
    if (existing) return existing;
    const entry = { name, played: 0, won: 0, lost: 0, difference: 0 };
    rows.set(name, entry);
    return entry;
  }
  const regularDates = new Set(
    sundayDays.filter((day) => day.kind === "regular").map((day) => day.date),
  );
  for (const m of results) {
    if (
      m.division !== "senior" ||
      m.status !== "played" ||
      !regularDates.has(m.date)
    )
      continue;
    const [home, away] = m.score;
    for (const [name, difference] of [
      [m.home, home - away],
      [m.away, away - home],
    ] as const) {
      const entry = row(name);
      entry.played++;
      entry.won += Number(difference > 0);
      entry.lost += Number(difference < 0);
      entry.difference += difference;
    }
  }
  if (rows.size) schools.senior.confirmed.forEach(row);
  return [...rows.values()].sort(
    (a, b) => b.won - a.won || a.name.localeCompare(b.name, "ru"),
  );
}
