import type { Metadata } from "next";
import {
  analyticsConfigured,
  getAnalyticsSnapshot,
  type Row,
} from "@/lib/analytics/vercel-analytics";

/**
 * Private analytics view. The route is protected by the same basic-auth
 * middleware as /crm, and every number below comes from Vercel's query API at
 * request time. There is no mock data anywhere on this page: if the API is not
 * configured or returns nothing, the page says exactly that.
 */

export const metadata: Metadata = {
  title: "Analytics",
  robots: { index: false, follow: false },
};

// Analytics must be read per request, never baked into the static build.
export const dynamic = "force-dynamic";

const number = (n: number) => n.toLocaleString("en-GB");

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="border border-[var(--line)] bg-[var(--shell)] p-6">
      <p className="text-[10px] uppercase tracking-[0.22em] text-[var(--muted)]">{label}</p>
      <p className="mt-3 font-display text-4xl leading-none text-[var(--ink)]">{value}</p>
      {hint ? <p className="mt-2 text-xs text-[var(--muted)]">{hint}</p> : null}
    </div>
  );
}

function Bar({ value, max }: { value: number; max: number }) {
  const width = max > 0 ? Math.max(2, Math.round((value / max) * 100)) : 0;
  return (
    <div className="h-1.5 w-full bg-[var(--panel)]">
      <div className="h-1.5 bg-[var(--accent)]" style={{ width: `${width}%` }} />
    </div>
  );
}

function Table({
  title,
  note,
  rows,
  labelHeading,
}: {
  title: string;
  note?: string;
  rows: Row[];
  labelHeading: string;
}) {
  const max = rows.reduce((m, r) => Math.max(m, r.pageviews), 0);
  return (
    <section className="border border-[var(--line)] bg-[var(--shell)] p-6">
      <header className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className="font-display text-lg text-[var(--ink)]">{title}</h2>
        {note ? <span className="text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">{note}</span> : null}
      </header>
      {rows.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">No data recorded for this period yet.</p>
      ) : (
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">
              <th className="w-1/2 pb-2 text-left font-normal">{labelHeading}</th>
              <th className="pb-2 text-right font-normal">Views</th>
              <th className="pb-2 text-right font-normal">Visitors</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key} className="border-t border-[var(--line)]">
                <td className="py-2 pr-3">
                  <p className="truncate text-[var(--ink)]" title={row.key}>
                    {row.key}
                  </p>
                  <div className="mt-1 pr-4">
                    <Bar value={row.pageviews} max={max} />
                  </div>
                </td>
                <td className="py-2 text-right tabular-nums text-[var(--ink)]">{number(row.pageviews)}</td>
                <td className="py-2 text-right tabular-nums text-[var(--muted)]">{number(row.visitors)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default async function AnalyticsPage() {
  if (!analyticsConfigured()) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-24">
        <h1 className="font-display text-3xl text-[var(--ink)]">Analytics</h1>
        <p className="mt-6 text-sm leading-relaxed text-[var(--muted)]">
          This dashboard reads live data from the Vercel Web Analytics API. It is not
          configured on this deployment yet, so there is nothing to show — and no
          placeholder numbers will be invented to fill the space.
        </p>
        <div className="mt-8 border border-[var(--line)] bg-[var(--shell)] p-6 text-sm text-[var(--ink)]">
          <p className="font-medium">To switch it on, add two environment variables in Vercel:</p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-[var(--muted)]">
            <li>
              <code className="text-[var(--ink)]">VERCEL_ACCESS_TOKEN</code> — a read-only token
              from vercel.com/account/tokens
            </li>
            <li>
              <code className="text-[var(--ink)]">VERCEL_PROJECT_ID</code> — the project ID from
              Project Settings → General
            </li>
            <li>
              <code className="text-[var(--ink)]">VERCEL_TEAM_ID</code> — only if the project
              belongs to a team
            </li>
          </ul>
          <p className="mt-4 text-[var(--muted)]">
            Meanwhile, page views are already being collected and can be read in the Vercel
            dashboard under Project → Analytics.
          </p>
        </div>
      </main>
    );
  }

  const snapshot = await getAnalyticsSnapshot(30);

  if (!snapshot) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-24">
        <h1 className="font-display text-3xl text-[var(--ink)]">Analytics</h1>
        <p className="mt-6 text-sm text-[var(--muted)]">
          Vercel Analytics could not be reached for this request. The credentials are present but
          the query failed, so no figures are shown rather than stale or invented ones.
        </p>
      </main>
    );
  }

  const { totals, today, daily, countries, referrers, pages, devices, browsers, days, apiError } = snapshot;
  const busiest = daily.reduce((m, d) => Math.max(m, d.visitors), 0);

  if (apiError) {
    const message =
      apiError === "web_analytics_not_enabled"
        ? "Vercel confirms the credentials work, but Web Analytics is not enabled for this project yet. Enable it in the Vercel dashboard under Analytics, then reload this page."
        : apiError === "not_configured"
          ? "The analytics environment variables are missing on this deployment."
          : apiError.startsWith("http_401") || apiError.startsWith("http_403")
            ? "Vercel rejected the access token. It may have expired — replace VERCEL_ACCESS_TOKEN in the project settings."
            : `The analytics API returned an error (${apiError}). No figures are shown rather than stale or invented ones.`;

    return (
      <main className="mx-auto max-w-3xl px-6 py-24">
        <p className="text-[10px] uppercase tracking-[0.28em] text-[var(--muted)]">Val Rose Studio</p>
        <h1 className="mt-2 font-display text-3xl text-[var(--ink)]">Traffic analytics</h1>
        <div className="mt-8 border border-[var(--accent)]/40 bg-[var(--shell)] p-6">
          <p className="text-sm leading-relaxed text-[var(--ink)]">{message}</p>
          <p className="mt-4 text-xs text-[var(--muted)]">
            Collected page views are always readable in the Vercel dashboard under Project → Analytics.
          </p>
        </div>
      </main>
    );
  }


  return (
    <main className="mx-auto max-w-6xl px-6 py-20">
      <header className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--line)] pb-6">
        <div>
          <p className="text-[10px] uppercase tracking-[0.28em] text-[var(--muted)]">Val Rose Studio</p>
          <h1 className="mt-2 font-display text-4xl text-[var(--ink)]">Traffic analytics</h1>
        </div>
        <p className="text-xs text-[var(--muted)]">Last {days} days · Vercel Web Analytics</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Visitors" value={number(totals.visitors)} hint={`${days}-day total`} />
        <Stat label="Page views" value={number(totals.pageviews)} hint={`${days}-day total`} />
        <Stat label="Visitors today" value={number(today.visitors)} hint="since midnight" />
        <Stat label="Page views today" value={number(today.pageviews)} hint="since midnight" />
      </div>

      <section className="mt-10 border border-[var(--line)] bg-[var(--shell)] p-6">
        <header className="mb-4 flex items-baseline justify-between">
          <h2 className="font-display text-lg text-[var(--ink)]">Daily activity</h2>
          <span className="text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">Visitors</span>
        </header>
        {daily.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">No data recorded for this period yet.</p>
        ) : (
          <div className="flex h-40 items-end gap-1">
            {daily.map((day) => (
              <div
                key={day.key}
                className="group relative flex-1 bg-[var(--accent)]/70 hover:bg-[var(--accent)]"
                style={{ height: `${busiest > 0 ? Math.max(3, Math.round((day.visitors / busiest) * 100)) : 3}%` }}
                title={`${day.key}: ${number(day.visitors)} visitors · ${number(day.pageviews)} views`}
              />
            ))}
          </div>
        )}
        <p className="mt-4 text-xs text-[var(--muted)]">
          Bars show unique visitors per day; hover for the exact figures.
        </p>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Table title="Top pages" labelHeading="Page" rows={pages} />
        <Table title="Traffic sources" labelHeading="Referrer" rows={referrers} />
        <Table title="Countries" labelHeading="Country" rows={countries} />
        <Table title="Devices" labelHeading="Device" rows={devices} />
        <Table title="Browsers" labelHeading="Browser" rows={browsers} />
        <section className="border border-[var(--line)] bg-[var(--shell)] p-6">
          <h2 className="font-display text-lg text-[var(--ink)]">Collection</h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
            Page views are collected by the official Vercel Web Analytics script. It sets no
            cookies, stores no personal data, and records only the page path, referrer hostname,
            coarse location, device and browser. The Hobby plan keeps a one-month reporting
            window and 50,000 events per month.
          </p>
        </section>
      </div>
    </main>
  );
}
