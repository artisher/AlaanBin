// One genre: e.g. "فیلم‌های کمدی". Server-rendered grid of posters linking to the title pages.
import Link from "next/link";
import { ChevronRight, Gift } from "lucide-react";

import JsonLd from "@/components/JsonLd";
import { TRIAL_CTA, TRIAL_LABEL } from "@/lib/plans";
import { SITE_URL, absUrl, genreCounts, genreHref, movieHref, seriesHref, type CatalogItem } from "@/lib/seo";

const fa = (n: number) => n.toLocaleString("fa-IR");

export const genreHeading = (kind: "movie" | "series", genre: string) =>
    `${kind === "movie" ? "فیلم‌های" : "سریال‌های"} ${genre}`;

export default function GenrePage({
    kind,
    genre,
    items,
    allItems,
}: {
    kind: "movie" | "series";
    genre: string;
    items: CatalogItem[];
    allItems: CatalogItem[];
}) {
    const what = kind === "movie" ? "فیلم" : "سریال";
    const href = kind === "movie" ? movieHref : seriesHref;
    const heading = genreHeading(kind, genre);
    const sorted = [...items].sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
    const others = genreCounts(allItems).filter((g) => g.name !== genre);

    const itemList = {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: heading,
        itemListElement: sorted.map((t, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}${href(t)}`, name: t.title })),
    };

    return (
        <main dir="rtl" className="min-h-screen bg-[#0B0F14] text-white">
            <JsonLd data={itemList} />
            <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 md:py-12">
                <nav aria-label="مسیر" className="mb-6 flex items-center gap-1.5 text-sm text-white/45">
                    <Link href="/" className="hover:text-white">الان‌بین</Link>
                    <ChevronRight size={14} className="rotate-180" />
                    <Link href={kind === "movie" ? "/movies" : "/series"} className="hover:text-white">
                        {kind === "movie" ? "فیلم‌ها" : "سریال‌ها"}
                    </Link>
                </nav>

                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{heading}</h1>
                <p className="mt-4 max-w-3xl text-sm leading-8 text-white/60 sm:text-base">
                    {fa(items.length)} {what} {genre} برای تماشای آنلاین در الان‌بین؛ با کیفیت بالا، بدون تبلیغات و قابل تماشا از
                    هر جای دنیا روی موبایل، کامپیوتر و تلویزیون. با ثبت‌نام، {TRIAL_LABEL} رایگان امتحان کنید.
                </p>

                <ul className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                    {sorted.map((t) => {
                        const poster = absUrl(t.poster);
                        return (
                            <li key={t._id}>
                                <Link href={href(t)} className="group block">
                                    <div className="overflow-hidden rounded-md border border-white/[0.07] bg-[#11151c]">
                                        {poster ? (
                                            <img
                                                src={poster}
                                                alt={`پوستر ${what} ${t.title}`}
                                                loading="lazy"
                                                className="aspect-[2/3] w-full object-cover transition duration-300 group-hover:scale-105"
                                            />
                                        ) : (
                                            <div className="aspect-[2/3]" />
                                        )}
                                    </div>
                                    <p className="mt-2 truncate text-sm font-medium text-white/85 group-hover:text-[#14c78b]">{t.title}</p>
                                    {t.year ? <p className="text-xs text-white/40">{t.year}</p> : null}
                                </Link>
                            </li>
                        );
                    })}
                </ul>

                <div className="mt-12 flex flex-col items-start gap-3 rounded-xl border border-[#14c78b]/25 bg-[#14c78b]/[0.06] p-5 sm:flex-row sm:items-center sm:justify-between">
                    <p className="flex items-center gap-2 text-sm text-white/75">
                        <Gift size={16} className="text-[#14c78b]" />
                        همه‌ی این {what}‌ها را {TRIAL_LABEL} رایگان ببینید؛ بدون کارت بانکی.
                    </p>
                    <Link
                        href="/register"
                        data-umami-event="trial-cta"
                        data-umami-event-from="genre-page"
                        className="rounded-lg bg-[#14c78b] px-6 py-2.5 text-sm font-bold text-[#0B0F14] transition hover:bg-[#10b981]"
                    >
                        {TRIAL_CTA}
                    </Link>
                </div>

                {others.length > 0 && (
                    <section className="mt-12">
                        <h2 className="text-lg font-bold">ژانرهای دیگر</h2>
                        <ul className="mt-4 flex flex-wrap gap-2">
                            {others.map((g) => (
                                <li key={g.name}>
                                    <Link
                                        href={genreHref(kind, g.name)}
                                        className="inline-block rounded-md border border-white/[0.08] px-3 py-1.5 text-sm text-white/65 transition hover:border-[#14c78b]/40 hover:text-white"
                                    >
                                        {genreHeading(kind, g.name)}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </div>
        </main>
    );
}
