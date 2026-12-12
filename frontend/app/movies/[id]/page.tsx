import { cache } from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound, permanentRedirect } from "next/navigation";

import { VideoPlayer } from "@/components/VideoPlayer";
import TitleLanding from "@/components/TitleLanding";
import JsonLd from "@/components/JsonLd";
import {
    API_URL,
    absUrl,
    decodeParam,
    movieHref,
    pageDescription,
    pageTitle,
    titleJsonLd,
    type PublicTitle,
} from "@/lib/seo";

type Props = {
    params: Promise<{ id: string }>;
};

/** Public info (no video URL); one request per render thanks to cache(). Accepts id or slug. */
const getMovie = cache(async (key: string): Promise<PublicTitle | null> => {
    const res = await fetch(`${API_URL}/api/public/movies/${encodeURIComponent(key)}`, { next: { revalidate: 300 } });
    if (res.status === 404 || res.status === 400) return null;
    if (!res.ok) throw new Error(`public movie API ${res.status}`);
    return (await res.json()).movie;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const movie = await getMovie(decodeParam((await params).id));
    if (!movie) return {};

    const title = pageTitle("movie", movie);
    const description = pageDescription("movie", movie);
    const image = absUrl(movie.poster);
    return {
        title,
        description,
        alternates: { canonical: movieHref(movie) },
        openGraph: {
            type: "video.movie",
            title,
            description,
            url: movieHref(movie),
            siteName: "الان بین",
            locale: "fa_IR",
            ...(image && { images: [{ url: image, alt: movie.title }] }),
        },
        twitter: { card: "summary_large_image", title, description, ...(image && { images: [image] }) },
    };
}

export default async function MoviePage({ params }: Props) {
    const key = decodeParam((await params).id);
    const movie = await getMovie(key);
    if (!movie) notFound();

    // old /movies/<id> links move to the readable address
    if (movie.slug && key !== movie.slug) permanentRedirect(movieHref(movie));

    const jsonLd = <JsonLd data={titleJsonLd("movie", movie)} />;

    const cookieStore = await cookies();
    let reason: string | undefined;

    if (cookieStore.get("token")) {
        const res = await fetch(`${API_URL}/api/movies/${movie._id}`, {
            headers: { Cookie: cookieStore.toString() },
            cache: "no-store",
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data) {
            return (
                <>
                    {jsonLd}
                    <VideoPlayer video={data} />
                </>
            );
        }
        reason = data?.code || "PLAYBACK_ERROR";
    }

    return (
        <>
            {jsonLd}
            <TitleLanding kind="movie" item={movie} reason={reason} />
        </>
    );
}
