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
 * Nothing here returns mock values. When the API refuses (most commonly because
 * analytics has not been enabled for the project yet, which the API reports as
 * `web_analytics_not_enabled`) the reason is passed back to the page so it can
 * say so instead of drawing an empty dashboard that looks like real zeroes.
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
  apiError: string | null;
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
  const raw = row[dimension] ?? row.timestamp ?? row.groupId ?? "";
  const text = String(raw);
  if (!text) return "(not set)";
  // Time buckets come back as an ISO timestamp; show the date part only.
  const iso = text.match(/^(\d{4}-\d{2}-\d{2})T/);
  return iso ? iso[1] : text;
}

type ApiResult = { data: unknown[] | Record<string, unknown> | null; error: string | null };

async function query(
  path: "visits/count" | "visits/aggregate",
  params: Record<string, string>,
): Promise<ApiResult> {
  const token = process.env.VERCEL_ACCESS_TOKEN;
  const projectId = process.env.VERCEL_PROJECT_ID;
  if (!token || !projectId) return { data: null, error: "not_configured" };

  const search = new URLSearchParams({ projectId, ...params });
  const teamId = process.env.VERCEL_TEAM_ID;
  if (teamId) search.set("teamId", teamId);

  try {
    const res = await fetch(`${API}/${path}?${search.toString()}`, {
      headers: { authorization: `Bearer ${token}` },
      // Short cache: fresh enough to be useful, cheap enough to be safe.
      next: { revalidate: 60 },
    });
    const body = (await res.json().catch(() => null)) as
      | { data?: unknown; error?: { code?: string; message?: string } }
      | null;
    if (!res.ok) {
      const code = body?.error?.code ?? `http_${res.status}`;
      return { data: null, error: code };
    }
    return { data: (body?.data ?? null) as Record<string, unknown> | unknown[] | null, error: null };
  } catch {
    return { data: null, error: "network_error" };
  }
}

/** Aggregate rows for one dimension. `by` is a time granularity or a dimension name. */
async function breakdown(by: string, since: Date, until: Date, limit = 8): Promise<{ rows: Row[]; error: string | null }> {
  // The API documents `by` as an array; send a JSON array and fall back to the
  // bare value if the deployment rejects that form.
  let error: string | null = null;
  for (const byParam of [`["${by}"]`, by]) {
    const { data, error: err } = await query("visits/aggregate", {
      by: byParam,
      since: since.toISOString(),
      until: until.toISOString(),
      limit: String(limit),
    });
    if (err) { error = err; continue; }
    if (Array.isArray(data)) {
      return {
        rows: data.map((row) => {
          const r = row as Record<string, unknown>;
          return { key: keyOf(r, by), pageviews: num(r.pageviews), visitors: num(r.visitors) };
        }),
        error: null,
      };
    }
  }
  return { rows: [], error };
}

async function count(since: Date, until: Date): Promise<{ totals: { pageviews: number; visitors: number }; error: string | null }> {
  const { data, error } = await query("visits/count", {
    since: since.toISOString(),
    until: until.toISOString(),
  });
  const d = (data ?? {}) as Record<string, unknown>;
  return {
    totals: { pageviews: num(d.pageviews), visitors: num(d.visitors) },
    error,
  };
}

export async function getAnalyticsSnapshot(days = 30): Promise<AnalyticsSnapshot | null> {
  if (!analyticsConfigured()) return null;

  const now = new Date();
  // Vercel snaps each range to whole days and treats `until` as exclusive, so
  // asking for "up to now" silently drops today. Extend one day past today.
  const until = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const since = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);

  const [totals, today, daily, countries, referrers, pages, devices, browsers] =
    await Promise.all([
      count(since, until),
      count(startOfToday, until),
      breakdown("day", since, until, 90),
      breakdown("country", since, until, 8),
      breakdown("referrerHostname", since, until, 8),
      breakdown("requestPath", since, until, 8),
      breakdown("deviceType", since, until, 5),
      breakdown("browserName", since, until, 5),
    ]);

  const apiError =
    totals.error ?? today.error ?? daily.error ?? countries.error ??
    referrers.error ?? pages.error ?? devices.error ?? browsers.error ?? null;

  return {
    totals: totals.totals,
    today: today.totals,
    daily: daily.rows,
    countries: countries.rows,
    referrers: referrers.rows,
    pages: pages.rows,
    devices: devices.rows,
    browsers: browsers.rows,
    days,
    apiError,
  };
}
