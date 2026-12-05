import { fixtures, sundayDays, eight, sunday } from "@/lib/tournaments";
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
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params,
    f = fixtures.find((g) => g.id === id),
    d = sundayDays.find((g) => g.id === id && g.kind !== "rest");
  if (!f && !d) return new Response("Событие не найдено", { status: 404 });
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//NGBL//League//RU",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    "UID:" + id + "@ngbl-atyrau.vercel.app",
    "DTSTAMP:" + stamp(new Date()),
  ];
  if (f) {
    const start = new Date(f.date + "T" + f.time + ":00+05:00");
    lines.push(
      "DTSTART:" + stamp(start),
      "DTEND:" + stamp(new Date(+start + 90 * 60000)),
      "SUMMARY:" + textValue(f.home + " — " + f.away + " · NGBL"),
      "DESCRIPTION:" +
        textValue(eight.title + " · " + f.round + " · Матч №" + f.number),
    );
  } else if (d) {
    const next = new Date(d.date + "T12:00:00Z");
    next.setUTCDate(next.getUTCDate() + 1);
    lines.push(
      "DTSTART;VALUE=DATE:" + d.date.replaceAll("-", ""),
      "DTEND;VALUE=DATE:" + next.toISOString().slice(0, 10).replaceAll("-", ""),
      "SUMMARY:" + textValue(sunday.title + " · " + d.title),
      "DESCRIPTION:" + textValue(d.note),
      "LOCATION:" + textValue("Площадки Верх и Низ"),
    );
  }
  lines.push("END:VEVENT", "END:VCALENDAR");
  return new Response(lines.map(fold).join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ngbl-' + id + '.ics"',
    },
  });
}
