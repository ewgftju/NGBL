import { createHash, timingSafeEqual } from "node:crypto";
import { hasStore, totals } from "@/lib/analytics-store";
import { sameOrigin } from "@/lib/request-origin";
export const runtime = "nodejs";
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response(null, { status: 403 });
  const key = process.env.NGBL_ORGANIZER_KEY;
  if (!key || !hasStore()) return new Response(null, { status: 503 });
  if (Number(req.headers.get("content-length")) > 500)
    return new Response(null, { status: 413 });
  const body = await req.json().catch(() => null);
  const input = body?.key;
  if (
    typeof input !== "string" ||
    input.length > 200 ||
    !timingSafeEqual(
      createHash("sha256").update(input).digest(),
      createHash("sha256").update(key).digest(),
    )
  )
    return new Response(null, { status: 401 });
  if (![1, 7, 30].includes(body.days))
    return new Response(null, { status: 400 });
  try {
    return Response.json(await totals(body.days), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return new Response(null, { status: 503 });
  }
}
