import type { MetadataRoute } from "next";
import { appConfig } from "@/config/app.config";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = appConfig.brand.siteUrl.replace(/\/+$/, "");
  const lastModified = new Date();

  return [
    {
      url: `${base}/`,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${base}/create`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${base}/legal`,
      lastModified,
      changeFrequency: "yearly",
      priority: 0.2,
    },
  ];
}
