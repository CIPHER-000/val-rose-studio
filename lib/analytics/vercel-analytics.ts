import "server-only";

/**
 * Server-side reader for Vercel Web Analytics.
 *
 * The browser package (@vercel/analytics) only *sends* page views — it cannot
 * read them back. Historical data is only available through Vercel's query API,
 * which needs a bearer token. That token must never reach the client, so every
 * call here happens inside a React Server Component and the result is rendered
 * on the server.
 *
 * Docs: https://vercel.com/docs/analytics/web-analytics-api
 *
 * Nothing in this module returns mock values. If Vercel is not reachable or not
 * configured, callers get `null`/empty arrays and the page says so.
 */

const API = "https://api.vercel.com/v1/query/web-analytics";

export type Row = { key: string; pageviews: number; visitors: number };

export type AnalyticsSnapshot = {
  totals: { pageviews: number; visitors: number };
  today: { pageviews: number; visitors: number };
  daily: Row[];
  countries: Row[];
  referrers: Row[];
  pages: Row[];
  devices: Row[];
  browsers: Row[];
  days: number;
};

export function analyticsConfigured(): boolean {
  return Boolean(process.env.VERCEL_ACCESS_TOKEN && process.env.VERCEL_PROJECT_ID);
}

function num(value: unknown): number {
  if (typeof value === "number") return value;
  if (value && typeof value === "object") {
    const v = value as Record<string, unknown>;
    for (const k of ["value", "count", "total"]) {
      if (typeof v[k] === "number") return v[k] as number;
    }
  }
  return 0;
}

function keyOf(row: Record<string, unknown>, dimension: string): string {
  const raw = row[dimension] ?? row.groupId ?? "";
  const text = String(raw);
  return text.length > 0 ? text : "(not set)";
}

async function query(
  path: "visits/count" | "visits/aggregate",
  params: Record<string, string>,
): Promise<Record<string, unknown> | null> {
  const token = process.env.VERCEL_ACCESS_TOKEN;
  const projectId = process.env.VERCEL_PROJECT_ID;
  if (!token || !projectId) return null;

  const search = new URLSearchParams({ projectId, ...params });
  const teamId = process.env.VERCEL_TEAM_ID;
  if (teamId) search.set("teamId", teamId);

  try {
    const res = await fetch(`${API}/${path}?${search.toString()}`, {
      headers: { authorization: `Bearer ${token}` },
      // Short cache: fresh enough to be useful, cheap enough to be safe.
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** Aggregate rows for one dimension. `by` accepts a time granularity or a dimension name. */
async function breakdown(
  by: string,
  since: Date,
  until: Date,
  limit = 8,
): Promise<Row[]> {
  // The API documents `by` as an array; send a JSON array and fall back to the
  // bare value if the deployment rejects that form.
  for (const byParam of [`["${by}"]`, by]) {
    const json = await query("visits/aggregate", {
      by: byParam,
      since: since.toISOString(),
      until: until.toISOString(),
      limit: String(limit),
    });
    const data = json?.data;
    if (Array.isArray(data) && data.length > 0) {
      return data.map((row) => {
        const r = row as Record<string, unknown>;
        return {
          key: keyOf(r, by),
          pageviews: num(r.pageviews),
          visitors: num(r.visitors),
        };
      });
    }
    if (Array.isArray(data)) return [];
  }
  return [];
}

async function count(since: Date, until: Date) {
  const json = await query("visits/count", {
    since: since.toISOString(),
    until: until.toISOString(),
  });
  const data = (json?.data ?? {}) as Record<string, unknown>;
  return { pageviews: num(data.pageviews), visitors: num(data.visitors) };
}

export async function getAnalyticsSnapshot(days = 30): Promise<AnalyticsSnapshot | null> {
  if (!analyticsConfigured()) return null;

  const now = new Date();
  const since = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);

  const [totals, today, daily, countries, referrers, pages, devices, browsers] =
    await Promise.all([
      count(since, now),
      count(startOfToday, now),
      breakdown("day", since, now, 90),
      breakdown("country", since, now, 8),
      breakdown("referrerHostname", since, now, 8),
      breakdown("requestPath", since, now, 8),
      breakdown("deviceType", since, now, 5),
      breakdown("browserName", since, now, 5),
    ]);

  // Vercel's reporting window differs per plan (1 month on Hobby); an empty
  // response means "no data yet", which the page states plainly.
  return { totals, today, daily, countries, referrers, pages, devices, browsers, days };
}
