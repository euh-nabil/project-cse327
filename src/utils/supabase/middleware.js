import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";

export async function updateSession(request) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;

  // The login and signup pages.
  const isAuthPage = path.startsWith("/login") || path.startsWith("/signup");

  // Pages anyone can open WITHOUT logging in.
  // "/" is the public landing page. We check it with "===" (exact match)
  // because every path starts with "/", so startsWith("/") would wrongly
  // make every page public.
  const isPublicRoute = path === "/" || isAuthPage;

  // Not logged in and trying to open a protected page -> send to login.
  if (!isPublicRoute && !user) {
    const redirectUrl = new URL("/login", request.url);
    redirectUrl.searchParams.set("redirectTo", path); // remember where they were going
    return NextResponse.redirect(redirectUrl);
  }

  if (isAuthPage && user) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return response;
}