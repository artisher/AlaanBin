import type { MetadataRoute } from "next";
import { IRAN_LIVE } from "@/lib/iran-live";
import { SITE_URL, genreCounts, genreHref, getCatalog, movieHref, seriesHref } from "@/lib/seo";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const page = (path: string, priority: number, changeFrequency: "daily" | "weekly" | "monthly" = "weekly") => ({
        url: `${SITE_URL}${path}`,
        changeFrequency,
        priority,
    });

    const staticPages: MetadataRoute.Sitemap = [
        page("/", 1),
        page("/movies", 0.9, "daily"),
        page("/series", 0.9, "daily"),
        page("/live", 0.9, "daily"),
        page("/subscription", 0.8),
        page("/faq", 0.6, "monthly"),
        page("/aboutus", 0.4, "monthly"),
        page("/whyus", 0.4, "monthly"),
        page("/contactus", 0.3, "monthly"),
    ];

    // Iranian live channels only (foreign channels are left out on purpose)
    const livePages = Object.keys(IRAN_LIVE).map((id) => page(`/live/${id}`, 0.8, "daily"));

    // catalog failure just leaves the title/genre pages out of this hour's sitemap
    const { movies, series } = await getCatalog();

    const genrePages = [
        ...genreCounts(movies).map((g) => page(genreHref("movie", g.name), 0.7)),
        ...genreCounts(series).map((g) => page(genreHref("series", g.name), 0.7)),
    ];

    const titlePages: MetadataRoute.Sitemap = [
        ...movies.map((m) => ({ ...page(movieHref(m), 0.7, "monthly") })),
        ...series.map((s) => ({
            ...page(seriesHref(s), 0.7, "monthly"),
            ...(s.updatedAt && { lastModified: new Date(s.updatedAt) }),
        })),
    ];

    return [...staticPages, ...livePages, ...genrePages, ...titlePages];
}
