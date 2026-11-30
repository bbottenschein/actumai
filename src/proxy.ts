import { NextResponse, type NextRequest } from "next/server";
import { isValidSession, SESSION_COOKIE } from "@/lib/auth/token";

/** Vorab-Prüfung des Demo-Zugangs. Seiten und Actions prüfen zusätzlich selbst. */
export async function proxy(request: NextRequest) {
  const ok = await isValidSession(
    request.cookies.get(SESSION_COOKIE)?.value,
    process.env.DEMO_PASSWORD ?? "",
  );
  if (ok) {
    const response = NextResponse.next();
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  const next = request.nextUrl.pathname + request.nextUrl.search;
  if (next !== "/") url.searchParams.set("next", next);
  return NextResponse.redirect(url);
}

export const config = {
  // Alles außer Login, statischen Dateien und Icons.
  matcher: ["/((?!login|_next/static|_next/image|favicon.ico|icon.svg|.*\\.(?:png|svg|ico|webp)$).*)"],
};
