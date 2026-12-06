// Even a misconfigured production key must not activate the pilot.
export function faqPilot(env = process.env) {
  return env.VERCEL === "1"
    ? env.VERCEL_ENV === "preview" && env.VERCEL_GIT_COMMIT_REF === "pilot/parent-faq"
    : env.NODE_ENV === "development" && env.NGBL_FAQ_LOCAL === "1";
}
