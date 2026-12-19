import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  // Supabase falls back to the Site URL when a redirect isn't allow-listed,
  // which lands the email link on "/?code=…". Send it to the callback instead.
  if (request.nextUrl.pathname === "/") {
    const code = request.nextUrl.searchParams.get("code");
    if (!code) return NextResponse.next();
    const url = new URL("/auth/callback", request.url);
    url.searchParams.set("code", code);
    url.searchParams.set("next", "/magazine/me?welcome=1");
    return NextResponse.redirect(url);
  }
  return updateSession(request);
}

export const config = {
  // Only routes that need a session. Public pages stay static and fast.
  matcher: ["/", "/magazine/write/:path*", "/magazine/me/:path*", "/magazine/review/:path*", "/auth/:path*", "/account/:path*", "/admin/:path*"],
};
