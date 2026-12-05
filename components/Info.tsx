import Link from "next/link";
import { Crumb } from "./LeagueUI";
import { Icon } from "./Icons";
const info = {
  about: {
    title: "О лиге",
    intro:
      "NGBL объединяет школьные баскетбольные команды Атырау. В календаре одного игрового дня встречаются две возрастные группы.",
    items: [
      [
        "Игровые дни",
        "Родители могут найти матч своей команды, проверить время и зал и добавить игру в календарь.",
      ],
      [
        "Академия",
        "Короткие упражнения с тактической доской помогают разобрать игровые решения дома и повторить их на площадке.",
      ],
    ],
    url: "/games",
    link: "Календарь игр",
  },
  rules: {
    title: "Правила",
    intro: "Формат игрового дня зависит от возраста участников.",
    items: [
      [
        "3–4 классы",
        "Каждый матч отмечается как состоявшийся. Тренер может записать, что команда попробовала на площадке. Публичные счета и турнирная таблица в этой группе не ведутся.",
      ],
      [
        "5–6 классы",
        "После подтверждения результата счёт появляется в карточке игры. Турнирная таблица рассчитывается из тех же результатов. Победы, поражения и проведённые игры доступны на странице таблицы.",
      ],
    ],
    url: "/results/startovye-vstrechi?division=senior",
    link: "Пример таблицы 5–6 классов",
  },
  partners: {
    title: "Партнёры",
    intro: "Генеральный партнёр школьной баскетбольной лиги Атырау.",
    items: [
      [
        "SUPROS",
        "Партнёр NGBL. Фирменная отметка размещена на игровой форме команд.",
      ],
    ],
    url: "/teams",
    link: "Посмотреть команды",
  },
};
export function Info({ page }: { page: keyof typeof info }) {
  const data = info[page];
  return (
    <div className="wrap inner">
      <Crumb items={[["Главная", "/"], [data.title]]} />
      <h1>{data.title}</h1>
      <p className="lead">{data.intro}</p>
      <div className="info-cards">
        {data.items.map(([title, body]) => (
          <article key={title}>
            <h2>{title}</h2>
            <p>{body}</p>
          </article>
        ))}
      </div>
      <Link className="btn secondary" href={data.url}>
        {data.link}
        <Icon name="arrow" size={17} />
      </Link>
    </div>
  );
}
