/** @type {import('next').NextConfig} */
const isGhPages = process.env.GITHUB_PAGES === "true";
const basePath = process.env.BASE_PATH || "";

const nextConfig = {
  async redirects() {
    return [{ source: "/register", destination: "/login", permanent: true }];
  },
  images: {
    domains: ["localhost"],
    ...(isGhPages ? { unoptimized: true } : {}),
  },
  ...(isGhPages
    ? {
        output: "export",
        basePath: basePath || undefined,
        assetPrefix: basePath ? `${basePath}/` : undefined,
        trailingSlash: true,
      }
    : {}),
};

export default nextConfig;
