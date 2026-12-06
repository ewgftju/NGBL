"use client";
import { useLanguage } from "@/components/Language";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { divisions } from "@/lib/league";
export function ScheduleFilters({
  division,
  month,
  stage,
  months,
  stages,
}: {
  division: string;
  month: string;
  stage: string;
  months: string[];
  stages: [string, string][];
}) {
  const { tr, dateLabel, url } = useLanguage();
  const router = useRouter();
  const [pending, start] = useTransition();
  function change(m: string, s: string, d = division) {
    const p = new URLSearchParams();
    if (d) p.set("division", d);
    if (m) p.set("month", m);
    if (s) p.set("stage", s);
    start(() =>
      router.push(url("/games" + (p.size ? "?" + p.toString() : "")), {
        scroll: false,
      }),
    );
  }
  return (
    <div className="filters calendar-filters" aria-busy={pending}>
      <label>
        {tr("Классы")}
        <select
          aria-label={tr("Классы")}
          value={division}
          onChange={(e) => change(month, stage, e.target.value)}
        >
          <option value="">{tr("Все классы")}</option>
          {Object.entries(divisions).map(([id, label]) => (
            <option key={id} value={id}>
              {tr(label)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {tr("Месяц")}{" "}
        <select
          aria-label={tr("Месяц")}
          value={month}
          onChange={(e) => change(e.target.value, stage)}
        >
          <option value="">{tr("Все месяцы")}</option>
          {months.map((m) => (
            <option key={m} value={m}>
              {dateLabel(m + "-01", "monthYear")}
            </option>
          ))}
        </select>
      </label>
      <label>
        {tr("Этап")}{" "}
        <select
          aria-label={tr("Этап")}
          value={stage}
          onChange={(e) => change(month, e.target.value)}
        >
          <option value="">{tr("Все этапы")}</option>
          {stages.map(([v, l]) => (
            <option key={v} value={v}>
              {tr(l)}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
