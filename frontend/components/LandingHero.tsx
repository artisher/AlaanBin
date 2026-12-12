
"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { Gift } from "lucide-react";
import { TRIAL_CTA, TRIAL_LABEL } from "@/lib/plans";

import { HeroSlider } from "@/components/HeroSlider";
import { MovieCard } from "@/components/MovieCard";


import type { Movie } from "@/types/movies";
import { TopMovieSkeleton } from "./TopMovieSkeleton";
import { MovieModal } from "./MovieMedal";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export const LandingHero = () => {
    const [topWeekMovies, setTopWeekMovies] = useState<Movie[]>([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);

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
                setFailed(true);
            } finally {
                setLoading(false);
            }
        };

        fetchTopWeekMovies();
    }, []);

    // keep the space while loading, so the page does not jump
    if (loading) {
        return (
            <section className="relative -mt-16 w-full overflow-hidden">
                <div className="h-[clamp(620px,78svh,760px)] w-full animate-pulse bg-[#0B0F14] sm:h-[80svh] sm:max-h-[850px] sm:min-h-[620px]" />
            </section>
        );
    }

    // API down or nothing to show: a plain hero instead of an empty top of page
    if (failed || topWeekMovies.length === 0) {
        return <StaticHero />;
    }

    const hasHeroImages = topWeekMovies.some((m) => !!m.heroImage);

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

            {hasHeroImages ? (
                <HeroSlider
                    movies={topWeekMovies.slice(0, 8)}
                    onMovieClick={handleMovieClick}
                />
            ) : (
                <StaticHero withRow />
            )}

            {/* ================= برتر هفته ================= */}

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
                                className="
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

            {/* ================= Movie Modal ================= */}

            <MovieModal
                movie={selectedMovie}
                isOpen={isModalOpen}
                onClose={handleCloseModal}
            />

        </section>
    );
};

function StaticHero({ withRow = false }: { withRow?: boolean }) {
    return (
        <section className="relative -mt-16 w-full overflow-hidden">
            <div
                className={`relative isolate flex w-full items-end overflow-hidden ${
                    withRow ? "min-h-[clamp(620px,78svh,760px)] pb-[200px]" : "min-h-[clamp(540px,70svh,700px)] pb-20"
                }`}
            >
                <div
                    aria-hidden
                    className="absolute inset-0"
                    style={{
                        background:
                            "radial-gradient(ellipse 60% 80% at 85% 0%, rgba(20,199,139,0.20), transparent 70%), radial-gradient(ellipse 50% 60% at 0% 100%, rgba(20,199,139,0.08), transparent 70%), #0B0F14",
                    }}
                />
                <div
                    aria-hidden
                    className="absolute inset-0"
                    style={{
                        backgroundImage: "radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)",
                        backgroundSize: "22px 22px",
                        maskImage: "linear-gradient(to bottom, #000 0%, transparent 85%)",
                        WebkitMaskImage: "linear-gradient(to bottom, #000 0%, transparent 85%)",
                    }}
                />

                <div className="relative z-10 mx-auto w-full max-w-[1650px] px-5 pt-32 sm:px-8 md:px-12 lg:px-16">
                    <div className="max-w-2xl">
                        <span className="inline-flex items-center gap-2 rounded-md border border-[#14c78b]/25 bg-[#14c78b]/10 px-3 py-1 text-xs font-medium text-[#14c78b]">
                            <Gift size={14} />
                            {TRIAL_LABEL} رایگان، بدون کارت بانکی
                        </span>
                        <h1 className="mt-5 text-4xl font-black leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
                            فیلم، سریال و
                            <span className="text-[#14c78b]"> پخش زنده </span>
                            ایرانی، هر جای دنیا
                        </h1>
                        <p className="mt-5 max-w-xl text-base leading-8 text-white/55 md:text-lg">
                            آرشیو فیلم‌ها و سریال‌های ایرانی و شبکه‌های زنده، بدون تبلیغات و با کیفیت بالا؛ روی موبایل،
                            کامپیوتر و تلویزیون.
                        </p>
                        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                            <Link
                                href="/register"
                                data-umami-event="trial-cta"
                                data-umami-event-from="static-hero"
                                className="inline-flex items-center justify-center rounded-xl bg-[#14C78B] px-7 py-3.5 text-sm font-bold text-black shadow-[0_8px_30px_rgba(20,199,139,0.25)] transition-transform duration-200 hover:-translate-y-0.5 md:text-base"
                            >
                                {TRIAL_CTA}
                            </Link>
                            <Link
                                href="/subscription"
                                className="inline-flex items-center justify-center rounded-xl border border-white/15 px-7 py-3.5 text-sm font-bold text-white transition-colors duration-200 hover:border-white/30 hover:bg-white/[0.04] md:text-base"
                            >
                                مشاهده قیمت‌ها
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
