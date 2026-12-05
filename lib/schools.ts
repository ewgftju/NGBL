import type { Division } from "./league";

interface SchoolDivision {
  confirmed: string[];
  openPlace?: string;
  reserves: string[];
}

export const schools: Record<Division, SchoolDivision> = {
  junior: {
    confirmed: [
      "ФИШ (Farabi International School)",
      "Школа Senim",
      "ДЮСШ",
      "Binom Zhayik",
      "Binom Konayev",
    ],
    openPlace: "Шестое место ожидает подтверждения",
    reserves: ["Binom Caspiy", "Школа №52", "Школа-интернат"],
  },
  senior: {
    confirmed: [
      "Школа им. Ы. Алтынсарина (Курсай)",
      "Школа №19",
      "ФИШ (Farabi International School)",
      "Школа Senim",
      "Binom Zhayik",
      "Binom Konayev",
    ],
    reserves: [
      "Школа «Достык» — участие в резерве подтверждено",
      "Школа №12 — комплектует состав",
    ],
  },
};
