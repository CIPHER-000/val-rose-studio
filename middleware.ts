import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * The outreach CRM and the private analytics dashboard are admin-only.
 * Everything else on the site stays public.
 * Credentials come from CRM_USER / CRM_PASS; if either is missing the routes are
 * closed rather than open, so a misconfigured deploy can never expose the data.
 */
const USER = process.env.CRM_USER ?? "";
const PASS = process.env.CRM_PASS ?? "";

function denied(status: number, body: string) {
  return new NextResponse(body, {
    status,
    headers: {
      "WWW-Authenticate": 'Basic realm="Valentina Rose Studio CRM", charset="UTF-8"',
      "Cache-Control": "no-store",
    },
  });
}

export function middleware(req: NextRequest) {
  if (!USER || !PASS) {
    return denied(503, "CRM access is not configured on this deployment.");
  }

  const header = req.headers.get("authorization") || "";
  const [scheme, encoded] = header.split(" ");
  if (scheme !== "Basic" || !encoded) {
    return denied(401, "Authentication required.");
  }

  let decoded = "";
  try {
    decoded = atob(encoded);
  } catch {
    return denied(401, "Authentication required.");
  }

  if (decoded !== `${USER}:${PASS}`) {
    return denied(401, "Authentication required.");
  }

  const res = NextResponse.next();
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

export const config = {
  matcher: ["/crm", "/crm/:path*", "/admin", "/admin/:path*"],
};
