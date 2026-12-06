import { serveParentFaq } from "@/lib/parent-faq-api";
import { faqPilot } from "@/lib/parent-faq-env";

export const runtime = "nodejs";
export const maxDuration = 15;
export const POST = (request: Request) =>
  serveParentFaq(request, faqPilot(), process.env.NGBL_OPENAI_API_KEY);
