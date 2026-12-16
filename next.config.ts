import type { NextConfig } from "next";

const isGithubPages = process.env.GITHUB_PAGES === "true";
const basePath = isGithubPages ? "/sbcosmetics-atelier" : "";

const nextConfig: NextConfig = {
  ...(isGithubPages ? { output: "export", trailingSlash: true } : {}),
  basePath,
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
};

export default nextConfig;
