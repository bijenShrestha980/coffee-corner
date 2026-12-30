import type { MetadataRoute } from "next";

import { env } from "@/env";
import { staffPaths } from "@/security-headers";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: ["/api/", ...staffPaths.map((path) => `/${path}`)] }, sitemap: `${env.BETTER_AUTH_URL}/sitemap.xml` };
}
