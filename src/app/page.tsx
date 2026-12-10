import { HomeClient } from "@/components/HomeClient";
import { getStorefrontProducts } from "@/lib/catalog";
import { getSiteSeoConfig, getSiteUrl, safeJsonLd } from "@/lib/seo-config";

export default async function HomePage() {
  const [products, seoConfig] = await Promise.all([
    getStorefrontProducts(),
    getSiteSeoConfig(),
  ]);
  const siteUrl = getSiteUrl();

  const organizationLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: seoConfig.siteName,
    url: siteUrl,
    logo: `${siteUrl}/icon.png`,
    email: "sb.cosm@gmail.com",
    telephone: "+380631790642",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Lviv",
      addressCountry: "UA",
    },
    sameAs: ["https://www.instagram.com/sb.cosm/"],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(organizationLd) }}
      />
      <HomeClient products={products} />
    </>
  );
}
