import { connection } from "next/server";
import Playbook from "@/components/Playbook";
import "./playbook.css";

export const metadata = {
  title: "Комбинации",
  description:
    "Баскетбольные комбинации для 3–4 и 5–6 классов. Пошаговые розыгрыши на тактической доске и подсказки для тренировки.",
};
export default async function Page() {
  await connection();
  return <Playbook />;
}
