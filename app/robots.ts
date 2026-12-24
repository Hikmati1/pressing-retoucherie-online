import type { MetadataRoute } from "next";

const SITE_URL = "https://www.pressing-retoucherie.com";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Espaces privés et endpoints techniques : ne pas les proposer à l'exploration.
        // Cette règle robots.txt ne remplace jamais l'authentification ni les contrôles d'accès.
        disallow: ["/admin", "/api", "/c/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
