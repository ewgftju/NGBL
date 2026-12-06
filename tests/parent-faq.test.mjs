import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith(".") && !/\.(?:ts|mjs)$/.test(specifier) && context.parentURL) {
      const url = new URL(specifier + ".ts", context.parentURL);
      if (existsSync(url)) return next(url.href, context);
    }
    return next(specifier, context);
  },
});
const { serveParentFaq } = await import("../lib/parent-faq-api.ts");
const { faqAnswer } = await import("../lib/parent-faq.ts");
const { faqPilot } = await import("../lib/parent-faq-env.ts");
const url = "https://preview.example.com/api/parent-faq";
const request = (question = "Қай зал?", origin = new URL(url).origin) => new Request(url, {
  method: "POST", headers: { origin, "content-type": "application/json" },
  body: JSON.stringify({ question, lang: "ru" }),
});
const blockedCall = () => assert.fail("should not contact OpenAI");
function output(topic, lang) {
  return Response.json({ status: "completed", output: [{ type: "message", content: [{
    type: "output_text", text: JSON.stringify({ topic, lang }),
  }] }] });
}

test("the host environment and exact preview branch are both mandatory on Vercel", () => {
  const env = { VERCEL: "1", VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "pilot/parent-faq" };
  assert.equal(faqPilot(env), true);
  assert.equal(faqPilot({ ...env, VERCEL_ENV: "production" }), false);
  assert.equal(faqPilot({ ...env, VERCEL_GIT_COMMIT_REF: "main" }), false);
  assert.equal(faqPilot({ ...env, VERCEL_GIT_COMMIT_REF: "" }), false);
  assert.equal(faqPilot({ NODE_ENV: "production", NGBL_FAQ_LOCAL: "1" }), false);
});

test("disabled, cross-origin, oversized and unconfigured requests never contact OpenAI", async () => {
  assert.equal((await serveParentFaq(request(), false, "test", blockedCall)).status, 404);
  assert.equal((await serveParentFaq(request("hi", "https://other.example"), true, "test", blockedCall)).status, 403);
  assert.equal((await serveParentFaq(request("a".repeat(250)), true, "test", blockedCall)).status, 400);
  assert.equal((await serveParentFaq(request("a".repeat(2048)), true, "test", blockedCall)).status, 400);
  assert.equal((await serveParentFaq(request(), true, undefined, blockedCall)).status, 503);
});

test("verified content and local links, including missing data in the pilot snapshot", () => {
  assert.match(faqAnswer("junior_hall", "ru").text, /верхнем этаже/);
  assert.match(faqAnswer("senior_score", "kk").text, /турнир кестесіне/);
  assert.match(faqAnswer("junior_score", "ru").source.href, /#clause-3-2-1$/);
  assert.match(faqAnswer("first_pair", "ru").text, /пока не опубликованы/);
  assert.match(faqAnswer("tie", "ru").text, /Оргкомитет/);
  assert.equal(faqAnswer("unknown", "ru").source, null);
});

test("one bounded provider request; language follows the question, not the UI", async () => {
  let calls = 0;
  const res = await serveParentFaq(request(), true, "test", async (target, init) => {
    calls++;
    assert.equal(target, "https://api.openai.com/v1/responses");
    assert.equal(init.headers.Authorization, "Bearer test");
    const body = JSON.parse(init.body);
    assert.equal(body.max_output_tokens, 64);
    assert.equal(body.store, false);
    assert.equal(body.text.format.strict, true);
    return output("junior_hall", "kk");
  });
  assert.equal(res.status, 200);
  assert.equal(calls, 1);
  const answer = await res.json();
  assert.match(answer.text, /кіші залда/);
  assert.match(answer.source.href, /^\/kk\/games\//);
});

test("unexpected provider output is not rendered; rate limits are not retried", async () => {
  assert.equal((await serveParentFaq(request(), true, "test", async () => output("wrong", "ru"))).status, 502);
  let calls = 0;
  const res = await serveParentFaq(request(), true, "test", async () => {
    calls++;
    return new Response(null, { status: 429 });
  });
  assert.equal(res.status, 429);
  assert.equal(calls, 1);
});
