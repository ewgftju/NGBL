import { Calendar } from "@/components/Calendar";
export const metadata = { title: "Расписание игр" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ cup?: string; month?: string; stage?: string }>;
}) {
  return <Calendar {...await searchParams} />;
}
