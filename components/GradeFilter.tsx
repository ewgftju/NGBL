"use client";
import { useLanguage } from "@/components/Language";
import { divisions, type Division } from "@/lib/league";
export function GradeFilter({
  value,
  onChange,
  label,
  allowAll = true,
}: {
  value: Division | "";
  onChange: (d: Division | "") => void;
  label: string;
  allowAll?: boolean;
}) {
  const { tr } = useLanguage();
  return (
    <div className="pills" role="group" aria-label={label}>
      {(["", "junior", "senior"] as const)
        .filter((d) => allowAll || d)
        .map((d) => (
          <button
            key={d}
            aria-pressed={value === d}
            onClick={() => onChange(d)}
          >
            {d ? tr(divisions[d]) : tr("Все классы")}
          </button>
        ))}
    </div>
  );
}
