import type { MetadataRoute } from "next";
import { appConfig } from "@/config/app.config";

function baseUrl() {
  return appConfig.brand.siteUrl.replace(/\/+$/, "");
}

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/"],
    },
    sitemap: `${baseUrl()}/sitemap.xml`,
  };
}
