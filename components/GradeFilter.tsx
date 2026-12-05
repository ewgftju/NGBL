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
            {d ? divisions[d] : "Все классы"}
          </button>
        ))}
    </div>
  );
}
