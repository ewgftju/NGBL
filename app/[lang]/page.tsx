import Home from "@/components/Home";
import { atyrauStamp } from "@/lib/tournaments";
export const revalidate = 300;
export default function Page() {
  const arenaMode =
    process.env.NGBL_ARENA_MODE === "schedule" ? "schedule" : "demo";
  return <Home stamp={atyrauStamp()} arenaMode={arenaMode} />;
}
