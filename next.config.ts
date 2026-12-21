import type { NextConfig } from "next";

const isGithubPages = process.env.GITHUB_PAGES === "true";
const basePath = isGithubPages ? "/sbcosmetics-atelier" : "";

// Baseline security headers. A Content-Security-Policy is intentionally not set yet: the app
// relies on inline boot scripts, JSON-LD and MapLibre workers, so a CSP needs its own rollout
// (Report-Only first) to avoid breaking checkout or the Nova Poshta map.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  // Geolocation stays allowed for the site itself (Nova Poshta "nearest branch" map)
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), payment=(self)" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  ...(isGithubPages ? { output: "export", trailingSlash: true } : {}),
  basePath,
  poweredByHeader: false,
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "motion/react"],
  },
  images: {
    unoptimized: isGithubPages,
    formats: ["image/avif", "image/webp"],
  },
  // Static export (GitHub Pages preview) cannot send response headers
  ...(isGithubPages
    ? {}
    : {
        async headers() {
          return [{ source: "/:path*", headers: securityHeaders }];
        },
      }),
};

export default nextConfig;
