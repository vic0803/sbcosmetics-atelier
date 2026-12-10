import type { MetadataRoute } from "next";
import { AI_BOT_NAMES, getSiteSeoConfig, getSiteUrl } from "@/lib/seo-config";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const [seoConfig, siteUrl] = await Promise.all([
    getSiteSeoConfig(),
    Promise.resolve(getSiteUrl()),
  ]);

  const privateDisallow = ["/admin", "/admin/", "/api/", "/account", "/checkout", "/orders"];

  const aiBotRules: MetadataRoute.Robots["rules"] = AI_BOT_NAMES.map((bot) => {
    const allowed = seoConfig.aiBotPolicy[bot] !== false;
    return allowed
      ? {
          userAgent: bot,
          allow: ["/", "/llms.txt", "/llms-full.txt"],
          disallow: privateDisallow,
        }
      : {
          userAgent: bot,
          disallow: "/",
        };
  });

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: privateDisallow,
      },
      ...aiBotRules,
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
