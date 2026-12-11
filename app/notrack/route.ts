import { NextResponse } from "next/server";

/**
 * One-visit opt-out: sets the cookie that tells the analytics component to stop
 * reporting from this browser, then sends the visitor back to the page they
 * came from. Used by the admin when checking their own site on a phone.
 */
export function GET() {
  const res = NextResponse.redirect(new URL("/", process.env.NEXT_PUBLIC_SITE_URL ?? "https://val-rose-studio.vercel.app"));
  res.cookies.set("vr_notrack", "1", {
    path: "/",
    maxAge: 60 * 60 * 24 * 730,
    sameSite: "lax",
    httpOnly: false,
  });
  return res;
}
