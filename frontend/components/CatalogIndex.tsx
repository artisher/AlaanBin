// Server-rendered index under /movies and /series: genre links + every title as a plain link,
// so Google (and anyone without JavaScript) can reach each title page.
import Link from "next/link";

import { genreCounts, genreHref, movieHref, seriesHref, type CatalogItem } from "@/lib/seo";

const fa = (n: number) => n.toLocaleString("fa-IR");

export default function CatalogIndex({ kind, items }: { kind: "movie" | "series"; items: CatalogItem[] }) {
    if (!items.length) return null;
    const what = kind === "movie" ? "فیلم‌ها" : "سریال‌ها";
    const href = kind === "movie" ? movieHref : seriesHref;
    const genres = genreCounts(items);
    const sorted = [...items].sort((a, b) => a.title.localeCompare(b.title, "fa"));

    return (
        <section dir="rtl" className="border-t border-white/[0.06] bg-[#0B0F14] text-white">
            <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
                {genres.length > 0 && (
                    <>
                        <h2 className="text-lg font-bold">{what} بر اساس ژانر</h2>
                        <ul className="mt-4 flex flex-wrap gap-2">
                            {genres.map((g) => (
                                <li key={g.name}>
                                    <Link
                                        href={genreHref(kind, g.name)}
                                        className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-white/[0.02] px-3 py-1.5 text-sm text-white/70 transition hover:border-[#14c78b]/40 hover:text-white"
                                    >
                                        {kind === "movie" ? "فیلم" : "سریال"} {g.name}
                                        <span className="text-xs text-white/35">{fa(g.count)}</span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </>
                )}

                <h2 className="mt-10 text-lg font-bold">فهرست همه‌ی {what}</h2>
                <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3 lg:grid-cols-4">
                    {sorted.map((t) => (
                        <li key={t._id} className="truncate">
                            <Link href={href(t)} className="text-white/55 transition hover:text-[#14c78b]">
                                {t.title}
                                {t.year ? <span className="text-white/30"> ({t.year})</span> : null}
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
