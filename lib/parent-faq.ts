import { localPath, type Locale } from "./i18n/routing";
import { sunday, sundayDays } from "./tournaments";
import { matchesOn } from "./season-matches";

export const topics = [
  "first_round", "junior_hall", "senior_hall", "junior_score",
  "senior_score", "first_pair", "tie", "unknown",
] as const;
export type Topic = (typeof topics)[number];
type Copy = Record<Locale, string>;
export type Answer = { text: string; source: { label: string; href: string } | null };

const firstRound = sundayDays.find((day) => day.kind === "regular")!;
const hours = `${sunday.start}–${sunday.end}`;
const date = (lang: Locale) => new Intl.DateTimeFormat(lang === "kk" ? "kk-KZ" : "ru-RU", {
  dateStyle: "long", timeZone: "UTC",
}).format(new Date(firstRound.date + "T12:00:00Z"));

export function faqAnswer(topic: Topic, lang: Locale): Answer {
  const games = localPath(lang, "/games/" + firstRound.id);
  const rule = (clause: string) => localPath(lang, "/regulations#clause-" + clause.replaceAll(".", "-"));
  const source = (href: string, label: Copy) => ({ href, label: label[lang] });
  const calendar = source(games, { kk: "Бірінші тур кестесі", ru: "Расписание первого тура" });
  const provisions = (clause: string, label = clause) => source(rule(clause), {
    kk: `Ереженің ${label} тармағы`, ru: `Положение, п. ${label}`,
  });
  const entry = (copy: Copy, ref: Answer["source"]) => ({ text: copy[lang], source: ref });
  switch (topic) {
    case "first_round": return entry({
      ru: `Первый тур пройдёт ${date("ru")} в школе BINOM (Атырау), ${hours} по местному времени.`,
      kk: `Бірінші тур ${date("kk")} Атыраудағы BINOM мектебінде, жергілікті уақытпен ${hours} аралығында өтеді.`,
    }, calendar);
    case "junior_hall": return entry({
      ru: "3–4 классы играют в малом зале на верхнем этаже школы BINOM.",
      kk: "3–4 сыныптар BINOM мектебінің жоғарғы қабатындағы кіші залда ойнайды.",
    }, calendar);
    case "senior_hall": return entry({
      ru: "5–6 классы играют в основном зале школы BINOM.",
      kk: "5–6 сыныптар BINOM мектебінің негізгі залында ойнайды.",
    }, calendar);
    case "junior_score": return entry({
      ru: "У 3–4 классов счёт не выводят на основное табло и не учитывают в турнирной таблице. На сайте отмечается только факт игры.",
      kk: "3–4 сыныптардың есебі негізгі таблода көрсетілмейді және турнир кестесіне енгізілмейді. Сайтта тек матчтың өткен-өтпегені белгіленеді.",
    }, provisions("3.2.1", "3.2.1–3.2.2"));
    case "senior_score": return entry({
      ru: "У 5–6 классов ведётся официальный счёт, а результаты матчей входят в турнирную таблицу.",
      kk: "5–6 сыныптардың ресми есебі жүргізіледі, ал матч нәтижелері турнир кестесіне енгізіледі.",
    }, provisions("3.3.1", "3.3.1–3.3.2"));
    case "first_pair": return entry(matchesOn(firstRound.date).length ? {
      ru: "Опубликованные пары и время по каждой группе указаны в расписании первого тура.",
      kk: "Әр топтың жарияланған жұптары мен ойын уақыты бірінші тур кестесінде көрсетілген.",
    } : {
      ru: "Пары первого тура пока не опубликованы. Проверьте страницу тура, когда организаторы объявят расписание.",
      kk: "Бірінші турдың жұптары әзірге жарияланған жоқ. Ұйымдастырушылар кестені жариялаған соң тур бетін қараңыз.",
    }, calendar);
    case "tie": return entry({
      ru: "Порядок мест при равенстве побед определяет Оргкомитет. В опубликованном положении конкретного критерия нет.",
      kk: "Жеңістер саны тең болғанда орындарды анықтау тәртібін Ұйымдастыру комитеті белгілейді. Жарияланған Ережеде нақты өлшем көрсетілмеген.",
    }, provisions("3.3.4"));
    default: return entry({
      ru: "В доступных материалах NGBL я не нашёл ответа. Можно уточнить вопрос о первом туре, залах, счёте или турнирной таблице.",
      kk: "NGBL-дің қолда бар материалдарынан жауап табылмады. Бірінші тур, залдар, есеп немесе турнир кестесі туралы сұрағыңызды нақтылап көріңіз.",
    }, null);
  }
}

export const sampleTopics = ["junior_hall", "junior_score", "senior_score", "first_pair", "tie"] as const;
export const examples: Record<(typeof sampleTopics)[number], Copy> = {
  junior_hall: { kk: "3–4 сыныптар қай залда ойнайды?", ru: "Где играют 3–4 классы?" },
  junior_score: { kk: "Неліктен 3–4 сыныптардың есебі көрсетілмейді?", ru: "Почему у 3–4 классов не показывается счёт?" },
  senior_score: { kk: "5–6 сыныптардың нәтижесі турнир кестесіне кіре ме?", ru: "Результаты 5–6 классов идут в таблицу?" },
  first_pair: { kk: "Бірінші жұпта кімдер ойнайды?", ru: "Кто играет в первой паре?" },
  tie: { kk: "Жеңістер саны тең болса, бірінші орынды кім алады?", ru: "Кто займёт первое место при равенстве побед?" },
};
