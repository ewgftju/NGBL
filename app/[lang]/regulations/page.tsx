import { Regulations, regulationsMetadata } from "@/components/Regulations";
import type { PageLanguage } from "@/lib/i18n";
export async function generateMetadata({ params }: PageLanguage) {
  return regulationsMetadata((await params).lang);
}
export default async function Page({ params }: PageLanguage) {
  return <Regulations lang={(await params).lang} />;
}
