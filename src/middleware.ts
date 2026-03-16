import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const publicRoutes = ["/", "/login", "/registro", "/denuncia"];
const adminRoutes = ["/admin"];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow public routes
  if (publicRoutes.some((route) => pathname === route || pathname.startsWith(route + "/"))) {
    return NextResponse.next();
  }

  // Allow static files and auth API
  if (
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/_next") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // Check for session token (NextAuth JWT cookie)
  const sessionToken =
    request.cookies.get("authjs.session-token")?.value ||
    request.cookies.get("__Secure-authjs.session-token")?.value;

  if (!sessionToken) {
    // Redirect to login for protected routes
    if (
      pathname.startsWith("/dashboard") ||
      pathname.startsWith("/trabajadores") ||
      pathname.startsWith("/contratos") ||
      pathname.startsWith("/liquidaciones") ||
      pathname.startsWith("/cotizaciones") ||
      pathname.startsWith("/asistencia") ||
      pathname.startsWith("/vacaciones") ||
      pathname.startsWith("/finiquitos") ||
      pathname.startsWith("/compliance") ||
      pathname.startsWith("/documentos") ||
      pathname.startsWith("/configuracion") ||
      adminRoutes.some((route) => pathname.startsWith(route))
    ) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Block unauthenticated API calls
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { success: false, error: "No autorizado" },
        { status: 401 }
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|logo.svg).*)",
  ],
};
