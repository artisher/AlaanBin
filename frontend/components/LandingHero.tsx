
"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { LANDING_CTA } from "@/lib/plans";

import { HERO_HEIGHT, HeroSlider } from "@/components/HeroSlider";
import { MovieCard } from "@/components/MovieCard";


import type { Movie } from "@/types/movies";
import { TopMovieSkeleton } from "./TopMovieSkeleton";
import { MovieModal } from "./MovieMedal";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export const LandingHero = () => {
    const [topWeekMovies, setTopWeekMovies] = useState<Movie[]>([]);
    const [loading, setLoading] = useState(true);

    // =========================
    // Movie Modal
    // =========================

    const [selectedMovie, setSelectedMovie] =
        useState<Movie | null>(null);

    const [isModalOpen, setIsModalOpen] = useState(false);

    useEffect(() => {
        const fetchTopWeekMovies = async () => {
            try {
                const res = await fetch(
                    `${API_URL}/api/movies?page=1&limit=8&topWeek=true&sort=highRating`
                );

                if (!res.ok) {
                    throw new Error(
                        "Failed to fetch top week movies"
                    );
                }

                const data = await res.json();

                setTopWeekMovies(data.movies || []);
            } catch (error) {
                console.error(
                    "Error fetching top week movies:",
                    error
                );
            } finally {
                setLoading(false);
            }
        };

        fetchTopWeekMovies();
    }, []);

    const hasHeroImages = topWeekMovies.some((m) => !!m.heroImage);
    const showRow = topWeekMovies.length > 0;

    // =========================
    // Open Movie Modal
    // =========================

    const handleMovieClick = (movie: Movie) => {
        setSelectedMovie(movie);
        setIsModalOpen(true);
    };

    // =========================
    // Close Movie Modal
    // =========================

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setSelectedMovie(null);
    };

    return (
        <section className="relative pb-5">

            {/* ================= Hero ================= */}

            <div className="relative">
                {hasHeroImages ? (
                    <HeroSlider movies={topWeekMovies.slice(0, 8)} photosOnly />
                ) : (
                    <PlainBackground />
                )}

                {/* same text in every state, so it is there before the pictures load */}
                <HeroText lowered={!loading && !showRow} />
            </div>

            {/* ================= برتر هفته ================= */}

            {showRow && (
            <Suspense fallback={<TopMovieSkeleton />}>

                <div className="relative z-20 -mt-[155px]">

                    <div
                        className="
                            mx-auto
                            max-w-[1650px]
                            px-5
                        "
                    >

                        <div
                            className="
                                mb-4
                                flex
                                items-center
                                justify-between
                            "
                        >

                            <h2
                                className="
                                    text-xl
                                    font-bold
                                    text-white
                                    sm:text-2xl
                                "
                            >
                                برتر هفته
                            </h2>

                            <Link
                                href="/movies?topWeek=true"
                                data-tv-focus
                                className="
                                    tv-focus
                                    text-sm
                                    text-gray-400
                                    transition
                                    hover:text-[#14c78b]
                                "
                            >
                                مشاهده همه
                            </Link>

                        </div>

                        <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory items-start gap-3 overflow-x-auto scroll-px-5 px-5 pb-2 sm:gap-4 lg:gap-5">

                            {topWeekMovies.map((movie) => (
                                <div
                                    key={movie._id}
                                    className="
                w-[128px]
                shrink-0
                snap-start

                sm:w-[150px]
                md:w-[170px]
                lg:w-[180px]
                xl:w-[190px]
            "
                                >
                                    <MovieCard
                                        movie={movie}
                                        onClick={() => handleMovieClick(movie)}
                                    />
                                </div>
                            ))}

                        </div>

                    </div>

                </div>

            </Suspense>
            )}

            {/* ================= Movie Modal ================= */}

            <MovieModal
                movie={selectedMovie}
                isOpen={isModalOpen}
                onClose={handleCloseModal}
            />

        </section>
    );
};

function HeroText({ lowered }: { lowered: boolean }) {
    return (
        <div
            className={`absolute inset-x-5 z-10 flex flex-col items-start text-right sm:inset-x-8 md:inset-x-auto md:right-12 md:max-w-[52%] lg:right-16 xl:right-24 xl:max-w-[46%] 2xl:right-32 ${
                lowered ? "bottom-20" : "bottom-48 md:bottom-56"
            }`}
        >
            <h1 className="text-4xl font-black leading-tight tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)] sm:text-5xl lg:text-6xl 2xl:text-7xl">
                همه‌چیز یک‌جا،{" "}
                <span className="block text-[#14c78b]">بدون گشتن</span>
            </h1>
            <p className="mt-4 max-w-md text-balance text-base leading-8 text-white/80 md:text-lg lg:text-xl lg:leading-9">
                فیلم، سریال و پخش زنده‌ی فارسی در یک سایت. تلویزیون را روشن کن و ببین.
            </p>
            <Link
                href="/register"
                data-tv-focus
                data-umami-event="trial-cta"
                data-umami-event-from="landing-hero"
                className="tv-focus mt-6 inline-flex w-full items-center justify-center rounded-lg bg-[#14c78b] px-8 py-4 text-base font-bold text-black transition-colors duration-200 hover:bg-[#19d898] sm:w-auto md:text-lg"
            >
                {LANDING_CTA}
            </Link>
            <p className="mt-3 w-full text-center text-sm text-white/65 sm:w-auto sm:text-right">
                بدون کارت بانکی، بدون تمدید خودکار
            </p>
        </div>
    );
}

/* While loading, or when there are no pictures */
function PlainBackground() {
    return (
        <div
            aria-hidden
            className={`relative -mt-16 w-full ${HERO_HEIGHT}`}
            style={{ background: "radial-gradient(ellipse 60% 80% at 85% 0%, rgba(20,199,139,0.16), transparent 70%), #0B0F14" }}
        />
    );
}
