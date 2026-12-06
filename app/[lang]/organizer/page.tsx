import { translatedMetadata, type PageLanguage } from "@/lib/i18n";
import Organizer from "@/components/Organizer";
import { hasStore } from "@/lib/analytics-store";
export const dynamic = "force-dynamic";
export async function generateMetadata(props: PageLanguage) {
  return {
    ...(await translatedMetadata("/organizer", "Кабинет организатора")(props)),
    robots: { index: false, follow: false },
  };
}
export default function Page() {
  return <Organizer storedReports={hasStore()} />;
}
