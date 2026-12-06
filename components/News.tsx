"use client";
import { useLanguage, SiteLink as Link } from "@/components/Language";
import { gameHours } from "@/lib/tournaments";
import { stories, type Story } from "@/lib/news";
import { divisions, type Division } from "@/lib/league";
import { Icon } from "./Icons";
import { Crumb } from "./LeagueUI";

const assets = {
  court: ["/news/court.webp", "Баскетбольный мяч у боковой линии"],
  arena: ["/scenes/arena-start.webp", "Макет двух площадок лиги"],
  practice: ["/news/practice.webp", "Упражнение с передачей мяча"],
  kit: ["/kits/kit-1.webp", "Фиолетовая игровая майка"],
};
export function NewsArt({
  story,
  priority = false,
}: {
  story: Story;
  priority?: boolean;
}) {
  const { tr } = useLanguage();
  const [src, alt] = assets[story.image];
  return (
    <div className={"news-art art-" + story.image}>
      <img
        src={src}
        alt={tr(alt)}
        loading={priority ? "eager" : "lazy"}
        width="1000"
        height="600"
      />
    </div>
  );
}
export function NewsGrid({ list }: { list: Story[] }) {
  const { tr, dateLabel } = useLanguage();
  return (
    <div className="news-grid">
      {list.map((story) => (
        <Link key={story.id} className="news-card" href={"/news/" + story.id}>
          <NewsArt story={story} />
          <div className="news-copy">
            <div className="story-meta">
              <span>
                {story.division
                  ? tr(divisions[story.division])
                  : tr(story.category)}
              </span>
              <time dateTime={story.date}>{dateLabel(story.date)}</time>
            </div>
            <h3>{tr(story.title)}</h3>
            <p>{tr(story.summary)}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}
export function ClassLinks({ base, value }: { base: string; value: string }) {
  const { tr } = useLanguage();
  return (
    <nav className="pills link-pills" aria-label={tr("Материалы по классам")}>
      {(["", "junior", "senior"] as const).map((d) => (
        <Link
          key={d}
          href={base + (d ? "?division=" + d : "")}
          aria-current={value === d ? "page" : undefined}
        >
          {d ? tr(divisions[d]) : tr("Все классы")}
        </Link>
      ))}
    </nav>
  );
}
export function NewsList({ division }: { division: Division | "" }) {
  const { tr } = useLanguage();
  return (
    <section className="wrap inner">
      <Crumb items={[["Главная", "/"], ["Новости"]]} />
      <h1>{tr("Новости лиги")}</h1>
      <div className="filters">
        <ClassLinks base="/news" value={division} />
      </div>
      <NewsGrid
        list={stories.filter(
          (s) => !division || !s.division || s.division === division,
        )}
      />
    </section>
  );
}
export function StoryPage({ story }: { story: Story }) {
  const { tr, dateLabel } = useLanguage();
  return (
    <article className="wrap inner story-page">
      <Crumb
        items={[["Главная", "/"], ["Новости", "/news"], [story.category]]}
      />
      <div className="story-meta">
        <span>
          {tr(story.category)}
          {story.division && " · " + tr(divisions[story.division])}
        </span>
        <time dateTime={story.date}>{dateLabel(story.date, "full")}</time>
      </div>
      <h1>{tr(story.title)}</h1>
      <p className="lead">{tr(story.summary)}</p>
      <NewsArt story={story} priority />
      <div className="article-body">
        {story.paragraphs.map((p) => (
          <p key={p}>{tr(p, { hours: gameHours })}</p>
        ))}
        <Link className="btn primary" href={story.action[0]}>
          {tr(story.action[1])}
          <Icon name="arrow" size={17} />
        </Link>
      </div>
    </article>
  );
}
