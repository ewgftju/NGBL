import type { Locale } from "./routing";

type DateStyle = "dayMonth" | "full" | "monthYear" | "weekday";
const months = {
  kk: [
    "қаңтар",
    "ақпан",
    "наурыз",
    "сәуір",
    "мамыр",
    "маусым",
    "шілде",
    "тамыз",
    "қыркүйек",
    "қазан",
    "қараша",
    "желтоқсан",
  ],
  ru: [
    "январь",
    "февраль",
    "март",
    "апрель",
    "май",
    "июнь",
    "июль",
    "август",
    "сентябрь",
    "октябрь",
    "ноябрь",
    "декабрь",
  ],
};
const russianGenitives = [
  "января",
  "февраля",
  "марта",
  "апреля",
  "мая",
  "июня",
  "июля",
  "августа",
  "сентября",
  "октября",
  "ноября",
  "декабря",
];
const weekdays = {
  kk: [
    "жексенбі",
    "дүйсенбі",
    "сейсенбі",
    "сәрсенбі",
    "бейсенбі",
    "жұма",
    "сенбі",
  ],
  ru: [
    "воскресенье",
    "понедельник",
    "вторник",
    "среда",
    "четверг",
    "пятница",
    "суббота",
  ],
};

// League dates are calendar days in Atyrau. Some browsers ship without Kazakh
// locale data, so both renderers use the same month and weekday names.
export function leagueDate(
  lang: Locale,
  iso: string,
  style: DateStyle = "dayMonth",
) {
  const [year, month, day] = iso.split("-").map(Number);
  const index = month - 1;
  if (style === "weekday")
    return weekdays[lang][new Date(Date.UTC(year, index, day)).getUTCDay()];
  if (style === "monthYear")
    return lang === "kk"
      ? year + " жылғы " + months.kk[index]
      : months.ru[index] + " " + year + " г.";
  const short =
    day + " " + (lang === "kk" ? months.kk[index] : russianGenitives[index]);
  if (style === "full")
    return lang === "kk"
      ? year + " жылғы " + short
      : short + " " + year + " г.";
  return short;
}
export type { DateStyle };
