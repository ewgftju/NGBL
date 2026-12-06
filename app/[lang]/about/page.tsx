import { translatedMetadata, type PageLanguage } from "@/lib/i18n";
import { Info } from "@/components/Info";
export const generateMetadata = translatedMetadata("/about", "О лиге");
export default async function Page({ params }: PageLanguage) {
  return <Info lang={(await params).lang} page="about" />;
}
