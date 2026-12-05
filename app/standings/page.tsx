import { redirect } from "next/navigation";
import { sundayId } from "@/lib/tournaments";
export default function Standings() {
  redirect("/results/" + sundayId + "?division=senior#table");
}
