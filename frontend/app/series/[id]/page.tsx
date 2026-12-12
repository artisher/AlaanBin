import { cache } from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound, permanentRedirect } from "next/navigation";

import SeriesClient from "./SeriesClient";
import TitleLanding from "@/components/TitleLanding";
import JsonLd from "@/components/JsonLd";
import {
    API_URL,
    absUrl,
    decodeParam,
    pageDescription,
    pageTitle,
    seriesHref,
    titleJsonLd,
    type PublicEpisode,
    type PublicTitle,
} from "@/lib/seo";

type Props = {
    params: Promise<{ id: string }>;
};

/** Public info + episode list (no video URLs). Accepts id or slug. */
const getSeries = cache(async (key: string): Promise<{ series: PublicTitle; episodes: PublicEpisode[] } | null> => {
    const res = await fetch(`${API_URL}/api/public/series/${encodeURIComponent(key)}`, { next: { revalidate: 300 } });
    if (res.status === 404 || res.status === 400) return null;
    if (!res.ok) throw new Error(`public series API ${res.status}`);
    return res.json();
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const data = await getSeries(decodeParam((await params).id));
    if (!data) return {};
    const { series } = data;

    const title = pageTitle("series", series);
    const description = pageDescription("series", series);
    const image = absUrl(series.poster);
    return {
        title,
        description,
        alternates: { canonical: seriesHref(series) },
        openGraph: {
            type: "video.tv_show",
            title,
            description,
            url: seriesHref(series),
            siteName: "الان بین",
            locale: "fa_IR",
            ...(image && { images: [{ url: image, alt: series.title }] }),
        },
        twitter: { card: "summary_large_image", title, description, ...(image && { images: [image] }) },
    };
}

export default async function SeriesPage({ params }: Props) {
    const key = decodeParam((await params).id);
    const data = await getSeries(key);
    if (!data) notFound();
    const { series, episodes } = data;

    // old /series/<id> links move to the readable address
    if (series.slug && key !== series.slug) permanentRedirect(seriesHref(series));

    const loggedIn = !!(await cookies()).get("token");

    return (
        <>
            <JsonLd data={titleJsonLd("series", series, episodes)} />
            {loggedIn ? <SeriesClient id={series._id} /> : <TitleLanding kind="series" item={series} episodes={episodes} />}
        </>
    );
}
