export { auth as proxy } from "@/lib/auth";

export const config = {
  matcher: ["/dashboard/:path*", "/portal/:path*", "/teacher/:path*"],
};
