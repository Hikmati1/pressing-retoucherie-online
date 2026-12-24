import type { MetadataRoute } from "next";

const SITE_URL = "https://www.pressing-retoucherie.com";

export default function sitemap(): MetadataRoute.Sitemap {
  // N'inclure que les pages publiques réellement présentes dans app/.
  // Les cartes de fidélité /c/[id] et l'administration ne sont pas des pages SEO.
  return [
    {
      url: SITE_URL,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/mentions-legales`,
      changeFrequency: "yearly",
      priority: 0.2,
    },
    {
      url: `${SITE_URL}/cgu`,
      changeFrequency: "yearly",
      priority: 0.2,
    },
    {
      url: `${SITE_URL}/politique-confidentialite`,
      changeFrequency: "yearly",
      priority: 0.2,
    },
  ];
}
