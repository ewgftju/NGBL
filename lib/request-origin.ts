export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const internal = new URL(request.url);
  if (origin === internal.origin) return true;
  const host = request.headers.get("host");
  const protocol =
    request.headers.get("x-forwarded-proto")?.split(",")[0].trim() ??
    internal.protocol.slice(0, -1);
  return Boolean(
    host &&
      (protocol === "http" || protocol === "https") &&
      origin === protocol + "://" + host,
  );
}
