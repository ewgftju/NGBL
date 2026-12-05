import { redirect } from "next/navigation";
import { Calendar } from "@/components/Calendar";
export const metadata = { title: "Расписание игр" };
type Filters = {
  division?: string;
  month?: string;
  stage?: string;
  cup?: string;
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Filters>;
}) {
  const { cup, division, month, stage } = await searchParams;
  if (cup !== undefined) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries({ division, month, stage })) {
      if (value) query.set(key, value);
    }
    redirect("/games" + (query.size ? "?" + query : ""));
  }
  return <Calendar division={division} month={month} stage={stage} />;
}
