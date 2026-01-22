import { withAuth } from "next-auth/middleware";

export default withAuth({
  pages: {
    signIn: "/signin"
  }
});

export const config = {
  matcher: [
    "/inbox/:path*",
    "/search/:path*",
    "/ask/:path*",
    "/settings/:path*",
    "/projects/:path*"
  ]
};
