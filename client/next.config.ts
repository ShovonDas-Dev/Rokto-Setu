import type { NextConfig } from "next";

const apiProxyTarget = process.env.API_PROXY_TARGET || "http://localhost:4000";

const apiProxyPrefixes = [
  "/api/users",
  "/api/donation-requests",
  "/api/donation-responses",
  "/api/funding",
  "/api/health",
];

const apiProxyRewrites = apiProxyPrefixes.flatMap((prefix) => [
  { source: prefix, destination: `${apiProxyTarget}${prefix}` },
  {
    source: `${prefix}/:path*`,
    destination: `${apiProxyTarget}${prefix}/:path*`,
  },
]);

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  rewrites: async () => apiProxyRewrites,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
