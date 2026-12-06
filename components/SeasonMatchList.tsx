"use client";
import { useLanguage, SiteLink as Link } from "@/components/Language";
import { divisions } from "@/lib/league";
import { type SeasonMatch } from "@/lib/season-matches";

export function SeasonMatchList({
  matches,
  onDay = false,
}: {
  matches: SeasonMatch[];
  onDay?: boolean;
}) {
  const { tr, dateLabel } = useLanguage();
  return (
    <ul className="season-matches">
      {matches.map((m) => {
        const anchor = "match-" + m.id;
        const body = (
          <>
            <small>
              <time dateTime={m.date + "T" + m.time + ":00+05:00"}>
                {dateLabel(m.date)} · {m.time}
              </time>{" "}
              · {tr(divisions[m.division])}
            </small>
            <strong>
              {tr(m.home)} — {tr(m.away)}
            </strong>
            {m.status === "played" && (
              <span
                className={
                  m.division === "senior" ? "official-score" : "played-note"
                }
              >
                {m.division === "senior" ? (
                  <>
                    <span className="visually-hidden">{tr("Счёт:")} </span>
                    {m.score[0]} : {m.score[1]}
                  </>
                ) : (
                  tr("Матч состоялся")
                )}
              </span>
            )}
          </>
        );
        return (
          <li key={m.id} id={onDay ? anchor : undefined}>
            {onDay ? (
              <div className="season-match">{body}</div>
            ) : (
              <Link
                className="season-match"
                href={
                  "/games/voskresenye-" +
                  m.date +
                  "?division=" +
                  m.division +
                  "#" +
                  anchor
                }
              >
                {body}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
