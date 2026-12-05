import { NewsList } from "@/components/News";
export const metadata = { title: "Новости лиги" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ division?: string }>;
}) {
  const d = (await searchParams).division;
  return <NewsList division={d === "junior" || d === "senior" ? d : ""} />;
}
