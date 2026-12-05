import Organizer from "@/components/Organizer";
import { hasStore } from "@/lib/analytics-store";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Кабинет организатора",
  robots: { index: false, follow: false },
};
export default function Page() {
  return <Organizer storedReports={hasStore()} />;
}
