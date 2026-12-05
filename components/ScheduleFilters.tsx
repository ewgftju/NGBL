"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { dateLabel } from "@/lib/league";
export function ScheduleFilters({
  cup,
  month,
  stage,
  months,
  stages,
}: {
  cup: string;
  month: string;
  stage: string;
  months: string[];
  stages: [string, string][];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  function change(m: string, s: string) {
    const p = new URLSearchParams({ cup });
    if (m) p.set("month", m);
    if (s) p.set("stage", s);
    start(() => router.push("/games?" + p.toString(), { scroll: false }));
  }
  return (
    <div className="filters calendar-filters" aria-busy={pending}>
      <label>
        Месяц{" "}
        <select
          aria-label="Месяц"
          value={month}
          onChange={(e) => change(e.target.value, stage)}
        >
          <option value="">Все месяцы</option>
          {months.map((m) => (
            <option key={m} value={m}>
              {dateLabel(m + "-01", { month: "long", year: "numeric" })}
            </option>
          ))}
        </select>
      </label>
      <label>
        Этап{" "}
        <select
          aria-label="Этап"
          value={stage}
          onChange={(e) => change(month, e.target.value)}
        >
          <option value="">Все этапы</option>
          {stages.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
