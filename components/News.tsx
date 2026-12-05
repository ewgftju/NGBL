import Link from "next/link";
import { stories, type Story } from "@/lib/news";
import { dateLabel, divisions, type Division } from "@/lib/league";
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
  const [src, alt] = assets[story.image];
  return (
    <div className={"news-art art-" + story.image}>
      <img
        src={src}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        width="1000"
        height="600"
      />
    </div>
  );
}
export function NewsGrid({ list }: { list: Story[] }) {
  return (
    <div className="news-grid">
      {list.map((story) => (
        <Link key={story.id} className="news-card" href={"/news/" + story.id}>
          <NewsArt story={story} />
          <div className="news-copy">
            <div className="story-meta">
              <span>
                {story.division ? divisions[story.division] : story.category}
              </span>
              <time dateTime={story.date}>{dateLabel(story.date)}</time>
            </div>
            <h3>{story.title}</h3>
            <p>{story.summary}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}
export function ClassLinks({ base, value }: { base: string; value: string }) {
  return (
    <nav className="pills link-pills" aria-label="Материалы по классам">
      {(["", "junior", "senior"] as const).map((d) => (
        <Link
          key={d}
          href={base + (d ? "?division=" + d : "")}
          aria-current={value === d ? "page" : undefined}
        >
          {d ? divisions[d] : "Все классы"}
        </Link>
      ))}
    </nav>
  );
}
export function NewsList({ division }: { division: Division | "" }) {
  return (
    <section className="wrap inner">
      <Crumb items={[["Главная", "/"], ["Новости"]]} />
      <h1>Новости лиги</h1>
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
  return (
    <article className="wrap inner story-page">
      <Crumb
        items={[["Главная", "/"], ["Новости", "/news"], [story.category]]}
      />
      <div className="story-meta">
        <span>
          {story.category}
          {story.division && " · " + divisions[story.division]}
        </span>
        <time dateTime={story.date}>
          {dateLabel(story.date, {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </time>
      </div>
      <h1>{story.title}</h1>
      <p className="lead">{story.summary}</p>
      <NewsArt story={story} priority />
      <div className="article-body">
        {story.paragraphs.map((p) => (
          <p key={p}>{p}</p>
        ))}
        <Link className="btn primary" href={story.action[0]}>
          {story.action[1]}
          <Icon name="arrow" size={17} />
        </Link>
      </div>
    </article>
  );
}
