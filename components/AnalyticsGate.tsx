"use client";

import { Analytics } from "@vercel/analytics/next";

/**
 * Client wrapper so the analytics component can decide, in the browser,
 * whether a page view should be sent at all.
 *
 * Excluding your own traffic by IP is unreliable (phones change address
 * constantly, and Hobby has no IP blocklist), so the opt-out is a cookie
 * instead: visit /notrack once on a device and that browser never reports
 * again, regardless of network.
 *
 * Nothing else changes — the page renders identically either way.
 */

const OPT_OUT_COOKIE = "vr_notrack";

function optedOut(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie.split(";").some((c) => c.trim() === `${OPT_OUT_COOKIE}=1`);
}

export default function AnalyticsGate() {
  return (
    <Analytics
      beforeSend={(event) => {
        // ?notrack=1 is a one-visit opt-out link: set the cookie and drop this hit.
        try {
          const params = new URLSearchParams(window.location.search);
          if (params.get("notrack") === "1") {
            document.cookie = `${OPT_OUT_COOKIE}=1; path=/; max-age=${60 * 60 * 24 * 730}; samesite=lax`;
            return null;
          }
        } catch {
          // ignore malformed URLs
        }
        return optedOut() ? null : event;
      }}
    />
  );
}
