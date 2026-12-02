import { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://storyme-app-roan.vercel.app";

  // Static pages
  const staticPages = [
    "",
    "/stories",
    "/create",
    "/faq",
    "/contact",
    "/privacy",
    "/terms",
    "/login",
    "/register",
  ];

  const staticEntries = staticPages.map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.8,
  }));

  return staticEntries;
}
