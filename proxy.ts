import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";
import { isGridPath } from "./lib/gridPath";

const intl = createMiddleware(routing);

export default function proxy(request: NextRequest) {
  const response = intl(request);
  const { pathname } = request.nextUrl;
  // The shop's grid ("/affar"): the home page, its address kept. (Unless
  // it's being sent to the other language first)
  if (!isGridPath(pathname) || response.headers.has("location"))
    return response;
  const url = request.nextUrl.clone();
  url.pathname = pathname.startsWith("/sv/") ? "/sv" : "/en";
  return NextResponse.rewrite(url, { headers: response.headers });
}

export const config = {
  // Skip API routes, Sanity Studio, Next internals and static files
  matcher: ["/((?!api|studio|_next|_vercel|.*\\..*).*)"],
};
