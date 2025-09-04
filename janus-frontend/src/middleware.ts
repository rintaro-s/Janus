import type { NextRequest } from "next/server";

import { handleMiddleware } from "@/app/lib/auth0";

export async function middleware(request: NextRequest) {
  return await handleMiddleware(request as any);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, sitemap.xml, robots.txt (metadata files)
     */
  // protect only server and invite routes; avoid global redirects
  "/servers",
  "/servers/:path*",
  "/invite/:path*",
  ],
};