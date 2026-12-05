import Home from "@/components/Home";
import { atyrauStamp } from "@/lib/tournaments";
export const revalidate = 300;
export default function Page() {
  return <Home stamp={atyrauStamp()} />;
}
