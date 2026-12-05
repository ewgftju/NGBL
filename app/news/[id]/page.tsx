import { notFound } from "next/navigation";
import { stories } from "@/lib/news";
import { StoryPage } from "@/components/News";
type Props = { params: Promise<{ id: string }> };
export const generateStaticParams = () => stories.map(({ id }) => ({ id }));
export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  return { title: stories.find((s) => s.id === id)?.title ?? "Новость" };
}
export default async function Page({ params }: Props) {
  const { id } = await params;
  const story = stories.find((s) => s.id === id);
  if (!story) notFound();
  return <StoryPage story={story} />;
}
