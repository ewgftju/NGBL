import { games, team, address } from "@/lib/league";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const g = games.find((m) => m.id === id);
  if (!g) return new Response("Матч не найден", { status: 404 });
  const start = new Date(g.date + "T" + g.time + ":00+05:00");
  const stamp = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  const esc = (s: string) =>
    s
      .replace(/\\/g, "\\\\")
      .replace(/,/g, "\\,")
      .replace(/;/g, "\\;")
      .replace(/\r?\n/g, "\\n");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//NGBL//Games//RU",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    "UID:" + g.id + "@ngbl-atyrau",
    "DTSTAMP:20261205T000000Z",
    "DTSTART:" + stamp(start),
    "SUMMARY:" + esc(team(g.home).name + " — " + team(g.away).name + " · NGBL"),
    "LOCATION:" + esc(address + " · Зал " + g.hall),
    "DESCRIPTION:Демонстрационное расписание NGBL.",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  const enc = new TextEncoder();
  const fold = (s: string) => {
    let line = "";
    const parts: string[] = [];
    for (const ch of s) {
      if (enc.encode(line + ch).length > 74) {
        parts.push(line);
        line = " ";
      }
      line += ch;
    }
    return [...parts, line].join("\r\n");
  };
  return new Response(lines.map(fold).join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ngbl-' + g.id + '.ics"',
    },
  });
}
