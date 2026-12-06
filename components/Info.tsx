import { i18n } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/routing";
import { SiteLink as Link } from "@/components/Language";
import { Crumb } from "./LeagueUI";
import { Icon } from "./Icons";
import { sunday } from "@/lib/tournaments";

const info = {
  about: {
    title: "О лиге",
    intro:
      "Next Generation Basketball League объединяет школьные команды Атырау. В первом сезоне для каждой возрастной группы отведено шесть командных мест. По игровым воскресеньям обе группы встречаются в школе BINOM.",
    items: [
      {
        title: "3–4 классы · Development League",
        body: "В малом зале на верхнем этаже каждый ребёнок получает равное игровое время. Тренеры помогают освоить передачу, ведение и бросок. Счёт на основном табло и турнирный рейтинг в этой группе не ведутся.",
        href: "/regulations#clause-3-2",
        link: "Правила младшей группы",
      },
      {
        title: "5–6 классы · Championship League",
        body: "В основном зале шесть команд играют в два круга. За десять регулярных туров проходят 30 матчей. Здесь ведутся официальный счёт и турнирная таблица. После регулярного этапа проходят плей-офф и финал.",
        href: "/regulations#clause-3-3",
        link: "Правила старшей группы",
      },
      {
        title: "Первый сезон",
        body: "{dates} года. Игры проходят с {start} до {end} по времени Атырау. Два воскресенья команды играют, третье отдыхают. За сезон предусмотрены 72 матча в двух залах.",
        href: "/games",
        link: "Календарь игр",
      },
    ],
    actions: [
      ["/regulations", "Положение лиги"],
      ["/teams", "Школы-участницы"],
    ],
  },
  partners: {
    title: "Партнёры",
    intro: "Партнёры школьного сезона NGBL в Атырау — SUPROS, ISKER и YETA.",
    items: [
      {
        title: "SUPROS",
        body: "Генеральный партнёр школьной лиги. Фирменная отметка SUPROS размещена на игровой форме.",
        href: "/teams#concepts",
        link: "Посмотреть форму",
      },
      {
        title: "ISKER",
        body: "Консорциум ISKER и Федерация баскетбола Атырауской области обеспечивают участников мячами и игровой формой, организуют судейство.",
        href: "/regulations#clause-6-8",
        link: "Пункт 6.8 Положения",
      },
      {
        title: "Поддержка лиги",
        body: "Лигу поддерживают Управление физической культуры, спорта и туризма Атырауской области, областное управление образования, городской отдел образования Атырау и областная федерация баскетбола.",
        href: "/regulations#section-6",
        link: "Обязанности по Положению",
      },
    ],
    actions: [["/teams", "Школы-участницы"]],
  },
};
export function Info({
  page,
  lang,
}: {
  page: keyof typeof info;
  lang: Locale;
}) {
  const { tr } = i18n(lang);
  const data = info[page];
  return (
    <div className="wrap inner">
      <Crumb items={[["Главная", "/"], [data.title]]} />
      <h1>{tr(data.title)}</h1>
      <p className="lead">{tr(data.intro)}</p>
      <div className="info-cards">
        {data.items.map(({ title, body, href, link }) => (
          <article key={title}>
            <h2>{tr(title)}</h2>
            <p>
              {tr(body, {
                dates: tr(sunday.dates),
                start: sunday.start,
                end: sunday.end,
              })}
            </p>
            <Link className="text-link" href={href}>
              {tr(link)} <Icon name="arrow" size={16} />
            </Link>
          </article>
        ))}
      </div>
      <div className="actions">
        {data.actions.map(([href, label]) => (
          <Link className="btn secondary" href={href} key={href}>
            {tr(label)} <Icon name="arrow" size={17} />
          </Link>
        ))}
      </div>
    </div>
  );
}
