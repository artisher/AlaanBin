import type { Metadata } from "next";
import { notFound } from "next/navigation";

import GenrePage, { genreHeading } from "@/components/GenrePage";
import { MIN_GENRE_TITLES, decodeParam, genreHref, getCatalog } from "@/lib/seo";

type Props = { params: Promise<{ genre: string }> };

export const revalidate = 600;

async function load(param: string) {
    const genre = decodeParam(param).trim();
    const all = (await getCatalog()).series;
    const items = all.filter((t) => t.genre.includes(genre));
    return { genre, all, items };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { genre, items } = await load((await params).genre);
    if (items.length < MIN_GENRE_TITLES) return {};
    const title = `${genreHeading("series", genre)} | تماشای آنلاین سریال ${genre}`;
    const description = `${items.length.toLocaleString("fa-IR")} سریال ${genre} برای تماشای آنلاین با کیفیت بالا و بدون تبلیغات، از هر جای دنیا در الان‌بین.`;
    return {
        title,
        description,
        alternates: { canonical: genreHref("series", genre) },
        openGraph: { title, description, url: genreHref("series", genre), siteName: "الان‌بین", locale: "fa_IR", type: "website" },
    };
}

export default async function Page({ params }: Props) {
    const { genre, all, items } = await load((await params).genre);
    if (items.length < MIN_GENRE_TITLES) notFound();
    return <GenrePage kind="series" genre={genre} items={items} allItems={all} />;
}
