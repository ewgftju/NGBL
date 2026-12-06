import { i18n, languageAlternates } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/routing";
import { notFound } from "next/navigation";
import { stories } from "@/lib/news";
import { StoryPage } from "@/components/News";
type Props = { params: Promise<{ id: string; lang: Locale }> };
export const generateStaticParams = () => stories.map(({ id }) => ({ id }));
export async function generateMetadata({ params }: Props) {
  const { id, lang } = await params;
  const { tr } = i18n(lang);
  return {
    title: tr(stories.find((s) => s.id === id)?.title ?? "Новость"),
    alternates: languageAlternates(lang, "/news/" + id),
  };
}
export default async function Page({ params }: Props) {
  const { id } = await params;
  const story = stories.find((s) => s.id === id);
  if (!story) notFound();
  return <StoryPage story={story} />;
}
