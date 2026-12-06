import { translatedMetadata } from "@/lib/i18n";
import { NewsList } from "@/components/News";
export const generateMetadata = translatedMetadata("/news", "Новости лиги");
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ division?: string }>;
}) {
  const d = (await searchParams).division;
  return <NewsList division={d === "junior" || d === "senior" ? d : ""} />;
}
