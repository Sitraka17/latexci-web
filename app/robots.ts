export const dynamic = "force-static";
import type { MetadataRoute } from "next";

const BASE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "https://latexci.com");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: "/api/" },
      // On 2026-12-28 Search Console listed some 240 share images as "crawled,
      // not indexed" while 101 symbol pages were still waiting for a first
      // visit. Google Search has no use for these cards; social networks
      // follow the rule above and keep reading them.
      { userAgent: "Googlebot", allow: "/", disallow: ["/api/", "/*/opengraph-image", "/opengraph-image"] },
      { userAgent: "Googlebot-Image", allow: "/", disallow: "/api/" },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
