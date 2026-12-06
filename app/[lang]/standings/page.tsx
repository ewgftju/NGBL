import { redirect } from "next/navigation";
import { sundayId } from "@/lib/tournaments";
import { i18n, type PageLanguage } from "@/lib/i18n";
export default async function Standings({ params }: PageLanguage) {
  redirect(
    i18n((await params).lang).url(
      "/results/" + sundayId + "?division=senior#table",
    ),
  );
}
