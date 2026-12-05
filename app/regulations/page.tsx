import { Regulations, regulationsMetadata } from "@/components/Regulations";

export const metadata = regulationsMetadata("ru");
export default function Page() {
  return <Regulations lang="ru" />;
}
