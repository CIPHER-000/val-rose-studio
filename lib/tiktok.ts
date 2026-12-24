import { profile } from "./gallery";

/**
 * Live TikTok stats.
 *
 * TikTok serves a WAF challenge page to ordinary server-side requests, but the profile
 * HTML comes through normally when the request looks like a mobile Safari browser. The
 * counts live in the page's hydration JSON, so they can be read straight out of the
 * response with a regex and no API key.
 *
 * The result is cached by Next's data cache (see REVALIDATE_SECONDS), so the numbers on
 * the site refresh on their own without a rebuild or a deploy. If TikTok ever changes
 * the markup or blocks the request, we fall back to the last known good values rather
 * than showing nothing.
 */

const HANDLE = "valrose.studio0";
const REVALIDATE_SECONDS = 6 * 60 * 60; // refresh at most four times a day

const MOBILE_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 " +
  "(KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

export type TikTokStats = {
  followers: number;
  likes: number;
  videos: number;
  /** where these numbers came from on this render */
  source: "tiktok" | "fallback";
  /** ISO date the numbers were read, or the date of the last known good fallback */
  fetchedAt: string;
};

/** Last verified values, used only if the live read fails. */
const FALLBACK: TikTokStats = {
  followers: 1833,
  likes: 19900,
  videos: 23,
  source: "fallback",
  fetchedAt: "2026-11-23",
};

export function formatCount(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(n);
}

function readNumber(html: string, key: string): number {
  const m = html.match(new RegExp(`"${key}":(\\d+)`));
  return m ? Number(m[1]) : NaN;
}

export async function getTikTokStats(): Promise<TikTokStats> {
  try {
    const res = await fetch(`https://www.tiktok.com/@${HANDLE}?lang=en`, {
      headers: {
        "user-agent": MOBILE_UA,
        "accept-language": "en-US,en;q=0.9",
        accept: "text/html,application/xhtml+xml",
      },
      next: { revalidate: REVALIDATE_SECONDS, tags: ["tiktok-stats"] },
      signal: AbortSignal.timeout(9000),
    });

    if (!res.ok) return FALLBACK;

    const html = await res.text();
    const followers = readNumber(html, "followerCount");
    const likes = readNumber(html, "heartCount");
    const videos = readNumber(html, "videoCount");

    // A challenge page has no counts, so this also guards against a silent block.
    if (!Number.isFinite(followers) || !Number.isFinite(likes) || followers <= 0) {
      return FALLBACK;
    }

    return {
      followers,
      likes,
      videos: Number.isFinite(videos) ? videos : FALLBACK.videos,
      source: "tiktok",
      fetchedAt: new Date().toISOString().slice(0, 10),
    };
  } catch {
    return FALLBACK;
  }
}

/** Convenience shape for components that just want display strings. */
export async function getTikTokDisplay() {
  const stats = await getTikTokStats();
  return {
    followers: formatCount(stats.followers),
    likes: formatCount(stats.likes),
    handle: profile.handle,
    source: stats.source,
    fetchedAt: stats.fetchedAt,
  };
}
