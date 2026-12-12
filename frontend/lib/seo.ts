// Shared helpers for public movie/series pages: URLs, page text and schema.org data for Google.

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://alanbin.com").replace(/\/$/, "");
export const API_URL = process.env.NEXT_PUBLIC_API_URL || SITE_URL;

export type PublicTitle = {
    _id: string;
    slug?: string;
    title: string;
    description?: string;
    poster?: string;
    heroImage?: string;
    rating?: number;
    genre?: string[];
    year?: number;
    product?: string;
    duration?: number;
    updatedAt?: string;
};

export type PublicEpisode = {
    _id: string;
    seasonNumber: number;
    episodeNumber: number;
    title: string;
    duration?: number;
};

const key = (t: { _id: string; slug?: string }) => encodeURIComponent(t.slug || t._id);
export const movieHref = (t: { _id: string; slug?: string }) => `/movies/${key(t)}`;
export const seriesHref = (t: { _id: string; slug?: string }) => `/series/${key(t)}`;

/** Route params can arrive percent-encoded (Persian slugs). */
export const decodeParam = (v: string) => {
    try {
        return decodeURIComponent(v);
    } catch {
        return v;
    }
};

export const absUrl = (p?: string) => (!p ? undefined : /^https?:\/\//.test(p) ? p : `${API_URL}${p.startsWith("/") ? "" : "/"}${p}`);

const clip = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, n - 1).trimEnd()}…`);

export const pageTitle = (kind: "movie" | "series", t: PublicTitle) =>
    `تماشای آنلاین ${kind === "movie" ? "فیلم" : "سریال"} ${t.title}${t.year ? ` (${t.year})` : ""}`;

export const pageDescription = (kind: "movie" | "series", t: PublicTitle) => {
    const what = kind === "movie" ? "فیلم" : "سریال";
    const intro = t.description?.replace(/\s+/g, " ").trim();
    const tail = `تماشای آنلاین ${what} ${t.title} با کیفیت بالا و بدون تبلیغات در الان‌بین.`;
    return clip(intro ? `${intro} ${tail}` : tail, 170);
};

export function titleJsonLd(kind: "movie" | "series", t: PublicTitle, episodes: PublicEpisode[] = []) {
    const url = `${SITE_URL}${kind === "movie" ? movieHref(t) : seriesHref(t)}`;
    const seasons = new Set(episodes.map((e) => e.seasonNumber || 1));
    const item: Record<string, unknown> = {
        "@context": "https://schema.org",
        "@type": kind === "movie" ? "Movie" : "TVSeries",
        name: t.title,
        url,
        ...(t.description && { description: t.description }),
        ...(absUrl(t.poster) && { image: absUrl(t.poster) }),
        ...(t.genre?.length && { genre: t.genre }),
        ...(t.year && (kind === "movie" ? { datePublished: String(t.year) } : { startDate: String(t.year) })),
        ...(kind === "movie" && t.duration && { duration: `PT${Math.round(t.duration)}M` }),
        ...(kind === "series" && episodes.length && { numberOfEpisodes: episodes.length, numberOfSeasons: seasons.size }),
    };
    const breadcrumb = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
            { "@type": "ListItem", position: 1, name: "الان‌بین", item: `${SITE_URL}/` },
            {
                "@type": "ListItem",
                position: 2,
                name: kind === "movie" ? "فیلم‌ها" : "سریال‌ها",
                item: `${SITE_URL}/${kind === "movie" ? "movies" : "series"}`,
            },
            { "@type": "ListItem", position: 3, name: t.title, item: url },
        ],
    };
    return [item, breadcrumb];
}

/** <script type="application/ld+json"> body; "<" escaped so text can't close the tag. */
export const jsonLdString = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");

/* ---------- Catalog (all titles) for list and genre pages ---------- */

export type CatalogItem = PublicTitle & { genre: string[] };
export type Catalog = { movies: CatalogItem[]; series: CatalogItem[] };

/** Genres in the database are Persian words; some rows hold two in one string ("کمدی، درام"). */
const splitGenres = (g?: string[]) =>
    [...new Set((g ?? []).flatMap((x) => String(x).split(/[،,]/)).map((x) => x.trim()).filter(Boolean))];

export async function getCatalog(): Promise<Catalog> {
    try {
        const res = await fetch(`${API_URL}/api/public/seo`, { next: { revalidate: 600 } });
        if (!res.ok) throw new Error(String(res.status));
        const data = await res.json();
        const norm = (list: PublicTitle[] = []) => list.map((t) => ({ ...t, genre: splitGenres(t.genre) }));
        return { movies: norm(data.movies), series: norm(data.series) };
    } catch (err) {
        console.error("catalog fetch failed:", err);
        return { movies: [], series: [] };
    }
}

/** A genre gets its own page only with at least this many titles (avoids near-empty pages). */
export const MIN_GENRE_TITLES = 3;

export function genreCounts(items: CatalogItem[]) {
    const counts = new Map<string, number>();
    for (const t of items) for (const g of t.genre) counts.set(g, (counts.get(g) ?? 0) + 1);
    return [...counts.entries()]
        .filter(([, n]) => n >= MIN_GENRE_TITLES)
        .sort((a, b) => b[1] - a[1])
        .map(([name, count]) => ({ name, count }));
}

export const genreHref = (kind: "movie" | "series", genre: string) =>
    `/${kind === "movie" ? "movies" : "series"}/genre/${encodeURIComponent(genre)}`;
