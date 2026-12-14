import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session-token";

// Quick cookie-only check before a page renders. Pages still call requireUser() to check the database.
export async function proxy(request: NextRequest) {
  // Public pages: signing in and accepting an invitation.
  if (["/login", "/register"].includes(request.nextUrl.pathname)) return NextResponse.next();

  const userId = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!userId) return NextResponse.redirect(new URL("/login", request.url));

  return NextResponse.next();
}

export const config = {
  // Every page. API routes and static files are excluded.
  matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)"],
};
