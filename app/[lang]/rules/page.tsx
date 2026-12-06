import { permanentRedirect } from "next/navigation";
import { i18n, type PageLanguage } from "@/lib/i18n";
export default async function Page({ params }: PageLanguage) {
  permanentRedirect(i18n((await params).lang).url("/regulations"));
}
