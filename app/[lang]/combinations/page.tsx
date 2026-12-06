import { translatedMetadata } from "@/lib/i18n";
import { connection } from "next/server";
import Playbook from "@/components/Playbook";
import "./playbook.css";

export const generateMetadata = translatedMetadata(
  "/combinations",
  "Комбинации",
  "Баскетбольные комбинации для 3–4 и 5–6 классов. Пошаговые розыгрыши на тактической доске и подсказки для тренировки.",
);
export default async function Page() {
  await connection();
  return <Playbook />;
}
