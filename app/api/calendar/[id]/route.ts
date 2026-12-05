import { divisions } from "@/lib/league";
import {
  sundayDays,
  sunday,
  schoolGroups,
  schoolGroup,
} from "@/lib/tournaments";
const stamp = (d: Date) =>
  d
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
const textValue = (s: string) =>
  s
    .replace(/\\/g, "\\\\")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;")
    .replace(/\r?\n/g, "\\n");
function fold(s: string) {
  const encoder = new TextEncoder(),
    parts: string[] = [];
  let line = "",
    size = 0;
  for (const c of s) {
    const bytes = encoder.encode(c).length;
    if (size + bytes > 75) {
      parts.push(line);
      line = " ";
      size = 1;
    }
    line += c;
    size += bytes;
  }
  return [...parts, line].join("\r\n");
}
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params,
    d = sundayDays.find((g) => g.id === id && g.kind !== "rest");
  if (!d) return new Response("Событие не найдено", { status: 404 });
  const group = schoolGroup(
    new URL(request.url).searchParams.get("division") ?? undefined,
  );
  const halls = (group ? [group] : schoolGroups)
    .map((g) => divisions[g.division] + " — " + g.name)
    .join(". ");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//NGBL//League//RU",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    "UID:" +
      id +
      (group ? "-" + group.division : "") +
      "@ngbl-atyrau.vercel.app",
    "DTSTAMP:" + stamp(new Date()),
  ];
  lines.push(
    "DTSTART:" + stamp(new Date(d.date + "T" + sunday.start + ":00+05:00")),
    "DTEND:" + stamp(new Date(d.date + "T" + sunday.end + ":00+05:00")),
    "SUMMARY:" +
      textValue(
        sunday.title +
          " · " +
          d.title +
          (group ? " · " + divisions[group.division] : ""),
      ),
    "DESCRIPTION:" + textValue(halls + ". " + d.note),
    "LOCATION:" + textValue(sunday.venue + (group ? ", " + group.name : "")),
  );
  lines.push("END:VEVENT", "END:VCALENDAR");
  return new Response(lines.map(fold).join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ngbl-' + id + '.ics"',
    },
  });
}
