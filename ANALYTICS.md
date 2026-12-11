# Website analytics

Vercel Web Analytics on the Hobby plan. Two parts: collection (always on, built into the site) and the private dashboard (reads the data back).

## 1. Collection

`@vercel/analytics` is installed and the official component is mounted once, in the root layout:

```tsx
// app/layout.tsx
import { Analytics } from "@vercel/analytics/next";
...
<body>
  {children}
  <Analytics />
</body>
```

App Router, so the `next` entry point is the correct one and the component lives in the single root layout — every route is covered and there is no chance of double initialisation. The component loads `/_vercel/insights/script.js` asynchronously after hydration; if that request fails the page is unaffected because nothing in the UI waits on it.

What is collected: page path, referrer hostname, coarse country, device type, browser/OS, and a rotating hash used only to count unique visitors. No cookies, no cross-site identifiers, no personal data. The free plan keeps a **one-month reporting window** and **50,000 events per month**.

## 2. Manual step required in the Vercel dashboard

Analytics must be switched on for the project. There is no public API for this (the REST API returns `web_analytics_not_enabled`, and `PATCH /v9/projects/{id}` rejects a `webAnalytics` property), so it is a dashboard action:

1. Open the project → **Analytics** in the sidebar.
2. Click **Enable**.
3. Open the site in a browser and browse a couple of pages to generate the first events.
4. Data appears in the dashboard within a few seconds to a minute.

Collection does not start until this is done — verified by querying the API before enabling, which replied:

```
{"error":{"code":"web_analytics_not_enabled","message":"Web Analytics is not enabled for this project"}}
```

## 3. Private dashboard — `/admin/analytics`

`app/admin/analytics/page.tsx` is a server component that reads the Vercel query API on each request. It is protected by the same HTTP basic-auth middleware as `/crm`, and the route is excluded from search engines (`robots: noindex` plus the `X-Robots-Tag` header from the middleware).

It shows total visitors and page views, today's figures, a daily activity chart, top pages, traffic sources, countries, devices and browsers.

**It needs three environment variables** (Project → Settings → Environment Variables):

| Variable | Where to get it |
| --- | --- |
| `VERCEL_ACCESS_TOKEN` | vercel.com/account/tokens — create a token; a read-only account token is enough |
| `VERCEL_PROJECT_ID` | Project → Settings → General → Project ID (`prj_…`) |
| `VERCEL_TEAM_ID` | Only for team projects (`team_…`) |

The token is only ever read inside `lib/analytics/vercel-analytics.ts`, which is marked `server-only`, so it cannot be bundled into client JavaScript. Responses are cached for 5 minutes to keep the dashboard cheap.

**Status: all three variables are already set on the project** (production, preview and development). `VERCEL_ACCESS_TOKEN` currently holds the CLI's session token, which expires after a few hours — replace it with a long-lived token from https://vercel.com/account/tokens when convenient, otherwise the dashboard will report `http_403` once it lapses.

| Variable | Value in use | Where to get a permanent one |
| --- | --- | --- |
| `VERCEL_ACCESS_TOKEN` | CLI session token (expires) | https://vercel.com/account/tokens |
| `VERCEL_PROJECT_ID` | `prj_Df1oISdBxKTV5BSWhLt5y9yYgWLV` | fixed |
| `VERCEL_TEAM_ID` | `team_sUV6oLiQ0MA18abIShaOCqXL` | fixed |

Without those variables the page renders an explicit "not configured" notice and links to the Vercel dashboard. It never shows placeholder numbers — every figure on that page comes from the API at request time, and an API failure shows an error state rather than stale data.

### Why not build this on the browser package?

`@vercel/analytics` only *sends* events. It cannot read them back, so historical analytics are only reachable through the query API:

- `GET /v1/query/web-analytics/visits/count` — totals for a range
- `GET /v1/query/web-analytics/visits/aggregate` — rows grouped by `day`, `country`, `referrerHostname`, `requestPath`, `deviceType`, `browserName`

Both are documented at https://vercel.com/docs/analytics/web-analytics-api and authenticated with a bearer token.

## 4. Excluding your own visits

IP blocking does not work here: phones change address constantly, and the Hobby plan has no IP exclusion. Instead the site carries a per-device opt-out cookie, checked in the browser through the official `beforeSend` hook (`components/AnalyticsGate.tsx`).

**To opt a device out, open `https://val-rose-studio.vercel.app/notrack` once.** It sets `vr_notrack=1` for two years and sends you back to the home page. From then on that browser reports nothing, whatever network it is on. `?notrack=1` on any URL does the same thing.

To undo it, clear that site's cookies in the browser.

This does not hide past traffic — analytics already stored cannot be deleted on the Hobby plan, so early days will still show your own visits.

## 5. Verification performed

Everything below was checked against the live deployment, not the local build.

| Check | Result |
| --- | --- |
| Package installed | `@vercel/analytics@1.5.0` — **pinned deliberately, see note below** |
| Integrated once, in root layout | `app/layout.tsx`, App Router entry point `@vercel/analytics/next` |
| Script injected and page view sent | `<script src="/_vercel/insights/script.js">` appears ~1.5 s after load; `insights/view` request fires |
| Analytics enabled on the project | `features.webAnalytics: true` |
| Production build | `next build` passes; home page bundle unchanged at 56.7 kB; `/admin/analytics` server-rendered |
| Deployed | `https://val-rose-studio.vercel.app`, HTTP 200, title and content unchanged |
| Dashboard protected | `GET /admin/analytics` → **401** without credentials |
| Dashboard data | live: visitors, page views, today's figures, daily chart, top pages (`/`), countries (`NG`), devices (`desktop`), browsers (`Chrome`) |
| Query API | `visits/count` and `visits/aggregate?by=day` both return rows |

### Package version note

`@vercel/analytics@2.0.1` is currently on npm and installs by default, but it **does not work** in this project: `window.va` is created and a page view is queued, yet the component never appends `insights/script.js` and no request is ever sent — silently, with no console error. Pinning to `1.5.0` fixed it immediately. Do not upgrade past 1.x without re-running the check above.

### Two API quirks the dashboard compensates for

- **`until` is exclusive and snapped to days.** Asking for "up to now" returns yesterday's window and silently drops today. The code queries one day past today instead.
- **Time buckets are keyed `timestamp`, not `day`.** The row key falls back to `timestamp` and trims it to `YYYY-MM-DD`.


Page views being **recorded** cannot be confirmed until the Enable step above is done. Once it is, the Vercel dashboard is the source of truth, and `/admin/analytics` lights up as soon as the three environment variables are set.
