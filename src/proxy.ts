import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Only routes that need a session. Public pages stay static and fast.
  matcher: ["/magazine/write/:path*", "/magazine/me/:path*", "/magazine/review/:path*", "/auth/:path*", "/account/:path*", "/admin/:path*"],
};
