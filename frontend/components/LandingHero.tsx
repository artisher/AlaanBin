
"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";

import { HeroSlider } from "@/components/HeroSlider";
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

    if (loading || topWeekMovies.length === 0) {
        return null;
    }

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

            <HeroSlider
                movies={topWeekMovies.slice(0, 8)}
                onMovieClick={handleMovieClick}
            />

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
