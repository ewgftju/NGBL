import "server-only";
import { get, put, BlobPreconditionFailedError } from "@vercel/blob";
import {
  emptyCounts,
  sources,
  eventNames,
  type Counts,
  type Metric,
  type Source,
} from "./metrics";
export const hasStore = () =>
  Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
function day(offset = 0, now = Date.now()) {
  return new Date(now + 5 * 3600000 - offset * 86400000)
    .toISOString()
    .slice(0, 10);
}
function pathname(date: string, source: Source) {
  return "ngbl/v1/" + date + "/" + source + ".json";
}
async function load(date: string, source: Source) {
  const result = await get(pathname(date, source), {
    access: "private",
    useCache: false,
  });
  if (!result || result.statusCode !== 200) return null;
  return {
    etag: result.blob.etag,
    values: (await new Response(result.stream).json()) as Counts[Source],
  };
}
export async function increment(source: Source, metric: Metric) {
  const date = day(),
    key = pathname(date, source);
  for (let attempt = 0; attempt < 6; attempt++) {
    const prior = await load(date, source);
    const values = prior?.values ?? emptyCounts()[source];
    values[metric]++;
    try {
      await put(key, JSON.stringify(values), {
        access: "private",
        contentType: "application/json",
        addRandomSuffix: false,
        ...(prior
          ? { ifMatch: prior.etag, allowOverwrite: true }
          : { allowOverwrite: false }),
      });
      return;
    } catch (error) {
      if (
        attempt === 5 ||
        (prior && !(error instanceof BlobPreconditionFailedError))
      )
        throw error;
      if (!prior && !(await load(date, source))) throw error;
      await new Promise((resolve) =>
        setTimeout(resolve, 20 + Math.random() * 60),
      );
    }
  }
}
export async function totals(days: number): Promise<Counts> {
  const result = emptyCounts();
  const { list } = await import("@vercel/blob");
  const now = Date.now();
  const first = day(days - 1, now),
    last = day(0, now);
  const months = new Set<string>();
  for (let offset = 0; offset < days; offset++) {
    months.add(day(offset, now).slice(0, 7));
  }
  const selected: { date: string; source: Source }[] = [];
  for (const month of months) {
    let cursor: string | undefined;
    do {
      const page = await list({
        prefix: "ngbl/v1/" + month,
        cursor,
        limit: 1000,
      });
      for (const { pathname: path } of page.blobs) {
        const match = /^ngbl\/v1\/(\d{4}-\d\d-\d\d)\/(\w+)\.json$/.exec(path);
        if (
          match &&
          match[1] >= first &&
          match[1] <= last &&
          sources.includes(match[2] as Source)
        )
          selected.push({ date: match[1], source: match[2] as Source });
      }
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
  }
  for (let i = 0; i < selected.length; i += 8) {
    await Promise.all(
      selected.slice(i, i + 8).map(async (entry) => {
        const data = await load(entry.date, entry.source);
        if (data)
          for (const e of eventNames)
            result[entry.source][e] += data.values[e] ?? 0;
      }),
    );
  }
  return result;
}
