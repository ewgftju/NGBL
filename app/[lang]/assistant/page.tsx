import { notFound } from "next/navigation";
import { faqPilot } from "@/lib/parent-faq-env";
import { examples, faqAnswer, sampleTopics } from "@/lib/parent-faq";
import { isLocale } from "@/lib/i18n/routing";
import ParentFaq from "@/components/ParentFaq";
import "./pilot.css";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function Page({ params }: PageProps<"/[lang]/assistant">) {
  const { lang } = await params;
  if (!faqPilot() || !isLocale(lang)) notFound();
  const samples = sampleTopics.map((topic) => ({
    question: examples[topic][lang],
    sample: faqAnswer(topic, lang),
  }));
  return <ParentFaq key={lang} lang={lang} live={Boolean(process.env.NGBL_OPENAI_API_KEY)} samples={samples} />;
}
