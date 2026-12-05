import { increment, hasStore } from "@/lib/analytics-store";
import { eventNames, sources } from "@/lib/metrics";
export const runtime = "nodejs";
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (
    !origin ||
    origin !== new URL(req.url).origin ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return new Response(null, { status: 403 });
  if (Number(req.headers.get("content-length")) > 256)
    return new Response(null, { status: 413 });
  const body = await req.json().catch(() => null);
  if (
    !body ||
    !eventNames.includes(body.metric) ||
    !sources.includes(body.source)
  )
    return new Response(null, { status: 400 });
  if (!hasStore())
    return new Response(null, { status: process.env.VERCEL ? 503 : 204 });
  try {
    await increment(body.source, body.metric);
    return new Response(null, { status: 204 });
  } catch {
    console.error("NGBL analytics could not store an aggregate");
    return new Response(null, { status: 503 });
  }
}
