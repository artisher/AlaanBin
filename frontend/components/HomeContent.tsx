"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import type { Movie } from "@/types/movies";
import type { Series } from "@/types/Series";
import { SwiperSlide } from "swiper/react";
import { ContentRow } from "./ContentRow";
import { MovieCard } from "./MovieCard";
import { SeriesCard } from "./SeriesCard";
import { MovieModal } from "./MovieMedal";
import { HeroSlider } from "./HeroSlider";
import toast from "react-hot-toast";
import { SeriesModal } from "./SeriesModal";

type ContentItem = Movie | Series;

export const HomeContent = () => {
    const router = useRouter();

    const [newMovies, setNewMovies] = useState<Movie[]>([]);
    const [newSeries, setNewSeries] = useState<Series[]>([]);
    const [topWeekMovies, setTopWeekMovies] = useState<Movie[]>([]);
    const [topWeekSeries, setTopWeekSeries] = useState<Series[]>([]);

    const [comedyMovies, setComedyMovies] = useState<Movie[]>([]);
    const [dramaMovies, setDramaMovies] = useState<Movie[]>([]);
    const [romanceMovies, setRomanceMovies] = useState<Movie[]>([]);
    const [actionMovies, setActionMovies] = useState<Movie[]>([]);

    const [loading, setLoading] = useState(true);

    const [heroMovies, setHeroMovies] = useState<Movie[]>([]);
    // changes when the admin presses "تغییر اسلایدر"; null = could not be read
    const [heroVersion, setHeroVersion] = useState<number | null>(null);
    const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const [selectedSeries, setSelectedSeries] =
        useState<Series | null>(null);

    const [isSeriesModalOpen, setIsSeriesModalOpen] =
        useState(false);


    const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
    const [loadingFavorites, setLoadingFavorites] = useState(false);


    const getRandomMovies = (movies: Movie[], count = 8) => {
        const eligibleMovies = movies.filter(
            movie =>
                typeof movie.heroImage === "string" &&
                movie.heroImage.trim().length > 0
        );

        const shuffled = [...eligibleMovies];

        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));

            [shuffled[i], shuffled[j]] = [
                shuffled[j],
                shuffled[i],
            ];
        }

        return shuffled.slice(0, count);
    };
    useEffect(() => {
        const fetchHomeContent = async () => {
            try {
                const [
                    newMoviesRes,
                    newSeriesRes,
                    topMoviesRes,
                    topSeriesRes,
                    comedyRes,
                    dramaRes,
                    romanceRes,
                    actionRes,
                    latestHeroVersion,
                ] = await Promise.all([
                    fetch(
                        `${process.env.NEXT_PUBLIC_API_URL}/api/movies?page=1&limit=8&sort=newest`
                    ),

                    fetch(
                        `${process.env.NEXT_PUBLIC_API_URL}/api/series?page=1&limit=8&sort=newest`
                    ),

                    fetch(
                        `${process.env.NEXT_PUBLIC_API_URL}/api/movies?page=1&limit=50&topWeek=true&sort=highRating`
                    ),

                    fetch(
                        `${process.env.NEXT_PUBLIC_API_URL}/api/series?page=1&limit=8&topWeek=true&sort=highRating`
                    ),

                    fetch(
                        `${process.env.NEXT_PUBLIC_API_URL}/api/movies?page=1&limit=8&genre=Comedy`
                    ),

                    fetch(
                        `${process.env.NEXT_PUBLIC_API_URL}/api/movies?page=1&limit=8&genre=Drama`
                    ),

                    fetch(
                        `${process.env.NEXT_PUBLIC_API_URL}/api/movies?page=1&limit=8&genre=Romance`
                    ),

                    fetch(
                        `${process.env.NEXT_PUBLIC_API_URL}/api/movies?page=1&limit=8&genre=Action`
                    ),

                    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/hero-version`, { cache: "no-store" })
                        .then((res) => (res.ok ? res.json() : null))
                        .then((data) => (typeof data?.version === "number" ? (data.version as number) : null))
                        .catch(() => null),
                ]);

                const [
                    newMoviesData,
                    newSeriesData,
                    topMoviesData,
                    topSeriesData,
                    comedyData,
                    dramaData,
                    romanceData,
                    actionData,
                ] = await Promise.all([
                    newMoviesRes.json(),
                    newSeriesRes.json(),
                    topMoviesRes.json(),
                    topSeriesRes.json(),
                    comedyRes.json(),
                    dramaRes.json(),
                    romanceRes.json(),
                    actionRes.json(),
                ]);

                if (newMoviesRes.ok) {
                    setNewMovies(newMoviesData.movies ?? []);
                }

                if (newSeriesRes.ok) {
                    setNewSeries(newSeriesData.series ?? []);
                }

                setHeroVersion(latestHeroVersion);

                if (topMoviesRes.ok) {
                    setTopWeekMovies(topMoviesData.movies ?? []);
                }

                if (topSeriesRes.ok) {
                    setTopWeekSeries(topSeriesData.series ?? []);
                }

                if (comedyRes.ok) {
                    setComedyMovies(comedyData.movies ?? []);
                }

                if (dramaRes.ok) {
                    setDramaMovies(dramaData.movies ?? []);
                }

                if (romanceRes.ok) {
                    setRomanceMovies(romanceData.movies ?? []);
                }

                if (actionRes.ok) {
                    setActionMovies(actionData.movies ?? []);
                }
            } catch (error) {
                console.error("HOME CONTENT ERROR:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchHomeContent();
    }, []);
    const fetchFavorites = async () => {
        try {
            setLoadingFavorites(true);

            const res = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL}/api/favorites`,
                {
                    credentials: "include",
                }
            );

            let data: { message?: string; favoriteMovies?: Movie[] } = {};

            try {
                data = await res.json();
            } catch {
                // پاسخ API JSON نبود.
            }

            if (!res.ok) {
                throw new Error(
                    data.message ||
                    "خطا در دریافت فیلم‌های مورد علاقه."
                );
            }

            const movies = Array.isArray(data.favoriteMovies)
                ? data.favoriteMovies
                : [];

            setFavoriteIds(
                movies.map((movie: Movie) => movie._id)
            );
        } catch (error) {
            console.error("FETCH FAVORITES ERROR:", error);

            toast.error(
                error instanceof Error
                    ? error.message
                    : "خطا در دریافت فیلم‌های مورد علاقه."
            );
        } finally {
            setLoadingFavorites(false);
        }
    };
    useEffect(() => {
        if (topWeekMovies.length === 0) return;

        const STORAGE_KEY = "alanbin_hero_movies";
        const EXPIRE_TIME = 3 * 60 * 60 * 1000;

        try {
            const saved = localStorage.getItem(STORAGE_KEY);

            if (saved) {
                const parsed = JSON.parse(saved);

                const isExpired =
                    !parsed.timestamp ||
                    Date.now() - parsed.timestamp >= EXPIRE_TIME;

                const isReset =
                    heroVersion !== null && parsed.version !== heroVersion;

                if (!isExpired && !isReset && Array.isArray(parsed.ids)) {
                    const selected = parsed.ids
                        .map((id: string) =>
                            topWeekMovies.find(movie => movie._id === id)
                        )
                        .filter(Boolean) as Movie[];

                    if (
                        selected.length > 0 &&
                        selected.every(movie => movie.heroImage?.trim())
                    ) {
                        setHeroMovies(selected);
                        return;
                    }
                }
            }
        } catch {
            localStorage.removeItem(STORAGE_KEY);
        }

        const selected = getRandomMovies(topWeekMovies, 8);

        setHeroMovies(selected);

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({
                ids: selected.map(movie => movie._id),
                timestamp: Date.now(),
                version: heroVersion,
            })
        );

    }, [topWeekMovies, heroVersion]);
    const favoriteHandler = async (
        id: string,
        contentType: "movie" | "series"
    ) => {
        try {
            const res = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL}/api/favorites/${contentType}/${id}`,
                {
                    method: "POST",
                    credentials: "include",
                }
            );

            const data = await res.json();

            if (!res.ok) {
                throw new Error(
                    data.message || "خطا در تغییر وضعیت علاقه‌مندی."
                );
            }

            if (!data.success) {
                throw new Error("تغییر علاقه‌مندی انجام نشد.");
            }

            toast.success("وضعیت علاقه‌مندی تغییر کرد.");

            // دریافت مجدد لیست علاقه‌مندی‌ها
            router.refresh();
        } catch (error) {
            console.error("FAVORITE ERROR:", error);

            toast.error(
                error instanceof Error
                    ? error.message
                    : "خطا در تغییر علاقه‌مندی."
            );
        }
    };




    const handleMovieClick = (movie: Movie) => {
        setSelectedMovie(movie);
        setIsModalOpen(true);
    };
    const handleSeriesClick = (series: Series) => {
        setSelectedSeries(series);
        setIsSeriesModalOpen(true);
    };

    const renderMovieRow = (movies: Movie[]) => {
        return movies.map((movie) => (
            <SwiperSlide key={movie._id}>
                <MovieCard
                    movie={movie}
                    onClick={() => handleMovieClick(movie)}
                />
            </SwiperSlide>
        ));
    };

    const renderSeriesRow = (series: Series[]) => {
        return series.map((item) => (
            <SwiperSlide key={item._id}>
                <SeriesCard
                    series={item}
                    onClick={() => handleSeriesClick(item)}
                />
            </SwiperSlide>
        ));
    };
    const renderMixedTopWeek = () => {
        const mixed: ContentItem[] = [
            ...topWeekMovies,
            ...topWeekSeries,
        ];

        return mixed.slice(0, 8).map((item) => {
            const isMovie = "videoUrl" in item;

            return (
                <SwiperSlide key={item._id}>
                    {isMovie ? (
                        <MovieCard
                            movie={item as Movie}
                            onClick={() =>
                                handleMovieClick(item as Movie)
                            }
                        />
                    ) : (
                        <SeriesCard
                            series={item as Series}
                            onClick={() =>
                                handleSeriesClick(item as Series)
                            }
                        />
                    )}
                </SwiperSlide>
            );
        });
    };

    if (loading) {
        return (
            <div className="space-y-14">
                {[1, 2, 3].map((row) => (
                    <section key={row}>
                        <div className="mb-5 h-7 w-40 animate-pulse rounded bg-white/10" />

                        <div className="flex gap-5 overflow-hidden">
                            {[1, 2, 3, 4, 5, 6].map((item) => (
                                <div
                                    key={item}
                                    className="h-[330px] w-[205px] shrink-0 animate-pulse rounded-2xl bg-white/5"
                                />
                            ))}
                        </div>
                    </section>
                ))}
            </div>
        );
    }



    return (<>

        <section className="relative">
            <HeroSlider
                movies={heroMovies}
                onMovieClick={handleMovieClick}
            />

            {topWeekMovies.length > 0 && (
                <div className="
            relative z-20
            -mt-16
            sm:-mt-24
            lg:-mt-[155px]
        ">
                    <div className="mx-auto max-w-[1650px] px-3 sm:px-5">

                        <div className="mb-3 sm:mb-4 flex items-center justify-between">
                            <h2 className="text-xl sm:text-2xl font-bold text-white">
                                برتر هفته
                            </h2>

                            <Link
                                href="/movies?topWeek=true"
                                className="text-xs sm:text-sm text-gray-400 transition hover:text-[#14c78b]"
                            >
                                مشاهده همه
                            </Link>
                        </div>

                        <div className="
                    flex gap-3 sm:gap-5
                    overflow-x-auto overflow-y-hidden
                    pb-4
                    snap-x snap-mandatory
                    touch-pan-x
                    overscroll-x-contain
                    [&::-webkit-scrollbar]:hidden
                    [scrollbar-width:none]
                ">
                            {topWeekMovies.map((movie) => (
                                <div
                                    key={movie._id}
                                    className="
                                w-[155px]
                                sm:w-[170px]
                                md:w-[185px]
                                lg:w-[205px]
                                xl:w-[215px]
                                shrink-0
                                snap-start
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
            )}
        </section>


        <div className="space-y-12 px-4 pt-8 sm:space-y-14 sm:px-6 md:px-8 lg:px-10">

            {/* جدیدترین فیلم‌ها */}
            {newMovies.length > 0 && (
                <ContentRow
                    title="جدیدترین فیلم‌ها"
                    href="/movies?sort=newest"
                >
                    {renderMovieRow(newMovies)}
                </ContentRow>
            )}

            {/* سریال‌های جدید */}
            {newSeries.length > 0 && (
                <ContentRow
                    title="سریال‌های جدید"
                    href="/series?sort=newest"
                >
                    {renderSeriesRow(newSeries)}
                </ContentRow>
            )}



            {/* کمدی */}
            {comedyMovies.length > 0 && (
                <ContentRow
                    title="کمدی"
                    href="/movies?genre=Comedy"
                >
                    {renderMovieRow(comedyMovies)}
                </ContentRow>
            )}

            {/* درام */}
            {dramaMovies.length > 0 && (
                <ContentRow
                    title="درام"
                    href="/movies?genre=Drama"
                >
                    {renderMovieRow(dramaMovies)}
                </ContentRow>
            )}

            {/* عاشقانه */}
            {romanceMovies.length > 0 && (
                <ContentRow
                    title="عاشقانه"
                    href="/movies?genre=Romance"
                >
                    {renderMovieRow(romanceMovies)}
                </ContentRow>
            )}

            {/* اکشن */}
            {actionMovies.length > 0 && (
                <ContentRow
                    title="اکشن"
                    href="/movies?genre=Action"
                >
                    {renderMovieRow(actionMovies)}
                </ContentRow>
            )}

            {/* آرشیو کامل */}
            <section className="pt-2">
                <div className="rounded-3xl border border-white/10 bg-[#111827] px-6 py-10 text-center md:px-10">
                    <h2 className="text-2xl font-bold text-white">
                        همه فیلم‌ها
                    </h2>

                    <p className="mt-3 text-sm text-gray-400">
                        آرشیو کامل فیلم‌های الان بین
                    </p>

                    <Link
                        href="/movies"
                        className="
                            mt-6 inline-flex
                            items-center justify-center
                            rounded-xl
                            bg-[#14c78b]
                            px-6 py-3
                            font-semibold
                            text-black
                            transition
                            hover:bg-[#19dc9b]
                        "
                    >
                        مشاهده همه فیلم‌ها
                    </Link>
                </div>

            </section>
            {selectedMovie && (
                <MovieModal
                    movie={selectedMovie}
                    isOpen={isModalOpen}
                    onClose={() => {
                        setIsModalOpen(false);
                        setSelectedMovie(null);
                    }}
                    favoriteHandler={(id) => favoriteHandler(id, "movie")}
                    isFavorite={favoriteIds.includes(selectedMovie._id)}
                />
            )}
            {selectedSeries && (
                <SeriesModal
                    series={selectedSeries}
                    isOpen={isSeriesModalOpen}
                    onClose={() => {
                        setIsSeriesModalOpen(false);
                        setSelectedSeries(null);
                    }}
                    favoriteHandler={(id) => favoriteHandler(id, "series")}
                    isFavorite={favoriteIds.includes(selectedSeries._id)}
                />
            )}
        </div>
    </>);
};