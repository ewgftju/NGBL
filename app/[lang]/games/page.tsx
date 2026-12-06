import { translatedMetadata, type PageLanguage, i18n } from "@/lib/i18n";
import { redirect } from "next/navigation";
import { Calendar } from "@/components/Calendar";
export const generateMetadata = translatedMetadata("/games", "Расписание игр");
type Filters = {
  division?: string;
  month?: string;
  stage?: string;
  cup?: string;
};
export default async function Page({
  params,
  searchParams,
}: {
  params: PageLanguage["params"];
  searchParams: Promise<Filters>;
}) {
  const { lang } = await params;
  const { cup, division, month, stage } = await searchParams;
  if (cup !== undefined) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries({ division, month, stage })) {
      if (value) query.set(key, value);
    }
    redirect(i18n(lang).url("/games" + (query.size ? "?" + query : "")));
  }
  return (
    <Calendar lang={lang} division={division} month={month} stage={stage} />
  );
}
