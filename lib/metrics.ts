export const eventNames = [
  "schedule",
  "match",
  "route",
  "calendar",
  "hall_model",
  "hall_list",
  "academy",
] as const;
export const sources = ["instagram", "school", "direct", "other"] as const;
export type Metric = (typeof eventNames)[number];
export type Source = (typeof sources)[number];
export type Counts = Record<Source, Record<Metric, number>>;
export const sourceNames: Record<Source, string> = {
  instagram: "Instagram",
  school: "Школьные чаты",
  direct: "Прямые заходы",
  other: "Другие источники",
};
export function emptyCounts(): Counts {
  return Object.fromEntries(
    sources.map((s) => [s, Object.fromEntries(eventNames.map((e) => [e, 0]))]),
  ) as Counts;
}
export function sampleCounts(period: number) {
  const c = emptyCounts();
  const rows = [
    [120, 75, 20, 18, 16, 42, 20],
    [80, 55, 22, 13, 12, 27, 15],
    [40, 26, 6, 5, 8, 15, 8],
  ];
  rows.forEach((row, i) =>
    row.forEach((n, j) => {
      c[sources[i]][eventNames[j]] = Math.round(
        n * (period === 7 ? 1 : period === 1 ? 0.22 : 3.2),
      );
    }),
  );
  return c;
}
export function trafficSource(): Source {
  if (typeof window === "undefined") return "direct";
  let source: Source = "direct";
  try {
    const key = "ngbl-source",
      tag = new URLSearchParams(location.search)
        .get("utm_source")
        ?.toLowerCase();
    if (tag)
      source =
        tag === "instagram"
          ? "instagram"
          : ["school", "school_chat", "whatsapp", "school_chats"].includes(tag)
            ? "school"
            : "other";
    else {
      const saved = sessionStorage.getItem(key);
      if (sources.includes(saved as Source)) source = saved as Source;
      else if (document.referrer) {
        const ref = new URL(document.referrer);
        source = /(^|\.)instagram\.com$/.test(ref.hostname)
          ? "instagram"
          : ref.origin === location.origin
            ? "direct"
            : "other";
      }
    }
    sessionStorage.setItem(key, source);
  } catch {}
  return source;
}
export function record(metric: Metric) {
  if (typeof window === "undefined") return;
  const source = trafficSource();
  void fetch("/api/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ metric, source }),
    keepalive: true,
  }).catch(() => {});
}
