import { withAuth } from "next-auth/middleware";

export default withAuth({
  pages: {
    signIn: "/login",
  },
});

export const config = {
  matcher: [
    "/audits/:path*",
    "/admin/:path*",
    "/api/audits",
    "/api/audits/:path*",
    "/api/ai/:path*",
    "/api/pdf/:path*",
    "/api/templates/:path*",
  ],
};
