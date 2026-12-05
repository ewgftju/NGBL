import Link from "next/link";
import sections from "@/lib/regulations.json";
import { Icon } from "./Icons";
import {
  RegulationLanguages,
  PrintRegulation,
  type RegulationLanguage,
} from "./RegulationLanguages";
import "./regulations.css";

const copy = {
  ru: {
    title: "Положение лиги",
    subtitle:
      "О проведении детско-юношеской баскетбольной лиги NGBL — Next Generation Basketball League",
    home: "Главная",
    crumb: "Хлебные крошки",
    year: "Атырау, 2026",
    contents: "Содержание",
    back: "К содержанию",
    clause: "Ссылка на пункт",
    calendar: "Календарь игр",
    teams: "Школы-участницы",
    gameDates: "Игры сезона — с 10 января по 2 мая 2027 года.",
    edition: "Перевод с казахского языка",
    source: "О документе",
    sourceNote:
      "Текст набран по казахскому оригиналу. В верхних углах нескольких страниц часть букв закрыта при сканировании. Начало этих строк восстановлено по контексту. Русский текст — перевод для ознакомления.",
    signatures: [
      [
        "Утверждение",
        "Н. Т. Сыдыков",
        "Руководитель ГУ «Управление физической культуры, спорта и туризма Атырауской области»",
      ],
      [
        "Согласование",
        "М. А. Абуов",
        "Руководитель ГУ «Управление образования Атырауской области»",
      ],
      [
        "Согласование",
        "Б. Е. Мухамбеткалиев",
        "Президент ОО «Федерация баскетбола Атырауской области»",
      ],
    ],
  },
  kk: {
    title: "Лига ережесі",
    subtitle:
      "NGBL — Next Generation Basketball League. Балалар мен жасөспірімдер арасындағы баскетбол лигасын өткізу туралы",
    home: "Басты бет",
    crumb: "Навигация",
    year: "Атырау қаласы, 2026 жыл",
    contents: "Мазмұны",
    back: "Мазмұнға оралу",
    clause: "Тармаққа сілтеме",
    calendar: "Ойын күнтізбесі",
    teams: "Қатысушы мектептер",
    gameDates: "Маусым ойындары 2027 жылғы 10 қаңтардан 2 мамырға дейін өтеді.",
    edition: "Қазақ тіліндегі түпнұсқа",
    source: "Құжат туралы",
    sourceNote:
      "Мәтін қазақ тіліндегі түпнұсқадан терілді. Сканерлеу кезінде кейбір беттердің жоғарғы бұрышындағы әріптер жабылып қалған. Осы жолдардың басы мәнмәтін бойынша қалпына келтірілді. Орыс тіліндегі аударма танысу үшін берілген.",
    signatures: [
      [
        "Бекітемін",
        "Н. Т. Сыдыков",
        "«Атырау облысының дене шынықтыру, спорт және туризм басқармасы» ММ басшысы",
      ],
      [
        "Келісілді",
        "М. А. Абуов",
        "«Атырау облысының білім беру басқармасы» ММ басшысы",
      ],
      [
        "Келісілді",
        "Б. Е. Мухамбеткалиев",
        "«Атырау облысының баскетбол федерациясы» ҚБ президенті",
      ],
    ],
  },
};

export const regulationsMetadata = (lang: RegulationLanguage) => ({
  title: copy[lang].title,
  description: copy[lang].subtitle,
  alternates: {
    canonical:
      lang === "ru"
        ? "https://ngbl-atyrau.vercel.app/regulations"
        : "https://ngbl-atyrau.vercel.app/regulations/kk",
    languages: {
      ru: "https://ngbl-atyrau.vercel.app/regulations",
      kk: "https://ngbl-atyrau.vercel.app/regulations/kk",
    },
  },
});

export function Regulations({ lang }: { lang: RegulationLanguage }) {
  const t = copy[lang];
  return (
    <div className="wrap inner reg-page" lang={lang}>
      <nav aria-label={t.crumb} className="crumb">
        <Link href="/">{t.home}</Link>
        <span>
          <i aria-hidden="true">/</i>
          {t.title}
        </span>
      </nav>
      <header className="reg-cover">
        <p className="eyeline">
          <i />
          {t.year}
        </p>
        <h1>{t.title}</h1>
        <p className="reg-subtitle">{t.subtitle}</p>
        <p className="reg-print-version">{t.edition}</p>
        <div className="reg-tools">
          <RegulationLanguages lang={lang} />
          <PrintRegulation lang={lang} />
        </div>
      </header>
      <div className="reg-layout">
        <nav
          className="reg-toc"
          id="contents"
          aria-labelledby="contents-title"
          tabIndex={-1}
        >
          <h2 id="contents-title">{t.contents}</h2>
          <ol>
            {sections.map((s) => (
              <li key={s.number}>
                <a href={"#section-" + s.number}>
                  <span aria-hidden="true">{s.number}.</span>
                  {s.short[lang]}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <article className="reg-body" aria-label={t.title}>
          {sections.map((s) => (
            <section
              id={"section-" + s.number}
              aria-labelledby={"heading-" + s.number}
              className="reg-section"
              key={s.number}
              tabIndex={-1}
            >
              <h2 id={"heading-" + s.number}>
                <span>{s.number}.</span> {s.title[lang]}
              </h2>
              {s.clauses.map((c) => {
                const id = "clause-" + c.number.replaceAll(".", "-");
                return (
                  <p className="reg-clause" id={id} key={c.number}>
                    <a
                      className="reg-number"
                      href={"#" + id}
                      aria-label={t.clause + " " + c.number}
                    >
                      {c.number}.
                    </a>{" "}
                    <span>{c[lang]}</span>
                  </p>
                );
              })}
              <a className="reg-return" href="#contents">
                {t.back} <span aria-hidden="true">↑</span>
              </a>
            </section>
          ))}
          <details className="reg-source">
            <summary>{t.source}</summary>
            <p>{t.sourceNote}</p>
            <dl>
              {t.signatures.map(([role, name, org]) => (
                <div key={name}>
                  <dt>
                    {role} · {name}
                  </dt>
                  <dd>{org}</dd>
                </div>
              ))}
            </dl>
          </details>
          <aside className="reg-season">
            <p>{t.gameDates}</p>
            <div className="actions">
              <Link className="text-link" href="/games">
                {t.calendar} <Icon name="arrow" size={16} />
              </Link>
              <Link className="text-link" href="/teams">
                {t.teams} <Icon name="arrow" size={16} />
              </Link>
            </div>
          </aside>
        </article>
      </div>
    </div>
  );
}
