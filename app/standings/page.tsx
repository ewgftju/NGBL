import { redirect } from "next/navigation";
import { eightId } from "@/lib/tournaments";
export default function Standings() {
  redirect("/results/" + eightId + "#table");
}
