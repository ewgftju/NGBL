# NGBL parent FAQ pilot

The public site does not expose this feature. Deployed access is limited to the
Vercel Preview deployment of `pilot/parent-faq`. Keep Vercel Authentication
enabled and do not create a public sharing link or a protection bypass.

- Preview: open `/kk/assistant` or `/ru/assistant`.
- With no credential, the five sample questions use fixed, labeled demo answers
  and make no OpenAI calls.
- To enable free-text pilot questions, create a dedicated OpenAI project key
  in Sh4dow, restricted to writing Responses. Add it directly in Vercel as a
  Sensitive Environment Variable, `NGBL_OPENAI_API_KEY`, for **Preview** and
  **only** branch `pilot/parent-faq`. Redeploy the preview after saving.
  Never send the key in chat, commit it or put it in a NEXT_PUBLIC variable.
- Local UI: `NGBL_FAQ_LOCAL=1 npm run dev`. Leave the key unset for demo mode.
- Offline tests: `node --test tests/parent-faq.test.mjs` (Node 24).
- Live pilot: try the five examples in both languages. Compare the cited pages;
  verify that unknown pairs and unresolved rankings do not get invented.
  Check Sh4dow Usage after these calls. No public rollout or spend ceiling is
  implied by the pilot. An authenticated tester can send additional requests.
- Disable live requests by removing the branch key and redeploying. Revoke
  the pilot key in OpenAI if immediate cutoff is needed or after the test.
